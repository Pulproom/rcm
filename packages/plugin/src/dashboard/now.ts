import { formatStoryTime, compareParsedStoryTimes, parseStoryTime, formatPromiseTime, type PromiseFirstMade } from "@rcm/shared";
import type { DashboardData } from "../dashboard.js";
import { displayText } from "../translation.js";
import type { TranslationDisplay } from "../types.js";
import { entityProminence, pairKey } from "./pairs.js";
import { sceneLocator, type SceneRef } from "./scenes.js";
import { btn, empty, fold, icon, menu, signalIcon, type MenuItem } from "./film/ui.js";
import type { ServerClient } from "../api-client.js";
import { assertionChainKey, buildRecordChains, liveChainKey, renderRecordDetail, type RecordChain } from "./record-history.js";
import { nameHtml, personLabels } from "./film/names.js";
import { renderCalendarTab, type CalendarViewState } from "./calendar.js";

export type NowFilter = "all" | "seed" | "promise" | "belief" | "condition" | "goal" | "secret";
export type NowSort = "recent" | "stale";
/** 현재 lists live records; 지난 기록 lists chains that ended; 달력 shows the unified story calendar. */
export type NowMode = "now" | "past" | "calendar";
/** `listOnly`: on a wide screen the reader is closed and the list stands alone. */
export type NowView = { mode: NowMode; selected: string; mobileDetail: boolean; listOnly?: boolean; accessEditing?: string; selection?: Set<string>; selectionBusy?: boolean; calendar?: CalendarViewState };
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

export async function runPromiseStatusMutation(
  inFlight: Set<string>,
  promiseId: string,
  mutation: () => Promise<unknown>,
  onBusyChange: () => void,
): Promise<boolean> {
  if (!promiseId || inFlight.has(promiseId)) return false;
  inFlight.add(promiseId);
  try {
    onBusyChange();
    await mutation();
    return true;
  } finally {
    inFlight.delete(promiseId);
    onBusyChange();
  }
}

/** Patch the rendered ledger only after the server accepts the change. No reload
 * or view reset: both the list and open reader use these same current objects. */
export async function toggleNowAlwaysInject(client: Pick<ServerClient, 'request'>, data: DashboardData, chatId: string,
  kind: string, id: string, enabled: boolean): Promise<number> {
  const result=await client.request<{alwaysInjectCount:number}>(`/v1/chats/${encodeURIComponent(chatId)}/world-state/always-inject`, {
    method:'PATCH',body:JSON.stringify({kind,id,alwaysInject:enabled}),
  });
  const items=kind === 'promise' ? data.promises : kind === 'belief' ? data.beliefs : data.assertions;
  const item=items.find(item=>String(item.id) === id);
  if (item) { item.alwaysInject=enabled; if (kind === 'promise') item.pinned=enabled; }
  data.nowAlwaysInjectCount=result.alwaysInjectCount;
  return result.alwaysInjectCount;
}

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

export { buildNowPage, overduePromiseEntries, pendingAttentionCount, isPromiseOverdue } from "@rcm/shared";
import { buildNowPage, overduePromiseEntries, pendingAttentionCount, isPromiseOverdue } from "@rcm/shared";
const FILTER_ICONS: Record<NowFilter, string> = {
  all: "clip", seed: "sprout", promise: "check", belief: "eye", condition: "pencil", goal: "landmark", secret: "inactive",
};
const FILTER_LABELS: Record<NowFilter, string> = {
  all: "전체", seed: "복선", promise: "약속", belief: "인식", condition: "상태", goal: "목표", secret: "비밀",
};
const RANK_LABELS: Record<number, string> = { 0: "주요", 1: "보조", 2: "배경" };
const TYPE_LABELS: Record<NowRow["type"], string> = {
  seed: "복선", promise: "약속", belief: "인식", condition: "상태", goal: "목표", secret: "비밀",
};

/** The scene of the last mention, opening that memory on the timeline. */
const renderMention = (scene: SceneRef | null): string => scene
  ? `<button class="linkbtn" type="button" data-action="open-timeline-memory" data-memory-id="${escapeHtml(scene.memoryId)}">${escapeHtml(scene.label)}</button>`
  : "";

const seedRecall = (seed: NonNullable<NowRow['seed']>): string => seed.turnsSinceLastDelivery === null
  ? '아직 안 떠올림' : `떠올림 · ${seed.turnsSinceLastDelivery}턴 전`;

function renderSeedDetail(row: NowRow, sceneAt: (target: unknown) => SceneRef | null, translations: ReadonlyMap<string,string>, display: TranslationDisplay, busy: boolean, label: (name: string) => string): string {
  const seed=row.seed!;
  const actions=menu({label:'복선 더보기',items:[{label:'삭제',icon:'delete',action:'edit-seed',data:{id:row.id,operation:'delete'},danger:true,disabled:busy}]});
  const state=seed.status === 'open' ? '열림' : seed.status === 'fulfilled' ? `회수 · ${renderMention(sceneAt(seed.closureOrdinal))}` : seed.autoClosed ? '자동 닫음' : '닫음';
  return `<article class="reader rec seed-rec"><div class="reader__bar">${btn('현재',{kind:'quiet',icon:'back',action:'now-back',hit:true})}<div class="reader__acts">${actions}</div></div><p class="rec-who"><span class="seed-kind">${icon('sprout')}복선</span></p><h2 class="reader__title seed-title">${rowText(row,translations,display)}</h2><div class="rec-now"><dl class="rec-now__meta"><div><dt>상태</dt><dd>${state}</dd></div><div><dt>알아챈 사람</dt><dd>${escapeHtml(seed.noticedBy.map(label).join(', ') || '기록 없음')}</dd></div><div><dt>장면</dt><dd>${renderMention(sceneAt(seed.memoryId) ?? sceneAt(seed.lastMention.ordinal))}</dd></div><div><dt>떠올림</dt><dd>${seed.deliveryCount ? `${seed.deliveryCount}번 · 마지막 ${seed.turnsSinceLastDelivery}턴 전` : '아직 없어요'}</dd></div></dl></div><div class="seed-acts">${btn(seed.status === 'open' ? '닫기' : '다시 열기',{kind:'secondary',icon:seed.status === 'open' ? 'inactive' : 'refresh',action:'edit-seed',data:{id:row.id,operation:seed.status === 'open' ? 'close' : 'reopen'},disabled:busy})}</div>${seed.status === 'open' ? '<p class="seed-foot">닫으면 지난 기록으로 옮겨요. 장면 기억은 그대로예요.</p>' : ''}</article>`;
}

function renderSelection(rows: NowRow[], view: NowView): string {
  const selected=rows.filter(row=>view.selection?.has(row.key) && row.type !== 'promise');
  const n=selected.length, past=view.mode === 'past';
  const reopen=n>0 && selected.every(row=>row.type === 'seed');
  return `<div class="org-sel now-sel" aria-live="polite"><div class="org-sel__sum"><b>${n}개 선택</b><span>${past ? '복선은 다시 열 수 있어요' : '끝내면 지난 기록으로 옮겨요'}</span></div><div class="org-sel__acts">${btn(`${n}개 ${past ? '다시 열기' : '끝내기'}`,{kind:'primary',action:'now-cleanup',data:{operation:past ? 'reopen' : 'end'},disabled:Boolean(view.selectionBusy) || (past ? !reopen : !n)})}${btn('삭제',{kind:'danger',action:'now-cleanup',data:{operation:'delete'},disabled:!n || view.selectionBusy})}</div></div>`;
}

const POLARITY_LABELS: Record<string, string> = { believes: "믿음", suspects: "의심", denies: "부정", knows: "앎", heard: "전해 들음" };

/** Rows grouped under a person omit that person; ungrouped (world) rows must name their own subject. */
const rowLead = (row: NowRow, owner: string | null, translations: ReadonlyMap<string, string>, display: TranslationDisplay, label: (name: string) => string): string => {
  const predicate = row.predicate ? displayText(row.predicate, translations.get(`assertion-predicate:${row.id}`), display) : "";
  return row.type === "seed" ? escapeHtml(row.seed?.noticedBy.map(label).join(", ")) : row.type === "promise"
    ? `${row.promisor ? `${escapeHtml(label(row.promisor))} ` : ""}→ ${escapeHtml(label(row.promisee ?? ""))}`
    : row.type === "belief"
      ? `${row.holder ? `${escapeHtml(label(row.holder))} → ` : ""}${escapeHtml(label(row.subject ?? ""))}`
      : owner === null
        ? [row.subject ? escapeHtml(label(row.subject)) : "", predicate].filter(Boolean).join(" · ")
        : predicate || escapeHtml(label(row.subject ?? ""));
};

const rowText = (row: NowRow, translations: ReadonlyMap<string, string>, display: TranslationDisplay): string => {
  const translationKey = row.textKey ?? (row.type === "promise" ? `promise:${row.id}` : row.type === "belief" ? `belief:${row.id}` : `assertion:${row.id}`);
  return displayText(row.text || "내용 없음", row.seed?.userEdited ? undefined : translations.get(translationKey), display);
};

/**
 * One current record: its kind and who, the text, then where it was last seen. The record's verbs live in its
 * detail; only a promise keeps a way to settle it from the list (the phone's ring, Film's verbs when overdue).
 */
const renderRow = (
  row: NowRow,
  owner: string | null,
  promiseStatusBusy: boolean,
  translations: ReadonlyMap<string, string>,
  display: TranslationDisplay,
  opts: { personLabel: (name: string) => string; verbsVisible: boolean; sceneAt?: (target: unknown) => SceneRef | null; selected?: boolean; past?: boolean; selection?: Set<string>; selectionBusy?: boolean },
): string => {
  const id = row.id;
  const selecting=Boolean(opts.selection);
  const check=selecting ? `<label class="org-check nr__check"><input type="checkbox" data-action="now-check" data-key="${escapeHtml(row.key)}" aria-label="${row.type === 'promise' ? '약속은 여기서 정리하지 않아요' : `선택: ${escapeHtml(row.text)}`}"${opts.selection?.has(row.key) ? ' checked' : ''}${row.type === 'promise' || opts.selectionBusy ? ' disabled' : ''}></label>` : '';
  if (row.type === 'seed' && row.seed) {
    const seed=row.seed;
    const status=seed.status === 'open' ? `<span class="seed-when${seed.deliveryCount ? '' : ' is-new'}">${seedRecall(seed)}</span>`
      : seed.status === 'fulfilled' ? `<span class="seed-st is-paid">${icon('check')}회수</span>${renderMention(opts.sceneAt?.(seed.closureOrdinal) ?? null) ? ` · ${renderMention(opts.sceneAt?.(seed.closureOrdinal) ?? null)}` : ''}` : `<span class="seed-st">${seed.autoClosed ? '자동 닫음' : '닫음'}</span>`;
    return `<div class="nr nr--seed${opts.selected ? ' is-selected' : ''}${selecting ? ' is-pickable' : ''}${opts.past ? ' is-closed' : ''}" data-kind="seed">${check}<span class="seed-ic" aria-hidden="true">${icon('sprout')}</span><button class="nr__what" type="button" data-action="select-now-record" data-key="${escapeHtml(row.key)}"${opts.selected ? ' aria-current="true"' : ''}><span class="nr__k"><b class="nr__kind">복선</b> · ${escapeHtml(seed.noticedBy.map(opts.personLabel).join(', '))}</span><span class="nr__t">${rowText(row,translations,display)}</span></button><span class="nr__m">${status}${seed.status === "fulfilled" ? "" : ` · ${renderMention(opts.sceneAt?.(seed.memoryId) ?? opts.sceneAt?.(seed.lastMention.ordinal) ?? null)}`}</span></div>`;
  }
  // A finished promise has nothing left to decide.
  const promiseVerbs = row.type === "promise" && (!row.promiseStatus || row.promiseStatus === "open") && !opts.past && !selecting
    ? [
      { label: "지켜짐", icon: "check", action: "edit-world", data: { kind: "promise", id, status: "kept" }, disabled: promiseStatusBusy },
      { label: "깨짐", icon: "close", action: "edit-world", data: { kind: "promise", id, status: "broken" }, disabled: promiseStatusBusy },
    ]
    : [];
  // The phone skin reads promises like Reminders: a ring on the left holds 지켜짐/깨짐.
  const ring = promiseVerbs.length
    ? `<span class="nr__ring">${menu({ label: "약속 처리", items: promiseVerbs, trigger: { icon: "ring", className: "ring" } })}</span>`
    : "";
  const verbs = opts.verbsVisible && !ring && promiseVerbs.length
    ? `<span class="nr__acts">${promiseVerbs.map((verb) => btn(verb.label, { kind: "quiet", icon: verb.icon, action: verb.action, data: verb.data, disabled: verb.disabled, hit: true })).join("")}</span>`
    : "";
  const polarity = row.type === "belief" && row.polarity && row.polarity !== "believes" ? escapeHtml(POLARITY_LABELS[row.polarity] ?? row.polarity) : "";
  const endedScene = opts.past && row.endedAt !== undefined && row.endedAt !== null ? opts.sceneAt?.(row.endedAt) ?? null : null;
  const ended = !opts.past ? "" : row.deleted ? "직접 삭제함" : (endedScene?.number !== undefined ? `S#${endedScene.number}에 끝남` : "끝남");
  const changed = row.changes > 0 ? `<span class="chg-n">${icon("clock")}${row.changes}번 바뀜</span>` : "";
  const origin=row.firstMade ? formatPromiseTime(row.firstMade,'ko') : '';
  const made=origin ? `처음 약속 · ${escapeHtml(origin)}` : '';
  const relation = !row.socialRelation ? "" : row.socialRelation.kind === "interpersonal"
    ? btn("관계", { kind: "quiet", action: "open-relationship", data: { key: pairKey(row.subject ?? "", row.socialRelation.target) } })
    : btn("관계", { kind: "quiet", action: "open-relationship-person", data: { personName: row.subject ?? "" } });
  const meta = [polarity, made, row.scheduledFor && !opts.past ? `예정 · ${escapeHtml(formatStoryTime(row.scheduledFor))}` : "", opts.past ? escapeHtml(ended) : renderMention(opts.sceneAt?.(row.lastMention.ordinal) ?? null), row.overdue ? '<span class="is-due">예정 시각 지남</span>' : "", changed].filter(Boolean).join(" · ");
  // Every row reads the same: kind and who on a small line, then the text, then where it was seen.
  const lead = rowLead(row, owner, translations, display, opts.personLabel);
  const head = `<span class="nr__k">${row.alwaysInject ? signalIcon('pin','항상 전달') : ""}<b class="nr__kind">${TYPE_LABELS[row.type]}</b>${lead ? ` · ${lead}` : ""}</span>`;
  // A row opens its own record; selecting the open one again closes the reader.
  const what = `<button class="nr__what" type="button" data-action="select-now-record" data-key="${escapeHtml(row.key)}"${opts.selected ? ' aria-current="true"' : ""}>${head}<span class="nr__t">${rowText(row, translations, display)}</span></button>`;
  return `<div class="nr${selecting ? ` is-pickable${row.type === 'promise' ? ' is-locked' : ''}` : ''}${row.overdue ? " is-due" : ""}${opts.selected ? " is-selected" : ""}${ring ? " has-ring" : ""}" data-kind="${row.type}">${check}${ring}${what}${meta || relation ? `<span class="nr__m">${[relation, meta].filter(Boolean).join(" · ")}</span>` : ""}${verbs}</div>`;
};

/** Rows shown before a person's group folds; the most recent mentions come first. */
const GROUP_LIMIT = 5;

export function renderNowPage(
  data: DashboardData,
  personaEntity: string | null,
  filter: NowFilter,
  sort: NowSort,
  promiseStatusInFlight: ReadonlySet<string> = new Set(),
  translations: ReadonlyMap<string, string> = new Map(),
  display: TranslationDisplay = "en",
  view: NowView = { mode: "now", selected: "", mobileDetail: false, listOnly: false },
): string {
  const past = view.mode === "past";
  const page = buildNowPage(data, personaEntity, filter, sort, view.mode);
  const personLabel = personLabels(data.entities ?? []);
  const sceneAt = sceneLocator(data.memories ?? [], (time) => formatStoryTime(time, true));
  const attention = page.pendingAttention > 0 && !past && filter !== "seed" && !view.selection
    ? `<button type="button" class="now-note" data-action="open-now-attention">확인할 기록 <b>${page.pendingAttention}건</b><span>관리로${icon("chevron")}</span></button>`
    : "";
  const ledgerMenu = menu({ label: "현재 기록 추가", trigger: { icon: "add", className: "now-add" }, items: [
    // On the 목표 or 비밀 filter, adding starts as that kind.
    { label: `${filter === "goal" ? "목표" : filter === "secret" ? "비밀" : "상태"} 추가`, icon: "add", action: "new-world", data: { kind: "assertion", stateKind: filter === "goal" || filter === "secret" ? filter : "condition" } },
    { label: "인식 추가", icon: "add", action: "new-world", data: { kind: "belief" } },
    { label: "약속 추가", icon: "add", action: "new-world", data: { kind: "promise" } },
  ] });
  const modes = `<div class="seg now-mode" role="group" aria-label="기록 범위">${([["now", "현재"], ["past", "지난 기록"], ["calendar", "달력"]] as const).map(([value, label]) => `<button type="button" data-action="now-mode" data-value="${value}" aria-pressed="${view.mode === value}">${label}</button>`).join("")}</div>`;
  if (view.mode === "calendar") {
    return renderCalendarTab(data, view.calendar ?? {}, translations, display, modes);
  }
  // One row of kinds, pinned with the range above the list; an empty kind stays, dimmed.
  const chips = `<div class="now-chips" data-preserve-scroll="now-chips" role="group" aria-label="현재 기록 필터">${FILTERS.map((value) => `<button type="button" class="now-chip${page.counts[value] ? "" : " is-empty"}" data-kind="${value}" data-action="now-filter" data-value="${value}" aria-pressed="${filter === value}"><span class="now-chip__ic" aria-hidden="true">${icon(FILTER_ICONS[value])}</span>${FILTER_LABELS[value]}<span class="n">${page.counts[value]}</span></button>`).join("")}</div>`;
  const sortLabels: Record<NowSort, string> = { recent: "최근 언급 순", stale: "오래 언급 안 된 순" };
  // The select sits invisibly over its label, so the bar shows a quiet link while the platform picker does the choosing.
  const sortControl = past ? "" : `<label class="now-sort">${icon("swap")}<span class="now-sort__t">${sortLabels[sort]}</span><select data-action="now-sort" aria-label="정렬">${(Object.keys(sortLabels) as NowSort[]).map((value) => `<option value="${value}" ${sort === value ? "selected" : ""}>${sortLabels[value]}</option>`).join("")}</select></label>`;
  const busy = (row: NowRow) => row.type === "promise" && promiseStatusInFlight.has(row.id);
  // Overdue promises ask for a decision, so they lead the page; they leave their person's group so nothing shows twice.
  const due = past || view.selection ? [] : overduePromiseEntries(page);
  const listedGroups=page.groups.flatMap((group) => group.rows.filter((row) => view.selection || row.alwaysInject || !row.overdue));
  const ordered = [...listedGroups.filter(row=>row.alwaysInject), ...due.map(({ row }) => row), ...listedGroups.filter(row=>!row.alwaysInject)];
  // On a wide screen the reader shows the first record until another is chosen, unless the list was asked for alone.
  const selected = view.listOnly ? "" : view.selected || ordered[0]?.key || "";
  const rowOpts = (row: NowRow, verbsVisible: boolean) => ({ personLabel, verbsVisible, sceneAt, selected: row.key === selected, past, selection:view.selection, selectionBusy:view.selectionBusy });
  const dueSection = due.length
    ? `<section class="who who--due"><h2 class="who-h">기한 지난 약속<span class="n">${due.length}</span></h2>${due.map(({ row, owner }) => renderRow(row, owner, busy(row), translations, display, rowOpts(row, true))).join("")}</section>`
    : "";
  const groups = page.groups.map((group) => {
    const rows = group.rows.filter((row) => view.selection || row.alwaysInject || !row.overdue);
    if (!rows.length) return "";
    if (group.always) return "";
    if (filter === 'seed') return `<section class="who seedbook">${rows.map(row=>renderRow(row,null,false,translations,display,rowOpts(row,false))).join('')}</section>`;
    const rank = group.owner === null ? "" : [group.isPersona ? "페르소나" : "", RANK_LABELS[group.rank] ?? ""].filter(Boolean).join(" · ");
    // World facts are one more lead in the call sheet, credited like a person.
    const head = nameHtml(group.owner ? personLabel(group.owner) : "World");
    const rendered = rows.map((row) => renderRow(row, group.owner, busy(row), translations, display, rowOpts(row, false)));
    const rest = rendered.slice(GROUP_LIMIT);
    const keepOpen = rows.slice(GROUP_LIMIT).some((row) => row.key === selected && view.mobileDetail);
    const more = rest.length ? fold("더 보기", rest.join(""), { role: "more", count: rest.length, open: keepOpen, preserveKey: `now-group:${group.owner ?? "world"}:${filter}:${view.mode}` }) : "";
    return `<section class="who"><h2 class="who-h">${head}<span class="n">${[rank, `${rows.length}`].filter(Boolean).join(" · ")}</span></h2>${rendered.slice(0, GROUP_LIMIT).join("")}${more}</section>`;
  }).join("");
  const alwaysGroup=page.groups.find(group=>group.always);
  const alwaysSection=alwaysGroup ? `<section class="who">${alwaysGroup.rows.map(row=>renderRow(row,null,busy(row),translations,display,rowOpts(row,true))).join('')}</section>` : '';
  const body = alwaysSection + dueSection + groups;
  const hint = filter === 'seed' ? `<p class="now-hint seed-hint">${past ? '회수됐거나 닫은 복선이에요.' : `${icon('sprout')}<span>열린 복선이 가끔 기억 속에 섞여 떠올라요.</span>`}</p>` : "";
  const emptyList = past ? empty("끝난 기록이 없어요", "상태·인식이 끝나거나 약속이 마무리되면 여기에 모여요.") : empty("표시할 현재 기록이 없어요", "대화에서 약속·인식·상태가 생기면 인물별로 모여요.");
  const chain = ordered.some(row => row.key === selected) ? page.chains.get(selected) : undefined;
  const seedRow=ordered.find(row=>row.key === selected && row.type === "seed");
  const detail = seedRow ? renderSeedDetail(seedRow,sceneAt,translations,display,Boolean(view.selectionBusy),personLabel) : chain ? renderRecordDetail(chain, data, { alwaysInject:ordered.find(row=>row.key === selected)?.alwaysInject, accessEditing: view.accessEditing, translations, display, back: past ? "지난 기록" : "현재", actions: detailActions(chain, data, busy), fact: beliefFact(chain, data) }) : "";
  // Title, then the range and kinds as one pinned bar, then the list and the record scrolling on their own.
  const bar = `<div class="now-bar">${modes}${chips}<span class="now-bar__end">${sortControl}${past || view.selection ? "" : ledgerMenu}${btn(view.selection ? "취소" : "선택",{kind:"quiet",action:"now-select",disabled:view.selectionBusy}).replace('class="',`class="now-select${view.selection ? " is-on" : ""} `)}</span></div>`;
  const state = `${view.mobileDetail && (detail || view.selected) ? " is-detail" : ""}${view.listOnly ? " is-list-only" : ""}`;
  return `<div class="worldbook nowbook${state}"><h1 class="pagetitle">현재</h1>${bar}<div class="split"><div class="listcol"><div class="now-rows" data-preserve-scroll="now-list:${view.mode}">${attention}${hint}${body || (filter === "seed" ? empty(past ? "지난 복선이 없어요" : "열린 복선이 없어요", "대화 속 작은 개인적 순간이 여기에 모여요.") : emptyList)}${view.selection ? renderSelection(ordered,view) : ""}</div></div><div class="readercol" data-preserve-scroll="reader:now:${escapeHtml(selected)}">${detail || (view.selected ? empty("기록이 바뀌었거나 더 이상 없어요", "현재 목록에서 다른 기록을 고를 수 있어요.") : empty("기록을 골라 주세요", "목록에서 기록을 고르면 지금 내용과 변화가 열려요."))}</div></div></div>`;
}

/** The verbs of the open record: a live one is edited or ended in place; a finished one can only be deleted when it was wrong. */
function detailActions(chain: RecordChain, data: DashboardData, busy: (row: NowRow) => boolean): Array<MenuItem | "sep"> {
  const live = chain.current;
  const top = chain.versions[0];
  const id = String(live?.id ?? (chain.kind === "promise" ? top?.item?.promise_id ?? top?.item?.id : top?.id) ?? "");
  if (!id) return [];
  const kind = chain.kind;
  const recordData = { kind, id, ...((live ?? top?.item)?.socialRelation ? { social: "true" } : {}) };
  if (top?.deleted) return [];
  const promise = kind === 'promise' ? data.promises.find((item:any)=>String(item.id)===id) : undefined;
  const deliveryItem = live && (kind !== 'belief' || !live.status || live.status === 'active') ? live
    : promise?.status !== 'invalidated' ? promise : undefined;
  const delivery: Array<MenuItem | 'sep'> = deliveryItem ? [{
    label: (deliveryItem.alwaysInject ?? deliveryItem.pinned) ? '항상 전달 해제' : '항상 전달', icon:'pin',
    action:'toggle-now-always-inject', data:{kind,id,value:String(!(deliveryItem.alwaysInject ?? deliveryItem.pinned))},
    count:String(data.nowAlwaysInjectCount ?? 0),
  }, 'sep'] : [];
  // A finished promise is still a row: it can be corrected or reopened.
  if (!live && kind === "promise" && (data.promises ?? []).some((promise: any) => String(promise?.id) === id)) return [
    ...delivery,
    { label: "수정", icon: "edit", action: "edit-world", data: { kind, id } },
    "sep",
    { label: "삭제", icon: "delete", action: "delete-world", data: { kind, id }, danger: true },
  ];
  if (!live) return [{ label: "삭제", icon: "delete", action: "delete-world", data: { kind, id }, danger: true }];
  const promiseBusy = kind === "promise" && busy({ id, type: "promise" } as NowRow);
  return [
    ...delivery,
    ...(kind === "promise" ? [
      { label: "지켜짐", icon: "check", action: "edit-world", data: { kind, id, status: "kept" }, disabled: promiseBusy },
      { label: "깨짐", icon: "close", action: "edit-world", data: { kind, id, status: "broken" }, disabled: promiseBusy },
    ] : []),
    ...((kind === "promise" || kind === "assertion") && data.health?.capabilities?.calendarEvents ? [
      { label: "달력에 추가", icon: "calendar", action: "add-record-to-calendar", data: { kind, id } },
    ] : []),
    { label: "수정", icon: "edit", action: "edit-world", data: recordData },
    ...(kind === "promise" ? [] : [{ label: "종료", icon: "inactive", action: "end-world", data: recordData }]),
    "sep",
    { label: "삭제", icon: "delete", action: "delete-world", data: recordData, danger: true },
  ];
}

/** A belief sits beside the world fact about the same thing, when the ledger has one. */
function beliefFact(chain: RecordChain, data: DashboardData): { text: string; key: string } | undefined {
  if (chain.kind !== "belief") return undefined;
  const item = chain.current ?? chain.versions[0]?.item;
  const key = assertionChainKey(item);
  const fact = (data.assertions ?? []).find((candidate: any) => !candidate?.socialRelation && assertionChainKey(candidate) === key);
  return fact ? { text: String(fact.value ?? ""), key: `assertion:${fact.id}` } : undefined;
}
