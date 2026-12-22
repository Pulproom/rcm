import { validateCanonicalTranslation } from '@rcm/shared';
import { consumeIncidentFeed, incidentCursorQuery, type IncidentFeed } from './toasts.js';
import { noteHeartbeatResult } from './connection.js';
import { normalizeAuxiliaryResponse, type AuxiliaryShapeDiagnostic } from "@rcm/shared";
import { expandEventWritingFormat, extractionDraftSchema } from "@rcm/shared";
import { recoverStateResponse, stateWritingContext, normalizeStateEnvelope, sanitizeStateResponseForStaging, type StateRecoveryReport } from "@rcm/shared";
import { validateRelationshipProjection, validateExactItemSet, validateReconciliationResult, validateAuxiliarySourceIds, normalizeAndValidateSetupEvidence, applyExtractionAuditPatchToDraft, validateQuizResult } from "@rcm/shared";
import { SETTINGS_FAILURE_GUIDANCE, settingsFailureCode, settingsFailureMessage } from "@rcm/shared";
import { isStructuredOutputTruncated, modelOutputTruncatedError } from "@rcm/shared";
import { optionalSourceSelectorsOnly, isModelContentRejection } from "@rcm/shared";
import { parseExtractionAuditResponse } from "@rcm/shared";
import { sha256 } from './sha256.js';
import { operationLabel, providerFailureMetadata, auxiliaryUsageMetadata, sanitizeDiagnosticText, assertProviderOutputAllowed } from "@rcm/shared";
import { auxiliaryInputBudgetMessage, auxiliaryRepairTooLargeError, withAuxiliaryStoryFraming } from "@rcm/shared";
import { replyTiming, supportFailure } from "./support-diagnostics.js";
import { isPermanentProviderError, isProviderAuthenticationError, isProviderContextLimitError, projectRisuAuxiliaryCallDiagnostic, RISU_AUXILIARY_AUTH_FAILURE_MESSAGE, type RisuAuxiliaryCallDiagnostic } from "@rcm/shared";
import { consumeAuxiliaryRepair } from "@rcm/shared";
import { parseReconciliationResult, mergeStateExtraction, type SourceUnit } from "@rcm/shared";
import { prepareAuxiliaryText, rescueDialogueEvidence, auditSourceUnitsForJob, resolveAuditSourceReferences, resolveDirectDialogueEvidence, resolveModelSourceReferences, inspectSourceReferences, sourceRepairMessages, applySourceRepairs, planExtractionFieldRepair, applyExtractionFieldRepair, planSourceAccessRepair, applySourceAccessRepair, type SourceAccessRepairPlan, type ExtractionDraftResult } from "@rcm/shared";
import { mergeInitialCalibrationResults, measureAuxiliaryPrompt, mergeExtractionPages, memoryAdditionStopsAfterEvents, validateMemoryAdditionRequestOutcome } from "@rcm/shared";
import { validateGroupingResult, validateSourceRecoveryPatch } from "@rcm/shared";
import { EpisodeCapsuleResultSchema, EpisodeDraftResultSchema, buildAuxiliaryRepairMessages, buildExtractionAuditMessages, extractionAuditDraftForJob, ExtractionAuditPatchSchema, InitialCalibrationResultSchema, LedgerConsistencyResultSchema, ReconciliationResultSchema, RelationshipProjectionResultSchema, StorySpineConsolidationResultSchema, isUnchangedStructuredRepair, validateStructuredRepairOrRegenerate, estimateTokens, groupEpisodeDrafts, normalizeEpisodeCapsuleInput, normalizeEpisodeDraftInput, normalizeExtractionDraftInput, normalizeStructuredModelOptionals, parseStructuredModelJson, structuredValidationDiagnostic, validateStorySpineConsolidation, type EpisodeDraftResult, type ExtractionAuditSubmission, type LeasedJob, type OperationLlmCallStats, type ReconciliationSubmission } from "@rcm/shared";
import type { ServerClient, HeartbeatObservation, HeartbeatWait } from "./api-client.js";
import { addLog, saveSettings } from "./settings.js";
import type { RuntimeState } from "./types.js";
import { showWorkerPauseNotice, updateWorkerMenuButton } from "./attention.js";
import { noteServerConnectionFailure, isServerApiIncompatible, isServerConfigured } from "./connection.js";
import { finishTiming, startTiming } from "./timing.js";
import { isChatUpgrading } from "./activity-state.js";

function ignoreProgressFailure(error: unknown): void {
  if (isChatUpgrading(error)) throw error;
}

const attentionReconciliationFlights = new WeakMap<RuntimeState, Promise<boolean>>();

async function pauseWithAttention(state: RuntimeState, message: string): Promise<void> {
  state.settings.workerPaused = true;
  state.settings.workerAttention = { at: Date.now(), message };
  try { await saveSettings(state.settings); } catch (saveError) { addLog(state.logs, "warn", `Could not persist automatic pause: [오류 원문 제외]`, "AUTO_PAUSE_SAVE_FAILED"); }
  await showWorkerPauseNotice(state);
}

export async function reconcileAutomaticServerPause(
  state: RuntimeState,
  client: Pick<ServerClient, "resumeServerWorker">,
  observation: { failedJobs?: number; worker?: RuntimeState["serverWorker"]; available: boolean },
  dependencies: { persist?: typeof saveSettings; updateMenu?: typeof updateWorkerMenuButton } = {},
): Promise<boolean> {
  if (state.settings.extractionEngine !== "server" || !state.settings.workerAttention || !observation.available) return false;
  const worker = observation.worker;
  if (!worker || worker.chatHeld || Number(observation.failedJobs ?? 0) > 0 || worker.state === "faulted" || worker.state === "risu") return false;
  const existing = attentionReconciliationFlights.get(state);
  if (existing) return existing;
  const flight = (async () => {
    try {
      state.serverWorker = worker.state === "paused"
        ? await client.resumeServerWorker(state.workerId)
        : worker;
      state.settings.workerPaused = false;
      delete state.settings.workerAttention;
      await (dependencies.persist ?? saveSettings)(state.settings);
      await (dependencies.updateMenu ?? updateWorkerMenuButton)(state);
      state.publishActivity?.();
      return true;
    } catch (error) {
      addLog(state.logs, "warn", `Could not reconcile recovered server worker state: [오류 원문 제외]`, "WORKER_RECOVERY_FAILED");
      return false;
    } finally {
      attentionReconciliationFlights.delete(state);
    }
  })();
  attentionReconciliationFlights.set(state, flight);
  return flight;
}

export class AuxiliaryStreamError extends Error {
  readonly code = "AUXILIARY_STREAM_UNREADABLE";
  constructor(cause?: unknown, message = "Auxiliary model stream could not be read") { super(message, { cause }); this.name = "AuxiliaryStreamError"; }
}

export const RISU_AUXILIARY_TIMEOUT_MS = 300_000;

export class AuxiliaryModelTimeoutError extends Error {
  readonly code = "AUXILIARY_MODEL_TIMEOUT";
  constructor(timeoutMs: number) {
    super(`AUXILIARY_MODEL_TIMEOUT: ${settingsFailureMessage({ code: "TIMEOUT" })}`);
    this.name = "AuxiliaryModelTimeoutError";
  }
}

async function readModelStream(stream: any, signal?: AbortSignal): Promise<string> {
  const decoder = new TextDecoder();
  let text = "";
  const append = (chunk: unknown) => {
    if (typeof chunk === "string") text += decoder.decode() + chunk;
    else if (chunk instanceof Uint8Array || chunk instanceof ArrayBuffer) text += decoder.decode(chunk, { stream: true });
    // Risu/PocketRisu StreamResponseChunk is an alternative-index map of
    // cumulative text, not a delta. Keep the primary alternative's latest value.
    else if (chunk && typeof chunk === "object" && Object.keys(chunk).every(key => /^\d+$/.test(key))) {
      const values = Object.values(chunk);
      if (!values.every(value => typeof value === "string")) throw new AuxiliaryStreamError();
      if (values.length) text = String((chunk as Record<string, string>)["0"] ?? values[0]);
    } else throw new AuxiliaryStreamError();
  };
  let reader: any, iterator: any, abort: (() => void) | undefined;
  const cancel = (reason: unknown) => {
    try { void Promise.resolve(reader ? reader.cancel(reason) : iterator?.return?.()).catch(() => undefined); } catch { /* Host cleanup cannot hold the deadline open. */ }
  };
  try {
    if (typeof stream?.getReader === "function") reader = stream.getReader();
    else if (typeof stream?.[Symbol.asyncIterator] === "function") iterator = stream[Symbol.asyncIterator]();
    else throw new AuxiliaryStreamError();
    const interrupted = new Promise<never>((_, reject) => {
      abort = () => { cancel(signal?.reason); reject(signal?.reason); };
      if (signal?.aborted) abort(); else signal?.addEventListener("abort", abort, { once: true });
    });
    const consume = async () => {
      for (;;) {
        if (signal?.aborted) throw signal.reason;
        const chunk = await (reader ? reader.read() : iterator.next());
        if (signal?.aborted) throw signal.reason;
        if (chunk.done) break;
        append(chunk.value);
      }
      return text + decoder.decode();
    };
    return await Promise.race([consume(), interrupted]);
  } catch (error) {
    if (signal?.aborted) throw signal.reason;
    cancel(error);
    throw error instanceof AuxiliaryStreamError ? error : new AuxiliaryStreamError(error);
  } finally {
    if (abort) signal?.removeEventListener("abort", abort);
    try { reader?.releaseLock(); } catch { /* A broken host reader may ignore cancellation. */ }
  }
}

function risuAuxiliaryError(error: unknown): Error & { code?: string; status?: number; risuCall?: RisuAuxiliaryCallDiagnostic } {
  if (error instanceof AuxiliaryModelTimeoutError || error instanceof AuxiliaryStreamError) return error;
  const status = (error as { status?: unknown } | null)?.status;
  const auth = isProviderAuthenticationError(error);
  const code = auth ? "AUXILIARY_AUTH_FAILED" : settingsFailureCode(error) ?? (isPermanentProviderError(error) ? "AUXILIARY_PROVIDER_REJECTED" : "MODEL_CONNECTION_FAILED");
  const message = settingsFailureMessage({ code });
  const httpStatus = typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599 ? status : undefined;
  return Object.assign(new Error(`${code}: ${message}${httpStatus ? ` · HTTP ${httpStatus}` : ""}`), {
    ...providerFailureMetadata(error),code, ...(httpStatus ? { status: httpStatus } : {}),
  });
}

async function auxiliaryCallDiagnostic(state: RuntimeState, options: Parameters<typeof risuai.runLLMModel>[0], job: RuntimeState["currentJob"], resolution: any): Promise<RisuAuxiliaryCallDiagnostic | undefined> {
  const identity = state.hostChatIdentity;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const activeChatId = await Promise.race([
    (async () => {
      // Read only selection indices. Never fetch a chat, character, database or key for diagnostics.
      const character = await risuai.getCurrentCharacterIndex();
      const chat = await risuai.getCurrentChatIndex();
      const confirmedCharacter = await risuai.getCurrentCharacterIndex();
      return identity && character === confirmedCharacter && character === identity.characterIndex && chat === identity.chatIndex ? identity.chatId : undefined;
    })().catch(() => undefined),
    new Promise<undefined>(resolve => { timer = setTimeout(resolve, 500); }),
  ]).finally(() => clearTimeout(timer));
  return projectRisuAuxiliaryCallDiagnostic({ jobId: job?.id, jobChatId: job?.chatId, activeChatId, activeChatIdAvailable: Boolean(activeChatId),
    mode: options.mode, staticModel: options.staticModel,
    hostResolutionAvailable: true, model: resolution?.model, provider: resolution?.provider, authPresent: resolution?.authPresent });
}

function risuResponseMetadata(response: any) {
  const reason = String(response?.finish_reason ?? response?.finishReason ?? response?.choices?.[0]?.finish_reason ?? response?.promptFeedback?.blockReason ?? response?.candidates?.[0]?.finishReason ?? "").toUpperCase();
  return {
    provider: typeof response?.provider === "string" ? sanitizeDiagnosticText(response.provider, [], 160) : "host_unknown",
    model: typeof response?.model === "string" ? sanitizeDiagnosticText(response.model, [], 160) : "host_unknown",
    finishReason: /^[A-Z0-9_]{1,80}$/.test(reason) ? reason : "unknown",
    usage: auxiliaryUsageMetadata(response?.usage ?? response?.usageMetadata),
  };
}

// Plain-text replies for the mailbox and recall can include host reasoning tags.
export function visibleModelText(raw: string): string {
  const tags = /<(\/?)(thoughts?|think(?:ing)?)(?:\s[^<>]*)?\/?>/gi;
  const stack: string[] = [];
  const visible: string[] = [];
  let start = 0;
  for (const tag of raw.matchAll(tags)) {
    const name = tag[2]!.toLowerCase();
    if (!stack.length) visible.push(raw.slice(start, tag.index));
    if (tag[1]) {
      if (stack.at(-1) === name) stack.pop();
    } else if (!tag[0].endsWith("/>")) {
      stack.push(name);
    }
    start = tag.index + tag[0].length;
  }
  // A truncated model response may end inside a thought.
  if (!stack.length) visible.push(raw.slice(start));
  return visible.join("").trim();
}

export async function responseText(response: any, signal?: AbortSignal): Promise<string> {
  if (typeof response === "string") return response;
  if (response?.type === "fail") throw risuAuxiliaryError(Object.assign(new Error(`Auxiliary model failed: ${failureText(response.result)}`), {
    ...providerFailureMetadata(response), status: response.status ?? response.httpStatus, code: response.code ?? response.error?.code,
  }));
  if (response?.type === "streaming") return readModelStream(response.result, signal);
  if (typeof response?.result === "string") return response.result;
  if (typeof response?.content === "string") return response.content;
  if (typeof response?.text === "string") return response.text;
  // Risu multi-choice generation returns [role, text] pairs; the first reply is the answer.
  if (response?.type === "multiline" && Array.isArray(response.result)) {
    const first = response.result.find((entry: unknown) => Array.isArray(entry) && typeof entry[1] === "string");
    if (first) return first[1];
  }
  if (Array.isArray(response)) return (await Promise.all(response.map(value => responseText(value, signal)))).join("");
  if (response === undefined || response === null) return "";
  throw new AuxiliaryStreamError(undefined, `Risu returned an unreadable model response (type=${String(response?.type ?? typeof response).slice(0, 40)})`);
}

function failureText(result: unknown): string {
  if (typeof result === "string") return result;
  if (result && typeof result === "object" && "message" in result && typeof result.message === "string") return result.message;
  return "unknown provider error";
}

export function parseJson(text: string): unknown {
  return parseStructuredModelJson(text).value;
}

type WorkerJsonPurpose = import("@rcm/shared").AuxiliaryPurpose;

async function generateQuiz(state: RuntimeState, job: LeasedJob): Promise<unknown> {
  const messages = [{ role: "system", content: job.systemPrompt ?? "" }, { role: "user", content: job.userPrompt ?? "" }];
  const validate = (output: string, purpose: WorkerJsonPurpose) => validateQuizResult(parseWorkerJson(state, output, purpose), new Set(Object.keys(job.quiz?.refs ?? {})));
  const first = await runModel(state, messages, "quiz");
  try { return validate(first, "quiz"); }
  catch (error) {
    const repaired = await runModel(state, buildAuxiliaryRepairMessages({ originalMessages: messages, invalidOutput: first, validationError: error, request: { kind: "quiz" } }), "quiz_repair");
    return validateStructuredRepairOrRegenerate({ original: first, repaired, purpose: "quiz", regenerate: () => runModel(state, messages, "quiz"),
      validate: (output, phase) => validate(output, phase === "repair" ? "quiz_repair" : "quiz") });
  }
}

async function translateCanonical(state: RuntimeState, job: LeasedJob): Promise<unknown> {
  const messages = [{ role: 'system', content: job.systemPrompt! }, { role: 'user', content: job.userPrompt! }];
  const validate = (output: string, purpose: WorkerJsonPurpose) => validateCanonicalTranslation(parseWorkerJson(state, output, purpose), job.canonicalTranslation!.items);
  const first = await runModel(state, messages, 'canonical_translation');
  try { return validate(first, 'canonical_translation'); }
  catch (error) {
    const repaired = await runModel(state, buildAuxiliaryRepairMessages({ originalMessages: messages, invalidOutput: first,
      validationError: error, request: { kind: 'canonical_translation' } }), 'canonical_translation_repair');
    return validate(repaired, 'canonical_translation_repair');
  }
}

async function groupMemories(state: RuntimeState, job: LeasedJob): Promise<unknown> {
  const stage = job.memoryGrouping!;
  const messages = [{ role: 'system', content: stage.systemPrompt }, { role: 'user', content: stage.userPrompt }];
  const first = await runModel(state, messages, 'memory_group');
  try { return validateGroupingResult(parseWorkerJson(state, first, 'memory_group'), stage); }
  catch (error) {
    const repaired = await runModel(state, buildAuxiliaryRepairMessages({
      originalMessages: messages, invalidOutput: first, validationError: error, request: { kind: "memory_group" },
    }), 'memory_group_repair');
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "memory_group",
      regenerate: () => runModel(state, messages, "memory_group"),
      validate: (output, phase) => {
        return validateGroupingResult(parseWorkerJson(state, output, phase === "repair" ? "memory_group_repair" : "memory_group"), stage);
      },
    });
  }
}
const validatedPartRecorders = new WeakMap<RuntimeState, (purpose: "initial_calibration" | "ledger_consistency" | "reconciliation", part: { systemPrompt: string; userPrompt: string; stateRecovery?: StateRecoveryReport }, result: unknown) => Promise<unknown>>();
const modelPromptRelaxation = new WeakMap<RuntimeState, boolean>();
const modelJobBudgets = new WeakMap<RuntimeState, NonNullable<LeasedJob["auxiliaryBudget"]>>();
const modelShapeContexts = new WeakMap<RuntimeState,{contract:string;diagnostics:AuxiliaryShapeDiagnostic[]}>();
const modelDraftRecorders = new WeakMap<RuntimeState, (output: string, storyValidationReason?: string) => Promise<unknown>>();
const modelCallRecorders = new WeakMap<RuntimeState, (purpose: WorkerJsonPurpose, outcome: "checking" | "started" | "succeeded" | "failed", error?: unknown, usage?: Record<string, number>, repairReason?: string,at?:number) => Promise<void>>();
const modelCallIdentities = new WeakMap<RuntimeState, { model?: string; provider?: string }>();

function parseWorkerJson(state: RuntimeState, text: string, purpose: WorkerJsonPurpose, normalStop = false, onFix?: (fixes: string[]) => void): unknown {
  const parsed = parseStructuredModelJson(text, { normalStop });
  onFix?.(parsed.repairs);
  if (parsed.repaired) addLog(state.logs, "warn", `Local JSON syntax repair applied (${purpose}: ${parsed.repairs.join(", ")})${parsed.keyQuoteInsertions === undefined ? "" : ` keyQuoteInsertions=${parsed.keyQuoteInsertions}`}.`, "MODEL_JSON_REPAIRED");
  // State responses are normalized with their writing contract before expansion.
  if(purpose.startsWith("reconciliation")||purpose.startsWith("state_response"))return normalizeStructuredModelOptionals(parsed.value);
  const context=modelShapeContexts.get(state);
  const shaped=normalizeAuxiliaryResponse(parsed.value,{contract:context?.contract ?? "legacy",purpose});
  context?.diagnostics.push(...shaped.diagnostics);
  return normalizeStructuredModelOptionals(shaped.value);
}

export function risuModelSlot(slot: import("./types.js").AuxiliaryMode | "translate", model: string) {
  return { mode: slot === "main" || slot === "static" ? "model" : slot, staticModel: slot === "static" ? model : undefined, allowPlugins: true };
}

const INTERNAL_CALL_ATTRIBUTE = "rcm:model-call:";

export function isInternalModelRequest(state: RuntimeState, messages: OpenAIChat[]): boolean {
  return messages.some(message => message.attr?.some(attribute => attribute.startsWith(INTERNAL_CALL_ATTRIBUTE)
    && state.internalModelCalls?.has(attribute.slice(INTERNAL_CALL_ATTRIBUTE.length))));
}

export async function runRisuModel(state: RuntimeState, options: Parameters<typeof risuai.runLLMModel>[0], job?: RuntimeState["currentJob"], callTimeoutMs?: number, onDispatch?:(at:number)=>void): Promise<any> {
  if (state.unloaded) throw new Error("PLUGIN_UNLOADED");
  const id = crypto.randomUUID();
  const calls = state.internalModelCalls ??= new Set();
  calls.add(id);
  const controller = new AbortController();
  let resolution: unknown;
  const timeoutMs = callTimeoutMs ?? modelJobBudgets.get(state)?.llmTimeoutMs ?? RISU_AUXILIARY_TIMEOUT_MS;
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = new AuxiliaryModelTimeoutError(timeoutMs);
      controller.abort(error); reject(error);
    }, timeoutMs);
  });
  try {
    const messages = options.messages.map((message, index) => index ? message
      : { ...message, attr: [...(message.attr ?? []), `${INTERNAL_CALL_ATTRIBUTE}${id}`] });
    const call = async () => {
      const startedAt=Date.now();
      let pending:ReturnType<typeof risuai.runLLMModel>;
      try{pending=risuai.runLLMModel({ ...options, messages });}
      finally{onDispatch?.(startedAt);}
      const response=await pending!;
      resolution = response;
      assertProviderOutputAllowed(response?.finish_reason ?? response?.finishReason ?? response?.choices?.[0]?.finish_reason ?? response?.promptFeedback?.blockReason ?? response?.candidates?.[0]?.finishReason,
        response?.refusal ?? response?.choices?.[0]?.message?.refusal);
      // Even a late header must have its stream cancelled, never delivered.
      if (response?.type === "streaming") return { ...response, type: "success", result: await responseText(response, controller.signal) };
      if (controller.signal.aborted) throw controller.signal.reason;
      if (response?.type === "fail") await responseText(response);
      return response;
    };
    return await Promise.race([call(), deadline]);
  } catch (error) {
    const failure = risuAuxiliaryError(error);
    Object.assign(failure, { auxiliaryMetadata: risuResponseMetadata(resolution),auxiliaryCallEndedAt:Date.now() });
    failure.risuCall = await auxiliaryCallDiagnostic(state, options, job, resolution ?? error);
    addLog(state.logs, "error", "Risu auxiliary call failed", supportFailure("auxiliary_call", failure, { target: "risu", attempt: job?.attempt }));
    throw failure;
  } finally { clearTimeout(timer!); calls.delete(id); }
}

export const MAIN_GENERATION_TIMEOUT_MS = 3 * 60_000;

export function clearMainGeneration(state: RuntimeState): void {
  clearTimeout(state.mainGenerationTimer);
  state.mainGenerationTimer = undefined;
  state.mainGeneration = undefined;
  const waiters = state.mainGenerationWaiters;
  state.mainGenerationWaiters = undefined;
  for (const resume of waiters ?? []) resume();
}

export function mainGenerationOpen(state: RuntimeState): boolean {
  if (state.mainGeneration && state.mainGeneration.expiresAt <= Date.now()) endMainGeneration(state, state.mainGeneration.id, "idle");
  return Boolean(state.mainGeneration);
}

export function beginMainGeneration(state: RuntimeState, client: ServerClient): string {
  clearTimeout(state.mainGenerationTimer);
  if (state.settings.extractionEngine === "risu" && state.idleTimer) { clearTimeout(state.idleTimer); state.idleTimer = undefined; }
  const id = crypto.randomUUID();
  state.mainGeneration = { id, expiresAt: Date.now() + MAIN_GENERATION_TIMEOUT_MS, resume: () => scheduleWorker(state, client),
    observe: (chatId, chat, hashes) => observeMainGeneration(state, id, chatId, chat, hashes) };
  armMainGeneration(state, id);
  state.requestActivityRefresh?.();
  return id;
}

function armMainGeneration(state: RuntimeState, id: string): void {
  if (state.mainGeneration?.id !== id) return;
  clearTimeout(state.mainGenerationTimer);
  state.mainGeneration.expiresAt = Date.now() + MAIN_GENERATION_TIMEOUT_MS;
  state.mainGenerationTimer = setTimeout(() => {
    if (state.mainGeneration?.id !== id) return;
    addLog(state.logs, "warn", "No main generation activity was observed for 3 minutes; auxiliary scheduling resumed", "MAIN_GENERATION_IDLE_TIMEOUT");
    endMainGeneration(state, id, "idle");
  }, MAIN_GENERATION_TIMEOUT_MS);
}

function observeMainGeneration(state: RuntimeState, id: string, chatId: string | undefined, chat: any, hashes?: Array<{ id: string; displayContentHash?: string }>): void {
  const generation = state.mainGeneration;
  if (!generation || generation.id !== id) return;
  if (!chatId || (generation.chatId && generation.chatId !== chatId)) {
    // A confirmed reply still belongs to its original chat while the user views another.
    const active = state.activeModelRequest;
    if (chatId && active?.requestId === id && active.referenceTurnKey !== undefined && active.referenceTurnKey === state.mcpTurnKey) return;
    endMainGeneration(state, id, "invalidated");
    return;
  }
  generation.chatId = chatId;
  const messages = (Array.isArray(chat?.message) ? chat.message : []).map((message: any, ordinal: number) => ({
    id: String(message?.chatId ?? message?.id ?? `${chatId}:${ordinal}`),
    role: message?.role === "user" || message?.role === "system" ? message.role : "assistant",
    generationId: message?.generationInfo?.generationId ? String(message.generationInfo.generationId) : undefined,
    visibility: message?.disabled === false || message?.disabled == null ? "" : String(message.disabled),
    chars: typeof message?.data === "string" ? message.data.length : typeof message?.content === "string" ? message.content.length : 0,
  }));
  const latest = messages.at(-1);
  const sources = generation.sources;
  const sourceHashes = new Map(hashes?.map(message => [message.id, message.displayContentHash]));
  const preparing = state.mainRequest?.id === id && state.mainRequest.preparing;
  // The first snapshot belongs to request start, not to this request's output.
  // An already-running old stream cannot become a new stream merely by observation.
  if (!preparing && sources && chat.isStreaming === true && generation.lastStreaming === false) generation.streamingSeen = true;
  if (!preparing && sources && latest?.role === "assistant" && (generation.streamingSeen || !sources.has(latest.id) || sources.get(latest.id)?.generationId !== latest.generationId)) {
    generation.outputId = latest.id;
  }
  if (sources) {
    const current = new Map<string, typeof latest>(messages.map((message: any) => [message.id, message]));
    for (const [sourceId, source] of sources) {
      const message = current.get(sourceId);
      if (!message) { endMainGeneration(state, id, "invalidated"); return; }
      if (sourceId === generation.outputId) continue; // continuation/stream updates are output, not source edits
      const hash = sourceHashes.get(sourceId);
      if (source.role !== message.role || source.generationId !== message.generationId || source.visibility !== message.visibility || (hash && source.hash && hash !== source.hash)) {
        endMainGeneration(state, id, "invalidated"); return;
      }
      if (hash) source.hash = hash;
    }
    if (messages.some((message: any) => (preparing || message.role !== "assistant") && !sources.has(message.id))) { endMainGeneration(state, id, "invalidated"); return; }
  } else {
    generation.sources = new Map(messages.map((message: any) => [message.id, { role: message.role, generationId: message.generationId, visibility: message.visibility,
      hash: sourceHashes.get(message.id) }]));
  }
  if (!preparing && generation.outputId && latest?.id === generation.outputId && latest.chars > 0) {
    const timing = replyTiming(state, id);
    if (timing) timing.firstHostReplyAt ??= Date.now();
  }
  if ((generation.streamingSeen && chat.isStreaming === false) || (generation.outputId && chat.isStreaming === false)) {
    endMainGeneration(state, id); return;
  }
  generation.lastStreaming = chat.isStreaming;
  const signature = JSON.stringify([chat.isStreaming, latest?.id, latest?.generationId, latest?.chars]);
  if (signature !== generation.activitySignature) { generation.activitySignature = signature; armMainGeneration(state, id); }
}

export function endMainGeneration(state: RuntimeState, id: string | undefined, reason: "completed" | "invalidated" | "idle" = "completed"): void {
  if (!id || state.mainGeneration?.id !== id) return;
  if (reason === "idle") {
    const timing = replyTiming(state, id);
    if (timing) timing.idleTimeoutAt = Date.now();
  }
  if (reason === "invalidated" && state.mainRequest?.id === id) {
    state.mainRequest.cancel();
    state.modelRequestEpoch = (state.modelRequestEpoch ?? 0) + 1;
    state.automaticTurnPacket = undefined;
    if (state.activeModelRequest?.requestId === id) state.activeModelRequest = undefined;
    if (state.pendingOutputSyncRequestId === id) {
      state.pendingOutputSyncChatId = undefined; state.pendingOutputSyncRequestId = undefined;
      clearTimeout(state.postResponseTimer); state.postResponseTimer = undefined;
    }
  }
  const resume = state.mainGeneration.resume;
  clearMainGeneration(state);
  resume();
}

async function waitForMainGeneration(state: RuntimeState): Promise<void> {
  while (mainGenerationOpen(state)) await new Promise<void>(resolve => (state.mainGenerationWaiters ??= new Set()).add(resolve));
}

async function runModel(state: RuntimeState, messages: any[], purpose: WorkerJsonPurpose, onNormalStop?: (normalStop: boolean) => void, repairReason?:string): Promise<string> {
  let metadata = risuResponseMetadata(undefined);
  let dispatched = false;
  let startedReport:Promise<void>|undefined;
  const reportOutcome = async (outcome: "succeeded" | "failed", error?: unknown, usage?: Record<string, number>) => {
    if(!dispatched)return;
    const at=(error as any)?.auxiliaryCallEndedAt??Date.now();
    try { await startedReport;await modelCallRecorders.get(state)?.(purpose, outcome, error, usage, repairReason,at); }
    catch (reportError) { if (isChatUpgrading(reportError)) throw reportError; addLog(state.logs, "warn", `Could not record auxiliary model ${outcome} (${purpose}): [오류 원문 제외]`, "MODEL_CALL_RECORD_FAILED"); }
  };
  const timing = state.currentJob?.kind !== "quiz" && state.currentJob
    ? startTiming(state, { chatId: state.currentJob.chatId, kind: "auxiliary_llm", label: `보조 모델 · ${operationLabel(purpose)}` })
    : undefined;
  try {
    while (mainGenerationOpen(state)) await waitForMainGeneration(state);
    if (state.unloaded) throw new Error("PLUGIN_UNLOADED");
    const preparedMessages = withAuxiliaryStoryFraming(messages, modelPromptRelaxation.get(state) === true).map(message => ({ ...message, content: typeof message.content === "string" ? prepareAuxiliaryText(message.content) : message.content }));
    const budget = modelJobBudgets.get(state) ?? { maxInputTokens: 80000, maxOutputTokens: 24000, llmTimeoutMs: 300000 };
    const measurement = measureAuxiliaryPrompt(preparedMessages, estimateTokens, budget);
    if (!measurement.fits) {
      if (purpose === "extraction_repair") throw auxiliaryRepairTooLargeError();
      throw new Error(`AUXILIARY_INPUT_TOO_LARGE: ${auxiliaryInputBudgetMessage(budget.maxInputTokens)}`);
    }
    modelCallIdentities.delete(state);
    await modelCallRecorders.get(state)?.(purpose, "checking");
    // Main beforeRequest may arrive during progress reporting. Check again at
    // the dispatch boundary; the main path never waits for this worker.
    while (mainGenerationOpen(state)) await waitForMainGeneration(state);
    if (state.unloaded) throw new Error("PLUGIN_UNLOADED");
    const response = await runRisuModel(state, {
      messages: preparedMessages,
      ...risuModelSlot(state.settings.auxiliaryMode, state.settings.staticModel),
    }, state.currentJob,undefined,at=>{
      dispatched=true;
      startedReport=modelCallRecorders.get(state)?.(purpose,"started",undefined,undefined,repairReason,at)
        .catch(error=>{if(isChatUpgrading(error))throw error;addLog(state.logs,"warn","Could not record auxiliary model start","MODEL_CALL_RECORD_FAILED");});
      // Attach immediately while the host request is in flight.
      void startedReport?.catch(()=>{});
    });
    metadata = risuResponseMetadata(response);
    modelCallIdentities.set(state, { model: metadata.model === 'host_unknown' ? undefined : metadata.model, provider: metadata.provider === 'host_unknown' ? undefined : metadata.provider });
    const output = await responseText(response);
    const staged = onNormalStop ? sanitizeStateResponseForStaging(output) : output;
    if (staged !== undefined) await modelDraftRecorders.get(state)?.(staged);
    const finishReason = response?.finish_reason ?? response?.finishReason ?? response?.choices?.[0]?.finish_reason ?? response?.candidates?.[0]?.finishReason;
    const normalStop = String(finishReason ?? "").trim().toUpperCase() === "STOP";
    let locallyComplete = false;
    if (onNormalStop && normalStop) {
      try { parseStructuredModelJson(output, { normalStop: true }); locallyComplete = true; } catch { /* Preserve truncation handling. */ }
    }
    onNormalStop?.(normalStop);
    if (["LENGTH", "MAX_TOKENS", "MAX_OUTPUT_TOKENS"].includes(String(finishReason ?? "").toUpperCase()) || (!normalStop && !locallyComplete && isStructuredOutputTruncated(output))) {
      throw modelOutputTruncatedError(finishReason === undefined ? undefined : String(finishReason));
    }
    await reportOutcome("succeeded", undefined, metadata.usage);
    if (timing) finishTiming(state, timing, "succeeded");
    return output;
  } catch (error) {
    if (isChatUpgrading(error)) {
      if (timing) finishTiming(state, timing, "failed");
      throw error;
    }
    metadata = (error as { auxiliaryMetadata?: typeof metadata })?.auxiliaryMetadata ?? metadata;
    console.warn(`[RCM] Risu LLM request failed purpose=${purpose} provider=${metadata.provider} model=${metadata.model}`
      + ` sentMaxOutputTokens=${dispatched ? "host_unknown" : "not_sent"} thinkingConfig=host_unknown finishReason=${metadata.finishReason}`
      + ` promptTokens=${metadata.usage.promptTokens ?? "unknown"} completionTokens=${metadata.usage.completionTokens ?? "unknown"}`
      + ` reasoningTokens=${metadata.usage.reasoningTokens ?? "unknown"}`);
    addLog(state.logs, "error", "Auxiliary model call failed", supportFailure("auxiliary_call", error, { purpose, attempt: state.currentJob?.attempt }));
    await reportOutcome("failed", error, metadata.usage);
    if (timing) finishTiming(state, timing, "failed");
    throw error;
  }
}

async function extract(state: RuntimeState, job: LeasedJob, onRepair?: () => void): Promise<unknown> {
  const sourceMessages = job.systemPrompt && job.userPrompt
    ? [{ role: "system", content: job.systemPrompt }, { role: "user", content: job.userPrompt }]
    : [{ role: "user", content: job.prompt }];
  const first = await runModel(state, sourceMessages, "extraction");
  const expand = (raw: unknown) => (job.promptContract === 'e1d' || job.promptContract === 'e1e' || job.promptContract === 'e1f') ? expandEventWritingFormat(raw, undefined, undefined, job.sourceUnits, job.promptContract) : raw;
  const validate = (output: string, purpose: "extraction" | "extraction_repair"): ExtractionDraftResult => {
    const raw = expand(parseWorkerJson(state, output, purpose));
    const parsed = extractionDraftSchema(job.promptContract).parse(normalizeExtractionDraftInput(job.sourceUnits
      ? resolveModelSourceReferences(raw, job.sourceUnits) : raw), { reportInput: true });
    if (parsed.language !== job.memoryLanguage) throw new Error(`Expected canonical language ${job.memoryLanguage}, received ${parsed.language}`);
    validateAuxiliarySourceIds(parsed, job.sourceMessageIds);
    return validateMemoryAdditionRequestOutcome(parsed, job.memoryAddition?.userRequest);
  };
  const validateRepair = (repaired: string): Promise<ExtractionDraftResult> => validateStructuredRepairOrRegenerate({
    original: first,
    repaired,
    purpose: "extraction",
    regenerate: () => runModel(state, sourceMessages, "extraction"),
    validate: (output, phase) => validate(output, phase === "repair" ? "extraction_repair" : "extraction"),
  });
  let raw: unknown;
  let resolved: unknown;
  try {
    raw = expand(parseWorkerJson(state, first, "extraction"));
    resolved = normalizeExtractionDraftInput(job.sourceUnits ? resolveModelSourceReferences(raw, job.sourceUnits) : raw);
    const parsed = extractionDraftSchema(job.promptContract).parse(resolved, { reportInput: true });
    if (parsed.language !== job.memoryLanguage) throw new Error(`Expected canonical language ${job.memoryLanguage}, received ${parsed.language}`);
    validateAuxiliarySourceIds(parsed, job.sourceMessageIds);
    return validateMemoryAdditionRequestOutcome(parsed, job.memoryAddition?.userRequest);
  } catch (firstError) {
    onRepair?.();
    const fieldRepair = job.sourceUnits ? planExtractionFieldRepair(raw, resolved, firstError, job.sourceUnits) : undefined;
    if (fieldRepair) {
      const response = await runModel(state, fieldRepair.messages, "extraction_repair",undefined,"fields");
      if (isUnchangedStructuredRepair(first, response)) return validateRepair(response);
      const result = await validateStructuredRepairOrRegenerate({
        original: first, repaired: response, purpose: "extraction",
        regenerate: () => runModel(state, sourceMessages, "extraction"),
        validate: (output, phase) => {
          if (phase === "regeneration") return validate(output, "extraction");
          const patch = parseWorkerJson(state, output, "extraction_repair");
          return validate(JSON.stringify(applyExtractionFieldRepair(raw, fieldRepair, patch)), "extraction_repair");
        },
      });
      return result;
    }
    const repaired = await runModel(state, buildAuxiliaryRepairMessages({
      originalMessages: sourceMessages,
      invalidOutput: first,
      validationError: firstError,
      request: { kind: "extraction", sourceMode: job.sourceUnits ? "source_units" : "message_ids", promptContract: job.promptContract },
      inputBudget: { maxInputTokens: modelJobBudgets.get(state)?.maxInputTokens ?? 80000, estimate: estimateTokens, relaxed: modelPromptRelaxation.get(state) },
    }), "extraction_repair");
    return validateRepair(repaired);
  }
}

async function checkLedgerConsistency(state: RuntimeState, job: LeasedJob, onRepair?: () => void): Promise<unknown> {
  const parts = job.ledgerConsistency?.promptParts?.length ? job.ledgerConsistency.promptParts : [{ systemPrompt: job.systemPrompt ?? "", userPrompt: job.userPrompt ?? job.prompt }];
  const merged = new Map<string, { itemRef: string; closures: Array<{ targetId: string; replacementId: string; reason: string }> }>();
  for (const part of parts) {
    const messages = part.systemPrompt ? [{ role: "system", content: part.systemPrompt }, { role: "user", content: part.userPrompt }] : [{ role: "user", content: part.userPrompt }];
    const validate = (value: unknown) => {
      const parsed = LedgerConsistencyResultSchema.parse(value, { reportInput: true });
      validateExactItemSet(parsed.groups.map(group => group.itemRef), "itemRefs" in part ? part.itemRefs : job.ledgerConsistency?.groups.map(group => group.itemRef) ?? [], "groups.itemRef");
      return parsed;
    };
    const cachedResult = "cachedResult" in part ? part.cachedResult : undefined;
    const first = cachedResult === undefined ? await runModel(state, messages, "ledger_consistency") : "";
    let parsed;
    try { parsed = validate(cachedResult ?? parseWorkerJson(state, first, "ledger_consistency")); }
    catch (firstError) {
      if (cachedResult !== undefined) throw firstError;
      onRepair?.();
      const repaired = await runModel(state, buildAuxiliaryRepairMessages({
        originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "ledger_consistency" },
      }), "ledger_consistency_repair");
      parsed = await validateStructuredRepairOrRegenerate({
        original: first, repaired, purpose: "ledger_consistency",
        regenerate: () => runModel(state, messages, "ledger_consistency"),
        validate: (output, phase) => {
          return validate(parseWorkerJson(state, output, phase === "repair" ? "ledger_consistency_repair" : "ledger_consistency"));
        },
      });
    }
    if (cachedResult === undefined) await validatedPartRecorders.get(state)?.("ledger_consistency", part, parsed);
    for (const group of parsed.groups) {
      const prior = merged.get(group.itemRef);
      merged.set(group.itemRef, prior ? { itemRef: group.itemRef, closures: [...prior.closures, ...group.closures] } : group);
    }
  }
  return LedgerConsistencyResultSchema.parse({ groups: [...merged.values()] });
}

async function calibrateInitialSetup(state: RuntimeState, job: LeasedJob): Promise<unknown> {
  const parts = job.initialCalibration?.promptParts?.length ? job.initialCalibration.promptParts
    : [{ systemPrompt: job.systemPrompt ?? "", userPrompt: job.userPrompt ?? job.prompt }];
  const results = [];
  const validate = (value: unknown) => {
    const parsed = InitialCalibrationResultSchema.parse(value, { reportInput: true });
    return job.initialCalibration?.resolvedSetup ? normalizeAndValidateSetupEvidence(job.initialCalibration.resolvedSetup, parsed, job.initialCalibration.identityHints) : parsed;
  };
  for (const part of parts) {
    if ("cachedResult" in part && part.cachedResult !== undefined) {
      results.push(validate(part.cachedResult));
      continue;
    }
    const messages = part.systemPrompt ? [{ role: "system", content: part.systemPrompt }, { role: "user", content: part.userPrompt }]
      : [{ role: "user", content: part.userPrompt }];
    const first = await runModel(state, messages, "initial_calibration");
    try { results.push(validate(parseWorkerJson(state, first, "initial_calibration"))); }
    catch (firstError) {
      const repaired = await runModel(state, buildAuxiliaryRepairMessages({
        originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "initial_calibration" },
      }), "initial_calibration_repair");
      results.push(await validateStructuredRepairOrRegenerate({
        original: first, repaired, purpose: "initial_calibration",
        regenerate: () => runModel(state, messages, "initial_calibration"),
        validate: (output, phase) => {
          return validate(parseWorkerJson(state, output, phase === "repair" ? "initial_calibration_repair" : "initial_calibration"));
        },
      }));
    }
    await validatedPartRecorders.get(state)?.("initial_calibration", part, results.at(-1));
  }
  return mergeInitialCalibrationResults(results);
}

async function runEpisode(state: RuntimeState, job: LeasedJob): Promise<unknown> {
  const episode = job.episode;
  if (!episode) throw new Error("Episode job is missing its prompt plan.");
  let drafts: EpisodeDraftResult[] = [];
  for (const prompt of episode.drafts) {
    const messages = [{ role: "system", content: prompt.systemPrompt }, { role: "user", content: prompt.userPrompt }];
    const first = await runModel(state, messages, "episode_draft");
    try { drafts.push(EpisodeDraftResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeDraftInput(parseWorkerJson(state, first, "episode_draft"), prompt.sourceMessageIds),job.sourceUnits??[]))); }
    catch (firstError) {
      const repaired = await runModel(state, buildAuxiliaryRepairMessages({
        originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "episode_draft" },
      }), "episode_draft_repair");
      drafts.push(await validateStructuredRepairOrRegenerate({
        original: first, repaired, purpose: "episode_draft",
        regenerate: () => runModel(state, messages, "episode_draft"),
        validate: (output, phase) => {
          return EpisodeDraftResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeDraftInput(parseWorkerJson(state, output, phase === "repair" ? "episode_draft_repair" : "episode_draft"), prompt.sourceMessageIds),job.sourceUnits??[]));
        },
      }));
    }
  }
  while (drafts.length > 1 && estimateTokens(JSON.stringify(drafts)) > 45_000) {
    const consolidated: EpisodeDraftResult[] = [];
    for (const group of groupEpisodeDrafts(drafts)) {
      const messages = [
        { role: "system", content: episode.finalizeSystemPrompt },
        { role: "user", content: `Consolidate these adjacent episode drafts into one strict episode draft JSON. Preserve source message IDs and source-language dialogue text; do not invent evidence.\n${JSON.stringify(group)}` },
      ];
      const first = await runModel(state, messages, "episode_draft");
      const sourceIds = [...new Set(group.flatMap((draft) => draft.evidence.map((item) => item.messageId)))];
      try { consolidated.push(EpisodeDraftResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeDraftInput(parseWorkerJson(state, first, "episode_draft"), sourceIds),job.sourceUnits??[]))); }
      catch (firstError) {
        const repaired = await runModel(state, buildAuxiliaryRepairMessages({
          originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "episode_draft" },
        }), "episode_draft_repair");
        consolidated.push(await validateStructuredRepairOrRegenerate({
          original: first, repaired, purpose: "episode_draft",
          regenerate: () => runModel(state, messages, "episode_draft"),
          validate: (output, phase) => {
            return EpisodeDraftResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeDraftInput(parseWorkerJson(state, output, phase === "repair" ? "episode_draft_repair" : "episode_draft"), sourceIds),job.sourceUnits??[]));
          },
        }));
      }
    }
    if (consolidated.length >= drafts.length) break;
    drafts = consolidated;
  }
  const userPrompt = episode.finalizeUserPrompt.replace("{{DRAFTS}}", JSON.stringify(drafts));
  job.systemPrompt = episode.finalizeSystemPrompt;
  job.userPrompt = userPrompt;
  const messages = [{ role: "system", content: episode.finalizeSystemPrompt }, { role: "user", content: userPrompt }];
  const first = await runModel(state, messages, "episode_finalize");
  try {
    const parsed = EpisodeCapsuleResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeCapsuleInput(parseWorkerJson(state, first, "episode_finalize"), job.sourceMessageIds),job.sourceUnits??[]));
    validateAuxiliarySourceIds(parsed, job.sourceMessageIds);
    if (parsed.language !== job.memoryLanguage) throw new Error(`Expected canonical language ${job.memoryLanguage}, received ${parsed.language}`);
    return parsed;
  }
  catch (firstError) {
    const repaired = await runModel(state, buildAuxiliaryRepairMessages({
      originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "episode_finalize" },
    }), "episode_finalize_repair");
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "episode_finalize",
      regenerate: () => runModel(state, messages, "episode_finalize"),
      validate: (output, phase) => {
        const parsed = EpisodeCapsuleResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeCapsuleInput(parseWorkerJson(state, output, phase === "repair" ? "episode_finalize_repair" : "episode_finalize"), job.sourceMessageIds),job.sourceUnits??[]));
        validateAuxiliarySourceIds(parsed, job.sourceMessageIds);
        if (parsed.language !== job.memoryLanguage) throw new Error(`Canonical language is still ${parsed.language}; expected ${job.memoryLanguage}`);
        return parsed;
      },
    });
  }
}

async function auditExtraction(state: RuntimeState, job: LeasedJob, result: unknown, onRepair?: () => void): Promise<ExtractionAuditSubmission> {
  const draft = extractionAuditDraftForJob(job, result);
  const messages = buildExtractionAuditMessages({
    modelIdentityEntities:job.modelIdentityEntities,
    memoryLanguage: job.memoryLanguage,
    sourceMessages: job.auditSourceMessages ?? [],
    draft,
    existingOpenPromises: job.auditExistingOpenPromises,
    recallCandidates: job.recallCandidates,
    sourceRecovery: job.sourceRecovery,
    sourceRecoveryContext: job.sourceRecoveryContext,
  });
  const first = await runModel(state, messages, "audit");
  const units = auditSourceUnitsForJob(job);
  const validatePatch = (value: unknown): ExtractionAuditSubmission => {
    const resolved = resolveDirectDialogueEvidence(resolveAuditSourceReferences(value, units), job.sourceUnits ?? [], Boolean(job.sourceRecovery));
    // Recovery is a restricted correction protocol, not a general additive audit.
    const submission = job.sourceRecovery
      ? { patch: validateSourceRecoveryPatch(ExtractionAuditPatchSchema.parse(resolved), draft) }
      : parseExtractionAuditResponse(resolved);
    if (submission.patch) applyExtractionAuditPatchToDraft(job.sourceMessageIds, draft, submission.patch);
    return submission;
  };
  try { return validatePatch(parseWorkerJson(state, first, "audit")); }
  catch (firstError) {
    onRepair?.();
    const repaired = await runModel(state, buildAuxiliaryRepairMessages({
      originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "audit" },
    }), "audit_repair");
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "audit",
      regenerate: () => runModel(state, messages, "audit"),
      validate: (output, phase) => {
        return validatePatch(parseWorkerJson(state, output, phase === "repair" ? "audit_repair" : "audit"));
      },
    });
  }
}

export async function reconcileState(state: RuntimeState, prepared: { stateFieldRecovery?: boolean; reviewExemptItemRefs?: string[]; candidateSetHash?: string; sourceUnits?: SourceUnit[]; stateExtraction?: boolean; groundingDraft?: ExtractionDraftResult; canRepairStateResponse?: () => boolean; systemPrompt?: string; userPrompt?: string; parts?: Array<{ reviewExemptItemRefs?: string[]; systemPrompt: string; userPrompt: string; sourceUnits?: SourceUnit[]; stateExtraction?: boolean; cachedResult?: unknown; cachedStateRecovery?: StateRecoveryReport }> }, onRepair?: () => void,
  accessRepair?: { plan: SourceAccessRepairPlan; apply: (response: unknown) => void }): Promise<ReconciliationSubmission> {
  if (prepared.candidateSetHash && prepared.parts?.length) {
    const decisions = [];
    const seedResolutions = [];
    const pairProgress = [];
    let extractedState;
    let stateRecovery: StateRecoveryReport | undefined;
    for (const [index, part] of prepared.parts.entries()) {
      let submission: ReconciliationSubmission;
      if(part.cachedResult!==undefined && part.stateExtraction) {
        // Cached pages already contain resolved evidence. Recheck the current
        // merge/decision contract without re-resolving selectors or model calls.
        const recovered=await recoverStateResponse({first:JSON.stringify(part.cachedResult),parse:JSON.parse,
          validate:raw=>validateReconciliationResult(ReconciliationResultSchema.parse(raw),{...part,groundingDraft:prepared.groundingDraft}),
          callModel:async()=>{throw new Error("Cached state must not request field repair");},wholeRepair:async error=>{throw error;}});
        const report=part.cachedStateRecovery;
        submission={candidateSetHash:prepared.candidateSetHash,result:recovered.result,
          ...(report||recovered.report.drops.length||recovered.report.localFixes.length ? {stateRecovery:{...recovered.report,...report,
            localFixes:[...new Set([...(report?.localFixes??[]),...recovered.report.localFixes])],drops:[...(report?.drops??[]),...recovered.report.drops]}} : {})};
      } else submission = part.cachedResult !== undefined
        ? { candidateSetHash: prepared.candidateSetHash, result: ReconciliationResultSchema.parse(part.cachedResult) }
        : await reconcileState(state, { candidateSetHash: prepared.candidateSetHash, groundingDraft: prepared.groundingDraft, canRepairStateResponse: prepared.canRepairStateResponse, ...part, stateFieldRecovery:prepared.stateFieldRecovery }, onRepair, index === 0 ? accessRepair : undefined);
      if (part.cachedResult === undefined) await validatedPartRecorders.get(state)?.("reconciliation", {...part,...(submission.stateRecovery ? {stateRecovery:submission.stateRecovery} : {})}, submission.result);
      if ("stateRecovery" in submission && submission.stateRecovery) {
        const normalizations=[...(stateRecovery?.normalizations ?? []),...(submission.stateRecovery.normalizations ?? [])];
        stateRecovery={...submission.stateRecovery,...(normalizations.length ? {normalizations} : {})};
      }
      decisions.push(...(submission.result?.decisions ?? []));
      seedResolutions.push(...(submission.result?.seedResolutions ?? []));
      pairProgress.push(...(submission.result?.pairProgress ?? []));
      if (part.stateExtraction) {
        if (!submission.result?.state) throw new Error("State extraction response is missing state");
        extractedState = submission.result.state;
      }
    }
    return { candidateSetHash: prepared.candidateSetHash, ...(stateRecovery ? { stateRecovery } : {}), result: { decisions, seedResolutions, pairProgress, ...(extractedState ? {state: extractedState} : {}) } };
  }
  if (!prepared.candidateSetHash || !prepared.systemPrompt || !prepared.userPrompt) return {};
  const messages = [{ role: "system", content: prepared.systemPrompt }, { role: "user", content: prepared.userPrompt }];
  if (accessRepair) {
    messages[0]!.content += `\n\n${accessRepair.plan.systemPrompt}\nReturn the ledger decisions and sourceAccessCorrections together in the same JSON object.`;
    messages[1]!.content += `\n\n${accessRepair.plan.userPrompt}`;
  }
  const purpose = accessRepair ? "reconciliation_repair" : "reconciliation";
  const stops = new Map<string, boolean>();
  const call = async (messages: any[], label: WorkerJsonPurpose) => {
    let normalStop = false;
    const output = await runModel(state, messages, label, prepared.stateExtraction ? value => { normalStop = value; } : undefined);
    stops.set(output, normalStop);
    return output;
  };
  const first = await call(messages, purpose);
  const localFixes: string[] = [];
  let regenerated = false;
  const parse = (output: string, label: WorkerJsonPurpose = purpose) => parseWorkerJson(state, output, label, stops.get(output), fixes => localFixes.push(...fixes));
  const writing = prepared.stateExtraction ? stateWritingContext(prepared.userPrompt) : undefined;
  const validationNormalizations:AuxiliaryShapeDiagnostic[]=[];
  const validateRaw = (raw: unknown) => {
    const normalized=normalizeStateEnvelope(raw,writing,prepared.sourceUnits);
    raw=normalized.value;
    validationNormalizations.push(...(normalized.normalizations ?? []));
    const result = parseReconciliationResult(raw, prepared.sourceUnits, writing);
    validateReconciliationResult(result, prepared as { userPrompt: string; stateExtraction?: boolean; groundingDraft?: ExtractionDraftResult });
    accessRepair?.apply(raw);
    return result;
  };
  const validate = (output: string, label: WorkerJsonPurpose) => validateRaw(parse(output, label));
  const wholeRepair = async (firstError: unknown) => {
    if (prepared.stateExtraction && prepared.canRepairStateResponse?.() === false) throw firstError;
    onRepair?.();
    const repairPurpose = prepared.stateExtraction ? "state_response_repair" : "reconciliation_repair";
    const reason = structuredValidationDiagnostic(firstError);
    addLog(state.logs, "warn", `상태 응답 검증 실패: ${reason}; repair=${repairPurpose}`, "STATE_RESPONSE_INVALID");
    const repaired = await call(buildAuxiliaryRepairMessages({
      originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "reconciliation" },
    }), repairPurpose);
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "reconciliation",
      regenerate: () => { regenerated = true; return call(messages, "reconciliation"); },
      validate: (output, phase) => validate(output, phase === "repair" ? repairPurpose : "reconciliation"),
    });
  };
  if (prepared.stateExtraction && prepared.stateFieldRecovery === true) {
    const recovered = await recoverStateResponse({ first, parse, validate: validateRaw, sourceUnits: prepared.sourceUnits, writing, callModel: call, wholeRepair });
    recovered.report.localFixes = [...new Set([...localFixes, ...recovered.report.localFixes])];
    recovered.report.regenerated = regenerated;
    if(validationNormalizations.length)recovered.report.normalizations=[...(recovered.report.normalizations ?? []),...validationNormalizations];
    addLog(state.logs, "warn", `State recovery localFixes=${recovered.report.localFixes.join(",")} fieldRepairCalls=${recovered.report.fieldRepairCalls} correctedFields=${recovered.report.correctedFields} drops=${recovered.report.drops.length} wholeRepair=${recovered.report.wholeRepair} regenerated=${recovered.report.regenerated}`, "STATE_RESPONSE_RECOVERED");
    return { candidateSetHash: prepared.candidateSetHash, result: recovered.result, stateRecovery: recovered.report };
  }
  let result;
  try { result = validate(first, purpose); } catch (error) { result = await wholeRepair(error); }
  modelShapeContexts.get(state)?.diagnostics.push(...validationNormalizations);
  return { candidateSetHash: prepared.candidateSetHash, result };
}

async function projectRelationships(state: RuntimeState, job: LeasedJob): Promise<unknown> {
  const messages = job.systemPrompt && job.userPrompt
    ? [{ role: "system", content: job.systemPrompt }, { role: "user", content: job.userPrompt }]
    : [{ role: "user", content: job.prompt }];
  const first = await runModel(state, messages, "relationship_projection");
  const validate = (output: string, purpose: WorkerJsonPurpose) => {
    const parsed = RelationshipProjectionResultSchema.parse(parseWorkerJson(state, output, purpose), { reportInput: true });
    // API99 servers already carry the exact requested pairs in their owned JSON envelope.
    const pairs = job.relationshipProjection?.pairs ?? JSON.parse(job.userPrompt ?? "{}").pairs;
    if (!Array.isArray(pairs)) throw new Error("Relationship projection metadata unavailable");
    return validateRelationshipProjection(parsed, pairs);
  };
  try { return validate(first, "relationship_projection"); }
  catch (firstError) {
    const repaired = await runModel(state, buildAuxiliaryRepairMessages({
      originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "relationship_projection" },
    }), "relationship_projection_repair");
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "relationship_projection",
      regenerate: () => runModel(state, messages, "relationship_projection"),
      validate: (output, phase) => {
        return validate(output, phase === "repair" ? "relationship_projection_repair" : "relationship_projection");
      },
    });
  }
}

async function consolidateStorySpine(state: RuntimeState, job: LeasedJob): Promise<unknown> {
  const messages = job.systemPrompt && job.userPrompt
    ? [{ role: "system", content: job.systemPrompt }, { role: "user", content: job.userPrompt }]
    : [{ role: "user", content: job.prompt }];
  const first = await runModel(state, messages, "story_consolidation");
  const validate = (text: string, purpose: WorkerJsonPurpose) => {
    const parsed = StorySpineConsolidationResultSchema.parse(parseWorkerJson(state, text, purpose));
    if (!job.storyConsolidation) throw new Error("Story consolidation metadata unavailable");
    validateStorySpineConsolidation(parsed, job.storyConsolidation);
    return parsed;
  };
  try { return validate(first, "story_consolidation"); }
  catch (firstError) {
    await modelDraftRecorders.get(state)?.(first, structuredValidationDiagnostic(firstError));
    const repaired = await runModel(state, buildAuxiliaryRepairMessages({
      originalMessages: messages,
      invalidOutput: first,
      validationError: firstError,
      request: { kind: "story_spine", level: job.storyConsolidation?.level ?? "segment" },
    }), "story_consolidation_repair");
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "story_consolidation",
      regenerate: () => runModel(state, messages, "story_consolidation"),
      validate: (output, phase) => {
        return validate(output, phase === "repair" ? "story_consolidation_repair" : "story_consolidation");
      },
    });
  }
}

export function scheduleWorker(state: RuntimeState, client: ServerClient): void {
  if (state.idleTimer) clearTimeout(state.idleTimer);
  if (state.unloaded || state.settings.workerPaused || !isServerConfigured(state.settings)) return;
  if (state.settings.extractionEngine === "server") {
    state.idleTimer = window.setTimeout(() => void heartbeatServerWorker(state, client), 500);
    return;
  }
  if (mainGenerationOpen(state)) return;
  state.idleTimer = window.setTimeout(() => void drainWorker(state, client), 15_000);
}

export async function heartbeatServerWorker(state: RuntimeState, client: ServerClient, wait?: HeartbeatWait): Promise<HeartbeatObservation | undefined> {
  if (state.unloaded || isServerApiIncompatible(state) || !isServerConfigured(state.settings)) return;
  try {
    const serverUrl=state.settings.serverUrl;
    if (state.settings.workerPaused) {
      const cursor=state.settings.incidentServerUrl===serverUrl ? state.settings.incidentCursor : undefined;
      const feed=await client.request<IncidentFeed>(`/v1/update/status?${incidentCursorQuery(state.settings)}`);
      if (state.unloaded || state.settings.serverUrl!==serverUrl) return;
      await consumeIncidentFeed(state,feed,serverUrl,cursor);
      noteHeartbeatResult(state,false);
      return;
    }
    const chatId = state.current?.chatId, token = state.settings.serverToken;
    const result=await (wait ? client.heartbeat(state.workerId, chatId, wait) : client.heartbeat(state.workerId, chatId));
    if (state.unloaded || state.settings.serverUrl!==serverUrl || state.settings.serverToken!==token || state.current?.chatId!==chatId || wait?.signal.aborted) return;
    const { chatStatus, idleWatch, ...worker } = result;
    state.serverWorker=worker;
    noteHeartbeatResult(state,false);
    if (!isServerApiIncompatible(state)) {
      state.serverConnectionIssue = undefined;
      state.activityStatusError = undefined;
    }
    state.publishActivity?.();
    if (state.settings.extractionEngine === 'risu') {
      if ((worker.globalQueuedJobs ?? worker.queuedJobs) && !state.workerBusy && !mainGenerationOpen(state)) void drainWorker(state, client);
      return result;
    }
    if (state.serverWorker.state === "faulted") {
      await pauseWithAttention(state, state.serverWorker.lastError ?? "Server extraction worker faulted");
    }
    return result;
  } catch (error) {
    if (wait?.signal.aborted) return;
    noteServerConnectionFailure(state, state.settings, error);
    state.publishActivity?.();
    noteHeartbeatResult(state,true);
    addLog(state.logs, "warn", `Server worker heartbeat failed: [오류 원문 제외]`, supportFailure("worker_heartbeat", error));
  }
}

export async function drainWorker(state: RuntimeState, client: ServerClient): Promise<void> {
  if (state.unloaded || isServerApiIncompatible(state) || !isServerConfigured(state.settings)) return;
  if (state.settings.extractionEngine === "server") {
    await heartbeatServerWorker(state, client);
    return;
  }
  if (state.settings.workerPaused || state.workerBusy || state.risuConnectionTestRunning || mainGenerationOpen(state)) return;
  state.workerBusy = true;
  try {
    for (;;) {
      if (state.unloaded || state.settings.workerPaused || mainGenerationOpen(state)) break;
      const modelSettingsFingerprint=JSON.stringify([state.settings.auxiliaryMode,state.settings.staticModel]);
      const job = await client.lease(state.workerId,modelSettingsFingerprint);
      if (state.unloaded) break;
      state.serverConnectionIssue = undefined;
      state.activityStatusError = undefined;
      if (!job) break;
      let revokedByUpgrade: unknown;
      const leaseHeartbeat = globalThis.setInterval(() => {
        void client.renewLease(job.id, state.workerId).catch(error => {
          if (isChatUpgrading(error)) { revokedByUpgrade = error; clearInterval(leaseHeartbeat); }
          else addLog(state.logs, "warn", `작업 lease 갱신 실패: [오류 원문 제외]`, "JOB_LEASE_RENEWAL_FAILED");
        });
      }, 20_000);
      state.leaseHeartbeatTimer = leaseHeartbeat;
      // A send can race the lease HTTP response. Retain/renew the lease while
      // waiting, without starting its job or charging another model call.
      while (mainGenerationOpen(state)) await waitForMainGeneration(state);
      if (state.unloaded) { clearInterval(leaseHeartbeat); state.leaseHeartbeatTimer = undefined; break; }
      const firstStage = job.kind === "relationship_projection" ? "relationship_projection" : job.kind === "story_consolidation" ? "story_consolidation" : job.kind === "ledger_consistency" ? "ledger_consistency" : "first_extraction";
      const llmCallStats: OperationLlmCallStats = { total: job.llmCallStats?.total ?? 0, repairs: job.llmCallStats?.repairs ?? 0, byPurpose: { ...(job.llmCallStats?.byPurpose ?? {}) } };
      let repairBudgetUsed = job.repairBudgetUsed ?? (llmCallStats.repairs > (llmCallStats.byPurpose.state_response_repair ?? 0) + (llmCallStats.byPurpose.state_field_repair ?? 0));
      let stateRepairBudgetUsed = job.stateRepairBudgetUsed ?? ((llmCallStats.byPurpose.state_response_repair ?? 0) > 0);
      modelShapeContexts.set(state,{contract:job.promptContract ?? "legacy",diagnostics:[]});
      const flushShapeDiagnostics=async()=>{
        const diagnostics=modelShapeContexts.get(state)!.diagnostics;
        if(diagnostics.length){await client.progress(job.id,state.workerId,firstStage,0,undefined,undefined,diagnostics);diagnostics.length=0;}
      };
      modelPromptRelaxation.set(state, job.relaxAuxiliaryCensorship === true);
      if (job.auxiliaryBudget) modelJobBudgets.set(state, job.auxiliaryBudget);
      validatedPartRecorders.set(state, async (purpose, part, result) => client.validatedAuxiliaryPart?.(job.id, state.workerId, purpose, part, result));
      modelDraftRecorders.set(state, async (output, storyValidationReason) => client.stageDraft?.(job.id, state.workerId, output, storyValidationReason));
      modelCallRecorders.set(state, async (purpose, outcome, error, usage, repairReason,at) => {
        if (revokedByUpgrade) throw revokedByUpgrade;
        const phase = state.currentJob?.phase;
        const stage = phase === "post_extraction_audit" || phase === "state_reconciliation" || phase === "ledger_consistency"
          || phase === "relationship_projection" || phase === "story_consolidation" || phase === "storing" ? phase : firstStage;
        if(outcome==="checking"){
          ({ repairBudgetUsed, stateRepairBudgetUsed } = consumeAuxiliaryRepair(purpose, { repairBudgetUsed, stateRepairBudgetUsed }));
          await client.progress(job.id,state.workerId,stage);
          return;
        }
        if (outcome === "started") {
          llmCallStats.total += 1;
          llmCallStats.byPurpose[purpose] = (llmCallStats.byPurpose[purpose] ?? 0) + 1;
          if (purpose.endsWith("_repair")) {
            llmCallStats.repairs += 1;
          }
        }
        const diagnostic = outcome === "failed" ? supportFailure("auxiliary_call", error) : undefined;
        await client.progress(job.id, state.workerId, stage, 0, llmCallStats, { purpose, attempt: job.attempt, outcome, at: at??Date.now(),repairReason:repairReason??(purpose.endsWith("_repair")?purpose==="state_field_repair"?"fields":"format":undefined),
          risuCall: { ...risuModelSlot(state.settings.auxiliaryMode,state.settings.staticModel), hostResolutionAvailable: true, ...modelCallIdentities.get(state) },
          ...(diagnostic ? { code: diagnostic.code, httpStatus: diagnostic.httpStatus, risuCall: diagnostic.risuCall } : {}),
          ...(outcome === "failed" ? { error: String(error ?? "Model call failed") } : {}), ...(usage && Object.keys(usage).length ? { usage } : {}) });
      });
      state.currentJob = { id: job.id, chatId: job.chatId, attempt: job.attempt, sourceMessageCount: job.sourceMessageIds.length, sourceTurnCount: job.sourceTurnCount, startedAt: Date.now(), kind: job.kind, sourceRecovery: job.sourceRecovery, sourceRecoveryMetadata: job.sourceRecoveryMetadata, phase: job.kind === "episode" ? "capsule" : job.kind === "social_backfill" ? "social_backfill" : job.kind === "initial_calibration" ? "initial_calibration" : firstStage };
      state.publishActivity?.();
      try {
        if (job.kind !== "initial_calibration" && job.kind !== "social_backfill" && job.kind !== "episode" && job.kind !== "quiz") await client.progress(job.id, state.workerId, firstStage).catch(ignoreProgressFailure);
        const checkpointInput=JSON.stringify([modelSettingsFingerprint,job.modelIdentityEntities,job.promptContract,job.profile,job.memoryLanguage,job.prompt,job.systemPrompt,job.userPrompt,job.sourceUnits,job.sourceMessageIds,job.memoryAddition,job.postExtractionReview,job.relaxAuxiliaryCensorship,job.sourceRecovery,job.sourceRecoveryContext]);
        const extractionHash=await sha256(checkpointInput);
        const cachedExtraction=job.risuStageCheckpoints?.extraction;
        let result = job.kind === 'canonical_translation' ? await translateCanonical(state, job) : job.kind === 'memory_group' ? await groupMemories(state, job) : job.kind === "audit_retry" ? job.auditDraft : job.kind === "episode" ? await runEpisode(state, job) : job.kind === "initial_calibration" ? await calibrateInitialSetup(state, job) : job.kind === "relationship_projection" ? await projectRelationships(state, job) : job.kind === "story_consolidation" ? await consolidateStorySpine(state, job) : job.kind === "ledger_consistency" ? await checkLedgerConsistency(state, job) : job.kind === "quiz" ? await generateQuiz(state, job) : cachedExtraction?.inputHash===extractionHash ? extractionDraftSchema(job.promptContract).parse(cachedExtraction.result) : await extract(state, job);
        if(job.kind==='extract' && cachedExtraction?.inputHash!==extractionHash) await client.validatedStage?.(job.id,state.workerId,'extraction',extractionHash,result);
        if (job.kind === "extract" && job.continuationDraft) result = mergeExtractionPages(job.continuationDraft, result as any, job.promptContract);
        const recoveringDialogues = job.kind === "audit_retry" && job.sourceRecovery
          && Boolean(job.auditDraft?.memories.some(memory => memory.keyDialogues?.length));
        result = rescueDialogueEvidence(result, job.auditSourceMessages ?? [], job.sourceUnits);
        if (recoveringDialogues && job.sourceUnits) {
          const issues = inspectSourceReferences(result, job.auditSourceMessages ?? [])
            .filter(issue => issue.reason !== "access_unverified");
          const messages = issues.length && (job.smallReviewRetry || !optionalSourceSelectorsOnly(issues)) ? sourceRepairMessages(result, issues, job.sourceUnits) : null;
          if (messages) {
            try {
              const repaired = parseWorkerJson(state, await runModel(state, messages, "extraction_repair",undefined,"source"), "extraction_repair");
              result = rescueDialogueEvidence(applySourceRepairs(result, repaired, issues, job.sourceUnits), job.auditSourceMessages ?? [], job.sourceUnits);
            } catch (error) { addLog(state.logs, "warn", `대사 원문 보완 미해결: [오류 원문 제외]`, "DIALOGUE_SOURCE_REPAIR_FAILED"); }
          }
        }
        const incomplete = Boolean((result as any)?.unfinishedSource?.length);
        const emptyAddition = job.memoryAddition && memoryAdditionStopsAfterEvents(result as ExtractionDraftResult);
        const reviewable = !emptyAddition && (job.kind === "extract" || job.kind === "audit_retry" || job.kind === "episode" || job.kind === "social_backfill");
        if (!incomplete && job.postExtractionReview && reviewable && state.currentJob) {
          state.currentJob.phase = "post_extraction_audit";
          state.publishActivity?.();
          await client.progress(job.id, state.workerId, "post_extraction_audit").catch(ignoreProgressFailure);
        }
        const auditHash=await sha256(JSON.stringify([checkpointInput,result,job.auditSourceMessages,job.auditExistingOpenPromises,job.recallCandidates]));
        const cachedAudit=job.risuStageCheckpoints?.audit;
        let audit = !incomplete && job.postExtractionReview && reviewable ? cachedAudit?.inputHash===auditHash ? cachedAudit.result as ExtractionAuditSubmission : await auditExtraction(state, job, result) : undefined;
        if(audit?.patch && cachedAudit?.inputHash!==auditHash) await client.validatedStage?.(job.id,state.workerId,'audit',auditHash,audit);
        let reconciliation: ReconciliationSubmission | undefined;
        if (!incomplete && !emptyAddition && !recoveringDialogues && job.kind !== 'canonical_translation' && job.kind !== 'memory_group' && job.kind !== "initial_calibration" && job.kind !== "relationship_projection" && job.kind !== "story_consolidation" && job.kind !== "ledger_consistency" && job.kind !== "quiz") {
          const reconciliationDraft = job.kind === "episode" ? extractionAuditDraftForJob(job, result) : result;
          let prepared = await client.prepareReconciliation(job.id, state.workerId, reconciliationDraft, audit);
          const repairIssues = prepared.evidenceIssues?.filter((issue) => issue.reason !== "access_unverified") ?? [];
          if (job.sourceUnits && prepared.groundingDraft && repairIssues.length && (job.smallReviewRetry || !optionalSourceSelectorsOnly(repairIssues))) {
            result = rescueDialogueEvidence(prepared.groundingDraft, job.auditSourceMessages ?? [], job.sourceUnits);
            if (audit?.patch) audit = { ...audit, patch: ExtractionAuditPatchSchema.parse({ keepPendingItemRefs: audit.patch.keepPendingItemRefs }) };
            try {
              const remainingIssues = inspectSourceReferences(result, job.auditSourceMessages ?? []).filter(issue => issue.reason !== "access_unverified");
              const messages = sourceRepairMessages(result, remainingIssues, job.sourceUnits);
              if (messages) {
                const repaired = parseWorkerJson(state, await runModel(state, messages, "extraction_repair",undefined,"source"), "extraction_repair");
                result = rescueDialogueEvidence(applySourceRepairs(result, repaired, remainingIssues, job.sourceUnits), job.auditSourceMessages ?? [], job.sourceUnits);
              }
            } catch (error) { addLog(state.logs, "warn", `원문 보완 미해결: [오류 원문 제외]`, "SOURCE_REPAIR_FAILED"); }
            prepared = await client.prepareReconciliation(job.id, state.workerId, result, audit);
          }
          const accessDraft = prepared.groundingDraft ?? result;
          const accessPlan = job.kind === "extract" && !job.memoryOnly && !job.sourceRecovery && !repairBudgetUsed && job.sourceUnits
            && !audit?.patch?.keepPendingItemRefs.length
            && (!audit?.patch || prepared.groundingDraft)
            ? planSourceAccessRepair(accessDraft as ExtractionDraftResult, job.sourceUnits, job.auditSourceMessages ?? [],job.modelIdentityEntities) : undefined;
          const applyAccess = (response: unknown) => {
            result = applySourceAccessRepair(accessDraft as ExtractionDraftResult, accessPlan!, response);
            if (audit?.patch) audit = { ...audit, patch: ExtractionAuditPatchSchema.parse({ keepPendingItemRefs: audit.patch.keepPendingItemRefs }) };
          };
          if (prepared.required && !job.memoryOnly && !job.sourceRecovery) {
            if (state.currentJob) state.currentJob.phase = "state_reconciliation";
            state.publishActivity?.();
            await client.progress(job.id, state.workerId, "state_reconciliation").catch(ignoreProgressFailure);
            reconciliation = await reconcileState(state, { ...prepared, groundingDraft: prepared.groundingDraft ?? result as ExtractionDraftResult, canRepairStateResponse: () => !stateRepairBudgetUsed }, undefined, accessPlan ? { plan: accessPlan, apply: applyAccess } : undefined);
            if (reconciliation.result?.state) {
              const completion = mergeStateExtraction(prepared.groundingDraft ?? result as ExtractionDraftResult, reconciliation.result);
              // Submit authored records for audit preservation; this shared view is exactly
              // what server completion uses for canonical state, including cached responses.
              if (completion.recognitionIssues.length) addLog(state.logs, "warn",
                `인지 연결 ${completion.recognitionIssues.length}개 후보의 유효하지 않은 참조를 제외하고 나머지 기억을 저장해요. 원래 후보는 검토 상태로 보존해요.`, "RECOGNITION_REFERENCE_REVIEW");
            }
          } else if (accessPlan) {
            try {
              const response = await runModel(state, [{ role: "system", content: accessPlan.systemPrompt }, { role: "user", content: accessPlan.userPrompt }], "extraction_repair",undefined,"access");
              applyAccess(parseWorkerJson(state, response, "extraction_repair"));
            } catch (error) { addLog(state.logs, "warn", `원문 접근 근거 보완 미해결: [오류 원문 제외]`, "SOURCE_ACCESS_REPAIR_FAILED"); }
          }
        }
        if (job.kind !== "quiz") {
          if (state.currentJob) state.currentJob.phase = "storing";
          state.publishActivity?.();
          await client.progress(job.id, state.workerId, "storing").catch(ignoreProgressFailure);
        }
        await flushShapeDiagnostics();
        const completed = await client.complete(job.id, state.workerId, result, reconciliation, audit);
        if (completed?.pendingReconciliations) state.statusSummary = { ...(state.statusSummary ?? { queuedJobs: 0, failedJobs: 0, pendingReviews: 0, pendingEmbeddings: 0, failedEmbeddings: 0 }), pendingReviews: (state.statusSummary?.pendingReviews ?? 0) + completed.pendingReconciliations, pendingReconciliations: (state.statusSummary?.pendingReconciliations ?? 0) + completed.pendingReconciliations };
        if (completed?.pendingReconciliations) state.publishStatusSummary?.();
        if (completed?.warnings?.length) addLog(state.logs, "warn", "Auxiliary job completed with warnings", "JOB_COMPLETED_WITH_WARNINGS");
        addLog(state.logs, "info", `${job.kind === "quiz" ? "Quiz batch" : job.kind === "episode" ? "Episode capsule" : job.kind === "story_consolidation" ? "Story spine consolidation" : "Memory extraction"} completed (${job.sourceMessageIds.length} messages)`, "JOB_COMPLETED");
      } catch (error) {
        // Upgrade start revoked this live lease. Never replay its writes against the new canon;
        // the next lease poll resumes the server-owned queue, including valid shadow jobs.
        if (isChatUpgrading(error)) continue;
        addLog(state.logs, "error", "Auxiliary job failed", supportFailure("worker_job", error, { kind: job.kind, attempt: job.attempt }));
        const metadata=providerFailureMetadata(error);
        const typedFailure=metadata.status!==undefined || metadata.finishReason!==undefined || metadata.refusal!==undefined || metadata.retryAfterMs!==undefined;
        await flushShapeDiagnostics();
        const failure = isModelContentRejection(error) ? await client.fail(job.id,state.workerId,String(error),metadata,true)
          : typedFailure ? await client.fail(job.id,state.workerId,String(error),metadata) : await client.fail(job.id, state.workerId, String(error));
        if (failure.status === "queued") {
          addLog(state.logs, "warn", `기억 묶음 재시도 ${failure.attempt + 1}/${failure.maxAttempts}: [오류 원문 제외]`, "JOB_RETRY_SCHEDULED");
          continue;
        }
        if (job.kind === "relationship_projection") {
          addLog(state.logs, "error", `관계 요약 갱신 실패(사건 장부와 기존 요약은 유지됨): [오류 원문 제외]`, "RELATIONSHIP_PROJECTION_FAILED");
          continue;
        }
        if (job.kind === "story_consolidation") {
          addLog(state.logs, "error", `Story spine 생성 실패(기존 spine과 정본은 유지됨): [오류 원문 제외]`, "STORY_CONSOLIDATION_FAILED");
          continue;
        }
        if (job.kind === 'memory_group') {
          addLog(state.logs, 'warn', `묶기 후보 생성 실패(기존 기억은 유지됨): [오류 원문 제외]`, "MEMORY_GROUPING_FAILED");
          continue;
        }
        if (job.kind === "ledger_consistency") {
          addLog(state.logs, "warn", `최종 장부 대조 실패(기억과 기존 상태는 유지됨): [오류 원문 제외]`, "LEDGER_AUDIT_FAILED");
          continue;
        }
        if (job.kind === "quiz") {
          addLog(state.logs, "warn", `퀴즈 묶음 처리를 보류했습니다: [오류 원문 제외]`, "QUIZ_JOB_DEFERRED");
          continue;
        }
        addLog(state.logs, "error", `해당 채팅의 후속 기억 처리를 보류했습니다: [오류 원문 제외]`, "CHAT_WORK_DEFERRED");
        continue;
      } finally {
        clearInterval(leaseHeartbeat);
        state.leaseHeartbeatTimer = undefined;
        modelShapeContexts.delete(state);
        modelDraftRecorders.delete(state);
        validatedPartRecorders.delete(state);
        modelJobBudgets.delete(state);
        modelPromptRelaxation.delete(state);
        modelCallRecorders.delete(state);
        state.currentJob = undefined;
        state.publishActivity?.();
      }
    }
  } catch (error) {
    if (isChatUpgrading(error)) return;
    noteServerConnectionFailure(state, state.settings, error);
    addLog(state.logs, "warn", `Worker queue connection failed without pausing processing: [오류 원문 제외]`, supportFailure("worker_queue", error));
    scheduleWorker(state, client);
  } finally {
    state.workerBusy = false;
    state.currentJob = undefined;
    state.publishActivity?.();
  }
}
