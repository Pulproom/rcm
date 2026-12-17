import { storyNowTime } from './calendar.js';
import { compareParsedStoryTimes, parseStoryTime } from './story-time.js';
import type { PromiseFirstMade } from './promise-time.js';
import type { DashboardModel as DashboardData } from './dashboard-model.js';
import { entityProminence } from './dashboard-pairs.js';
import { buildRecordChains, liveChainKey, type RecordChain } from './dashboard-records.js';
type CalendarViewState = any;
export type NowFilter = "all" | "seed" | "promise" | "belief" | "condition" | "goal" | "secret";
export type NowSort = "recent" | "stale";
/** 현재 lists live records; 지난 기록 lists chains that ended; 달력 shows the unified story calendar. */
export type NowMode = "now" | "past" | "calendar";
/** `listOnly`: on a wide screen the reader is closed and the list stands alone. */
type NowView = { mode: NowMode; selected: string; mobileDetail: boolean; listOnly?: boolean; accessEditing?: string; selection?: Set<string>; selectionBusy?: boolean; calendar?: CalendarViewState };
export type NowGroup = { owner: string | null; isPersona: boolean; rank: number; rows: NowRow[]; always?: boolean };
export type NowRow = {
  seed?: NonNullable<DashboardData["seeds"]>[number];
  id: string;
  /** The record chain this row belongs to (see record-history). */
  key: string;
  /** Earlier versions in the chain. */
  changes: number;
  /** A past version's own translation key; live rows derive theirs from type and id. */
  textKey?: string;
  endedAt?: number | null;
  deleted?: boolean;
  type: "seed" | "promise" | "belief" | "condition" | "goal" | "secret";
  text: string;
  subject?: string;
  socialRelation?: { kind: string; target: string };
  predicate?: string;
  holder?: string;
  polarity?: string;
  promisor?: string;
  promisee?: string;
  promiseStatus?: string;
  scheduledFor?: string;
  firstMade?: PromiseFirstMade;
  /** Promise kept in the main-model packet whatever its status ("계속 기억"). */
  pinned?: boolean;
  alwaysInject?: boolean;
  lastMention: { ordinal: number | null; storyTime: string | null };
  overdue: boolean;
};

type OwnedNowRow = NowRow & { owner: string | null; ownerRank: number };

const FILTERS: NowFilter[] = ["all", "seed", "promise", "belief", "condition", "goal", "secret"];
const normalizeName = (value: unknown): string => String(value ?? "").normalize("NFKC").trim().toLocaleLowerCase();
const escapeHtml = (value: unknown): string => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#039;");

const entityName = (entity: any): string => String(entity?.name ?? entity?.displayName ?? "").trim();
const entityNames = (entity: any): string[] => [entityName(entity), ...(Array.isArray(entity?.aliases) ? entity.aliases : [])]
  .map(normalizeName).filter(Boolean);
const lastMention = (item: any): NowRow["lastMention"] => ({
  ordinal: Number.isFinite(Number(item?.lastMention?.ordinal)) && item?.lastMention?.ordinal !== null
    ? Number(item.lastMention.ordinal)
    : null,
  storyTime: String(item?.lastMention?.storyTime ?? "").trim() || null,
});

const currentStoryTime = (data: DashboardData): string | null => {
  const now = storyNowTime(data.storyNow);
  if (now) return now;
  let current: string | null = null;
  for (const memory of data.memories ?? []) {
    if (memory?.active === false) continue;
    const candidate = String(memory?.story_time_normalized ?? "").trim();
    if (!candidate) continue;
    const parsed = parseStoryTime(candidate);
    if (parsed.calendar === "unknown") continue;
    if (current === null || (compareParsedStoryTimes(parseStoryTime(current), parsed) ?? 0) < 0) current = candidate;
  }
  return current;
};

export function isPromiseOverdue(scheduledFor: string | null, storyTime: string | null): boolean {
  if (!scheduledFor || !storyTime) return false;
  const compared = compareParsedStoryTimes(parseStoryTime(scheduledFor), parseStoryTime(storyTime));
  return compared !== null && compared < 0;
}

export function pendingAttentionCount(data: Partial<Pick<DashboardData, "pendingReviews" | "extractionAudits" | "reconciliationReviews" | "conflicts">>): number {
  const reported = Number(data.pendingReviews);
  if (Number.isFinite(reported)) return Math.max(0, reported);
  return (data.extractionAudits ?? []).filter((item: any) => (item?.status === "pending_review" || item?.status === "failed") && item?.evidenceReview?.blocking !== false).length
    + (data.extractionAudits ?? []).reduce((count: number, audit: any) => count + (audit.smallReviews ?? []).filter((item: any) => item.status === "pending").length, 0)
    + (data.reconciliationReviews ?? []).filter((item: any) => item?.status === "pending").length
    + (data.conflicts ?? []).filter((item: any) => item?.status === "pending").length;
}

export function buildNowPage(
  data: DashboardData,
  personaEntity: string | null,
  filter: NowFilter,
  sort: NowSort,
  mode: NowMode = "now",
): { groups: NowGroup[]; counts: Record<NowFilter, number>; pendingAttention: number; chains: Map<string, RecordChain> } {
  const personaName = normalizeName(personaEntity);
  const owners = new Map<string, { name: string; rank: number; isPersona: boolean }>();
  for (const entity of data.entities ?? []) {
    const name = entityName(entity);
    if (!name) continue;
    const isPersona = Boolean(personaName) && entityNames(entity).includes(personaName);
    const owner = { name, rank: entityProminence(entity), isPersona };
    for (const alias of entityNames(entity)) if (!owners.has(alias) || isPersona) owners.set(alias, owner);
  }
  if (personaEntity && !owners.has(personaName)) owners.set(personaName, { name: personaEntity, rank: 0, isPersona: true });

  const ownerFor = (value: unknown): Pick<OwnedNowRow, "owner" | "ownerRank"> & { isPersona: boolean } => {
    const entity = owners.get(normalizeName(value));
    return entity
      ? { owner: entity.name, ownerRank: entity.rank, isPersona: entity.isPersona }
      : { owner: null, ownerRank: 3, isPersona: false };
  };
  const storyTime = currentStoryTime(data);
  const chains = buildRecordChains(data);
  const changes = (key: string): number => Math.max(0, (chains.get(key)?.versions.length ?? 1) - 1);
  const rows: OwnedNowRow[] = [];
  const pinnedPromises = new Set((data.promises ?? []).filter((item: any) => Boolean(item?.pinned)).map((item: any) => String(item?.id ?? "")));
  if (mode === "past") {
    for (const chain of chains.values()) {
      const top = chain.versions[0];
      if (chain.current || !top) continue;
      const item = top.item;
      const owner = ownerFor(chain.owner);
      const ended = chain.endedAt ?? top.from;
      rows.push({
        id: chain.kind === "promise" ? String(item?.promise_id ?? item?.id ?? "") : top.id, key: chain.key, changes: chain.versions.length - 1, textKey: top.textKey, endedAt: chain.endedAt, deleted: Boolean(top.deleted),
        type: chain.type, text: top.text, subject: String(item?.subject ?? ""), predicate: String(item?.predicate ?? ""),
        socialRelation: item?.socialRelation,
        holder: String(item?.holder ?? ""), polarity: String(item?.polarity ?? ""), promisor: String(item?.promisor ?? ""), promisee: String(item?.promisee ?? ""),
        lastMention: { ordinal: ended, storyTime: null }, overdue: false, owner: owner.owner, ownerRank: owner.ownerRank,
        pinned: chain.kind === "promise" && pinnedPromises.has(String(item?.promise_id ?? item?.id ?? "")),
        alwaysInject: chain.kind === "promise" && pinnedPromises.has(String(item?.promise_id ?? item?.id ?? "")),
      });
    }
  } else {
  for (const item of data.promises ?? []) {
    if (item?.status !== "open") continue;
    const owner = ownerFor(item?.promisor);
    rows.push({
      id: String(item?.id ?? item?.promise_key ?? ""), key: liveChainKey(chains, "promise", item), changes: changes(liveChainKey(chains, "promise", item)), type: "promise", text: String(item?.content ?? ""),
      promisor: String(item?.promisor ?? ""), promisee: String(item?.promisee ?? ""), promiseStatus: item.status,
      firstMade:item.firstMade, scheduledFor: String(item?.scheduled_for ?? ""), pinned: Boolean(item?.pinned), alwaysInject: Boolean(item?.alwaysInject ?? item?.pinned),
      lastMention: lastMention(item), overdue: item.status === "open" && isPromiseOverdue(String(item?.scheduled_for ?? "").trim() || null, storyTime),
      owner: owner.owner, ownerRank: owner.ownerRank,
    });
  }
  for (const item of data.beliefs ?? []) {
    const owner = ownerFor(item?.holder);
    rows.push({
      id: String(item?.id ?? ""), key: liveChainKey(chains, "belief", item), changes: changes(liveChainKey(chains, "belief", item)), type: "belief", text: String(item?.value ?? ""),
      alwaysInject: Boolean(item?.alwaysInject) && (!item?.status || item.status === "active"), holder: String(item?.holder ?? ""), subject: String(item?.subject ?? ""), polarity: String(item?.polarity ?? "believes"),
      lastMention: lastMention(item), overdue: false, owner: owner.owner, ownerRank: owner.ownerRank,
    });
  }
  for (const item of data.assertions ?? []) {
    const owner = ownerFor(item?.subject);
    const type = FILTERS.includes(item?.stateKind) && item.stateKind !== "seed" && item.stateKind !== "all" && item.stateKind !== "promise" && item.stateKind !== "belief"
      ? item.stateKind as "condition" | "goal" | "secret"
      : "condition";
    rows.push({
      id: String(item?.id ?? ""), key: liveChainKey(chains, "assertion", item), changes: changes(liveChainKey(chains, "assertion", item)), type, text: String(item?.value ?? ""),
      subject: String(item?.subject ?? ""), predicate: String(item?.predicate ?? ""),
      socialRelation: item?.socialRelation, alwaysInject: Boolean(item?.alwaysInject),
      lastMention: lastMention(item), overdue: false, owner: owner.owner, ownerRank: owner.ownerRank,
    });
  }
  }

  for (const seed of data.seeds ?? []) {
    if ((seed.status !== 'open') !== (mode === 'past')) continue;
    rows.push({id:seed.id,key:`seed:${seed.id}`,type:'seed',seed,text:seed.text,textKey:`${seed.memoryId}:detail:${seed.id}`,changes:0,
      lastMention:seed.lastMention,overdue:false,owner:null,ownerRank:3});
  }
  const counts = Object.fromEntries(FILTERS.map((value) => [value, value === "all" ? rows.filter(row=>row.type !== "seed").length : rows.filter((row) => row.type === value).length])) as Record<NowFilter, number>;
  const selected = filter === "all" ? rows.filter(row=>row.type !== "seed") : rows.filter((row) => row.type === filter);
  const compareRows = (left: OwnedNowRow, right: OwnedNowRow): number => {
    const leftOrdinal = left.lastMention.ordinal;
    const rightOrdinal = right.lastMention.ordinal;
    if (leftOrdinal === null || rightOrdinal === null) {
      if (leftOrdinal !== rightOrdinal) return leftOrdinal === null ? 1 : -1;
    } else if (leftOrdinal !== rightOrdinal) return sort === "stale" ? leftOrdinal - rightOrdinal : rightOrdinal - leftOrdinal;
    return left.id.localeCompare(right.id, "ko");
  };
  const grouped = new Map<string, { owner: string | null; ownerRank: number; isPersona: boolean; rows: OwnedNowRow[] }>();
  for (const row of selected.filter(row=>!row.alwaysInject)) {
    const key = row.owner === null ? "\0world" : normalizeName(row.owner);
    const group = grouped.get(key) ?? { owner: row.owner, ownerRank: row.ownerRank, isPersona: row.owner !== null && Boolean(owners.get(normalizeName(row.owner))?.isPersona), rows: [] };
    group.rows.push(row);
    grouped.set(key, group);
  }
  const groups = [...grouped.values()]
    // 주요 → 보조 → 배경 → WORLD; within a tier the persona comes first, then names.
    .sort((left, right) => left.ownerRank - right.ownerRank || Number(right.isPersona) - Number(left.isPersona) || String(left.owner ?? "").localeCompare(String(right.owner ?? ""), "ko"))
    .map((group): NowGroup => ({ owner: group.owner, isPersona: group.isPersona, rank: group.ownerRank, rows: group.rows.sort(compareRows).map(({ owner: _owner, ownerRank: _rank, ...row }) => row) }));

  const always=selected.filter(row=>row.alwaysInject).sort(compareRows);
  if (always.length) groups.unshift({owner:null,isPersona:false,rank:3,always:true,rows:always});

  return { groups, counts, pendingAttention: pendingAttentionCount(data), chains };
}

export function overduePromiseEntries(page: ReturnType<typeof buildNowPage>): Array<{ row: NowRow; owner: string | null }> {
  return page.groups.flatMap((group) => group.rows
    .filter((row) => row.type === "promise" && row.overdue && !row.alwaysInject)
    .map((row) => ({ row, owner: group.owner })));
}

