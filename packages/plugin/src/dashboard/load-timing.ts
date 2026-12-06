import { addLog } from "../settings.js";
import type { RuntimeState } from "../types.js";

const loads = /* @__PURE__ */ new WeakMap<object, DashboardLoadTiming>();

/** All call sites are removed by __RCM_DISTRIBUTION__; no release observer remains. */
export function recordDashboardRequest(client: object, path: string, startedAt: number, body: string, header: string | null): void {
  if (!/^\/v1\/(?:health$|admin\/chats$|albums$|chats\/[^/]+\/(?:dashboard-|status|processing-history))/.test(path)) return;
  loads.get(client)?.request(startedAt, body, header);
}

export function recordDashboardHost(state: RuntimeState, duration: number): void {
  loads.get(state)?.host(duration);
}

export function recordDashboardTranslationLookup(state: RuntimeState): () => void {
  const load = loads.get(state);
  const startedAt = performance.now();
  return () => load?.translationLookup(startedAt);
}

export function recordDashboardTranslationWork(state: RuntimeState, items: number): () => void {
  const load = loads.get(state);
  const startedAt = performance.now();
  return () => load?.translationWork(items, performance.now() - startedAt);
}

export class DashboardLoadTiming {
  private hostMs = 0;
  private renderMs = 0;
  private bytes = 0;
  private serverMs = 0;
  private requests: Array<[number, number]> = [];
  private translationLookups: Array<[number, number]> = [];
  private translationNewItems = 0;
  private translationNewMs = 0;
  private pending = new Set<Promise<unknown>>();
  private translationStart?: number;
  private translationEnd = 0;
  private paintedAt = 0;
  private ready = false;
  private cancelled = false;
  private frame = 0;
  cache: "hit" | "miss" | "revalidated" = "miss";

  constructor(private readonly state: RuntimeState, private readonly client: object, private readonly screen: string,
    private readonly startedAt = performance.now()) {
    loads.get(state)?.cancel();
    loads.set(state, this);
    loads.set(client, this);
  }

  host(duration: number): void { this.hostMs += duration; }

  translationLookup(startedAt: number): void {
    this.translationLookups.push([startedAt, performance.now()]);
  }

  translationWork(items: number, duration: number): void {
    this.translationNewItems += items;
    this.translationNewMs += duration;
  }

  request(startedAt: number, body: string, header: string | null): void {
    this.requests.push([startedAt, performance.now()]);
    this.bytes += new TextEncoder().encode(body).length;
    this.serverMs += Number(header?.match(/(?:^|,\s*)total;dur=([\d.]+)/)?.[1] ?? 0);
  }

  rendered(duration: number): void {
    this.renderMs += duration;
    requestAnimationFrame(() => requestAnimationFrame(() => { this.paintedAt = performance.now(); }));
  }

  translation(task: Promise<unknown>): void {
    if (this.cancelled || this.pending.has(task)) return;
    this.translationStart ??= performance.now();
    this.pending.add(task);
    void task.finally(() => {
      this.translationEnd = performance.now();
      this.pending.delete(task);
      this.flush();
    }).catch(() => {});
  }

  complete(): void { this.ready = true; this.flush(); }

  cancel(): void {
    this.cancelled = true;
    if (this.frame) cancelAnimationFrame(this.frame);
    if (loads.get(this.state) === this) loads.delete(this.state);
    if (loads.get(this.client) === this) loads.delete(this.client);
  }

  private flush(): void {
    if (!this.ready || this.pending.size || this.cancelled) return;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      this.frame = requestAnimationFrame(() => {
        if (this.pending.size || this.cancelled) return;
        let waitMs = 0, end = 0;
        for (const [start, finish] of this.requests.sort((a, b) => a[0] - b[0])) {
          waitMs += Math.max(0, finish - Math.max(start, end));
          end = Math.max(end, finish);
        }
        const round = (value: number) => Math.round(value);
        const translateMs = this.translationStart === undefined ? 0 : this.translationEnd - this.translationStart;
        const totalMs = Math.max(this.paintedAt, this.translationEnd, this.startedAt) - this.startedAt;
        let lookupMs = 0, lookupEnd = 0;
        for (const [start, finish] of this.translationLookups.sort((a, b) => a[0] - b[0])) {
          lookupMs += Math.max(0, finish - Math.max(start, lookupEnd));
          lookupEnd = Math.max(lookupEnd, finish);
        }
        const translationLookupRequests = this.translationLookups.length;
        const translationLookupMs = round(lookupMs);
        const translationNewItems = this.translationNewItems;
        const translationNewMs = round(this.translationNewMs);
        addLog(this.state.logs, "info", `dashboard ${this.screen}: host ${round(this.hostMs)}ms, server ${round(this.serverMs)}ms (wait ${round(waitMs)}ms, ${(this.bytes / 1000).toFixed(1)}KB), render ${round(this.renderMs)}ms, translate ${round(translateMs)}ms (lookup ${translationLookupRequests} req/${translationLookupMs}ms, new ${translationNewItems} items/${translationNewMs}ms), total ${round(totalMs)}ms, cache=${this.cache}`, "DASHBOARD_TIMING");
        this.state.logs[0]!.timing = { screen: this.screen, hostMs: round(this.hostMs), serverMs: round(this.serverMs), waitMs: round(waitMs), bytes: this.bytes,
          renderMs: round(this.renderMs), translateMs: round(translateMs), translationLookupRequests, translationLookupMs,
          translationNewItems, translationNewMs, totalMs: round(totalMs), cache: this.cache };
        this.cancel();
      });
    });
  }
}
