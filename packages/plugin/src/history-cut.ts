import { estimateTokens, type TurnPrepareRequest } from "@rcm/shared";
import type { CurrentContext } from "./types.js";

/**
 * Cache-friendly history trimming for the outgoing main request.
 *
 * Without Hypa, Risu fits the chat to maxContext by dropping the oldest message
 * on every request, so the chat prefix changes each turn and provider prompt
 * caches miss. This keeps a stored first-kept chat message (the anchor) and
 * moves it only in large steps. The host chat itself is never changed.
 */
const MIN_KEEP = 3;
const TARGET_KEEP = 5;
const KEEP_SHARE = .40;
const RECOVERY_TURNS = 9;
const HISTORY_CUT_MOVE_BACK_RATIO = 0.15;

// Only source UUIDs qualify, including those verified by historyCutProjection.
const CHAT_MEMO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isChatMessage = (message: OpenAIChat | undefined): boolean => typeof message?.memo === "string" && CHAT_MEMO.test(message.memo);

/** A user message and the replies after it form one turn; system/function messages belong to none. */
export function promptTurns(messages: OpenAIChat[], chatOnly = false): Array<{ indices: number[]; completed: boolean }> {
  const turns: Array<{ indices: number[]; completed: boolean }> = [];
  let current: number[] = [];
  let hasAssistant = false;
  const finishTurn = () => {
    if (current.length > 0) turns.push({ indices: current, completed: hasAssistant });
    current = [];
    hasAssistant = false;
  };
  messages.forEach((message, index) => {
    if (message.role === "system" || message.role === "function") return;
    if (chatOnly && !isChatMessage(message)) return;
    if (message.role === "user" && current.length > 0 && hasAssistant) finishTurn();
    current.push(index);
    if (message.role === "assistant") hasAssistant = true;
  });
  finishTurn();
  return turns;
}

interface HistoryWindow {
  messages: OpenAIChat[];
  /** Stored first kept chat message ID for this chat. */
  anchorId?: string;
  /** Ordered host inventory, including messages omitted from the outgoing request. */
  messageVisibility?: CurrentContext["messageVisibility"];
  /** Whole-request token limit; zero or less disables cutting. */
  thresholdTokens: number;
}

export interface HistoryCutInput extends HistoryWindow {
  /** Injection replaces content in place by index. Always send the host's roles and metadata. */
  injectedMessages?: OpenAIChat[];
  /** Last contiguously processed message. Without it nothing is cut. */
  processedThroughId?: string;
  preview?: { snapshot: CurrentContext["snapshot"]; injectedTokens: number };
}

/** Numeric inputs for the floating hint only. Never change the cut or extraction plan. */
export interface CutForecast {
  room: number;
  prefix: number;
  hostPrompt: number;
  clipped: boolean;
  userTokens: number;
  replyScale: number;
}

export interface HistoryCutResult {
  messages: OpenAIChat[];
  anchorId?: string;
  removedMessages: number;
  removedTokens: number;
  /** Whole request after the cut. */
  estimatedTokens: number;
  /** Complete turns still likely to fit before the next cut, when it is close. */
  roomTurns?: number;
  bridges?: TurnPrepareRequest["historyCutBridges"];
  forecast?: CutForecast;
  /** The anchor changed and should be stored. */
  moved: boolean;
}

// Prepare runs before the packet size and processing boundary are known. Only
// suppress memories whose source survives even the largest possible cut.
export function planHistoryCut(input: HistoryWindow, packetCeiling: number, previousPacketTokens: number) {
  return selectHistory(input, input.messages.length, packetCeiling, previousPacketTokens);
}

export function cutHistory(input: HistoryCutInput): HistoryCutResult {
  const processedIndex = input.messages.findIndex(message => isChatMessage(message) && message.memo === input.processedThroughId);
  return selectHistory(input, processedIndex, 0);
}

function selectHistory(input: HistoryCutInput, processedIndex: number, reserve: number, previousPacketTokens?: number): HistoryCutResult {
  const { messages, anchorId, thresholdTokens, messageVisibility = [] } = input;
  const outgoing = input.injectedMessages ?? messages;
  const tokens = outgoing.map((message) => estimateTokens(message.content));
  const total = tokens.reduce((sum, value) => sum + value, reserve);
  // A preset assistant message must not turn a pending user input into a completed turn.
  const turns = promptTurns(messages, true);
  if (!(thresholdTokens > 0) || turns.length === 0) {
    return { messages: outgoing, anchorId, removedMessages: 0, removedTokens: 0, estimatedTokens: total, moved: false };
  }
  // chatFrom[k] = chat tokens kept when the request starts at turn k.
  const chatFrom = Array<number>(turns.length + 1).fill(0);
  for (let k = turns.length - 1; k >= 0; k -= 1) chatFrom[k] = chatFrom[k + 1]! + turns[k]!.indices.reduce((sum, index) => sum + tokens[index]!, 0);
  const nonChat = total - chatFrom[0]!;
  const anchorTurn = turns.findIndex(turn => turn.indices.some(index => messages[index]!.memo === anchorId));
  const firstId = messages[turns[0]!.indices[0]!]!.memo;
  const firstOrdinal = messageVisibility.find(row => row.id === firstId)?.ordinal ?? -1;
  // A deleted/hidden anchor is not evidence of host trimming.
  const clipped = firstOrdinal > 0 && messageVisibility.some(row =>
    row.ordinal < firstOrdinal && row.visibility === "active" && row.role !== "system"
    && (anchorTurn >= 0 || row.id === anchorId));
  const budget = thresholdTokens - nonChat;

  // Turns before `limit` may be dropped: fully processed, and enough completed turns stay after them.
  const completed = turns.filter(turn => turn.completed).length;
  const excess = completed - MIN_KEEP;
  let limit = 0;
  while (limit < excess) {
    const turn = turns[limit]!;
    if (!turn.completed || turn.indices.some(index => index > processedIndex)) break;
    limit += 1;
  }
  const pending = chatFrom[completed]!;
  const windowSize = (capacity: number) => Math.max(0, Math.min(chatFrom[0]!, capacity) - pending);
  const firstKept = (capacity: number) => {
    const anchor = Math.min(Math.max(0, anchorTurn), limit);
    if ((clipped && anchorTurn < 0) || chatFrom[anchor]! >= capacity) {
      // Only expand the protected suffix when moving the anchor. Never slide it each turn.
      const allowance = windowSize(capacity) * KEEP_SHARE;
      let next = limit;
      while (next > anchor && completed - next < TARGET_KEEP && chatFrom[next - 1]! - pending <= allowance) next--;
      return next;
    }
    // Reopen a substantially larger window, but never chase Risu's sliding prefix.
    return !clipped && chatFrom[0]! <= capacity * (1 - HISTORY_CUT_MOVE_BACK_RATIO) ? 0 : anchor;
  };
  const start = firstKept(budget);

  const removed = turns.slice(0, start).flatMap((turn) => turn.indices);
  const removedTokens = total - nonChat - chatFrom[start]!;
  const nextAnchor = messages[turns[start]!.indices[0]!]!.memo;
  const dropped = new Set(removed);
  // The ceiling guards source suppression, but would predict a cut too early.
  // Forecast from the current anchor and last packet before prepare, then
  // from the actual retained prompt when syncing the model's reply.
  let roomTurns: number | undefined;
  const planning = previousPacketTokens !== undefined;
  // The ceiling is for safe source suppression, not evidence that a cut will happen.
  // Send only possible boundaries, never prompt text or a second prepare request.
  const bridges: NonNullable<HistoryCutResult["bridges"]> = [];
  if (planning) {
    const expected = budget + reserve - Math.min(previousPacketTokens, reserve);
    const size = windowSize(expected);
    for (let k = firstKept(expected); k > 0 && completed - k < RECOVERY_TURNS; k--) {
      const turnWeight = (RECOVERY_TURNS - (completed - k)) / (RECOVERY_TURNS - MIN_KEEP);
      const share = (chatFrom[k]! - pending) / Math.max(1, size);
      // Full token weight through 40%, fading to zero when 80% is still present.
      const strength = Math.min(turnWeight, (2 * KEEP_SHARE - share) / KEEP_SHARE);
      if (strength <= 0) break;
      const last = turns[k - 1]!.indices.at(-1)!;
      bridges.push({ throughId: messages[last]!.memo!, strength });
    }
  }
  if (excess > 0 && !(planning && clipped && anchorTurn < 0)) {
    const forecastStart = planning ? Math.max(0, anchorTurn) : start;
    const available = budget - chatFrom[forecastStart]! + reserve - (previousPacketTokens ?? 0);
    const average = (chatFrom[excess]! - chatFrom[completed]!) / MIN_KEEP;
    // In a sliding host window, each turn before the anchor buys one more reply.
    const byTokens = Math.ceil(available / average) - 1;
    const room = clipped ? Math.min(forecastStart, byTokens) : byTokens;
    if (room >= 0 && room <= 2) roomTurns = room;
  }
  let forecast: CutForecast | undefined;
  if (input.preview && completed >= MIN_KEEP) {
    // Compare the same recent replies before and after host request edits. Do not
    // rerun scripts or count a display translation as the original reply.
    const recent = turns.slice(completed - MIN_KEEP, completed);
    let raw = 0, sent = 0, user = 0;
    for (const turn of recent) {
      for (const index of turn.indices) {
        const message = messages[index]!;
        if (message.role === "user") { user += tokens[index]!; continue; }
        const source = input.preview.snapshot.findLast(row => row.id === message.memo && row.role === "assistant");
        if (!source?.content || source.disabled) continue;
        raw += estimateTokens(source.content);
        sent += tokens[index]!;
      }
    }
    forecast = {
      // A missing processing boundary disables RCM cuts, but Risu can still slide.
      room: processedIndex >= 0 ? budget - chatFrom[start]! : Infinity,
      prefix: removedTokens, clipped, hostPrompt: total - input.preview.injectedTokens,
      userTokens: user / recent.length, replyScale: raw ? sent / raw : 1,
    };
  }
  return {
    messages: removed.length ? outgoing.filter((_, index) => !dropped.has(index)) : outgoing,
    anchorId: nextAnchor,
    removedMessages: removed.length,
    removedTokens,
    estimatedTokens: total - removedTokens,
    ...(bridges.length ? { bridges } : {}),
    roomTurns,
    forecast,
    moved: nextAnchor !== anchorId,
  };
}

export function expectsHistoryCut(forecast: CutForecast, context: CurrentContext, beforeId?: string): boolean {
  const reply = context.snapshot.at(-1);
  if (!reply || reply.role !== "assistant" || reply.disabled || reply.id === beforeId || !reply.content.trim()) return false;
  const growth = estimateTokens(reply.content) * forecast.replyScale + forecast.userTokens;
  if (growth >= forecast.room) return true;
  // Risu counts the prompt before RCM. It must exhaust the prefix we already
  // removed before it can displace the first kept message.
  const usage = context.chat?.message?.at(-1)?.generationInfo;
  const hostRoom = usage?.maxContext - usage?.outputTokens - usage?.inputTokens;
  if (!Number.isFinite(hostRoom) || !(usage.inputTokens > 0)) return forecast.clipped && growth > forecast.prefix;
  // Convert the host's remaining space to the same units as the measured prefix.
  const spare = Math.max(0, hostRoom) * forecast.hostPrompt / usage.inputTokens;
  return growth > forecast.prefix + spare;
}
