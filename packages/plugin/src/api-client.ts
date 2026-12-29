import { recordDashboardRequest } from "./dashboard/load-timing.js";
import type { IncidentFeed } from './toasts.js';
import type { QuizAnswerRequest, SourceReferenceIssue } from "@rcm/shared";
import { PickerSetupProjectionSchema, RCM_API_REVISION, RCM_PLUGIN_VERSION, TurnPrepareResponseSchema, structuredValidationDiagnostic, type ExtractionAuditSubmission, type LeasedJob, type OperationLlmCallStats, type QuizAnswerResponse, type QuizNextResponse, type QuizStats, type QuizStatus, type QuizRegenerateResponse, type ReconciliationSubmission, type ServerWorkerStatus, type TurnPrepareRequest, type TurnPrepareResponse } from "@rcm/shared";
import { ServerConnectionError, ServerRequestError, isHostFetchSyntaxError, safeErrorText, retryAfterMs, type ServerErrorContext } from "./server-errors.js";
export { ServerConnectionError, ServerRequestError } from "./server-errors.js";
import type { PluginSettings } from "./types.js";

export const DEFAULT_SERVER_REQUEST_TIMEOUT_MS = 15_000;
export const SERVER_STATUS_TIMEOUT_MS = 12_000;
export type HeartbeatObservation = ServerWorkerStatus & {
  chatStatus?: import("./activity.js").StatusResponse;
  idleWatch?: { version: string; busy: boolean; activeWait?: boolean };
};
export type HeartbeatWait = { waitMs: number; statusVersion?: string; signal: AbortSignal };
// Dense archive prompt planning needs more headroom than ordinary HTTP reads.
export const JOB_LEASE_TIMEOUT_MS = 120_000;
// Allow slow valid retrieval, but bound the send path including response-body read.
export const TURN_PREPARE_TIMEOUT_MS = null;

function serverErrorDetail(error: unknown): string {
  if (typeof error !== "string") return "";
  const detail = error.trim();
  try {
    const issues: unknown = JSON.parse(detail);
    if (!Array.isArray(issues)) return "";
    const diagnostics = issues.filter(issue => issue && typeof issue === "object" && typeof issue.message === "string").map(issue => ({
      path: Array.isArray(issue.path) ? issue.path.filter((part: unknown) => typeof part === "string" || typeof part === "number") : [],
      code: typeof issue.code === "string" ? issue.code : undefined,
      message: issue.message,
    }));
    return diagnostics.length ? structuredValidationDiagnostic({ issues: diagnostics }).slice(0, 500) : "";
  } catch { return detail.slice(0, 500); }
}

export interface PrepareClientTimings {
  httpStatus?: number;
  serverVersion?: string;
  serverApiRevision?: number;
  setupMs?: number;
  serializeMs?: number;
  requestMs?: number;
  bodyMs?: number;
  parseMs?: number;
  schemaMs?: number;
  responseStage?: "received" | "not_received";
  bodyStage?: "read" | "not_read" | "failed";
  jsonStage?: "parsed" | "failed" | "not_parsed";
  schemaStage?: "parsed" | "failed" | "not_parsed";
}

export type ChatViewPreferences = {
  personaEntity: string | null;
  hiddenAnniversaries: string[];
};

export type ChatViewPreferencesPatch = Partial<ChatViewPreferences>;

export type UpgradeLock = { runId: string; phase: 1 | 2; done: number; total: number };
export type UpgradeStatus = {
  workEnabled?: boolean;
  summary: { totalMemories: number; legacyMemories: number; visibleTotalMemories: number; visibleLegacyMemories: number; legacyBatchIds: string[]; rebuiltContract: string | null; currentContract: string };
  preview?: { turns: number; memories: number; legacyMemories: number; estimatedCalls: number; blockedReason?: 'SOURCE_MISSING' | 'SETUP_UNAVAILABLE' | 'BUSY' | 'ALREADY_CURRENT' };
  lock?: UpgradeLock | null;
  lastRun?: { runId: string; phase: 1 | 2; status: string; error?: string; memories?: number };
  dismissed: boolean;
};
export class UpgradeBlockedError extends Error {
  constructor(readonly lock: UpgradeLock) { super('CHAT_UPGRADING'); }
}

export type SocialKnowledgeApiItem = {
  derived?: "mutual_interaction";
  derivedFrom?: string;
  id: string;
  holder: string;
  subject: string;
  level: "aware_of" | "interacted";
  knownAs: string[];
  addressTerms: string[];
  cognition: Array<{ id: string; text: string }>;
  evidence: Array<{ messageId: string; quote?: string } | { sourceKind: "setup"; setupFingerprint: string; sourceIndex: number; quote: string }>;
  manual: boolean;
  userEdited?: boolean;
  userEditOrdinal?: number | null;
  locked?: boolean;
  updatedAt: number;
};

declare const __RCM_DISTRIBUTION__: boolean;

export type SocialRelationApiItem = import("@rcm/shared").SocialRelation & { knownBy: string[]; knownByEveryone: boolean };
export type MemoryDetailAccessPatch = { holders: string[]; everyone: boolean; bases: Record<string, import("@rcm/shared").ItemAccessBasis>; speaker?: string };

export type MemoryDetailAccessResponse = { ok: boolean; access: import("@rcm/shared").MemoryDetailAccess; knownBy: string[]; speaker?: string };
export type MemoryDetailApiItem = import("@rcm/shared").MemoryContextItem["details"][number] & {
  userEdited?: boolean;
  hidden?: boolean;
  access: import("@rcm/shared").MemoryDetailAccess;
  evidence: Array<{ messageId: string; quote?: string }>;
  sourceOrdinal: number | null;
  original_kind: string | null;
};

export function isMissingServerRoute(error: unknown): boolean {
  return error instanceof ServerRequestError && error.status === 404 && error.code !== "CHAT_NOT_FOUND";
}

export function isServerConnectionFailure(error: unknown): boolean {
  return (error instanceof ServerRequestError && [401, 403].includes(error.status))
    || error instanceof ServerConnectionError
    || error instanceof TypeError || (error instanceof Error && error.name === "AbortError");
}

// Settings saves also create short-lived clients. Share only server capabilities,
// in memory, so their edits use the same transport learned by the health reader.
const serverSummaries = new Map<string, Pick<ServerErrorContext, "serverVersion" | "serverApiRevision" | "capabilities">>();

function requestContext(settings: PluginSettings, path: string, init: RequestInit, timeoutMs: number | null): ServerErrorContext {
  const url = settings.serverUrl.replace(/\/$/, "");
  const method = (init.method ?? "GET").toUpperCase();
  const summary = serverSummaries.get(url);
  const override = summary?.capabilities?.methodOverride === true && ["PATCH", "PUT", "DELETE"].includes(method);
  let server = "unknown";
  try { server = new URL(url).host; } catch { /* Never echo an invalid configured URL. */ }
  return { time: new Date().toISOString(), method: override ? "POST" : method,
    methodOverride: override ? method : undefined, path: safeErrorText(path.split(/[?#]/)[0]!, [settings.serverToken]),
    server, timeoutMs, elapsedMs: 0, pluginVersion: RCM_PLUGIN_VERSION, apiRevision: RCM_API_REVISION, ...summary };
}

type SourceReceipt = { memoryClock?: string | null; sourceRevision: number; sourceInventory?: string; sourceChangeHeld?: string; sourceNotice?: string; serverInstanceId?: string };
const sourceReceipts = new WeakMap<PluginSettings, Map<string, SourceReceipt>>();
function rememberSource(settings: PluginSettings, serverUrl: string, chatId: string, source: SourceReceipt, keepPending: boolean) {
  if (!Number.isSafeInteger(source.sourceRevision)) return;
  let receipts = sourceReceipts.get(settings);
  if (!receipts) sourceReceipts.set(settings, receipts = new Map());
  const key = `${serverUrl}\0${chatId}`, previous = receipts.get(key);
  const replaced = source.serverInstanceId && source.serverInstanceId !== previous?.serverInstanceId;
  if (previous && source.sourceRevision < previous.sourceRevision && !replaced) return;
  receipts.set(key, {
    memoryClock: Object.hasOwn(source, "memoryClock") ? source.memoryClock : replaced ? undefined : previous?.memoryClock,
    sourceRevision: source.sourceRevision, sourceInventory: source.sourceInventory,
    sourceChangeHeld: source.sourceChangeHeld ?? (keepPending ? previous?.sourceChangeHeld : undefined),
    sourceNotice: source.sourceNotice ?? (keepPending ? previous?.sourceNotice : undefined),
    serverInstanceId: source.serverInstanceId ?? previous?.serverInstanceId,
  });
}
export function cachedSourceReceipt(settings: PluginSettings, chatId: string): SourceReceipt | undefined {
  return sourceReceipts.get(settings)?.get(`${settings.serverUrl.replace(/\/$/, '')}\0${chatId}`);
}

export class ServerClient {
  private dashboardHealthSnapshot?: {url:string;token:string;at:number;value:any};
  private dashboardHealthPending?: {scope:string;promise:Promise<any>};
  onDashboardHealthChanged?: () => void;
  readDashboardHealth(): Promise<any> {
    const settings=this.settings(), url=settings.serverUrl.replace(/\/$/,''), cached=this.dashboardHealthSnapshot;
    const scope=JSON.stringify([url,settings.serverToken]);
    const refresh=()=> {
      if(this.dashboardHealthPending?.scope===scope)return this.dashboardHealthPending.promise;
      const pending={scope,promise:undefined! as Promise<any>};
      pending.promise=this.request<any>('/v1/health').finally(()=>{if(this.dashboardHealthPending===pending)this.dashboardHealthPending=undefined;});
      this.dashboardHealthPending=pending;return pending.promise;
    };
    if (!cached || cached.url !== url || cached.token !== settings.serverToken) return refresh();
    if (Date.now()-cached.at>30_000) void refresh().catch(()=>undefined);
    return Promise.resolve(cached.value);
  }

  hasCompatibleDashboardApi(): boolean {
    return serverSummaries.get(this.settings().serverUrl.replace(/\/$/, ""))?.serverApiRevision === RCM_API_REVISION;
  }
  onIncidentFeed?: (feed: Partial<IncidentFeed>, serverUrl: string, requestedCursor?: number) => Promise<void>;
  constructor(private readonly settings: () => PluginSettings) {}

  getUpgrade(chatId: string): Promise<UpgradeStatus> { return this.request(`/v1/chats/${encodeURIComponent(chatId)}/upgrade`); }
  startUpgrade(chatId: string, body: {backup: boolean; resolvedSetup: import('@rcm/shared').ResolvedSetupProjection; identityHints: Record<string,unknown>}): Promise<{runId:string;shadowChatId:string;queuedJobs:number}> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/upgrade`,{method:'POST',body:JSON.stringify(body)},120_000);
  }
  cancelUpgrade(chatId: string, runId: string): Promise<{ok:true}> { return this.request(`/v1/chats/${encodeURIComponent(chatId)}/upgrade/${encodeURIComponent(runId)}/cancel`,{method:'POST'}); }
  resumeUpgrade(chatId: string, runId: string): Promise<{ok:true}> { return this.request(`/v1/chats/${encodeURIComponent(chatId)}/upgrade/${encodeURIComponent(runId)}/resume`,{method:'POST'}); }
  retryUpgradeFinish(chatId: string, runId: string): Promise<{accepted:true}> { return this.request(`/v1/chats/${encodeURIComponent(chatId)}/upgrade/${encodeURIComponent(runId)}/finish-retry`,{method:'POST'}); }
  dismissUpgrade(chatId: string): Promise<{ok:true}> { return this.request(`/v1/chats/${encodeURIComponent(chatId)}/upgrade/dismiss`,{method:'POST'}); }

  /** Append API/read paths without discarding a configured reverse-proxy base path. */
  url(path: string): string { return `${this.settings().serverUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`; }

  async request<T>(path: string, init: RequestInit = {}, timeoutMs: number | null = DEFAULT_SERVER_REQUEST_TIMEOUT_MS, timings?: PrepareClientTimings): Promise<T> {
    const startedAt = performance.now();
    const requestSettings = this.settings();
    const context = requestContext(requestSettings, path, init, timeoutMs);
    const serverUrl = this.settings().serverUrl.replace(/\/$/, "");
    const controller = new AbortController();
    let active = true;
    let bodyReader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    let phase: "requestMs" | "bodyMs" | "parseMs" = "requestMs";
    let phaseStartedAt = performance.now();
    const finishPhase = () => { if (active && timings) timings[phase] = performance.now() - phaseStartedAt; };
    let rejectDeadline!: (error: Error) => void;
    const deadline = new Promise<never>((_, reject) => { rejectDeadline = reject; });
    const abort = () => {
      const reason = init.signal?.reason ?? new DOMException("Request cancelled", "AbortError");
      controller.abort(reason);
      rejectDeadline(reason);
      void bodyReader?.cancel(reason).catch(() => undefined);
    };
    if (init.signal?.aborted) abort();
    else init.signal?.addEventListener("abort", abort, { once: true });
    const timer = timeoutMs === null ? undefined : setTimeout(() => {
      const error = new Error(`Request timed out after ${timeoutMs}ms: ${(init.method ?? "GET").toUpperCase()} ${context.path}`);
      error.name = "AbortError";
      rejectDeadline(error);
      controller.abort(error);
      void bodyReader?.cancel(error).catch(() => undefined);
    }, timeoutMs);
    const read = async (): Promise<T> => {
      const response = await this.raw(path, { ...init, signal: controller.signal }, timeoutMs, timings);
      if (!active) throw new Error("Request already ended");
      finishPhase(); phase = "bodyMs"; phaseStartedAt = performance.now();
      let body = "";
      bodyReader = response.body?.getReader();
      if (bodyReader) {
        const decoder = new TextDecoder();
        try {
          while (true) {
            const chunk = await bodyReader.read();
            if (!active || controller.signal.aborted) throw new Error("Request already ended");
            if (chunk.done) break;
            body += decoder.decode(chunk.value, { stream: true });
          }
          body += decoder.decode();
          if (timings) timings.bodyStage = "read";
        } catch (error) {
          if (active && timings) timings.bodyStage = "failed";
          throw error;
        } finally { bodyReader.releaseLock(); }
      }
      if (!active || controller.signal.aborted) throw new Error("Request already ended");
      if (timings) timings.bodyStage = "read";
      if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) recordDashboardRequest(this, path, startedAt, body, response.headers.get("Server-Timing"));
      finishPhase(); phase = "parseMs"; phaseStartedAt = performance.now();
      if (!body) return undefined as T;
      try {
        const parsed = JSON.parse(body);
        if ((init.method ?? "GET").toUpperCase() === "GET" && path.split("?")[0] === "/v1/health") {
          const old=this.dashboardHealthSnapshot;
          this.dashboardHealthSnapshot={url:serverUrl,token:requestSettings.serverToken,at:Date.now(),value:parsed};
          if (old && old.url === serverUrl && (old.value.instanceId !== parsed.instanceId || old.value.apiRevision !== parsed.apiRevision)) queueMicrotask(()=>this.onDashboardHealthChanged?.());
          serverSummaries.set(serverUrl, {
            serverVersion: typeof parsed.version === "string" && /^\d+\.\d+\.\d+$/.test(parsed.version) ? parsed.version : undefined,
            serverApiRevision: Number.isSafeInteger(parsed.apiRevision) ? parsed.apiRevision : undefined,
            capabilities: Object.fromEntries(Object.entries(parsed.capabilities ?? {}).filter(([key, value]) => /^[a-zA-Z][a-zA-Z0-9]{0,63}$/.test(key) && typeof value === "boolean")) as Record<string, boolean>,
          });
        }
        const sourcePath = path.match(/^\/v1\/chats\/([^/]+)\/(?:status|source-head|source-sync|open)$/);
        const heartbeatChatId = path === '/v1/worker/heartbeat' && parsed.chatStatus && typeof init.body === 'string' ? JSON.parse(init.body).chatId : undefined;
        const source = heartbeatChatId ? parsed.chatStatus : parsed;
        const sourceChatId = heartbeatChatId ?? (sourcePath ? decodeURIComponent(sourcePath[1]!)
          : path === '/v1/turn/prepare' && typeof init.body === 'string' ? JSON.parse(init.body).chatId : undefined);
        if (sourceChatId) rememberSource(requestSettings, serverUrl, sourceChatId, source,
          !!heartbeatChatId || path.endsWith('/status') || path.endsWith('/open') && source.lineage?.status === 'none');
        if (timings) timings.jsonStage = "parsed";
        return parsed as T;
      }
      catch { if (timings) timings.jsonStage = "failed"; throw new Error(`Invalid JSON response from ${path}: ${body.slice(0, 240)}`); }
    };
    try { return await Promise.race([read(), deadline]); }
    catch (error) {
      if (timings && (phase as string) === "bodyMs" && timings.bodyStage !== "read") timings.bodyStage = "failed";
      if (error instanceof Error && error.name === "AbortError") {
        const failure = new ServerConnectionError(error, { ...context, elapsedMs: Math.round(performance.now() - startedAt) });
        failure.name = "AbortError";
        throw failure;
      }
      throw error;
    }
    finally {
      finishPhase(); active = false;
      clearTimeout(timer);
      init.signal?.removeEventListener("abort", abort);
    }
  }

  getViewPreferences(chatId: string): Promise<ChatViewPreferences> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/view-preferences`);
  }

  putViewPreferences(chatId: string, patch: ChatViewPreferencesPatch): Promise<ChatViewPreferences> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/view-preferences`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  }

  patchMemory(chatId: string, memoryId: string, patch: Record<string, unknown>): Promise<{ ok: boolean;alwaysInject?:import('@rcm/shared').AlwaysInjectEstimate }> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/memories/${encodeURIComponent(memoryId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  }

  gapRecovery(chatId:string):Promise<import('@rcm/shared').GapRecoveryStatus> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/gap-recovery`);
  }

  startGapRecovery(chatId:string):Promise<import('@rcm/shared').GapRecoveryQueue> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/gap-recovery`,{method:'POST'});
  }

  async raw(path: string, init: RequestInit = {}, timeoutMs: number | null = DEFAULT_SERVER_REQUEST_TIMEOUT_MS, timings?: PrepareClientTimings): Promise<Response> {
    // Every setup sender shares this network boundary; raw captures never reach fetch.
    if (typeof init.body === "string" && init.body.includes('"resolvedSetup":') && (path === "/v1/turn/prepare" || /\/initial-calibration\/retry$|\/reprocess$|\/upgrade$/u.test(path))) {
      const body = JSON.parse(init.body) as { resolvedSetup?: unknown };
      if (body.resolvedSetup !== undefined && !PickerSetupProjectionSchema.safeParse(body.resolvedSetup).success)
        throw new Error("설정 재료를 선택 화면에서 골라 주세요. 요청 캡처는 전송할 수 없어요.");
    }
    const settings = this.settings();
    const startedAt = performance.now();
    const context = requestContext(settings, path, init, timeoutMs);
    const finishContext = () => ({ ...context, elapsedMs: Math.round(performance.now() - startedAt) });
    let awaitingHost = true;
    const controller = new AbortController();
    const externalSignal = init.signal;
    const abortFromExternal = () => controller.abort(externalSignal?.reason);
    if (externalSignal?.aborted) abortFromExternal();
    else externalSignal?.addEventListener("abort", abortFromExternal, { once: true });
    let timedOut = false;
    let rejectDeadline!: (error: Error) => void;
    const deadline = new Promise<never>((_, reject) => { rejectDeadline = reject; });
    const timeout = timeoutMs === null ? undefined : setTimeout(() => {
      timedOut = true;
      rejectDeadline(new Error("Request deadline exceeded"));
      controller.abort();
    }, timeoutMs);
    try {
      const method = (init.method ?? "GET").toUpperCase();
      const override = context.methodOverride !== undefined;
      const body = init.body ?? (override || ["POST", "PUT"].includes(method) ? "{}" : undefined);
      // Frozen recovery protocol: released API90 servers reject either plugin
      // header on revision mismatch. Keep these authenticated requests unversioned.
      const recoveryRequest = method === "GET" && ["/v1/health", "/v1/update/status"].includes(path.split("?")[0]!)
        || method === "POST" && ["/v1/update/stage", "/v1/update/apply"].includes(path);
      const response = await Promise.race([risuai.nativeFetch(this.url(path), {
        ...init,
        method: context.method,
        ...(body === undefined ? {} : { body }),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${settings.serverToken}`,
          ...(!recoveryRequest ? {
            "X-RCM-Plugin-Version": RCM_PLUGIN_VERSION,
            "X-RCM-API-Revision": String(RCM_API_REVISION),
          } : {}),
          ...(init.headers ?? {}),
          ...(override ? { "X-HTTP-Method-Override": method } : {}),
        },
        signal: controller.signal,
      }), deadline]);
      awaitingHost = false;
      if (controller.signal.aborted) throw controller.signal.reason ?? new Error("Request already ended");
      if (timings) { timings.responseStage = "received"; timings.httpStatus = response.status; }
      if (!response.ok) {
        const detail = (await response.text()).trim();
        let readable = "";
        let serverSummary: string | undefined;
        let code: string | undefined;
        let expectedApiRevision: number | undefined;
        let revision: number | undefined;
        let rejectedItems: ServerRequestError['rejectedItems'];
        try {
          const parsed = JSON.parse(detail) as { summary?: string; code?: string; error?: unknown; existingId?: string; expectedApiRevision?: number; rejectedItems?: unknown; revision?: number };
          code = typeof parsed.code === "string" && /^[A-Z][A-Z0-9_]{0,79}$/.test(parsed.code) ? parsed.code : undefined;
          if (code === "ALBUM_REVISION_CONFLICT" && Number.isSafeInteger(parsed.revision) && Number(parsed.revision) > 0) revision = parsed.revision;
          if (Array.isArray(parsed.rejectedItems)) rejectedItems = parsed.rejectedItems.filter(item => item && typeof item.id === 'string' && typeof item.reason === 'string');
          if (Number.isInteger(parsed.expectedApiRevision) && Number(parsed.expectedApiRevision) > 0) expectedApiRevision = parsed.expectedApiRevision;
          const summary = typeof parsed.summary === "string" ? parsed.summary.trim().slice(0, 240) : "";
          serverSummary = safeErrorText(summary, [settings.serverToken]);
          const reason = serverErrorDetail(parsed.error);
          readable = [summary, reason && !summary.includes(reason) ? reason : "", parsed.code ? `(${parsed.code})` : "", parsed.existingId ? `existingId=${parsed.existingId}` : ""].filter(Boolean).join(" ");
        } catch { /* Unstructured response bodies are not reportable diagnostics. */ }
        readable = safeErrorText(readable, [settings.serverToken, typeof init.body === "string" ? init.body : ""]);
        throw new ServerRequestError(`Server request failed: ${method} ${context.path} returned ${response.status}${readable ? `: ${readable}` : ""}`, response.status, code, expectedApiRevision, rejectedItems, finishContext(), serverSummary, retryAfterMs(response.headers.get("Retry-After")), revision);
      }
      return response;
    } catch (error) {
      if (timedOut) {
        const timeoutError = new ServerConnectionError(new Error(`Request timed out after ${timeoutMs}ms: ${(init.method ?? "GET").toUpperCase()} ${context.path}`), finishContext());
        timeoutError.name = "AbortError";
        throw timeoutError;
      }
      throw error instanceof ServerRequestError ? error : new ServerConnectionError(error, finishContext(), [settings.serverToken, typeof init.body === "string" ? init.body : ""], awaitingHost && isHostFetchSyntaxError(error));
    } finally {
      clearTimeout(timeout);
      externalSignal?.removeEventListener("abort", abortFromExternal);
    }
  }

  async prepare(body: TurnPrepareRequest, timeoutMs: number | null = TURN_PREPARE_TIMEOUT_MS, timings?: PrepareClientTimings, signal?: AbortSignal): Promise<TurnPrepareResponse> {
    const startedAt = performance.now();
    if (timings) {
      const summary = serverSummaries.get(this.settings().serverUrl.replace(/\/$/, ""));
      timings.serverVersion = summary?.serverVersion;
      timings.serverApiRevision = summary?.serverApiRevision;
      timings.httpStatus = undefined;
      timings.responseStage = "not_received";
      timings.bodyStage = "not_read";
      timings.jsonStage = "not_parsed";
      timings.schemaStage = "not_parsed";
    }
    const serialized = JSON.stringify(body);
    if (timings) timings.serializeMs = performance.now() - startedAt;
    const response = await this.request<unknown>("/v1/turn/prepare", { method: "POST", body: serialized, signal }, timeoutMs, timings);
    if (response && typeof response === 'object' && 'blocked' in response && response.blocked === true && 'reason' in response && response.reason === 'CHAT_UPGRADING' && 'lock' in response) {
      throw new UpgradeBlockedError(response.lock as UpgradeLock);
    }
    const schemaStartedAt = performance.now();
    const parsed = TurnPrepareResponseSchema.safeParse(response);
    if (timings) timings.schemaMs = performance.now() - schemaStartedAt;
    if (!parsed.success) {
      if (timings) timings.schemaStage = "failed";
      const error = new Error("Invalid turn/prepare response schema");
      throw Object.assign(error, { code: "VALIDATION_FAILED", schemaIssues: parsed.error.issues.slice(0, 5).map(issue => {
        const value = issue.path.reduce<unknown>((value, key) =>
          value !== null && typeof value === "object" ? (value as Record<PropertyKey, unknown>)[key] : undefined, response);
        return { path: issue.path, expected: "expected" in issue ? issue.expected : undefined,
          received: value === null ? "null" : Array.isArray(value) ? "array" : typeof value };
      }) });
    }
    if (parsed.data.apiRevision !== RCM_API_REVISION) {
      if (timings) timings.schemaStage = "failed";
      if (timings) timings.serverApiRevision = parsed.data.apiRevision;
      throw Object.assign(new Error(`RCM API 버전이 맞지 않아요: 플러그인 ${RCM_API_REVISION}, 서버 ${parsed.data.apiRevision}. 서버와 플러그인을 함께 업데이트해 주세요.`), { code: "API_REVISION_MISMATCH" });
    }
    if (timings) timings.schemaStage = "parsed";
    return parsed.data;
  }

  async traceRetrieval(event: Record<string, unknown>, timingsReady?: Promise<void>): Promise<void> {
    if (event.kind === "automatic_injection" && event.blocked === false && event.omitted === false
      && ["fresh", "reused"].includes(String(event.prepareOutcome))) {
      await this.request("/v1/turn/delivery", { method: "POST", body: JSON.stringify({
        chatId: event.chatId, memoryIds: (event.manifest as { memoryIds?: unknown } | undefined)?.memoryIds,
        atomKeys: (event.manifest as { atomKeys?: unknown } | undefined)?.atomKeys, receiptId: event.id,
        longtermMemoryIds: (event.manifest as { longtermMemoryIds?: unknown } | undefined)?.longtermMemoryIds,
        seedAtomKeys: (event.manifest as { seedAtomKeys?: unknown } | undefined)?.seedAtomKeys,
      }) }, 2_000);
    }
    if (event.receiptOnly === true) return;
    if (typeof __RCM_DISTRIBUTION__ !== "undefined" && __RCM_DISTRIBUTION__) return Promise.resolve();
    // Fresh injection measurements close at the widget's existing finally.
    // Keep receipt dispatch above in place; only diagnostic serialization waits.
    if (timingsReady) await timingsReady;
    // Callers enqueue diagnostic delivery without awaiting it on the RP path.
    // Serialize once so the retry carries the same event identity and contents.
    // request/raw dispatch nativeFetch synchronously, without a client queue.
    // Each attempt starts its own deadline, excluding receipt/retry waits.
    // Server-side waiting is indistinguishable from transit here; allow 30s.
    const body = JSON.stringify(event);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await this.request("/v1/diagnostics/retrieval-events", { method: "POST", body }, 30_000);
        return;
      } catch (error) {
        if (attempt === 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  async lease(workerId: string, modelSettingsFingerprint?:string): Promise<LeasedJob | null> {
    const result = await this.request<{ job: LeasedJob | null }>("/v1/jobs/lease", {
      method: "POST", body: JSON.stringify({ workerId, modelSettingsFingerprint, chatEnabled: this.settings().chatEnabled, characterEnabled: this.settings().characterEnabled, defaultChatEnabled: this.settings().defaultChatEnabled, capabilities:{stateExtractionV2:true,stateWritingFormat:true,eventWritingFormat:true,eventWritingFormatE1e:true,eventWritingFormatE1f:true,stateWritingFormatR10:true,stateWritingFormatR11:true} }),
    }, JOB_LEASE_TIMEOUT_MS);
    return result.job;
  }

  validatedStage(jobId:string,workerId:string,stage:'extraction'|'audit',inputHash:string,result:unknown):Promise<{ok:boolean}> {
    return this.request(`/v1/jobs/${encodeURIComponent(jobId)}/validated-stage`,{method:'POST',body:JSON.stringify({workerId,stage,inputHash,result})});
  }

  validatedAuxiliaryPart(jobId: string, workerId: string, purpose: "initial_calibration" | "ledger_consistency" | "reconciliation", part: { systemPrompt: string; userPrompt: string; stateRecovery?: import("@rcm/shared").StateRecoveryReport }, result: unknown): Promise<{ ok: boolean }> {
    return this.request(`/v1/jobs/${encodeURIComponent(jobId)}/validated-auxiliary-part`, { method: "POST", body: JSON.stringify({ workerId, purpose, systemPrompt: part.systemPrompt, userPrompt: part.userPrompt, result, stateRecovery:part.stateRecovery }) });
  }

  stageDraft(jobId: string, workerId: string, output: string, storyValidationReason?: string): Promise<{ ok: boolean }> {
    return this.request(`/v1/jobs/${encodeURIComponent(jobId)}/draft`, { method: "POST", body: JSON.stringify({ workerId, output, storyValidationReason }) });
  }

  renewLease(jobId: string, workerId: string): Promise<{ ok: boolean }> {
    return this.request(`/v1/jobs/${encodeURIComponent(jobId)}/renew`, { method: "POST", body: JSON.stringify({ workerId }) });
  }

  async prepareReconciliation(jobId: string, workerId: string, result: unknown, audit?: ExtractionAuditSubmission): Promise<{ required: boolean; stateFieldRecovery?: boolean; candidateSetHash?: string; reviewExemptItemRefs?: string[]; systemPrompt?: string; userPrompt?: string; parts?: Array<{ reviewExemptItemRefs?: string[]; systemPrompt: string; userPrompt: string; stateExtraction?: boolean; sourceUnits?: import("@rcm/shared").SourceUnit[]; cachedResult?: unknown; cachedStateRecovery?: import("@rcm/shared").StateRecoveryReport }>; groundingDraft?: any; evidenceIssues?: SourceReferenceIssue[] }> {
    const prepared=await this.request<Awaited<ReturnType<ServerClient["prepareReconciliation"]>>>(`/v1/jobs/${encodeURIComponent(jobId)}/reconciliation/prepare`, {
      method: "POST", body: JSON.stringify({ workerId, result, audit }),
    });
    // An absent health advertisement is the legacy contract. Do not infer
    // accounting support from a matching API revision or response shape.
    return {...prepared,stateFieldRecovery:serverSummaries.get(this.settings().serverUrl.replace(/\/$/,""))?.capabilities?.stateFieldRecovery===true};
  }

  progress(jobId: string, workerId: string, stage: "first_extraction" | "post_extraction_audit" | "state_reconciliation" | "ledger_consistency" | "relationship_projection" | "story_consolidation" | "storing", repairDelta = 0, llmCallStats?: OperationLlmCallStats, llmCallDiagnostic?: Record<string, unknown>, shapeNormalizations?:import("@rcm/shared").AuxiliaryShapeDiagnostic[]): Promise<{ ok: boolean }> {
    return this.request(`/v1/jobs/${encodeURIComponent(jobId)}/progress`, {
      method: "POST", body: JSON.stringify({ workerId, stage, repairDelta, llmCallStats, llmCallDiagnostic, shapeNormalizations }),
    });
  }

  complete(jobId: string, workerId: string, result: unknown, reconciliation?: ReconciliationSubmission, audit?: ExtractionAuditSubmission): Promise<{ ok: boolean; warnings?: string[]; pendingReconciliations?: number }> {
    return this.request(`/v1/jobs/${encodeURIComponent(jobId)}/complete`, {
      method: "POST", body: JSON.stringify({ workerId, result, reconciliation, audit }),
    });
  }

  fail(jobId: string, workerId: string, error: string, providerFailure?: import('@rcm/shared').ProviderFailureMetadata, modelContentRejected?: boolean): Promise<{ ok: boolean; status: "queued" | "failed"; attempt: number; maxAttempts: number; retryable: boolean }> {
    return this.request(`/v1/jobs/${encodeURIComponent(jobId)}/fail`, {
      method: "POST", body: JSON.stringify({ workerId, error, providerFailure, modelContentRejected }),
    });
  }

  async watchWorker(workerId: string, chatId: string | undefined, signal: AbortSignal,
    receive: (result: HeartbeatObservation) => Promise<void>): Promise<void> {
    const settings = this.settings();
    const { serverUrl, serverToken, workerPaused, chatEnabled, characterEnabled, defaultChatEnabled } = settings;
    let cursor = settings.incidentServerUrl === serverUrl ? settings.incidentCursor : undefined;
    const response = await this.raw("/v1/worker/watch", { method: "POST", signal, body: JSON.stringify({
      workerId, chatId, paused: workerPaused, chatEnabled, characterEnabled, defaultChatEnabled, incidentCursor: cursor,
    }) }, 5_000);
    if (!response.body || !response.headers.get("content-type")?.includes("application/x-ndjson")) {
      void response.body?.cancel().catch(() => {});
      throw new Error("Worker stream unavailable");
    }
    const reader = response.body.getReader();
    const cancel = () => { void reader.cancel().catch(() => {}); };
    signal.addEventListener("abort", cancel, { once: true });
    const decoder = new TextDecoder();
    let pending = "", started = false;
    // Some hosts buffer a streaming response. Bound both the first frame and
    // the silence between 15s keepalives, including after headers arrived.
    let deadline = setTimeout(cancel, 5_000);
    try {
      while (!signal.aborted) {
        const { done, value } = await reader.read();
        if (done || signal.aborted) break;
        pending += decoder.decode(value, { stream: true });
        const lines = pending.split("\n");
        pending = lines.pop()!;
        for (const line of lines) {
          if (signal.aborted || this.settings().serverUrl !== serverUrl || this.settings().serverToken !== serverToken) return;
          if (!line && !started) continue;
          clearTimeout(deadline);
          deadline = setTimeout(cancel, 35_000);
          if (!line) continue;
          const frame = JSON.parse(line) as IncidentFeed & { worker: ServerWorkerStatus; chatStatus?: HeartbeatObservation["chatStatus"] & SourceReceipt; idleWatch: HeartbeatObservation["idleWatch"] };
          if (!frame.worker || !frame.idleWatch?.version || (chatId && !frame.chatStatus)) throw new Error("Invalid worker frame");
          started = true;
          if (chatId && frame.chatStatus) rememberSource(settings, serverUrl.replace(/\/$/, ""), chatId, frame.chatStatus, true);
          await this.onIncidentFeed?.(frame, serverUrl, cursor);
          cursor = frame.incidentCursor;
          if (!signal.aborted) await receive({ ...frame.worker, chatStatus: frame.chatStatus, idleWatch: frame.idleWatch });
        }
      }
    } finally {
      clearTimeout(deadline);
      signal.removeEventListener("abort", cancel);
      cancel();
      reader.releaseLock();
    }
  }

  async heartbeat(workerId: string, chatId?: string, wait?: HeartbeatWait): Promise<HeartbeatObservation> {
    const serverUrl=this.settings().serverUrl;
    const requestedCursor=this.settings().incidentServerUrl === serverUrl ? this.settings().incidentCursor : undefined;
    const result = await this.request<{ worker: ServerWorkerStatus; chatStatus?: import("./activity.js").StatusResponse; idleWatch?: HeartbeatObservation["idleWatch"] } & Partial<IncidentFeed>>("/v1/worker/heartbeat", {
      method: "POST", ...(wait ? { signal: wait.signal } : {}), body: JSON.stringify({ workerId, ...(chatId ? { chatId } : {}), ...(wait ? { waitMs: wait.waitMs, statusVersion: wait.statusVersion } : {}), incidentCursor: requestedCursor, chatEnabled: this.settings().chatEnabled, characterEnabled: this.settings().characterEnabled, defaultChatEnabled: this.settings().defaultChatEnabled }),
    }, wait ? wait.waitMs + DEFAULT_SERVER_REQUEST_TIMEOUT_MS : DEFAULT_SERVER_REQUEST_TIMEOUT_MS);
    await this.onIncidentFeed?.(result,serverUrl,requestedCursor);
    return { ...result.worker, ...(result.chatStatus ? { chatStatus: result.chatStatus } : {}), ...(result.idleWatch ? { idleWatch: result.idleWatch } : {}) };
  }

  async pauseServerWorker(): Promise<ServerWorkerStatus> {
    const result = await this.request<{ worker: ServerWorkerStatus }>("/v1/worker/pause", { method: "POST" });
    return result.worker;
  }

  async resumeServerWorker(workerId: string, chatId?: string): Promise<ServerWorkerStatus> {
    const result = await this.request<{ worker: ServerWorkerStatus }>("/v1/worker/resume", {
      method: "POST", body: JSON.stringify({ workerId, chatId, chatEnabled: this.settings().chatEnabled, characterEnabled: this.settings().characterEnabled, defaultChatEnabled: this.settings().defaultChatEnabled }),
    });
    return result.worker;
  }

  episodeOverview(chatId: string): Promise<any> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/episodes/active`);
  }

  retryEpisode(chatId: string, episodeId: string): Promise<any> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/episodes/${encodeURIComponent(episodeId)}/retry`, { method: "POST" });
  }

  quizNext(chatId: string): Promise<QuizNextResponse> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/quiz/next`);
  }

  quizAnswer(chatId: string, itemId: string, chosenIndex: number, attemptToken: string): Promise<QuizAnswerResponse> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/quiz/${encodeURIComponent(itemId)}/answer`, { method: "POST", body: JSON.stringify({ chosenIndex, attemptToken } satisfies QuizAnswerRequest) });
  }

  quizSetEnabled(chatId: string, enabled: boolean): Promise<QuizNextResponse> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/quiz/enabled`, { method: "PUT", body: JSON.stringify({ enabled }) });
  }

  quizDisableAll(): Promise<{ ok: boolean }> {
    return this.request("/v1/quiz/enabled", { method: "PUT", body: JSON.stringify({ enabled: false }) });
  }

  quizStatus(chatId: string): Promise<QuizStatus> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/quiz/status`);
  }

  quizRegenerate(chatId: string): Promise<QuizRegenerateResponse> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/quiz/regenerate`, { method: "POST" });
  }

  quizResetStats(chatId: string): Promise<QuizStats> {
    return this.request(`/v1/chats/${encodeURIComponent(chatId)}/quiz/stats`, { method: "DELETE" });
  }
}
