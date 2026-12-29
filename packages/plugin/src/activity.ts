import { publishActivity, publishStatusSummary, stopDeletedHostChatWork, runBackgroundChatWrite, flushBackgroundChatWrites } from "./activity-state.js";
export { publishActivity, publishStatusSummary, subscribeActivity, stopDeletedHostChatWork } from "./activity-state.js";
import { prefetchCurrentChatTranslations } from "./dashboard.js";
import { observeSetupAttention } from "./setup-sources.js";
import { backgroundTranslationEnabled, resetBackgroundTranslationRetries, translationCooldownMs, prefetchTranslationRecords, type TranslationSource } from "./translation.js";
import { recheckHeldSources, observeCurrentHostGeneration, readCurrentChatPresence, readOptionalDashboardContext, hasHeldSourceRecheck } from "./context.js";
import { SERVER_STATUS_TIMEOUT_MS, ServerRequestError, type ServerClient } from "./api-client.js";
import type { RuntimeState } from "./types.js";
import { drainWorker, heartbeatServerWorker, reconcileAutomaticServerPause } from "./worker.js";
import { createWorkerWatch } from "./worker-watch.js";
import { ServerCompatibilityError, isServerApiIncompatible, describeServerConnectionIssue, isServerConfigured, noteServerConnectionFailure, noteServerConnectionSuccess } from "./connection.js";
import { syncQuizEnabled } from "./quiz-sync.js";
import { isChatMemoryEnabled } from "./settings.js";
import { observeServerUpdateVersion, refreshUpdateStatus } from "./updates.js";
import { currentLineageOperation, needsOpenedChatResolution, resolveOpenedChat, reconcileLineageOperation } from "./lineage-settings.js";

export interface StatusResponse {
  chat?: { id: string } | null;
  upgrade?: import('./api-client.js').UpgradeStatus;
  auxiliaryAuthFailed?: boolean;
  modelResponseDiagnostic?: import("@rcm/shared").ModelResponseDiagnostic;
    lastJobSourceRecovery?: import("@rcm/shared").SourceRecoveryMetadata;
  serverInstanceId: string;
  memoryLanguage: TranslationSource["sourceLanguage"];
  translationRevision: string;
  queuedJobs: number;
  failedJobs: number;
  blockingFailedJobs?: number;
  advisoryFailedJobs?: number;
  pendingReviews: number;
  pendingReconciliations?: number;
  waitingForAssistant?: number;
  bufferedMessages?: number;
  bufferedTurns?: number;
  bufferedSourceTokens?: number;
  extractionGroupTurns?: number;
  recoverableMessages?: number;
  historicalBackfillMessages?: number;
  ingestionState?: "historical_pending" | "managed" | "cleared";
  pendingEmbeddings: number;
  failedEmbeddings: number;
  embeddingError?: string;
  embeddingRetryAt?: number;
  progress?: NonNullable<RuntimeState["statusSummary"]>["progress"];
  initialCalibration?: NonNullable<RuntimeState["statusSummary"]>["initialCalibration"];
  lineage?: NonNullable<RuntimeState["statusSummary"]>["lineage"];
  worker: RuntimeState["serverWorker"];
  episode?: RuntimeState["episodeActivity"];
}

const IDLE_STATUS_INTERVAL_MS = 20_000;

const signature = (state: RuntimeState): string => JSON.stringify({
  summary: state.statusSummary,
  worker: state.serverWorker,
  job: state.currentJob?.id,
  busy: state.workerBusy,
  ready: state.activityReady,
  error: state.activityStatusError,
  connection: state.serverConnectionIssue,
  update: state.updateStatus,
  updateApplying: state.updateApplying,
  memoryToolRegistration: [state.memoryToolRegistration?.status, state.memoryToolRegistration?.failures],
});

function isActive(state: RuntimeState): boolean {
  const summary = state.statusSummary;
  return state.workerBusy
    || !!state.currentJob
    || (state.serverWorker?.activeCalls ?? 0) > 0
    || (state.serverWorker?.queuedJobs ?? 0) > 0
    || (summary?.queuedJobs ?? 0) > 0
    || summary?.initialCalibration?.status === "queued"
    || (summary?.pendingEmbeddings ?? 0) > 0;
}

export function installActivityCoordinator(state: RuntimeState, client: ServerClient): void {
  if (state.activityTimer) clearTimeout(state.activityTimer);
  state.activitySubscribers ??= new Set();
  state.publishActivity = () => publishActivity(state);
  state.publishStatusSummary = () => publishStatusSummary(state);
  let previous = signature(state);
  let hostSelection: string | undefined;
  const hostInventories = new Map<string, Set<string>>();
  const syncedTitles = new Map<string,string>();
  let missingTitleKey: string | undefined;
  let unloaded = false;
  let prefetchBusy = false;
  let prefetchRevision: string | undefined;
  let prefetchPending: TranslationSource[] = [];
  let prefetchNextAt = 0;
  const pendingTranslations = () => prefetchPending.length > 0 && prefetchPending[0]?.chatId === state.current?.chatId
    && backgroundTranslationEnabled(state);
  const prefetchDue = (now: number) => !prefetchBusy && now >= prefetchNextAt && !translationCooldownMs();
  // Skip only the server summary. The host scan and deferred writes still run.
  let idleStatus: { chatId: string; serverUrl: string; token: string; nextAt: number } | undefined;
  let polling = false;
  let refreshRequested = false;
  let observation: string | undefined;
  let heartbeatVersion: string | undefined;
  let combinedConnection: string | undefined;
  let combined: StatusResponse | undefined;
  let heartbeatAbort: AbortController | undefined;
  let watching = false;
  let canWatch = typeof client.heartbeat === "function";
  const fastStatus = () => Boolean(isActive(state) || state.serverWorker?.otherChatActiveJob || state.dashboardOpen
    || state.mainGeneration || state.upgradeBlocked || state.statusSummary?.upgrade?.lock || state.episodeActivity);
  const connection = () => JSON.stringify([state.settings.serverUrl, state.settings.serverToken, state.current?.chatId]);
  const quiet = () => !fastStatus() && !state.serverWorker?.globalQueuedJobs && !state.settings.workerPaused
    && !state.statusStale && !state.activityStatusError && !state.serverConnectionIssue
    && !currentLineageOperation(state) && !hasHeldSourceRecheck(state, state.current?.chatId ?? "")
    && !pendingTranslations();
  const resetQuiet = () => {
    heartbeatVersion = undefined;
    heartbeatAbort?.abort();
  };
  // Keep the host scan independent of the network wait, including same-slot copies.
  const wake = (explicit: boolean) => {
    if (unloaded || state.unloaded) return;
    if (explicit) {
      if (stream.active) stream.refresh();
      else { resetQuiet(); combined = undefined; idleStatus = undefined; }
    }
    if (polling) { refreshRequested = true; return; }
    clearTimeout(state.activityTimer);
    state.activityTimer = window.setTimeout(() => void run(), 0);
  };
  const stream = createWorkerWatch(state, client, () => wake(false));
  // Older servers and hosts that buffer responses use the versioned wait.
  const heartbeat = async () => {
    if (unloaded || state.unloaded || stream.active) return;
    const scope = connection(), revision = state.statusSummaryRevision ?? 0;
    const started = Date.now();
    const controller = new AbortController();
    // The server wakes on changes every second and renews its lease at both ends.
    // Start waiting as soon as we have a version, even in a short session.
    const waitMs = !heartbeatVersion ? 0 : watching ? 40_000 : quiet() ? 45_000 : 0;
    heartbeatAbort = controller;
    try {
      const result = await heartbeatServerWorker(state, client, waitMs
        ? { waitMs, statusVersion: heartbeatVersion, signal: controller.signal } : undefined);
      if (unloaded || state.unloaded || controller.signal.aborted || connection() !== scope) return;
      canWatch = Boolean(result?.idleWatch?.activeWait && result.chatStatus && result.idleWatch.version);
      if (!canWatch) watching = false;
      if (result?.chatStatus && (state.statusSummaryRevision ?? 0) === revision) {
        combinedConnection = scope;
        const next = result.idleWatch?.version;
        heartbeatVersion = result.idleWatch?.busy && !watching ? undefined : next;
        if (canWatch || !fastStatus()) {
          combined = { ...result.chatStatus, worker: state.serverWorker };
          observation = signature(state);
          wake(false);
        }
      } else if (!result?.chatStatus) {
        combinedConnection = undefined;
        resetQuiet();
        if (!result) { idleStatus = undefined; wake(false); }
      }
    } finally {
      if (heartbeatAbort === controller) heartbeatAbort = undefined;
      // A late local wake may cancel a wait near the 45s control-lease limit.
      // Renew immediately rather than adding another 15s after cancellation.
      // Re-arm active waits without a 15s gap. Bound rapid replies (e.g. an
      // incident still awaiting acknowledgement) to the old 1s polling rate.
      const delay = watching ? Math.max(0, started + 1_000 - Date.now()) : controller.signal.aborted && waitMs ? 0 : 15_000;
      if (!unloaded && !state.unloaded && !stream.active) state.serverHeartbeatTimer = window.setTimeout(() => void heartbeat(), delay);
    }
  };
  const readPresence = () => state.dashboardOpen && state.current ? Promise.resolve({chatId:state.current.chatId,chatTitle:state.current.chatTitle,
    inventory:{characterId:state.current.characterId,chatIds:Object.keys(state.current.chatTitles ?? {})}}) : readCurrentChatPresence();
  const poll = async (): Promise<number> => {
    // The active injection owns the host snapshots until its closing check.
    if (state.mainRequest?.preparing) return 1_000;
    const pollServerUrl = state.settings.serverUrl;
    const pollToken = state.settings.serverToken;
    const sameConnection = () => !unloaded && !state.unloaded && !state.mainRequest?.preparing
      && state.settings.serverUrl === pollServerUrl && state.settings.serverToken === pollToken;
    let requestCurrent = sameConnection;
    try {
      if (state.mainGeneration) await observeCurrentHostGeneration(state);
      // Chat switches need to update visibility even without a new RP request.
      const selection = state.dashboardOpen && state.hostChatIdentity ? `${state.hostChatIdentity.characterIndex}:${state.hostChatIdentity.chatIndex}` : await (async () => {
        const character = await risuai.getCurrentCharacterIndex();
        if (!Number.isInteger(character) || character < 0) return "none";
        const chat = await risuai.getCurrentChatIndex();
        return Number.isInteger(chat) && chat >= 0 ? `${character}:${chat}` : "none";
      })();
      // Branching/copying can replace the chat at the same host indices.
      if (!requestCurrent()) return 1_000;
      const presence = selection === "none" ? undefined : await readPresence();
      if (!requestCurrent()) {
        return 1_000;
      }
      const activeChatId = presence?.chatId;
      if (presence?.chatTitle && isServerConfigured(state.settings) && currentLineageOperation(state)?.status !== 'running') {
        const key = `${state.settings.serverUrl}\0${presence.chatId}`;
        if (key !== missingTitleKey && syncedTitles.get(key) !== presence.chatTitle) {
          await runBackgroundChatWrite(state, presence.chatId, "title", async () => {
            const result = await client.request<{ok:boolean}>(`/v1/chats/${encodeURIComponent(presence.chatId)}/title`, {
              method:'PUT',body:JSON.stringify({chatTitle:presence.chatTitle}),
            }).catch(error => { if (error instanceof ServerRequestError && error.status === 404) return {ok:false}; throw error; });
            if (result.ok) syncedTitles.set(key,presence.chatTitle!);
            else missingTitleKey = key; // Wait for registration instead of repeating a 404 on every host scan.
          });
          if (!requestCurrent()) {
            return 1_000;
          }
          const latest = await readPresence();
          if (!requestCurrent() || latest.chatId !== presence.chatId || latest.chatTitle !== presence.chatTitle) {
            return 1_000;
          }
          if (state.current?.chatId === presence.chatId) state.current.chatTitle = presence.chatTitle;
        }
      }
      if (presence?.inventory && isServerConfigured(state.settings)) {
        const { characterId, chatIds } = presence.inventory;
        const ids = new Set(chatIds);
        const removed = [...(hostInventories.get(characterId) ?? [])].filter(id => !ids.has(id));
        if (removed.length) {
          // Only disappearance from two complete inventories is authoritative.
          // Keep the archive; stop work and revoke leases before removing jobs.
          for (const id of removed) {
            const latest = await readPresence();
            if (!requestCurrent() || latest.inventory?.characterId !== characterId || latest.inventory.chatIds.includes(id)) {
              return 1_000;
            }
            await runBackgroundChatWrite(state, id, "deleted-host-chat", async () => {
              const current = await readPresence();
              if (current.inventory?.characterId !== characterId || current.inventory.chatIds.includes(id)) return;
              await stopDeletedHostChatWork(state, client, id);
            });
          }
        }
        hostInventories.set(characterId, ids);
      }
      if (selection !== hostSelection || activeChatId !== state.current?.chatId) {
        resetQuiet();
        combined = undefined;
        idleStatus = undefined;
        hostSelection = selection;
        if (activeChatId !== state.current?.chatId) {
          state.current = undefined;
          state.statusSummary = undefined;
          state.lastPrepare = undefined;
          state.chatOpen = undefined;
          state.lineageOperation = undefined;
          state.activityReady = false;
          state.episodeActivity = null;
          state.refreshStatusWidget?.();
          if (activeChatId) await readOptionalDashboardContext(state);
          publishActivity(state);
        }
      }
      if (isServerConfigured(state.settings) && !isServerApiIncompatible(state)) await flushBackgroundChatWrites(state, client);
      if (!sameConnection()) return 1_000;
      const streaming = stream.sync();
      if (streaming) {
        clearTimeout(state.serverHeartbeatTimer);
        if (heartbeatAbort) resetQuiet();
        combined = undefined;
        watching = false;
      }
      if (!isServerConfigured(state.settings)) {
        idleStatus = undefined;
        state.activityReady = true;
        state.activityStatusError = undefined;
        state.serverConnectionIssue = describeServerConnectionIssue(state.settings);
        state.serverConnectionFailureCount = 0;
        state.serverConnectionLastFailureAt = undefined;
      } else {
        if (!state.current) state.quizSynced = undefined;
        const now = Date.now();
        // Release discovery is advisory and must never make the memory server look offline.
        if (!isServerApiIncompatible(state) || state.serverConnectionIssue?.requiredUpdate !== "plugin") void refreshUpdateStatus(state, client);
        if (isServerApiIncompatible(state)) {
          idleStatus = undefined;
          const health = await client.request<{ apiRevision: number; version?: string; ok?: boolean }>("/v1/health", {}, SERVER_STATUS_TIMEOUT_MS);
          if (health.ok) observeServerUpdateVersion(state, health.version);
          const mismatch = new ServerCompatibilityError(health.apiRevision);
          if (mismatch.receivedRevision !== mismatch.expectedRevision) throw mismatch;
          state.activityReady = true;
          noteServerConnectionSuccess(state);
        } else if (state.current?.chatId && isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId)) {
          const chatId = state.current.chatId;
          if (currentLineageOperation(state)?.status === "running") {
            return 1_000;
          }
          let needsStatus = state.statusStale || hasHeldSourceRecheck(state, chatId) || (pendingTranslations() && prefetchDue(now));
          if (streaming) {
            needsStatus ||= stream.changed;
          } else {
            const currentObservation = signature(state);
            if (!watching && (!quiet() || observation !== currentObservation)) resetQuiet();
            observation = currentObservation;
            needsStatus ||= !!combined || refreshRequested || !idleStatus || idleStatus.chatId !== chatId
              || idleStatus.serverUrl !== pollServerUrl || idleStatus.token !== pollToken || (now >= idleStatus.nextAt && combinedConnection !== connection())
              || !state.activityReady || !!state.activityStatusError || !!state.serverConnectionIssue
              || (!watching && fastStatus()) || !!currentLineageOperation(state);
          }
          if (needsStatus) {
            idleStatus = undefined;
            refreshRequested = false;
            const startedRevision = state.statusSummaryRevision ?? 0;
            requestCurrent = () => sameConnection() && state.current?.chatId === chatId && (state.statusSummaryRevision ?? 0) === startedRevision;
            const cached = streaming ? stream.read() : combinedConnection === connection() ? combined : undefined;
            if (streaming && !cached) return 1_000;
            combined = undefined;
            const result = cached ?? await client.request<StatusResponse>(`/v1/chats/${encodeURIComponent(chatId)}/status`, {}, SERVER_STATUS_TIMEOUT_MS);
            if (requestCurrent() && (await readPresence()).chatId !== chatId) {
              state.statusStale = true;
              return 1_000;
            }
            if (!requestCurrent()) {
              if (streaming) stream.refresh();
              return 1_000;
            }
            const heldSource = hasHeldSourceRecheck(state, chatId);
            if (result.chat && missingTitleKey === `${pollServerUrl}\0${chatId}`) missingTitleKey = undefined;
            recheckHeldSources(state, client);
            state.statusScope = { chatId, serverUrl: pollServerUrl };
            state.statusStale = false;
            reconcileLineageOperation(state,chatId,result.lineage);
            if (needsOpenedChatResolution(state, result.initialCalibration, result.lineage)) {
              void resolveOpenedChat(state, client).catch(() => undefined); // operation owns visible errors
              return 1_000;
            }
            observeSetupAttention(state, chatId, result.initialCalibration?.status, result.lineage);
            reconcileLineageOperation(state,chatId,result.lineage);
            state.statusSummary = {
              upgrade: result.upgrade,
              queuedJobs: Number(result.queuedJobs ?? 0), failedJobs: Number(result.failedJobs ?? 0), blockingFailedJobs: Number(result.blockingFailedJobs ?? result.failedJobs ?? 0), advisoryFailedJobs: Number(result.advisoryFailedJobs ?? 0),
              pendingReviews: Number(result.pendingReviews ?? 0), pendingReconciliations: Number(result.pendingReconciliations ?? 0), waitingForAssistant: Number(result.waitingForAssistant ?? 0), bufferedMessages: Number(result.bufferedMessages ?? 0), bufferedTurns: Number(result.bufferedTurns ?? 0), bufferedSourceTokens: Number(result.bufferedSourceTokens ?? 0), extractionGroupTurns: Number(result.extractionGroupTurns ?? 6), recoverableMessages: Number(result.recoverableMessages ?? 0), historicalBackfillMessages: Number(result.historicalBackfillMessages ?? 0), ingestionState: result.ingestionState, pendingEmbeddings: Number(result.pendingEmbeddings ?? 0),
              failedEmbeddings: Number(result.failedEmbeddings ?? 0),
              embeddingError: result.embeddingError,
              embeddingRetryAt: result.embeddingRetryAt,
              auxiliaryAuthFailed: result.auxiliaryAuthFailed === true,
              modelResponseDiagnostic: result.modelResponseDiagnostic,
              lastJobSourceRecovery: result.lastJobSourceRecovery,
              progress: result.progress ? {
                manualRetry: result.progress.manualRetry === true,
                excludedMessages: Number(result.progress.excludedMessages ?? 0), processedMessages: Number(result.progress.processedMessages ?? 0), totalMessages: Number(result.progress.totalMessages ?? 0),
                processedGroups: Number(result.progress.processedGroups ?? 0), totalGroups: Number(result.progress.totalGroups ?? 0),
                failedGroups: Number(result.progress.failedGroups ?? 0), memories: Number(result.progress.memories ?? 0),
                details: Number(result.progress.details ?? 0), pendingRelationshipPairs: Number(result.progress.pendingRelationshipPairs ?? 0),
                pendingRelationshipProjectionJobs: Number(result.progress.pendingRelationshipProjectionJobs ?? 0),
                processedTasks: Number(result.progress.processedTasks ?? 0), totalTasks: Number(result.progress.totalTasks ?? 0),
                failedTasks: Number(result.progress.failedTasks ?? 0), activeStage: result.progress.activeStage,
                activeGroupOrdinal: Number(result.progress.activeGroupOrdinal ?? 0) || undefined, activeGroupTotal: Number(result.progress.activeGroupTotal ?? 0) || undefined,
                retryAttempt: Number(result.progress.retryAttempt ?? 0) || undefined, retryMax: Number(result.progress.retryMax ?? 0) || undefined,
                ledgerProcessed: Number(result.progress.ledgerProcessed ?? 0), ledgerTotal: Number(result.progress.ledgerTotal ?? 0), ledgerFailed: Number(result.progress.ledgerFailed ?? 0), downstreamWaiting: result.progress.downstreamWaiting === true,
                relationshipProcessed: Number(result.progress.relationshipProcessed ?? 0), relationshipTotal: Number(result.progress.relationshipTotal ?? 0), relationshipFailed: Number(result.progress.relationshipFailed ?? 0),
                storyProcessed: Number(result.progress.storyProcessed ?? 0), storyTotal: Number(result.progress.storyTotal ?? 0), storyPending: Number(result.progress.storyPending ?? 0), storyFailed: Number(result.progress.storyFailed ?? 0),
                llmCalls: Number(result.progress.llmCalls ?? 0), repairCalls: Number(result.progress.repairCalls ?? 0), runComplete: result.progress.runComplete === true,
                acknowledged: result.progress.acknowledged === true, backfillRunId: typeof result.progress.backfillRunId === "string" ? result.progress.backfillRunId : undefined,
              } : undefined,
              initialCalibration: result.initialCalibration,
              lineage: result.lineage,
              episode: result.episode ?? null,
            };
            state.episodeActivity = result.episode ?? null;
            if (state.upgradeBlocked?.chatId === chatId) {
              if (result.upgrade?.lock) state.upgradeBlocked.lock = result.upgrade.lock;
              else state.upgradeBlocked = undefined;
            }
            const serverUrl = state.settings.serverUrl;
            const revision = JSON.stringify([serverUrl, result.serverInstanceId, chatId, result.translationRevision, state.settings.translationProvider]);
            if (backgroundTranslationEnabled(state) && prefetchDue(now)
              && result.memoryLanguage !== "ko" && Number(result.progress?.memories ?? 0) > 0 && result.serverInstanceId
              && (revision !== prefetchRevision || prefetchPending.length > 0)) {
              prefetchBusy = true; prefetchNextAt = now + 30_000;
              const current = () => !unloaded && state.current?.chatId === chatId && state.settings.serverUrl === serverUrl
                && isChatMemoryEnabled(state.settings, chatId, state.current?.chatId === chatId ? state.current.characterId : undefined);
              if (revision !== prefetchRevision) resetBackgroundTranslationRetries(state, chatId);
              const work = revision !== prefetchRevision
                ? prefetchCurrentChatTranslations(state, client, chatId, { serverInstanceId: result.serverInstanceId, memoryLanguage: result.memoryLanguage }, current)
                : prefetchTranslationRecords(state, prefetchPending, current);
              void work.then(pending => { if (current()) { prefetchRevision = revision; prefetchPending = pending; } })
                .catch(() => undefined).finally(() => { prefetchBusy = false; });
            }
            state.serverWorker = result.worker;
            await reconcileAutomaticServerPause(state, client, {
              failedJobs: Number(result.blockingFailedJobs ?? result.failedJobs ?? 0),
              worker: result.worker,
              available: true,
            });
            if (!requestCurrent()) {
              return 1_000;
            }
            state.activityReady = true;
            noteServerConnectionSuccess(state);
            idleStatus = heldSource ? undefined : {
              chatId, serverUrl: pollServerUrl, token: pollToken, nextAt: Date.now() + IDLE_STATUS_INTERVAL_MS,
            };
            observation = signature(state);
          }
        } else if (streaming) {
          if (stream.changed) {
            stream.read();
            state.activityReady = true;
            noteServerConnectionSuccess(state);
          }
        } else {
          idleStatus = undefined;
          refreshRequested = false;
          const health = await (client.readDashboardHealth?.() ?? client.request<{ apiRevision?: number; version?: string; ok?: boolean }>("/v1/health", {}, SERVER_STATUS_TIMEOUT_MS));
          if (health.ok) observeServerUpdateVersion(state, health.version);
          if (health.apiRevision !== undefined) {
            const mismatch = new ServerCompatibilityError(health.apiRevision);
            if (mismatch.receivedRevision !== mismatch.expectedRevision) throw mismatch;
          }
          state.activityReady = true;
          noteServerConnectionSuccess(state);
        }
        if (!isServerApiIncompatible(state) && state.settings.quizEnabled) await syncQuizEnabled(state, client);
        if ((state.updateStatus?.restartRequired || state.updateApplying?.error) && (!state.updateApplying || state.updateApplying.error) && now >= (state.updateLocalRecheckAt ?? 0)) {
          state.updateLocalRecheckAt = now + 4_000;
          void refreshUpdateStatus(state, client, { remote: false, force: true });
        }
      }
    } catch (error) {
      if (!requestCurrent()) {
        return 1_000;
      }
      idleStatus = undefined;
      resetQuiet();
      state.statusStale = true;
      state.activityReady = true;
      if (!(error instanceof ServerCompatibilityError) && (error as { code?: string })?.code === "API_REVISION_MISMATCH") {
        try {
          const health = await client.request<{ apiRevision: number; version?: string; ok?: boolean }>("/v1/health", {}, SERVER_STATUS_TIMEOUT_MS);
        if (health.ok) observeServerUpdateVersion(state, health.version);
          error = new ServerCompatibilityError(health.apiRevision);
        } catch { /* Keep the authenticated protocol rejection if health is unavailable. */ }
      }
      noteServerConnectionFailure(state, state.settings, error);
    }
    const next = signature(state);
    if (next !== previous) {
      previous = next;
      publishActivity(state);
    } else state.refreshStatusWidget?.();
    return isServerApiIncompatible(state) ? 4_000 : isActive(state) ? 1_000 : 4_000;
  };

  const run = async () => {
    if (unloaded || state.unloaded) return;
    polling = true;
    // The in-flight status may have set a new deadline after the wake.
    if (refreshRequested) idleStatus = undefined;
    refreshRequested = false;
    let delay = 4_000;
    try { delay = await poll(); }
    finally {
      polling = false;
      if (!unloaded && !state.unloaded) {
        // Keep the host scan on its own clock. Only the network read moves to
        // the existing heartbeat, after the initial or explicit status read.
        const watch = !stream.active && canWatch && fastStatus() && !!idleStatus && !state.settings.workerPaused
          && !state.statusStale && !state.serverConnectionIssue && !state.activityStatusError;
        if (watch !== watching) {
          watching = watch;
          resetQuiet();
          if (watch && !heartbeatAbort) {
            clearTimeout(state.serverHeartbeatTimer);
            state.serverHeartbeatTimer = window.setTimeout(() => void heartbeat(), 0);
          }
        }
        state.activityTimer = window.setTimeout(() => void run(), refreshRequested ? 0 : delay);
      }
    }
  };
  state.requestActivityRefresh = () => wake(true);
  // A live wait already watches the queue. Reuse its renewal instead of
  // starting a second heartbeat from the generation or visibility hooks.
  if (typeof client.heartbeat === "function") state.requestWorkerHeartbeat = () => {
    if (unloaded || state.unloaded || stream.active || heartbeatAbort || watching) return;
    clearTimeout(state.serverHeartbeatTimer);
    state.serverHeartbeatTimer = window.setTimeout(() => void heartbeat(), 0);
  };
  const wakeWorker = () => {
    if (!stream.active) return drainWorker(state, client);
  };
  const visible = () => {
    if (document.visibilityState !== "visible") return;
    state.requestActivityRefresh?.();
    if (!state.mainRequest?.preparing) void observeCurrentHostGeneration(state).then(wakeWorker);
  };
  const online = () => { state.requestActivityRefresh?.(); void wakeWorker(); };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", visible);
  window.addEventListener?.("online", online);
  if (typeof client.heartbeat === "function") {
    clearTimeout(state.serverHeartbeatTimer);
    state.serverHeartbeatTimer = window.setTimeout(() => void heartbeat(), 15_000);
  }
  void run();
  void risuai.onUnload(() => {
    unloaded = true;
    stream.stop();
    clearTimeout(state.activityTimer);
    clearTimeout(state.serverHeartbeatTimer);
    heartbeatAbort?.abort();
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", visible);
    window.removeEventListener?.("online", online);
    state.requestActivityRefresh = undefined;
    state.requestWorkerHeartbeat = undefined;
  });
}
