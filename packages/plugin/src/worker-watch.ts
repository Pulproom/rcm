import type { ServerClient } from "./api-client.js";
import type { RuntimeState } from "./types.js";
import { drainWorker, observeWorker } from "./worker.js";
import { isServerApiIncompatible, isServerConfigured } from "./connection.js";
import type { StatusResponse } from "./activity.js";

// One subscription per host selection. Local generation, dashboard and focus
// events can request a host scan without interrupting the network reader.
export function createWorkerWatch(state: RuntimeState, client: ServerClient, wake: () => void) {
  let session: { scope: string; controller: AbortController } | undefined;
  let retry: { server: string; at: number } | undefined;
  let workTimer: ReturnType<typeof setInterval> | undefined;
  let latest: StatusResponse | undefined;
  let changed = false;
  const server = () => JSON.stringify([state.settings.serverUrl, state.settings.serverToken]);
  const scope = () => {
    const s = state.settings;
    return JSON.stringify([server(), state.current?.chatId, s.workerPaused, s.extractionEngine,
      s.defaultChatEnabled, s.chatEnabled, s.characterEnabled, state.statusSummaryRevision]);
  };
  const stop = () => {
    session?.controller.abort();
    session = undefined;
    clearInterval(workTimer);
    workTimer = undefined;
    latest = undefined;
    changed = false;
  };
  function sync() {
    if (!client.watchWorker || state.unloaded || !isServerConfigured(state.settings) || isServerApiIncompatible(state)) {
      stop();
      return false;
    }
    const key = scope();
    if (session?.scope === key) return true;
    stop();
    if (retry?.server === server() && Date.now() < retry.at) return false;
    const controller = new AbortController();
    const { signal } = controller;
    const chatId = state.current?.chatId;
    session = { scope: key, controller };
    const current = () => !signal.aborted && !state.unloaded && key === scope();
    const fallback = () => {
      if (!current()) return;
      retry = { server: server(), at: Date.now() + 300_000 };
      stop();
      wake();
      state.requestWorkerHeartbeat?.();
    };
    // Only a fresh client request can grant the server its 45s control lease.
    // Stop renewing immediately when the global queue empties or we pause.
    const continueWork = () => {
      if (!current() || state.settings.workerPaused) return;
      if (state.settings.extractionEngine === "server") {
        void client.heartbeat(state.workerId, chatId, { waitMs: 0, signal }).catch(fallback);
      } else {
        // A backed-off lease can become eligible without a database change.
        void drainWorker(state, client);
      }
    };
    const listen = async () => {
      while (current()) {
        const start = Date.now();
        await client.watchWorker(state.workerId, chatId, signal, async result => {
          if (!current()) return;
          await observeWorker(state, client, result);
          if (!current()) { wake(); return; }
          const serverEngine = state.settings.extractionEngine === "server";
          const pending = serverEngine ? result.idleWatch?.busy : result.globalQueuedJobs;
          if (!pending || state.settings.workerPaused) {
            clearInterval(workTimer);
            workTimer = undefined;
          } else if (workTimer === undefined) {
            // observeWorker already tries the first Risu lease.
            if (serverEngine) continueWork();
            workTimer = setInterval(continueWork, 30_000);
          }
          latest = result.chatStatus && { ...result.chatStatus, worker: state.serverWorker };
          changed = true;
          wake();
        });
        // A healthy response ends at five minutes. Early EOF or a buffered
        // transport must never turn into an immediate reconnect loop.
        if (Date.now() - start < 290_000) return fallback();
      }
    };
    void listen().catch(fallback);
    return true;
  }
  return {
    sync, stop,
    get active() { return !!session; },
    get changed() { return changed; },
    refresh() { if (latest) changed = true; },
    read() { changed = false; return latest; },
  };
}
