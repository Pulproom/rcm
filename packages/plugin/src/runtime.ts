import { observeMemoryClock, currentStatusClock } from "./status-clock.js";
import { consumeIncidentFeed } from './toasts.js';
import { recordReplyTiming, replyTiming, supportFailure, type ReplayCheck, type ReplyTiming } from "./support-diagnostics.js";
import { loadPrepareFailures, recordPrepareFailure } from "./prepare-diagnostics.js";
import { captureSetupRequest, discardSetupCapture, observeSetupAttention, completeSetupAttentionTurn } from "./setup-sources.js";
declare const __RCM_DISTRIBUTION__: boolean;
import { estimateTokens, type TurnPrepareResponse } from "@rcm/shared";
import { cachedSourceReceipt, ServerClient, UpgradeBlockedError, type UpgradeLock, type PrepareClientTimings } from "./api-client.js";
import { mayOmitOpeningMemory, hasRecentPocketSlot, confirmPocketSlotSource, requestPocketSlot, hasUnroutedPocketSlot, maintainPocketSlot, missingPocketSlotReason, pocketSlotEnabled, resolvePocketSlot, stripDisabledPocketSlot } from "./pocket-memory-slot.js";
import { sha256 } from "./sha256.js";
import { MEMORY_MARKER, assertHostSelection, confirmCurrentChatScope, historyCutProjection, injectMemory, inspectMemoryPrompt, makePrepareRequest, protectedPromptSourceMessageIds, readContextMetadata, readCurrentChatScope, readCurrentContext, readHostSelection, readMessageSourceInputs, resolvedSetupProjection, sameMessageSourceInputs, stripRcmPromptContent, observeCurrentHostGeneration, messageRole } from "./context.js";
import { cutHistory, expectsHistoryCut, planHistoryCut } from "./history-cut.js";
import { resolveChatSetting, CACHE_KEY, HISTORY_CUT_KEY, addLog, isChatMemoryEnabled, loadSettings, loadStoredJson, saveSettings, saveStoredJson } from "./settings.js";
import type { AutomaticInjectionTimings, ChatScopeTiming, CachedChatState, RuntimeState } from "./types.js";
import { beginMainGeneration, clearMainGeneration, endMainGeneration, isInternalModelRequest, scheduleWorker } from "./worker.js";
import { stageLineageSettings } from "./lineage-settings.js";
import { beginMemoryReferenceTurn, currentTurnMemoryToolNames, renderMemoryReferences } from "./mcp.js";
import { isServerConfigured } from "./connection.js";
import { observeProviderRequest } from "./provider-observation.js";
import { finishTiming, startTiming } from "./timing.js";
import { syncQuizEnabled } from "./quiz-sync.js";
import { summarizeInjectedScenes } from "./turn-delivery.js";
import { createBtwMemoryBridge } from "./btw-memory.js";

const emptyInjectionManifest = (source: "fresh" | "reused" | "fallback" | "empty") => ({
  source, perspectives: [], memoryIds: [], detailIds: [], atomKeys: [], storySpineNodeIds: [], relationshipPairs: [], beliefIds: [], assertionIds: [], promiseIds: [], intimacyMilestoneIds: [],
});

function hasMemoryEvidence(packet: string): boolean {
  return packet
    .replace(/<\/?rp_memory_context\b[^>]*>/gi, "")
    .replace(/<guidance>[\s\S]*?<\/guidance>/gi, "")
    .trim().length > 0;
}

function completeTopLevelXmlSections(text: string): string[] {
  const sections: string[] = [];
  const tags = text.matchAll(/<\/?([A-Za-z_][\w:.-]*)\b[^>]*>/g);
  let depth = 0;
  let start = -1;
  for (const match of tags) {
    const tag = match[0];
    const closing = tag.startsWith("</");
    const selfClosing = /\/\s*>$/.test(tag);
    if (!closing && depth === 0) start = match.index ?? -1;
    if (!closing && !selfClosing) depth += 1;
    else if (closing) depth = Math.max(0, depth - 1);
    if (start >= 0 && depth === 0) {
      const end = (match.index ?? 0) + tag.length;
      sections.push(text.slice(start, end).trim());
      start = -1;
    }
  }
  return sections;
}

export function clampPacket(text: string, budget: number): string {
  if (estimateTokens(text) <= budget) return text;
  const sections = completeTopLevelXmlSections(text);
  if (sections.length === 0) return "";
  const accepted: string[] = [];
  for (const section of sections) {
    const candidate = accepted.concat(section).join("\n");
    if (estimateTokens(candidate) > budget) continue;
    accepted.push(section);
  }
  return accepted.join("\n");
}

const packetCeiling = (budget: number) => Math.floor(budget * 115 / 100);

/**
 * Whole-request token limit: the user's value, never above Risu's input limit.
 * Risu fits the prompt to maxContext minus the reserved response, so a limit
 * above that never triggers and Risu keeps sliding the chat. Zero disables the cut.
 */
async function historyCutThreshold(state: RuntimeState): Promise<number> {
  state.historyCutAnchors ??= await loadStoredJson<Record<string, string>>(HISTORY_CUT_KEY) ?? {};
  const database = await risuai.getDatabase(["maxContext", "maxResponse"]);
  const maxContext = Number(database?.maxContext);
  const maxResponse = Math.max(0, Number(database?.maxResponse) || 0);
  if (!Number.isFinite(maxContext)) return 0;
  const inputLimit = maxContext - maxResponse;
  if (inputLimit <= 0) return 0;
  return Math.min(state.settings.historyCutTokens ?? inputLimit, inputLimit);
}

async function persistHistoryCutAnchors(state: RuntimeState): Promise<void> {
  try {
    await saveStoredJson(HISTORY_CUT_KEY, state.historyCutAnchors ?? {});
  } catch {
    addLog(state.logs, "warn", "History cut anchor was not persisted: [오류 원문 제외]", "HISTORY_CUT_SAVE_FAILED");
  }
}

async function persistCache(state: RuntimeState): Promise<void> {
  try {
    await saveStoredJson(CACHE_KEY, state.cache);
  } catch (error) {
    addLog(state.logs, "warn", `Injection inspector cache was not persisted: [오류 원문 제외]`, "INJECTION_CACHE_SAVE_FAILED");
  }
}

export const MISSING_RCM_MARKER_MESSAGE = "RCM이 이 채팅에서 켜져 있지만 최종 프롬프트에서 [[RCM]] 위치 표식을 찾지 못했어요. 프리셋에 장기기억 블록이 있는지 확인해 주세요. 수동 프리셋은 [[RCM]] 위치를 확인해 주세요.";
export const MEMORY_INJECTION_BLOCKED_MESSAGE = "RCM 기억을 준비하거나 최종 프롬프트에 넣지 못해 모델 요청을 차단했어요. 메인 모델 요청은 전송하지 않았어요. 서버 연결과 RCM 상태를 확인한 뒤 다시 보내 주세요.";
export const MEMORY_REPLAY_BLOCKED_MESSAGE = "앞선 모델 요청이 실패해서(예: 429 요청 한도) 리스가 같은 요청을 다시 보냈는데, 그 안의 기억을 다시 확인하지 못해 멈췄어요. 원래 오류는 모델 요청 로그에서 확인하고, 잠시 뒤 다시 보내 주세요.";
export const RCM_INITIALIZING_MESSAGE = "RCM이 아직 초기화 중이어서 모델 요청을 차단했어요. 잠시 후 다시 보내 주세요.";

export class MissingRcmMarkerError extends Error {
  constructor(message = MISSING_RCM_MARKER_MESSAGE) {
    super(message);
    this.name = "MissingRcmMarkerError";
  }
}

function traceAutomaticInjection(state: RuntimeState, client: ServerClient, latestMessageId: string | undefined, timingsReady?: Promise<void>): void {
  if (!state.lastInjection) return;
  const injection = state.lastInjection;
  // Receipt metadata drives cooldown even when private diagnostic prose is disabled.
  if (!state.retrievalTraceEnabled || typeof __RCM_DISTRIBUTION__ !== "undefined" && __RCM_DISTRIBUTION__) {
    if (!injection.blocked && !injection.omitted && ["fresh", "reused"].includes(injection.prepareOutcome ?? "")) {
      void client.traceRetrieval({ id: crypto.randomUUID(), kind: "automatic_injection",
        chatId: injection.chatId, receiptOnly: true, prepareOutcome: injection.prepareOutcome, blocked: false, omitted: false,
        manifest: { memoryIds: injection.manifest.memoryIds, atomKeys: injection.manifest.atomKeys, longtermMemoryIds: injection.manifest.longtermMemoryIds, seedAtomKeys: injection.manifest.seedAtomKeys } }).catch(error => addLog(state.logs, "warn", `Memory delivery receipt failed: [오류 원문 제외]`, "DELIVERY_RECEIPT_FAILED"));
    }
    if (typeof __RCM_DISTRIBUTION__ !== "undefined" && __RCM_DISTRIBUTION__) return;
  }
  const failedPrepare = injection.prepareOutcome === "timeout" || injection.prepareOutcome === "error";
  injection.clientStages ??= { response: "not_requested", body: "not_read", json: "not_parsed", schema: "not_parsed", packet: injection.omitted ? "omitted" : "injected", registration: "not_run", diagnostic: "not_queued" };
  if (!state.retrievalTraceEnabled && !failedPrepare && !injection.blocked) return;
  const eventId = crypto.randomUUID();
  const requestId = injection.prepareRequestId ?? injection.turnKey;
  const startedAt = Date.now();
  const deliveryStartedAt = performance.now();
  injection.clientStages.diagnostic = "queued";
  injection.traceDelivery = { eventId, requestId, status: "queued", startedAt };
  const event = {
    id: eventId,
    kind: "automatic_injection",
    chatId: injection.chatId,
    traceContext: {
      requestId,
      turnKey: injection.turnKey,
      latestMessageId,
    },
    searchRequestId: injection.prepareRequestId,
    requestedBudget: injection.requestedBudget,
    targetBudget: injection.requestedBudget,
    hardTokenCeiling: packetCeiling(injection.requestedBudget),
    preparedTokens: injection.preparedTokens,
    injectedTokens: injection.injectedTokens,
    removedTokens: injection.removedTokens,
    reused: injection.reused,
    prepareElapsedMs: injection.prepareElapsedMs,
    prepareTimeoutMs: injection.prepareTimeoutMs,
    prepareClientTimings: injection.prepareClientTimings,
    injectionTimings: injection.injectionTimings,
    prepareOutcome: injection.prepareOutcome,
    prepareError: injection.prepareError,
    clientStages: injection.clientStages,
    packetApplyMs: injection.packetApplyMs,
    memoryToolRegistrationMs: injection.memoryToolRegistrationMs,
    traceDelivery: injection.traceDelivery,
    fallbackTokens: failedPrepare ? injection.preparedTokens : 0,
    omitted: injection.omitted,
    omissionReason: injection.omissionReason,
    blocked: injection.blocked,
    blockReason: injection.blockReason,
    manifest: injection.manifest,
    packet: injection.packet,
  };
  void (timingsReady ? client.traceRetrieval(event, timingsReady) : client.traceRetrieval(event)).then(() => {
    const elapsedMs = performance.now() - deliveryStartedAt;
    injection.traceDelivery = { eventId, requestId, status: "succeeded", startedAt, elapsedMs };
    addLog(state.logs, "info", `Retrieval trace delivered requestId=${requestId} eventId=${eventId} in ${elapsedMs}ms`, "RETRIEVAL_TRACE_DELIVERED");
  }, (error) => {
    const message = String(error).replace(/\s+/g, " ").slice(0, 240);
    injection.traceDelivery = { eventId, requestId, status: "failed", startedAt, elapsedMs: performance.now() - deliveryStartedAt, error: message };
    addLog(state.logs, "warn", `Retrieval trace delivery failed requestId=${requestId} eventId=${eventId}: ${message}`, "RETRIEVAL_TRACE_FAILED");
  });
}

async function traceObservedProviderRequest(state: RuntimeState, client: ServerClient, request: NonNullable<RuntimeState["activeModelRequest"]>, endedAt: number): Promise<void> {
  if (typeof __RCM_DISTRIBUTION__ !== "undefined" && __RCM_DISTRIBUTION__) return;
  if (!state.retrievalTraceEnabled || !request.packet || !request.startedAt || typeof risuai.getFetchLogs !== "function") return;
  let observation;
  try { observation = observeProviderRequest(await risuai.getFetchLogs(), request.packet, request.startedAt, endedAt); }
  catch { observation = { status: "read_error" as const }; }
  await client.traceRetrieval({
    id: crypto.randomUUID(), kind: "tool_exposure", chatId: request.chatId,
    traceContext: { requestId: request.turnKey ?? "provider-observation", turnKey: request.turnKey ?? "provider-observation", latestMessageId: request.latestMessageId },
    transport: "provider_request", plannedTools: request.plannedTools ?? [],
    observationStatus: observation.status,
    ...(observation.status === "observed" ? { actualTools: observation.actualTools ?? [], toolDescriptionMatches: observation.toolDescriptionMatches, providerTimestamp: observation.timestamp, providerLogIndex: observation.logIndex } : {}),
    outcome: observation.status === "observed" ? "provider_observed" : "provider_unconfirmed",
  }).catch(() => undefined);
}

export class MemoryInjectionBlockedError extends Error {
  constructor(detail?: string, message = MEMORY_INJECTION_BLOCKED_MESSAGE) {
    super(detail ? `${message} (${detail})` : message);
    this.name = "MemoryInjectionBlockedError";
  }
}

export const PREPARE_CHOICE_VISIBLE_MS = 30_000;
export const PREPARE_CHOICE_BLOCK_MS = 180_000;

class PrepareChoiceError extends Error {
  constructor(readonly choice: "omit" | "block") {
    super(choice === "omit" ? "User chose to send without memory" : "Memory preparation send cancelled");
    this.name = "AbortError";
  }
}

/** One user decision/deadline across both initial and inherited prepare requests. */
function prepareChoice(state: RuntimeState, requestId: string, chatId: string, epoch: number, requestSignal: AbortSignal) {
  if (state.modelRequestEpoch !== epoch || requestSignal.aborted) throw new MemoryInjectionBlockedError("request replaced before prepare");
  const controller = new AbortController();
  let rejectChoice!: (error: PrepareChoiceError) => void;
  const decision = new Promise<never>((_, reject) => { rejectChoice = reject; });
  let disposed = false;
  const pending: NonNullable<RuntimeState["pendingPrepare"]> = {
    requestId, chatId, startedAt: Date.now(), visible: false,
    choose(choice) {
      if (controller.signal.aborted || disposed) return;
      const error = new PrepareChoiceError(choice);
      rejectChoice(error);
      controller.abort(error);
    },
  };
  state.pendingPrepare = pending;
  const show = setTimeout(() => {
    if (state.pendingPrepare !== pending || controller.signal.aborted) return;
    pending.visible = true;
    state.refreshStatusWidget?.();
  }, PREPARE_CHOICE_VISIBLE_MS);
  const block = setTimeout(() => pending.choose("block"), PREPARE_CHOICE_BLOCK_MS);
  const dispose = () => {
    disposed = true;
    clearTimeout(show); clearTimeout(block);
    requestSignal.removeEventListener("abort", cancel);
    if (state.pendingPrepare === pending) state.pendingPrepare = undefined;
    state.refreshStatusWidget?.();
  };
  const cancel = () => { pending.choose("block"); dispose(); };
  requestSignal.addEventListener("abort", cancel, { once: true });
  return {
    run: (body: Parameters<ServerClient["prepare"]>[0], timings: PrepareClientTimings | undefined, client: ServerClient) =>
      Promise.race([client.prepare(body, null, timings, controller.signal), decision]),
    check() { if (controller.signal.aborted) throw controller.signal.reason; },
    dispose,
  };
}

/**
 * Install this before reading plugin storage. It closes the otherwise avoidable
 * reload window in which a model request can start while the real hook is still
 * waiting for settings/cache hydration.
 */
export function installInitializationRequestGate(isReady: () => boolean): Promise<void> {
  return risuai.addRisuReplacer("beforeRequest", async (messages, type) => {
    if (type === "model" && !isReady()) throw new MemoryInjectionBlockedError(RCM_INITIALIZING_MESSAGE);
    return messages;
  });
}

function isIntentionalEmptyPrepare(response: TurnPrepareResponse | undefined): boolean {
  return response?.packet.trim().length === 0
    && (response.omissionReason === "no_memories" || response.omissionReason === "no_relevance");
}

function preparedDeliverySettingsMatch(state: RuntimeState, prepared: NonNullable<RuntimeState["automaticTurnPacket"]>): boolean {
  const chatId = prepared.chatId;
  return JSON.stringify(prepared.storyNow) === JSON.stringify(state.current?.chatId === chatId ? state.current.storyNow : undefined)
    && (prepared.upcomingOccasions ?? true) === (resolveChatSetting(state.settings, "upcomingOccasions", chatId))
    && (prepared.pairProgress ?? false) === (resolveChatSetting(state.settings, "pairProgress", chatId))
    && (prepared.memoryOnlyInjection ?? false) === (resolveChatSetting(state.settings, "memoryOnlyInjection", chatId))
    && prepared.narrationViewpoint === (state.settings.narrationViewpoint[chatId] || undefined);
}

function preparedContextRetryFailure(state: RuntimeState, chatId: string, contexts: string[]): ReplayCheck | undefined {
  const prepared = state.automaticTurnPacket;
  const injection = state.lastInjection;
  if (!prepared || !injection) return "no_prepared";
  if (prepared.chatId !== chatId || injection.chatId !== chatId) return "other_chat";
  if (!preparedDeliverySettingsMatch(state, prepared)) return "settings_changed";
  if (injection.turnKey !== prepared.turnKey) return "turn_changed";
  if (injection.omitted || contexts.length !== 1 || contexts[0]!.trim() !== injection.packet.trim()) return "packet_changed";
}

function reuseExistingContext(state: RuntimeState, client: ServerClient, messages: OpenAIChat[], chatId: string, characterId: string): OpenAIChat[] {
  const injected = injectMemory(messages, "", 0, 0);
  const automatic = state.automaticTurnPacket;
  const previous = state.lastInjection;
  state.lastPromptValidation = { chatId, status: "existing_context", at: Date.now() };
  state.activeModelRequest = {
    chatId, characterId, requestId: state.mainGeneration?.id, turnKey: automatic?.turnKey ?? previous?.turnKey,
    referenceTurnKey: automatic?.referenceTurnKey, promptSourceMessageIds: automatic?.promptSourceMessageIds,
    mcpRequestTimeoutMs: automatic?.response.mcpRequestTimeoutMs,
    latestMessageId: automatic?.latestMessageId ?? state.current?.snapshot?.at(-1)?.id,
    startedAt: Date.now(), packet: injected.packet,
  };
  state.activeModelRequest.plannedTools = currentTurnMemoryToolNames(state, chatId);
  state.lastInjection = {
    turnKey: automatic?.turnKey ?? previous?.turnKey ?? "existing-context",
    chatId,
    packet: injected.packet,
    requestedBudget: automatic?.requestedBudget ?? previous?.requestedBudget ?? injected.injectedTokens,
    preparedTokens: injected.injectedTokens,
    injectedTokens: injected.injectedTokens,
    removedTokens: 0,
    reused: true,
    prepareElapsedMs: 0,
    prepareRequestId: automatic?.response.retrievalTrace?.requestId ?? previous?.prepareRequestId,
    prepareOutcome: "reused",
    clientStages: { response: "not_requested", body: "not_read", json: "not_parsed", schema: "not_parsed", packet: "injected", registration: "not_run", diagnostic: "not_queued" },
    omitted: false,
    guidanceInjected: injected.packet.includes("<guidance>"),
    evidenceInjected: hasMemoryEvidence(injected.packet),
    manifest: automatic?.response.injectionManifest ? { ...automatic.response.injectionManifest, source: "reused" } : emptyInjectionManifest("reused"),
    stateSnapshots: automatic?.response.stateSnapshots ?? (previous?.packet === injected.packet ? previous.stateSnapshots : []),
    at: Date.now(),
  };
  const serverUrl = state.settings.serverUrl.replace(/\/$/, "");
  state.cache[chatId] = { ...(state.cache[chatId] ?? { serverInstanceId: automatic?.response.serverInstanceId ?? state.settings.serverInstances[serverUrl], stableAnchors: "", lastPacket: injected.packet, lastRevision: 0, lastPreparedAt: Date.now() }), lastPacket: injected.packet, lastInjectionManifest: state.lastInjection.manifest, lastInjectionScenes: summarizeInjectedScenes(automatic?.response.selected), lastInjectionStateSnapshots: state.lastInjection.stateSnapshots, lastInjectedTokens: injected.injectedTokens, lastInjectionAt: state.lastInjection.at };
  void persistCache(state);
  traceAutomaticInjection(state, client, state.automaticTurnPacket?.latestMessageId ?? state.current?.snapshot?.at(-1)?.id);
  addLog(state.logs, "info", `Reused ~${injected.injectedTokens} memory tokens from the prepared request`, "PREPARED_MEMORY_REUSED");
  return injected.messages;
}

async function syncCommittedOutput(state: RuntimeState, client: ServerClient, chatId: string, requestId: string | undefined): Promise<void> {
  if (state.unloaded) return;
  const timing = replyTiming(state, requestId);
  if (timing) timing.syncStartedAt = Date.now();
  let completed = false;
  try {
    const context = await readCurrentContext(state, { backgroundStatusClock: true });
    if (state.unloaded) return;
    if (context.chatId !== chatId || !isChatMemoryEnabled(state.settings, context.chatId, context.characterId)) {
      addLog(state.logs, "info", `Post-response memory sync skipped for inactive chat ${chatId}`, "OUTPUT_SYNC_SKIPPED");
      return;
    }
    state.current = context;
    completed = true;
    const hint = state.historyCutHint;
    if (state.settings.historyCutEnabled && hint?.chatId === chatId && hint.requestId === requestId
      && expectsHistoryCut(hint.forecast, context, hint.beforeId)) {
      hint.replyId = context.snapshot.at(-1)?.id;
      state.refreshStatusWidget?.();
    }
    void syncQuizEnabled(state, client).catch(() => undefined);
    const statusRevision = state.statusSummaryRevision ?? 0;
    // The latest reply is still pending until the next user message commits it.
    const request = makePrepareRequest(context, 0, { deferExtraction: false });
    const room = state.lastInjection?.chatId === chatId ? state.lastInjection.historyCut?.roomTurns : undefined;
    if (state.settings.historyCutEnabled && room !== undefined) request.historyCutRoomTurns = room;
    if (timing) timing.syncPrepareAt = Date.now();
    const response = await client.prepare(request, 5_000);
    observeMemoryClock(state, chatId, response.memoryClock);
    if ((state.statusSummaryRevision ?? 0) === statusRevision) observeSetupAttention(state, chatId, response.initialCalibration?.status, response.lineage);
    if (timing) timing.syncResult = "done";
  } catch (error) {
    if (timing) timing.syncResult = "deferred";
    addLog(state.logs, "warn", `Post-response memory sync deferred: [오류 원문 제외]`, "OUTPUT_SYNC_DEFERRED");
  } finally {
    if (timing) {
      timing.syncEndedAt = Date.now();
      timing.syncResult ??= "skipped";
    }
    if (completed) completeSetupAttentionTurn(state, chatId, requestId);
    state.requestActivityRefresh?.();
    scheduleWorker(state, client);
  }
}

export async function createRuntime(): Promise<{ state: RuntimeState; client: ServerClient }> {
  const settings = await loadSettings();
  const cache = await loadStoredJson<Record<string, CachedChatState>>(CACHE_KEY) ?? {};
  const state: RuntimeState = {
    settings,
    cache,
    logs: [],
    retryCounts: {},
    workerId: crypto.randomUUID(),
    workerBusy: false,
    mcpTurnKey: "",
    mcpTraceCalls: 0,
    mcpReturnedMemoryIds: [],
    mcpReturnedMemorySignatures: [],
    mcpReturnedAtomKeys: [],
    mcpReturnedSourceRanges: [],



    memoryToolAvailability: {},
    memoryToolExposureKeys: {},

    activeMemoryLanguages: {},
    lastPromptSourceMessageIds: [],
    internalModelCalls: new Set(),
  };
  const client=new ServerClient(() => state.settings);
  await loadPrepareFailures(state);
  client.onIncidentFeed=(feed,serverUrl,cursor)=>consumeIncidentFeed(state,feed,serverUrl,cursor);
  return { state, client };
}

export function installRequestHooks(state: RuntimeState, client: ServerClient): Promise<void[]> {
  const hasCommittedOutputListener = typeof risuai.addRisuChatListener === "function";
  const btw = (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) && hasCommittedOutputListener
    ? createBtwMemoryBridge(state) : undefined;
  // A tail prepare cannot repair an off-tail edit without its message body.
  const fullSourceNextPrepare = new Set<string>();
  return Promise.all([
    ...(btw ? [btw.install()] : []),
    ...(typeof risuai.onUnload === "function" ? [risuai.onUnload(() => {
      state.unloaded = true;
      state.mainRequest?.cancel();
      state.pendingPrepare?.choose("block");
      state.modelRequestEpoch = (state.modelRequestEpoch ?? 0) + 1;
      clearMainGeneration(state); // Unload wakes waiters without scheduling a resume.
      clearTimeout(state.idleTimer); state.idleTimer = undefined;
      clearTimeout(state.postResponseTimer); state.postResponseTimer = undefined;
      clearTimeout(state.activityTimer); state.activityTimer = undefined;
      clearInterval(state.serverHeartbeatTimer); state.serverHeartbeatTimer = undefined;
      clearInterval(state.statusWidgetTimer); state.statusWidgetTimer = undefined;
      clearInterval(state.leaseHeartbeatTimer); state.leaseHeartbeatTimer = undefined;
      state.pendingPrepare = undefined;
      state.mainRequest = undefined;
      state.activeModelRequest = undefined;
      state.automaticTurnPacket = undefined;
      state.pendingOutputSyncChatId = undefined;
      state.pendingOutputSyncRequestId = undefined;
    })] : []),
    risuai.addRisuReplacer("beforeRequest", async (messages, type) => {
      if (type !== "model") return messages;
      if (state.unloaded) throw new MemoryInjectionBlockedError("plugin unloaded");
      if (isInternalModelRequest(state, messages)) return messages;
      if (btw?.ownsRequest(messages)) return messages;
      const originalPrompt = messages;
      const beforeRequestAt = Date.now();
      const predictedChat = state.historyCutHint?.replyId ? state.historyCutHint.chatId : undefined;
      let cut: ReplyTiming["cut"];
      if (state.historyCutHint) {
        const shown = state.historyCutHint.replyId;
        state.historyCutHint = undefined;
        if (shown) state.refreshStatusWidget?.();
      }

      state.mainRequest?.cancel();
      if (state.postResponseTimer) { clearTimeout(state.postResponseTimer); state.postResponseTimer = undefined; }
      state.pendingOutputSyncChatId = undefined;
      state.pendingOutputSyncRequestId = undefined;
      state.activeModelRequest = undefined;
      const generationId = beginMainGeneration(state, client);
      const requestEpoch = state.modelRequestEpoch = (state.modelRequestEpoch ?? 0) + 1;
      const controller = new AbortController();
      let rejectRequest!: (error: MemoryInjectionBlockedError) => void;
      let ownedTiming: ReturnType<typeof startTiming> | undefined;
      const cancelled = new Promise<never>((_, reject) => { rejectRequest = reject; });
      const request: NonNullable<RuntimeState["mainRequest"]> = state.mainRequest = { id: generationId, signal: controller.signal, preparing: true, cancel() {
        if (controller.signal.aborted) return;
        const error = new MemoryInjectionBlockedError("request cancelled or replaced");
        rejectRequest(error); controller.abort(error);
        if (ownedTiming?.outcome === "running") finishTiming(state, ownedTiming, "failed");
      } };
      const execute = async () => {
      const preflightStartedAt = performance.now();
      const injectionTimings: AutomaticInjectionTimings = {
        totalMs: 0, preflightMs: 0, sourceHeadMs: 0,
        contextRead: { count: 0, totalMs: 0, hostChatReadMs: 0, descriptorComparisonMs: 0, loreDatabaseReadMs: 0, messageSourceResolutionMs: 0, visibilityMs: 0, messageCount: 0, sourceChars: 0, estimatedSourceTokens: 0 },
        chatScopeChecks: { count: 0, totalMs: 0, hashingMs: 0, fullHostChatReads: 0, calls: [] },
        assertCurrentRequest: { count: 0, totalMs: 0, hashingMs: 0 },
        setupProjectionMs: 0, setupCaptureMs: 0, turnKeyHashMs: 0,
        prepareRequestBuildMs: 0, prepareRequestMs: 0, postResponseChecksMs: 0, toolRegistrationMs: 0, packetApplyMs: 0,
      };
      const scopeTiming = (stage: ChatScopeTiming["stage"]): ChatScopeTiming => {
        const timing = { stage, totalMs: 0, hostChatReadMs: 0, hashingMs: 0, fullHostChatReads: 0 };
        injectionTimings.chatScopeChecks.calls.push(timing);
        return timing;
      };
      const removeMemoryTools = async () => {
        if (!state.syncMemoryToolRegistration) return;
        const startedAt = performance.now();
        try { await state.syncMemoryToolRegistration(false).catch(() => undefined); }
        finally { injectionTimings.toolRegistrationMs += performance.now() - startedAt; }
      };
      const assertRequestOwner = () => {
        if (controller.signal.aborted || state.modelRequestEpoch !== requestEpoch) throw new MemoryInjectionBlockedError("request cancelled or replaced");
      };
      const needsSourceHead = (chatId: string) => fullSourceNextPrepare.has(chatId) || state.automaticTurnPacket?.chatId === chatId
        || state.cache[chatId] || state.statusSummary?.upgrade?.lock || state.upgradeBlocked?.chatId === chatId;
      const readSourceHead = async (chatId: string) => {
        const startedAt = performance.now();
        const head = await new ServerClient(() => state.settings).request<{upgradeLock?:UpgradeLock; memoryEpoch?:string}>(`/v1/chats/${encodeURIComponent(chatId)}/source-head`, {signal:controller.signal});
        injectionTimings.sourceHeadMs += performance.now() - startedAt;
        assertRequestOwner();
        return head;
      };
      try {
        const formatted = requestPocketSlot(originalPrompt, MEMORY_MARKER);
        // Provisional until the normal source snapshot proves this token belongs to the chat.
        messages = resolvePocketSlot(originalPrompt, MEMORY_MARKER, formatted);
        let existing = inspectMemoryPrompt(messages);
        // Release idle discovery before reading the loaded slot. Yumi can finish
        // writing its source record while the host is handling unregistration.
        let freshPrompt = existing.hasMarker && existing.contexts.length === 0;
        const known = state.hostChatIdentity;
        const preflightSelection = freshPrompt && (state.syncMemoryToolRegistration || known) ? await readHostSelection() : undefined;
        assertRequestOwner();
        if (freshPrompt) {
          state.memoryToolOpportunity = undefined;
          await removeMemoryTools();
          assertRequestOwner();
        }
        const knownChatId = known && known.characterIndex === preflightSelection?.[0] && known.chatIndex === preflightSelection[1]
          ? known.chatId : undefined;
        const current = state.current;
        const serverUrl = state.settings.serverUrl;
        const configured = isServerConfigured(state.settings);
        const currentCharacterId = current?.chatId === knownChatId ? current?.characterId : undefined;
        const enabled = !knownChatId || !currentCharacterId || isChatMemoryEnabled(state.settings, knownChatId, currentCharacterId);
        const preflight = knownChatId && currentCharacterId && configured && enabled && needsSourceHead(knownChatId)
          ? await readSourceHead(knownChatId).then(head => ({ head }), error => ({ error })) : undefined;
        assertRequestOwner();
        let metadata: Awaited<ReturnType<typeof readContextMetadata>> | undefined;
        if (freshPrompt && configured && enabled) {
          const startedAt = performance.now();
          metadata = await readContextMetadata();
          injectionTimings.contextRead.loreDatabaseReadMs += performance.now() - startedAt;
          assertRequestOwner();
        }
        // Pin the ledger receipt before copying its source. A concurrent sync
        // can change the cached receipt while the host RPC is in flight.
        const receiptChatId = knownChatId ?? current?.chatId;
        const receipts = new Map([...(receiptChatId ? [receiptChatId] : []), ...fullSourceNextPrepare]
          .map(chatId => [chatId, cachedSourceReceipt(state.settings, chatId)] as const));
        const { chatId: currentChatId, characterId, hostSnapshot } = await readCurrentChatScope(undefined, scopeTiming("initial"));
        assertRequestOwner();
        // A branch can take its parent's list index before the cached identity is refreshed.
        // Only a token owned by the live chat can disambiguate that from an in-flight switch.
        const liveEnabled = isChatMemoryEnabled(state.settings, currentChatId, characterId);
        const staleLookup = !!preflight && knownChatId !== currentChatId;
        const confirmedSlot = formatted && confirmPocketSlotSource(hostSnapshot.rawChat, formatted, staleLookup);
        if (formatted && !confirmedSlot) {
          messages = resolvePocketSlot(originalPrompt, MEMORY_MARKER, null);
          existing = inspectMemoryPrompt(messages);
          freshPrompt = existing.hasMarker && existing.contexts.length === 0;
        }
        if (liveEnabled && (serverUrl !== state.settings.serverUrl || (staleLookup && !confirmedSlot))) {
          throw new MemoryInjectionBlockedError("source scope changed during preflight");
        }
        if (preflightSelection && (hostSnapshot.characterIndex !== preflightSelection[0] || hostSnapshot.chatIndex !== preflightSelection[1])) {
          throw new MemoryInjectionBlockedError("host selection changed during preflight");
        }
        if (staleLookup) metadata = undefined;
        else if (liveEnabled && preflight && "error" in preflight) throw preflight.error;
        const generation = state.mainGeneration;
        generation?.observe(currentChatId, hostSnapshot.chat);
        if (!liveEnabled) {
          state.lastPromptValidation = { chatId: currentChatId, status: "disabled", at: Date.now() };
          state.activeModelRequest = undefined;
          state.automaticTurnPacket = undefined;
          state.memoryToolOpportunity = undefined;
          await discardSetupCapture(state, currentChatId);
          beginMemoryReferenceTurn(state, crypto.randomUUID());
          if (!freshPrompt) await removeMemoryTools();
          const cleaned = stripDisabledPocketSlot(originalPrompt, hostSnapshot.rawChat);
          return stripRcmPromptContent(cleaned);
        }
        let sourceInputs: ReturnType<typeof readMessageSourceInputs>;
        let sourceHashes: NonNullable<RuntimeState["automaticTurnPacket"]>["sourceHashes"];
        let tailStart = 0;
        let expectedReferenceTurnKey: string;
        let selectionChanged = false;
        const assertDeliveryOwner = () => {
          assertRequestOwner();
          if (state.mcpTurnKey !== expectedReferenceTurnKey) throw new MemoryInjectionBlockedError("memory generation changed before apply");
        };
        const assertCurrentRequest = async (stage: Exclude<ChatScopeTiming["stage"], "initial">) => {
          const startedAt = performance.now();
          injectionTimings.assertCurrentRequest.count += 1;
          const timing = scopeTiming(stage);
          try {
            assertRequestOwner();
            if (stage === "before_apply") {
              try {
                const live = await confirmCurrentChatScope(hostSnapshot, timing);
                assertDeliveryOwner();
                if (selectionChanged || live.characterIndex !== hostSnapshot.characterIndex || live.chatIndex !== hostSnapshot.chatIndex
                  || live.chatId !== currentChatId) throw new Error("HOST_SOURCE_CHANGED");
                if (!sameMessageSourceInputs(sourceInputs, live.chat)) {
                  if (tailStart && !sameMessageSourceInputs(sourceInputs, live.chat, tailStart)) fullSourceNextPrepare.add(currentChatId);
                  throw new Error("HOST_SOURCE_CHANGED");
                }
                generation?.observe(currentChatId, live.chat, sourceHashes);
              } catch (error) {
                throw new MemoryInjectionBlockedError(`final chat confirmation failed: ${String(error)}`);
              }
            } else {
              try { await assertHostSelection(hostSnapshot.characterIndex, hostSnapshot.chatIndex); }
              catch (error) {
                if ((stage !== "prepare_response" && stage !== "prepared_response")
                  || !(error instanceof Error) || error.message !== "HOST_SELECTION_CHANGED") throw error;
                // Route observed switches to the common delivery guard before
                // consuming the response or registering its tools.
                selectionChanged = true;
              }
            }
            assertRequestOwner();
          } finally {
            const elapsedMs = performance.now() - startedAt;
            timing.totalMs += elapsedMs;
            injectionTimings.assertCurrentRequest.totalMs += elapsedMs;
            injectionTimings.assertCurrentRequest.hashingMs += timing.hashingMs;
            if (stage === "prepare_error" || stage === "before_apply") injectionTimings.postResponseChecksMs += elapsedMs;
          }
        };
        if (!isServerConfigured(state.settings)) {
          state.activeModelRequest = undefined;
          if (!freshPrompt) await removeMemoryTools();
          throw new MemoryInjectionBlockedError("server URL or token is not configured");
        }
        // Cached provider retries also honour the live lock before reusing a packet.
        const repairSources = fullSourceNextPrepare.has(currentChatId);
        // Without a known slot, a fresh request uses prepare itself to check
        // the live lock. Retry-only prompts cannot send a source snapshot.
        const head = !staleLookup && preflight && "head" in preflight ? preflight.head
          : ((staleLookup || !freshPrompt) && needsSourceHead(currentChatId) ? await readSourceHead(currentChatId) : undefined);
        // Keep the retry identity/cause before epoch invalidation clears its state.
        const retryPrepared = state.automaticTurnPacket;
        const retryInjection = state.lastInjection;
        let epochChanged = false;
        if (head) {
          if (head.upgradeLock) {
            state.upgradeBlocked = {chatId:currentChatId,lock:head.upgradeLock};
            state.refreshStatusWidget?.();
            throw new UpgradeBlockedError(head.upgradeLock);
          }
          const epoch=head.memoryEpoch ?? '';
          const prepared=state.automaticTurnPacket?.chatId===currentChatId ? state.automaticTurnPacket : undefined;
          if (prepared && (prepared.response.memoryEpoch ?? '')!==epoch
            || state.cache[currentChatId] && (state.cache[currentChatId]!.memoryEpoch ?? '')!==epoch) {
            epochChanged = true;
            state.automaticTurnPacket=undefined;
            state.lastInjection=undefined;
            delete state.cache[currentChatId];
            void persistCache(state);
          }
        }
        if (state.upgradeBlocked?.chatId === currentChatId) state.upgradeBlocked = undefined;
        const prepared = state.automaticTurnPacket;
        const knownRetryChatId = prepared?.chatId;
        const verifiedRetry = head && !repairSources && prepared?.chatId === currentChatId && prepared.referenceTurnKey === state.mcpTurnKey && prepared.sourceInputs
          && sameMessageSourceInputs(prepared.sourceInputs, hostSnapshot.chat) ? prepared : undefined;
        const retryFailure: ReplayCheck | undefined = retryPrepared && retryPrepared.chatId !== currentChatId ? "other_chat"
          : epochChanged ? "epoch_changed" : !prepared ? "no_prepared" : !head ? "no_source_head" : repairSources ? "source_repair"
          : prepared.referenceTurnKey !== state.mcpTurnKey ? "turn_changed" : !verifiedRetry ? "source_changed" : undefined;
        const blockReplay: (check: ReplayCheck) => never = (check) => {
          addLog(state.logs, "warn", `Blocked replayed memory request (${check})`, supportFailure("before_request", { code: "REPLAY_BLOCKED" }, { kind: check }));
          throw new MemoryInjectionBlockedError(undefined, MEMORY_REPLAY_BLOCKED_MESSAGE);
        };
        if (knownRetryChatId === currentChatId) {
          const projectionStartedAt = performance.now();
          const retrySetup = await resolvedSetupProjection(messages);
          injectionTimings.setupProjectionMs += performance.now() - projectionStartedAt;
          await assertCurrentRequest("retry_setup_projection");
          const captureStartedAt = performance.now();
          captureSetupRequest(state, knownRetryChatId, retrySetup);
          injectionTimings.setupCaptureMs += performance.now() - captureStartedAt;
        }
        const contextRetryFailure = retryFailure ?? preparedContextRetryFailure(state, currentChatId, existing.contexts);
        if (existing.contexts.length > 0 && knownRetryChatId) {
          if (verifiedRetry && isChatMemoryEnabled(state.settings, knownRetryChatId, characterId)
            && !contextRetryFailure) {
            sourceInputs = verifiedRetry.sourceInputs;
            sourceHashes = verifiedRetry.sourceHashes;
            expectedReferenceTurnKey = verifiedRetry.referenceTurnKey;
            await assertCurrentRequest("before_apply");
            assertDeliveryOwner();
            if (state.memoryToolOpportunity?.referenceTurnKey === verifiedRetry.referenceTurnKey) state.memoryToolOpportunity.requestId = generationId;
            return reuseExistingContext(state, client, messages, knownRetryChatId, characterId);
          }
          blockReplay(contextRetryFailure ?? "packet_changed");
        }
        const preparedEmptyRetry = retryPrepared
          && !existing.hasMarker
          && isIntentionalEmptyPrepare(retryPrepared.response);
        if (preparedEmptyRetry) {
          if (retryFailure) blockReplay(retryFailure);
          if (!preparedDeliverySettingsMatch(state, retryPrepared)) blockReplay("settings_changed");
          if (!verifiedRetry || retryInjection?.turnKey !== retryPrepared.turnKey || retryInjection.omitted !== true) blockReplay("empty_unverified");
          sourceInputs = verifiedRetry.sourceInputs;
          sourceHashes = verifiedRetry.sourceHashes;
          expectedReferenceTurnKey = verifiedRetry.referenceTurnKey;
          await assertCurrentRequest("before_apply");
          assertDeliveryOwner();
          if (state.memoryToolOpportunity?.referenceTurnKey === verifiedRetry.referenceTurnKey) state.memoryToolOpportunity.requestId = generationId;
          state.lastPromptValidation = { chatId: currentChatId, status: verifiedRetry.response.openingMemoryOmitted ? "opening_omitted" : "existing_context", at: Date.now() };
          state.activeModelRequest = {
            chatId: currentChatId, characterId, requestId: generationId, turnKey: verifiedRetry.turnKey,
            referenceTurnKey: verifiedRetry.referenceTurnKey, latestMessageId: verifiedRetry.latestMessageId,
            promptSourceMessageIds: verifiedRetry.promptSourceMessageIds, mcpRequestTimeoutMs: verifiedRetry.response.mcpRequestTimeoutMs,
          };
          state.activeModelRequest.plannedTools = currentTurnMemoryToolNames(state, knownRetryChatId);
          addLog(state.logs, "info", "Reused an empty prepared memory packet for the provider retry", "EMPTY_PACKET_REUSED");
          return messages;
        }
        // The idle discovery bundle exists only so Provider Manager can render
        // and toggle RCM. Remove it before a fresh model request; prepare below
        // registers only the functions that have safe, unseen atoms this turn.
        if (!freshPrompt) await removeMemoryTools();
        if (existing.contexts.length > 0) {
          blockReplay(contextRetryFailure ?? "packet_changed");
        }
        // A missing preset slot never authorizes adding a message to the prompt.
        const openingCandidate = !existing.hasMarker && !!risuai.setChatToIndex
          && !state.settings.lineageSettingsFrom[currentChatId] && mayOmitOpeningMemory(hostSnapshot.rawChat, originalPrompt);
        const rejectMissingMarker = async (): Promise<never> => {
          state.lastPromptValidation = { chatId: currentChatId, status: "marker_missing", at: Date.now() };
          state.activeModelRequest = undefined;
          addLog(state.logs, "warn", "Blocked model request because the enabled chat has no [[RCM]] marker", "MEMORY_MARKER_MISSING");
          if (hostSnapshot.rawChat?.id && risuai.setChatToIndex) {
            if (hasUnroutedPocketSlot(originalPrompt)) throw new MissingRcmMarkerError("현재 프리셋에 사용할 장기기억 블록이 없어요. 장기기억 블록이 있는 프리셋을 선택해 주세요.");
            const reason = missingPocketSlotReason(originalPrompt);
            if (!hostSnapshot.rawChat.message?.length) {
              throw new MissingRcmMarkerError(`${reason} 첫 입력을 보낸 뒤 다시 시도하거나 프리셋에서 [[RCM]] 위치를 지정해 주세요.`);
            }
            const moved = await maintainPocketSlot(hostSnapshot.characterIndex, hostSnapshot.chatIndex, currentChatId, () => !controller.signal.aborted && !state.unloaded && state.mainRequest === request && isChatMemoryEnabled(state.settings, currentChatId, characterId), true);
            throw new MissingRcmMarkerError(moved ? `${reason} 채팅에 슬롯을 다시 배치하고 저장을 확인했어요. 현재 입력으로 다시 시도해 주세요.` : reason);
          }
          throw new MissingRcmMarkerError();
        };
        if (!existing.hasMarker && !openingCandidate) await rejectMissingMarker();
        const memoryPreparationStartedAt = Date.now();
        const memoryPreparationStartedAtPerformance = performance.now();
        injectionTimings.preflightMs = memoryPreparationStartedAtPerformance - preflightStartedAt;
        const catchUpPending = state.settings.chatCatchUpPending[currentChatId] === true;
        sourceInputs = verifiedRetry?.sourceInputs ?? readMessageSourceInputs(hostSnapshot.chat);
        let context = await readCurrentContext(state, {
          timings: injectionTimings.contextRead, hostSnapshot, sourceInputs,
          sourceReceipt: receipts.get(currentChatId), metadata,
          snapshotMode: catchUpPending || repairSources ? "full" : "auto",
        });
        assertRequestOwner();
        sourceHashes = context.messageVisibility;
        tailStart = context.snapshotScope === "tail" ? context.snapshot[0]?.ordinal ?? 0 : 0;
        void syncQuizEnabled(state, client).catch(() => undefined);
        if (existing.hasMarker) state.lastPromptValidation = { chatId: context.chatId, status: "marker_present", at: Date.now() };
        const selectedMemoryBudget = resolveChatSetting(state.settings, "memoryBudgets", context.chatId);
        const totalMemoryBudget = selectedMemoryBudget;
        const turnKeyStartedAt = performance.now();
        const turnKey = await sha256(`${context.chatId}\0${context.snapshot.at(-1)?.id ?? ""}\0${context.querySourceHash ?? context.query}\0${state.settings.memoryToolsEnabled}\0${context.memoryOnlyInjection ?? false}\0${context.upcomingOccasions ?? true}\0${JSON.stringify(context.storyNow)}\0${context.pairProgress ?? false}`);
        injectionTimings.turnKeyHashMs = performance.now() - turnKeyStartedAt;
        const referenceTurnKey = crypto.randomUUID();
        expectedReferenceTurnKey = referenceTurnKey;
        assertRequestOwner();
        beginMemoryReferenceTurn(state, referenceTurnKey);
        state.memoryToolExposureKeys = {};
        const autoBudget = totalMemoryBudget;
        let effectiveAutoBudget: number = autoBudget;
        const sourceProtectionTurns = context.sourceProtectionTurns ?? state.settings.sourceProtectionTurns;
        const needsSetupCapture = state.lastResolvedSetup?.chatId !== context.chatId
          || state.lastPrepare?.initialCalibration?.status === "awaiting_setup";
        const injectionTiming = autoBudget > 0 || catchUpPending || needsSetupCapture || repairSources
          ? startTiming(state, { chatId: context.chatId, kind: "automatic_injection", label: "전체 기억 준비", startedAt: memoryPreparationStartedAt })
          : undefined;
        ownedTiming = injectionTiming;
        let injectionTimingOutcome: "succeeded" | "failed" | "reused" = "failed";
        let choice: ReturnType<typeof prepareChoice> | undefined;
        let sentWithoutMemory = false;
        let completeInjectionTiming!: () => void;
        const injectionTimingReady = new Promise<void>(resolve => { completeInjectionTiming = resolve; });
        try {
        const historyCutTokens = !openingCandidate && state.settings.historyCutEnabled ? await historyCutThreshold(state).catch(() => 0) : undefined;
        const historyMessages = historyCutTokens ? await historyCutProjection(messages, context.messageVisibility) : messages;
        const historyWindow = historyCutTokens === undefined || !historyMessages ? undefined : {
          messages: historyMessages,
          anchorId: state.historyCutAnchors?.[context.chatId],
          messageVisibility: context.messageVisibility,
          thresholdTokens: historyCutTokens,
        };
        // Also refresh in-memory sources on zero-budget and cached-packet turns.
        if (knownRetryChatId !== currentChatId) {
          const projectionStartedAt = performance.now();
          const resolvedSetup = await resolvedSetupProjection(messages);
          injectionTimings.setupProjectionMs += performance.now() - projectionStartedAt;
          await assertCurrentRequest("before_prepare");
          const captureStartedAt = performance.now();
          captureSetupRequest(state, context.chatId, resolvedSetup);
          injectionTimings.setupCaptureMs += performance.now() - captureStartedAt;
        } else await assertCurrentRequest("before_prepare");
        let response: TurnPrepareResponse | undefined;
        let lineageSettings: ReturnType<typeof stageLineageSettings> | undefined;
        let packet = "";
        let reused = false;
        let fallback = false;
        let prepareElapsedMs: number | undefined;
        let prepareRequestId: string | undefined;
        let prepareTimeoutMs: number | undefined;
        let prepareClientTimings: PrepareClientTimings | undefined;
        let packetApplyMs: number | undefined;
        let memoryToolRegistrationMs: number | undefined;
        let memoryToolRegistration: NonNullable<RuntimeState["lastInjection"]>["memoryToolRegistration"] = "not_run";
        const syncMemoryTools = async (): Promise<void> => {
          if (!state.syncMemoryToolRegistration) return;
          const startedAt = performance.now();
          try {
            await state.syncMemoryToolRegistration(state.settings.memoryToolsEnabled);
            memoryToolRegistration = "completed";
          } catch {
            memoryToolRegistration = "failed";
          }
          memoryToolRegistrationMs = performance.now() - startedAt;
          injectionTimings.toolRegistrationMs += memoryToolRegistrationMs;
        };
        let prepareOutcome: NonNullable<RuntimeState["lastInjection"]>["prepareOutcome"] = "skipped";
        let prepareError: string | undefined;
        const previousPacket = state.lastInjection?.chatId === context.chatId ? state.lastInjection.injectedTokens : 0;
        const planCut = (budget: number) => historyWindow?.thresholdTokens
          ? planHistoryCut(historyWindow, packetCeiling(budget), previousPacket) : undefined;
        let cutPlan = planCut(autoBudget);
        let promptSourceMessageIds = protectedPromptSourceMessageIds(cutPlan?.messages ?? messages, sourceProtectionTurns);
        if (openingCandidate || autoBudget > 0 || catchUpPending || needsSetupCapture || repairSources) {
          const reusable = !openingCandidate && !verifiedRetry?.response.openingMemoryOmitted && !state.settings.memoryToolsEnabled && !catchUpPending && !needsSetupCapture && !repairSources && verifiedRetry?.turnKey === turnKey
            && verifiedRetry.narrationViewpoint === context.narrationViewpoint
            && verifiedRetry.requestedBudget === autoBudget
            && JSON.stringify(verifiedRetry.historyCutBridges) === JSON.stringify(cutPlan?.bridges)
            && verifiedRetry.promptSourceMessageIds.length === promptSourceMessageIds.length
            && verifiedRetry.promptSourceMessageIds.every((id, index) => id === promptSourceMessageIds[index]);
          if (reusable) {
            reused = true;
            prepareOutcome = "reused";
            prepareElapsedMs = 0;
            response = verifiedRetry.response;
            prepareRequestId = response.retrievalTrace?.requestId;
            packet = response.packet;
          } else {
            const prepareStartedAt = Date.now();
            const setupStartedAt = performance.now();
            prepareClientTimings = {};
            prepareRequestId = crypto.randomUUID();
            prepareTimeoutMs = PREPARE_CHOICE_BLOCK_MS;
            try {
              const buildStartedAt = performance.now();
              const prepareRequest = makePrepareRequest(context, autoBudget, {
                deferExtraction: false,
                promptSourceMessageIds,
                // The picker alone submits setup. Capturing a main request never starts calibration.
                memoryReferenceMode: state.settings.memoryToolsEnabled ? "short" : "none",
                memoryGeneration: referenceTurnKey,
                traceContext: {
                  requestId: prepareRequestId,
                  turnKey,
                  latestMessageId: context.snapshot.at(-1)?.id,
                  attempt: 1,
                },
                memoryBudgetPreset: selectedMemoryBudget,
              });
              if (openingCandidate) prepareRequest.allowOpeningOmission = true;
              if (cutPlan?.roomTurns !== undefined) prepareRequest.historyCutRoomTurns = cutPlan.roomTurns;
              if (cutPlan?.bridges) prepareRequest.historyCutBridges = cutPlan.bridges;
              injectionTimings.prepareRequestBuildMs += performance.now() - buildStartedAt;
              prepareClientTimings.setupMs = performance.now() - setupStartedAt;
              choice = prepareChoice(state, generationId, context.chatId, requestEpoch, controller.signal);
              const requestStartedAt = performance.now();
              try { response = await choice.run(prepareRequest, prepareClientTimings, client); }
              finally { injectionTimings.prepareRequestMs += performance.now() - requestStartedAt; }
              const responseChecksStartedAt = performance.now();
              await assertCurrentRequest("prepare_response");
              if (selectionChanged) await assertCurrentRequest("before_apply");
              choice.check();
              if (state.mcpTurnKey !== referenceTurnKey) throw new MemoryInjectionBlockedError("memory generation changed during prepare");
              injectionTimings.postResponseChecksMs += performance.now() - responseChecksStartedAt;
              prepareElapsedMs = Date.now() - prepareStartedAt;
              prepareOutcome = "fresh";
              state.retrievalTraceEnabled = response.retrievalTrace?.enabled === true;
              if (!response) throw new Error("Memory preparation returned no response");
              const parentId = response.lineage?.status === "inherited" ? response.lineage.parentChatId : undefined;
              if (parentId && state.settings.lineageSettingsFrom[context.chatId] !== parentId) {
                lineageSettings = stageLineageSettings(state, context.chatId, parentId);
                const { settings } = lineageSettings;
                const inheritedBudget = resolveChatSetting(settings, "memoryBudgets", context.chatId);
                context = {
                  ...context,
                  profile: resolveChatSetting(settings, "profiles", context.chatId),
                  includeUserMessages: resolveChatSetting(settings, "includeUserMessages", context.chatId),
                  storyNow: currentStatusClock(state, context.chatId, context.chat),
                  upcomingOccasions: resolveChatSetting(settings, "upcomingOccasions", context.chatId),
                  pairProgress: resolveChatSetting(settings, "pairProgress", context.chatId),
                  memoryOnlyInjection: resolveChatSetting(settings, "memoryOnlyInjection", context.chatId),
                  extractionGroupTurns: Math.min(50, Math.max(1, Math.round(resolveChatSetting(settings, "extractionGroupTurns", context.chatId)))),
                  memoryLanguage: settings.memoryLanguages[context.chatId] ?? response.memoryLanguage,
                  memoryLanguageSource: Object.hasOwn(settings.memoryLanguages, context.chatId) ? "chat" : "default",
                  narrationViewpoint: settings.narrationViewpoint[context.chatId] || undefined,
                };
                const inheritedEnabled = isChatMemoryEnabled(settings, context.chatId, context.characterId);
                const requestChanged = prepareRequest.profile !== context.profile
                  || prepareRequest.includeUserMessages !== context.includeUserMessages
                  || JSON.stringify(prepareRequest.storyNow) !== JSON.stringify(context.storyNow)
                  || prepareRequest.upcomingOccasions !== context.upcomingOccasions
                  || prepareRequest.pairProgress !== context.pairProgress
                  || prepareRequest.memoryOnlyInjection !== context.memoryOnlyInjection
                  || prepareRequest.extractionGroupTurns !== context.extractionGroupTurns
                  || prepareRequest.memoryLanguage !== context.memoryLanguage
                  || prepareRequest.memoryBudgetPreset !== inheritedBudget
                  || prepareRequest.narrationViewpoint !== context.narrationViewpoint;
                if (!inheritedEnabled) {
                  effectiveAutoBudget = 0;
                  response = {
                    ...response,
                    packet: "",
                    stableAnchors: "",
                    selected: [],
                    estimatedTokens: 0,
                    memoryToolsAvailable: false,
                    memoryToolOpportunity: undefined,
                    injectionManifest: undefined,
                    omissionReason: "no_memories",
                  };
                } else if (requestChanged) {
                  effectiveAutoBudget = inheritedBudget;
                  if (cutPlan) {
                    cutPlan = planCut(inheritedBudget);
                    promptSourceMessageIds = protectedPromptSourceMessageIds(cutPlan?.messages ?? messages, sourceProtectionTurns);
                  }
                  prepareRequestId = crypto.randomUUID();
                  const retryStartedAt = Date.now();
                  const retryBuildStartedAt = performance.now();
                  const retryRequest = makePrepareRequest(context, inheritedBudget, {
                    deferExtraction: false,
                    promptSourceMessageIds,
                    memoryReferenceMode: state.settings.memoryToolsEnabled ? "short" : "none",
                    memoryGeneration: referenceTurnKey,
                    traceContext: {
                      requestId: prepareRequestId,
                      turnKey,
                      latestMessageId: context.snapshot.at(-1)?.id,
                      attempt: 2,
                    },
                    memoryBudgetPreset: inheritedBudget,
                  });
                  if (cutPlan?.roomTurns !== undefined) retryRequest.historyCutRoomTurns = cutPlan.roomTurns;
                  if (cutPlan?.bridges) retryRequest.historyCutBridges = cutPlan.bridges;
                  injectionTimings.prepareRequestBuildMs += performance.now() - retryBuildStartedAt;
                  await assertCurrentRequest("before_prepare");
                  const retryRequestStartedAt = performance.now();
                  try { response = await choice.run(retryRequest, prepareClientTimings, client) as TurnPrepareResponse; }
                  finally { injectionTimings.prepareRequestMs += performance.now() - retryRequestStartedAt; }
                  prepareElapsedMs = (prepareElapsedMs ?? 0) + Date.now() - retryStartedAt;
                }
              }
              // Keep the inherited response checkpoint, including after a
              // second prepare with the staged parent settings.
              if (parentId) {
                const inheritedChecksStartedAt = performance.now();
                await assertCurrentRequest("prepared_response");
                if (selectionChanged) await assertCurrentRequest("before_apply");
                choice.check();
                injectionTimings.postResponseChecksMs += performance.now() - inheritedChecksStartedAt;
              }
              choice.dispose();
              packet = renderMemoryReferences(state, response.packet, response.selected, state.settings.memoryToolsEnabled, new Set(response.memoryToolOpportunity?.followCandidates.map((item) => item.memoryId) ?? []));
            } catch (error) {
              if (error instanceof MemoryInjectionBlockedError) throw error;
              await assertCurrentRequest("prepare_error");
              if (error instanceof UpgradeBlockedError) {
                state.upgradeBlocked = {chatId:context.chatId,lock:error.lock};
                throw error;
              }
              prepareElapsedMs = Date.now() - prepareStartedAt;
              if (error instanceof PrepareChoiceError && error.choice === "omit") {
                sentWithoutMemory = true;
                prepareOutcome = "skipped";
                packet = "";
                response = undefined;
                state.lastPrepare = undefined;
                state.automaticTurnPacket = undefined;
                state.memoryToolOpportunity = undefined;
                state.memoryToolAvailability ??= {};
                state.memoryToolAvailability[context.chatId] = false;
                state.memoryToolExposureKeys = {};
                beginMemoryReferenceTurn(state, crypto.randomUUID());
                expectedReferenceTurnKey = state.mcpTurnKey;
                await removeMemoryTools();
              } else {
                const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
                prepareOutcome = name === "AbortError" ? "timeout" : "error";
                prepareError = String(error).replace(/\s+/g, " ").slice(0, 500);
                recordPrepareFailure(state, error, prepareClientTimings, prepareElapsedMs);
                const cached = state.cache[context.chatId];
                const knownInstanceId = state.settings.serverInstances[state.settings.serverUrl.replace(/\/$/, "")];
                packet = clampPacket(!context.memoryOnlyInjection && cached?.serverInstanceId && cached.serverInstanceId === knownInstanceId ? cached.stableAnchors : "", Math.min(1_500, effectiveAutoBudget));
                fallback = true;
                addLog(state.logs, "warn", `turn/prepare ${prepareOutcome} after ${prepareElapsedMs}ms; fallback ~${estimateTokens(packet)} tokens: [오류 원문 제외]`, "PREPARE_FALLBACK");
              }
            }
          }
        }
        if (openingCandidate && !sentWithoutMemory && !fallback) {
          if (!response?.openingMemoryOmitted || response.packet !== "" || response.omissionReason !== "no_memories"
            || response.lineage?.status !== "none" || response.sourceChangeHeld || context.lineageHint
            || response.initialCalibration?.origin !== "new_root" || response.initialCalibration.locked
            || response.initialCalibration.status === "inherited") {
            await assertCurrentRequest("before_apply");
            await rejectMissingMarker();
          }
        }
        if (response && !fallback) {
          state.memoryToolOpportunity = response.memoryToolOpportunity
            ? { chatId: context.chatId, turnKey, referenceTurnKey, requestId: generationId, value: response.memoryToolOpportunity }
            : undefined;
          await syncMemoryTools();
        }
        await assertCurrentRequest("before_apply");
        // Recheck synchronous ownership in this continuation before publishing
        // anything. A newer request can cancel while the host RPC settles.
        assertDeliveryOwner();
        const packetStartedAt = performance.now();
        if (openingCandidate && response?.openingMemoryOmitted) {
          state.lastPromptValidation = { chatId: context.chatId, status: "opening_omitted", at: Date.now() };
        }
        const injected: ReturnType<typeof injectMemory> = openingCandidate
          ? { messages: originalPrompt, packet: "", injectedTokens: 0, removedTokens: 0, omitted: true, omissionReason: "empty_packet" }
          : injectMemory(messages, packet, effectiveAutoBudget, packetCeiling(effectiveAutoBudget));
        packetApplyMs = performance.now() - packetStartedAt;
        injectionTimings.packetApplyMs = packetApplyMs;
        // Keep the chat prefix stable across turns so provider prompt caches keep hitting.
        const historyCut = historyWindow && cutHistory({
          ...historyWindow,
          injectedMessages: injected.messages,
          preview: state.settings.statusWidgetVisible === false ? undefined : { snapshot: context.snapshot, injectedTokens: injected.injectedTokens },
          processedThroughId: response?.assembly?.processedThroughMessageId ?? undefined,
        });
        if (historyCut) {
          injected.messages = historyCut.messages;
          injected.removedTokens = historyCut.removedTokens;
          cut = { anchorChanged: historyCut.moved, removedMessages: historyCut.removedMessages, removedTokens: historyCut.removedTokens };
        }
        const manifest = injected.omitted
          ? emptyInjectionManifest("empty")
          : fallback
            ? emptyInjectionManifest("fallback")
            : response?.injectionManifest
              ? { ...response.injectionManifest, source: reused ? "reused" as const : "fresh" as const }
              : emptyInjectionManifest(reused ? "reused" : "fresh");
        const blockedPrepare = prepareOutcome === "timeout" || prepareOutcome === "error";
        const blockedInjection = !sentWithoutMemory && injected.omitted && !isIntentionalEmptyPrepare(response);
        const blocked = blockedPrepare || blockedInjection;
        if (response && !blocked) {
          if (lineageSettings) {
            state.current = context;
            void lineageSettings.commit();
            void syncQuizEnabled(state, client).catch(() => undefined);
          }
          if (repairSources && !response.sourceChangeHeld) fullSourceNextPrepare.delete(context.chatId);
          const serverUrl = state.settings.serverUrl.replace(/\/$/, "");
          if (catchUpPending || state.settings.serverInstances[serverUrl] !== response.serverInstanceId) {
            delete state.settings.chatCatchUpPending[context.chatId];
            state.settings.serverInstances[serverUrl] = response.serverInstanceId;
            void saveSettings(state.settings).catch(() =>
              addLog(state.logs, "warn", "Prepare settings persistence failed: [오류 원문 제외]",
                catchUpPending ? "CATCH_UP_STATE_SAVE_FAILED" : "SERVER_IDENTITY_SAVE_FAILED"));
          }
          observeMemoryClock(state, context.chatId, response.memoryClock);
          state.lastPrepare = response;
          state.lastPromptSourceMessageIds = promptSourceMessageIds;
          state.memoryToolAvailability ??= {};
          state.memoryToolAvailability[context.chatId] = response.memoryToolsAvailable === true;
          state.activeMemoryLanguages ??= {};
          state.activeMemoryLanguages[context.chatId] = response.memoryLanguage;
          state.automaticTurnPacket = {
            turnKey, chatId: context.chatId, referenceTurnKey, sourceInputs, sourceHashes,
            narrationViewpoint: context.narrationViewpoint,
            memoryOnlyInjection: context.memoryOnlyInjection ?? false,
            storyNow: context.storyNow,
            upcomingOccasions: context.upcomingOccasions ?? true,
            pairProgress: context.pairProgress ?? false,
            requestedBudget: effectiveAutoBudget, promptSourceMessageIds,
            historyCutBridges: cutPlan?.bridges,
            latestMessageId: context.snapshot.at(-1)?.id,
            response: { ...response, packet },
          };
        }
        state.lastInjection = {
          turnKey,
          chatId: context.chatId,
          packet: blocked ? "" : injected.packet,
          requestedBudget: effectiveAutoBudget,
          preparedTokens: packet ? estimateTokens(packet) : 0,
          injectedTokens: blocked ? 0 : injected.injectedTokens,
          removedTokens: injected.removedTokens,
          historyCut: historyCut && { thresholdTokens: historyCutTokens ?? 0, estimatedTokens: historyCut.estimatedTokens, removedMessages: historyCut.removedMessages, moved: historyCut.moved, roomTurns: historyCut.roomTurns },
          reused,
          prepareElapsedMs,
          prepareRequestId,
          prepareTimeoutMs,
          prepareClientTimings,
          injectionTimings: prepareOutcome === "fresh" ? injectionTimings : undefined,
          packetApplyMs,
          memoryToolRegistrationMs,
          memoryToolRegistration,
          prepareOutcome,
          prepareError,
          clientStages: {
            response: prepareClientTimings?.responseStage ?? (prepareClientTimings ? "not_received" : "not_requested"),
            body: prepareClientTimings?.bodyStage ?? "not_read",
            json: prepareClientTimings?.jsonStage ?? "not_parsed",
            schema: prepareClientTimings?.schemaStage ?? "not_parsed",
            packet: blocked || injected.omitted ? "omitted" : "injected",
            registration: memoryToolRegistration,
            diagnostic: "not_queued",
          },
          omitted: blocked || injected.omitted,
          omissionReason: blocked ? (response?.omissionReason ?? injected.omissionReason ?? "empty_packet") : injected.omissionReason,
          blocked,
          blockReason: blockedPrepare ? `turn/prepare ${prepareOutcome}` : blockedInjection ? (injected.omissionReason ?? response?.omissionReason ?? "memory omitted") : undefined,
          guidanceInjected: !blocked && injected.packet.includes("<guidance>"),
          evidenceInjected: !blocked && hasMemoryEvidence(injected.packet),
          manifest: blocked ? emptyInjectionManifest("empty") : manifest,
          stateSnapshots: blocked || injected.omitted ? [] : response?.stateSnapshots,
          at: Date.now(),
        };
        injectionTimingOutcome = blocked ? "failed" : reused ? "reused" : "succeeded";
        if (!blocked && historyCut?.moved && historyCut.anchorId) {
          state.historyCutAnchors = { ...state.historyCutAnchors, [context.chatId]: historyCut.anchorId };
          void persistHistoryCutAnchors(state);
        }
        if (!blocked && !sentWithoutMemory) {
          state.cache[context.chatId] = {
            ...(state.cache[context.chatId] ?? { stableAnchors: response?.stableAnchors ?? "", lastPacket: packet, lastRevision: response?.chatRevision ?? 0, lastPreparedAt: Date.now() }),
            ...(response ? { serverInstanceId: response.serverInstanceId, memoryEpoch: response.memoryEpoch,
              stableAnchors: response.stableAnchors, lastRevision: response.chatRevision, lastPreparedAt: Date.now() } : {}),
            lastPacket: injected.packet,
            lastInjectionManifest: manifest,
            lastInjectionScenes: summarizeInjectedScenes(response?.selected),
            lastInjectionStateSnapshots: state.lastInjection.stateSnapshots,
            lastInjectedTokens: injected.injectedTokens,
            lastInjectionAt: state.lastInjection!.at,
          };
          void persistCache(state);
        }
        traceAutomaticInjection(state, client, context.snapshot.at(-1)?.id, state.lastInjection.injectionTimings ? injectionTimingReady : undefined);
        if (blockedPrepare) {
          // Stable anchors remain in the trace/cache, but cannot prove that
          // this turn's relevant memory was prepared. Never spend the paid
          // call with that knowingly incomplete fallback.
          state.activeModelRequest = undefined;
          if (state.automaticTurnPacket?.chatId === context.chatId) state.automaticTurnPacket = undefined;
          throw new MemoryInjectionBlockedError(`turn/prepare ${prepareOutcome}`);
        }
        if (blockedInjection) {
          recordPrepareFailure(state, new Error("Memory injection failed"), prepareClientTimings, prepareElapsedMs, true);
          state.activeModelRequest = undefined;
          if (state.automaticTurnPacket?.chatId === context.chatId) state.automaticTurnPacket = undefined;
          throw new MemoryInjectionBlockedError(injected.omissionReason ?? response?.omissionReason ?? "memory omitted");
        }
        if (historyCut?.forecast) state.historyCutHint = {
          chatId: context.chatId, requestId: generationId, beforeId: context.snapshot.at(-1)?.id, forecast: historyCut.forecast,
        };
        state.activeModelRequest = {
          chatId: context.chatId, characterId: context.characterId, requestId: generationId, turnKey, referenceTurnKey,
          latestMessageId: context.snapshot.at(-1)?.id, promptSourceMessageIds, mcpRequestTimeoutMs: response?.mcpRequestTimeoutMs,
          startedAt: Date.now(), packet: injected.packet,
        };
        state.activeModelRequest.plannedTools = sentWithoutMemory ? [] : currentTurnMemoryToolNames(state, context.chatId);
        observeSetupAttention(state, context.chatId, response?.initialCalibration?.status, response?.lineage);
        addLog(
          state.logs,
          "info",
          injected.omitted
            ? `Memory omitted: ${injected.omissionReason ?? response?.omissionReason ?? "injection_budget"}`
            : `${reused ? "Reused" : "Injected"} ~${injected.injectedTokens} memory tokens; removed ~${injected.removedTokens} old chat tokens${prepareElapsedMs === undefined ? "" : `; prepare ${prepareOutcome} ${prepareElapsedMs}ms`}`, injected.omitted ? "MEMORY_OMITTED" : "MEMORY_INJECTED",
        );
        scheduleWorker(state, client);
        return injected.messages;
        } finally {
          choice?.dispose();
          injectionTimings.totalMs = performance.now() - memoryPreparationStartedAtPerformance;
          if (injectionTiming?.outcome === "running") finishTiming(state, injectionTiming, injectionTimingOutcome);
          injectionTimings.floatingElapsedMs = injectionTiming?.elapsedMs;
          const scopes = injectionTimings.chatScopeChecks;
          scopes.count = scopes.calls.length;
          for (const call of scopes.calls) {
            scopes.totalMs += call.totalMs;
            scopes.hashingMs += call.hashingMs;
            scopes.fullHostChatReads += call.fullHostChatReads;
          }
          // Finalize numbers before diagnostic JSON serialization. The receipt,
          // preparation/check/application order and widget boundary stay intact.
          completeInjectionTiming();
        }
      } catch (error) {
        endMainGeneration(state, generationId);
        if (state.mainRequest === request && !state.unloaded) {
          state.activeModelRequest = undefined;
          state.automaticTurnPacket = undefined;
          state.memoryToolOpportunity = undefined;
          await removeMemoryTools();
        }
        if (error instanceof UpgradeBlockedError) {
          state.refreshStatusWidget?.();
          throw new MemoryInjectionBlockedError('CHAT_UPGRADING');
        }
        if (error instanceof MissingRcmMarkerError || error instanceof MemoryInjectionBlockedError) throw error;
        if (state.modelRequestEpoch === requestEpoch) state.activeModelRequest = undefined;
        addLog(state.logs, "error", `beforeRequest blocked: [오류 원문 제외]`, supportFailure("before_request", error));
        recordPrepareFailure(state, error);
        throw new MemoryInjectionBlockedError(String(error).replace(/\s+/g, " ").slice(0, 240));
      }
      };
      try {
        const prompt = await Promise.race([execute(), cancelled]);
        if (state.mainRequest === request && !request.signal.aborted) {
          btw?.record(generationId, request.signal);
          // Only execute() can populate this after the reset above. Record actual
          // outgoing cuts, never the larger provisional cut from prepare.
          const active = state.activeModelRequest as RuntimeState["activeModelRequest"];
          if (active?.requestId === generationId) recordReplyTiming(state, {
            requestId: generationId, sequence: requestEpoch, beforeRequestAt, requestReadyAt: Date.now(),
            hasOutputListener: hasCommittedOutputListener, plannedToolCount: active.plannedTools?.length ?? 0,
            cutPredicted: predictedChat === active.chatId, cut,
          });
        }
        return prompt;
      }
      catch (error) { endMainGeneration(state, generationId); throw error; }
      finally { request.preparing = false; }
    }),
    risuai.addRisuReplacer("afterRequest", async (content, type) => {
      if (state.unloaded) return content;
      // The host's afterRequest has no originating request ID. The committed
      // chat output listener identifies RP replies while a BTW request is open.
      if (type === "model" && btw?.hasModelRequest()) return content;
      if (type === "model" && !state.mainRequest?.preparing) {
        const timing = replyTiming(state, state.activeModelRequest?.requestId);
        if (timing) timing.afterRequestAt ??= Date.now();
        // Provider Manager marks a standard unregister as missing. Restore the
        // full discovery definition only after the request has finished; the
        // next beforeRequest will narrow it again before model tool selection.
        void state.restoreMemoryToolDiscoveryRegistration?.().catch(() => undefined);
      }
      // This hook has no originating request ID. Never close whichever window
      // happens to be current; reconcile a captured, keyed host observation.
      if (type === "model" && state.mainGeneration && !state.mainRequest?.preparing) void observeCurrentHostGeneration(state);
      if (type === "model" && typeof content === "string" && content.trim().length > 0) {
        const activeRequest = state.activeModelRequest;
        const requestEndedAt = Date.now();
        if (!state.mainGeneration) {
          state.activeModelRequest = undefined;
          if (activeRequest) void traceObservedProviderRequest(state, client, activeRequest, requestEndedAt);
          // A completed generation closes the retry lifecycle. A user reroll of
          // the same source turn is a fresh request and must receive the normal
          // memory budget instead of inheriting attempt 2/3 from the prior answer.
          state.retryCounts = {};
          state.automaticTurnPacket = undefined;
        }
        if (!activeRequest) return content;
        if (state.postResponseTimer) clearTimeout(state.postResponseTimer);
        state.pendingOutputSyncChatId = activeRequest.chatId;
        const requestId = state.pendingOutputSyncRequestId = activeRequest.requestId ?? state.mainGeneration?.id;
        if (!hasCommittedOutputListener) {
          // Older hosts without the committed-output listener still get a
          // bounded best-effort fallback.
          state.postResponseTimer = window.setTimeout(() => {
            if (state.pendingOutputSyncChatId !== activeRequest.chatId || state.pendingOutputSyncRequestId !== requestId
              || (state.mainGeneration && state.mainGeneration.id !== requestId)) return;
            state.pendingOutputSyncChatId = undefined;
            state.pendingOutputSyncRequestId = undefined;
            state.postResponseTimer = undefined;
            void syncCommittedOutput(state, client, activeRequest.chatId, requestId);
          }, 1_500);
        }
      }
      return content;
    }),
    ...(hasCommittedOutputListener ? [
      risuai.addRisuChatListener!("output", ({ char, chat, messageIndex, characterIndex, chatIndex }) => {
        if (state.unloaded) return;
        const chatId = String(chat?.id ?? "");
        const characterId = String(char?.chaId ?? char?.id ?? characterIndex);
        // An output may arrive after the idle timer released the worker.
        // Observations never authorize sync or change the existing host checks.
        const observedId = state.pendingOutputSyncChatId === chatId ? state.pendingOutputSyncRequestId
          : state.activeModelRequest?.chatId === chatId ? state.activeModelRequest.requestId : undefined;
        const timing = replyTiming(state, observedId);
        const listenerAt = Date.now();
        if (timing) timing.outputListenerAt ??= listenerAt;
        let maintenance: Promise<void> | undefined;
        const firstOutput = messageIndex >= 0 && chat.message?.[messageIndex]?.role === "char"
          && chat.message.every((row: any, index: number) => index === messageIndex || row.isComment || row.role === "user");
        if (chatId && chat.message?.[messageIndex] && (firstOutput || pocketSlotEnabled(chat)) && !hasRecentPocketSlot(chat)
          && isChatMemoryEnabled(state.settings, chatId, characterId)) {
          if (timing) timing.slotStartedAt = Date.now();
          const finishSlot = (result: ReplyTiming["slotResult"]) => {
            if (timing) { timing.slotEndedAt = Date.now(); timing.slotResult = result; }
          };
          maintenance = maintainPocketSlot(characterIndex, chatIndex, chatId, () => !state.unloaded && !state.mainRequest?.preparing && isChatMemoryEnabled(state.settings, chatId, characterId), firstOutput)
            .then(moved => finishSlot(moved ? "moved" : "unchanged"), () => {
              finishSlot("failed");
              addLog(state.logs, "warn", "PocketRisu memory slot maintenance failed");
            });
        }
        if (!chatId || (state.pendingOutputSyncChatId !== chatId && state.mainGeneration?.chatId !== chatId)) return maintenance;
        const generation = state.mainGeneration;
        if (generation && state.mainRequest?.id === generation.id && state.mainRequest.preparing) return maintenance;
        const requestId = generation?.id ?? state.pendingOutputSyncRequestId;
        const output = chat.message?.[messageIndex];
        if (generation && (!generation.sources || !output)) return maintenance;
        const outputId = output?.chatId ?? output?.id;
        const outputGeneration = output?.generationInfo?.generationId;
        const source = generation?.sources?.get(String(outputId));
        // Capture event identity/hash before reading the live host. It must differ
        // from the new request's start snapshot, even if the old message is still last.
        const eventHash = source && source.generationId === outputGeneration
          ? sha256(`${messageRole(output)}\0${String(output?.data ?? output?.content ?? "")}`) : undefined;
        void (async () => {
          if (generation) {
            if (source && source.generationId === outputGeneration && (!source.hash || source.hash === await eventHash)) return;
            if (state.mainGeneration?.id !== requestId) return;
            const host = await observeCurrentHostGeneration(state);
            if ((state.mainGeneration && state.mainGeneration.id !== requestId) || !host || host.chatId !== chatId) return;
            const currentOutput = host.chat.message?.at(-1);
            // A late commit from an older reroll must match the CURRENT host output,
            // not just its chat. Use host message/generation IDs, never prose.
            if (!output || !currentOutput) return;
            const currentId = currentOutput.chatId ?? currentOutput.id;
            const currentGeneration = currentOutput.generationInfo?.generationId;
            if ((!outputId && !outputGeneration) || outputId !== currentId || outputGeneration !== currentGeneration) return;
          }
          // Streaming hosts may emit only committed-output, without afterRequest.
          if (timing && timing.requestId === requestId) {
            timing.outputListenerAt = listenerAt;
            timing.outputConfirmedAt = Date.now();
          }
          const activeRequest = state.activeModelRequest;
          if (activeRequest?.chatId === chatId && (!activeRequest.requestId || activeRequest.requestId === requestId)) {
            btw?.commit(requestId, chatId, output, activeRequest.packet);
            state.activeModelRequest = undefined;
            void traceObservedProviderRequest(state, client, activeRequest, Date.now());
            state.retryCounts = {};
            state.automaticTurnPacket = undefined;
          }
          endMainGeneration(state, requestId);
          state.pendingOutputSyncChatId = undefined;
          state.pendingOutputSyncRequestId = undefined;
          if (state.postResponseTimer) {
            window.clearTimeout(state.postResponseTimer);
            state.postResponseTimer = undefined;
          }
          // Chat listeners are awaited by Risu in sequence. Keep server work in
          // the background so RCM never delays rendering or later output hooks.
          void syncCommittedOutput(state, client, chatId, requestId);
        })().catch(() => addLog(state.logs, "warn", "Committed-output observation could not be confirmed", "OUTPUT_OBSERVATION_FAILED"));
        return maintenance;
      }),
    ] : []),
  ]);
}
