import { estimateTokens } from "@rcm/shared";
import type { CurrentContext } from "./types.js";

/**
 * Cache-friendly history trimming for the outgoing main request.
 *
 * Without Hypa, Risu fits the chat to maxContext by dropping the oldest message
 * on every request, so the chat prefix changes each turn and provider prompt
 * caches miss. This keeps a stored first-kept chat message (the anchor) and
 * moves it only in large steps. The host chat itself is never changed.
 */
const HISTORY_CUT_TARGET_PERCENT = 70;
const HISTORY_CUT_MOVE_BACK_RATIO = 0.15;

// Risu puts the source chat message UUID in memo. Preset, lorebook, memory
// slot (supaMemory/hypaMemory) and memo-less messages never match.
const CHAT_MEMO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isChatMessage = (message: OpenAIChat | undefined): boolean => typeof message?.memo === "string" && CHAT_MEMO.test(message.memo);

/** A user message and the replies after it form one turn; system/function messages belong to none. */
export function promptTurns(messages: OpenAIChat[]): Array<{ indices: number[]; completed: boolean }> {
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
    if (message.role === "user" && current.length > 0 && hasAssistant) finishTurn();
    current.push(index);
    if (message.role === "assistant") hasAssistant = true;
  });
  finishTurn();
  return turns;
}

export interface HistoryCutInput {
  /** Final request array, after memory injection. */
  messages: OpenAIChat[];
  /** Stored first kept chat message ID for this chat. */
  anchorId?: string;
  /** Ordered host inventory, including messages omitted from the outgoing request. */
  messageVisibility?: CurrentContext["messageVisibility"];
  /** Whole-request token limit; zero or less disables cutting. */
  thresholdTokens: number;
  /** Last contiguously processed message. Without it nothing is cut. */
  processedThroughId?: string;
  /** Recent completed turns that always stay. */
  protectedTurns: number;
}

export interface HistoryCutResult {
  messages: OpenAIChat[];
  anchorId?: string;
  removedMessages: number;
  removedTokens: number;
  /** Whole request after the cut. */
  estimatedTokens: number;
  /** The anchor changed and should be stored. */
  moved: boolean;
}

export function cutHistory(input: HistoryCutInput): HistoryCutResult {
  const { messages, anchorId, thresholdTokens, messageVisibility = [] } = input;
  const tokens = messages.map((message) => estimateTokens(message.content));
  const total = tokens.reduce((sum, value) => sum + value, 0);
  const turns = promptTurns(messages)
    .map((turn) => ({ completed: turn.completed, chat: turn.indices.filter((index) => isChatMessage(messages[index])) }))
    .filter((turn) => turn.chat.length > 0);
  if (!(thresholdTokens > 0) || turns.length === 0) {
    return { messages, anchorId, removedMessages: 0, removedTokens: 0, estimatedTokens: total, moved: false };
  }
  // chatFrom[k] = chat tokens kept when the request starts at turn k.
  const chatFrom = Array<number>(turns.length + 1).fill(0);
  for (let k = turns.length - 1; k >= 0; k -= 1) chatFrom[k] = chatFrom[k + 1]! + turns[k]!.chat.reduce((sum, index) => sum + tokens[index]!, 0);
  const nonChat = total - chatFrom[0]!;
  const indexOf = (memo: string | undefined) => memo ? messages.findIndex((message) => isChatMessage(message) && message.memo === memo) : -1;
  const anchorIndex = indexOf(anchorId);
  const firstId = messages[turns[0]!.chat[0]!]!.memo;
  const firstOrdinal = messageVisibility.find(row => row.id === firstId)?.ordinal ?? -1;
  // A deleted/hidden anchor is not evidence of host trimming. On later turns
  // keep using the visible window for the move-back check while it is clipped.
  const clipped = firstOrdinal > 0 && messageVisibility.some(row =>
    row.ordinal < firstOrdinal && row.visibility === "active" && row.role !== "system"
    && (anchorIndex >= 0 || row.id === anchorId));
  const budget = Math.max(0, thresholdTokens - nonChat);
  const room = clipped ? Math.min(budget, chatFrom[0]!) : budget;
  const target = Math.floor(room * HISTORY_CUT_TARGET_PERCENT / 100);

  // Turns before `limit` may be dropped: fully processed, and enough completed turns stay after them.
  const processedIndex = indexOf(input.processedThroughId);
  const keepCompleted = Math.max(1, Math.round(input.protectedTurns));
  let completedAfter = turns.filter((turn) => turn.completed).length;
  let limit = 0;
  while (processedIndex >= 0 && limit < turns.length) {
    const turn = turns[limit]!;
    const remaining = completedAfter - (turn.completed ? 1 : 0);
    if (turn.chat.some((index) => index > processedIndex) || remaining < keepCompleted) break;
    completedAfter = remaining;
    limit += 1;
  }
  const fit = (from: number, force: boolean): number => {
    let start = from;
    if (force || chatFrom[start]! >= budget) {
      while (start < limit && chatFrom[start]! > target) start += 1;
    }
    return start;
  };

  const anchorTurn = anchorIndex < 0 ? -1 : turns.findIndex((turn) => turn.chat.some((index) => index >= anchorIndex));
  let start: number;
  if (anchorTurn >= 0 && anchorTurn <= limit) {
    start = fit(anchorTurn, false);
    // Move back only for a real gain (more room, rollback), never for packet-size jitter.
    const fresh = fit(0, true);
    if (fresh < start && (fresh === 0 || chatFrom[fresh]! - chatFrom[start]! >= room * HISTORY_CUT_MOVE_BACK_RATIO)) start = fresh;
  } else {
    start = fit(0, clipped && anchorIndex < 0);
  }

  const removed = turns.slice(0, start).flatMap((turn) => turn.chat);
  const removedTokens = total - nonChat - chatFrom[start]!;
  const nextAnchor = messages[turns[start]!.chat[0]!]!.memo;
  const dropped = new Set(removed);
  return {
    messages: removed.length ? messages.filter((_, index) => !dropped.has(index)) : messages,
    anchorId: nextAnchor,
    removedMessages: removed.length,
    removedTokens,
    estimatedTokens: total - removedTokens,
    moved: nextAnchor !== anchorId,
  };
}
