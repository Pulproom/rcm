import { renderProgress } from "./pair-progress.js";
import { currentStoryTime as storyToday, calculateOccasions, occasionOffsetLabel } from "@rcm/shared";
import { formatStoryTime, RelationshipProjectionItemSchema } from "@rcm/shared";
import type { SocialKnowledgeApiItem } from "../api-client.js";
import type { DashboardData } from "../dashboard.js";
import { displayText, translatedSearchText } from "../translation.js";
import type { TranslationDisplay } from "../types.js";
import { anniversaryDayOffset, buildAnniversaries, daysSinceFirstMet, earliestFirstMetStoryTime } from "./diary.js";
import { birthdayPeople } from "./birthdays.js";
import { chartPersonColors } from "./person-colors.js";
import { buildSceneLog, type SceneCard, type SceneChip, type SceneDay } from "./scene-log.js";
import { intimacyLabelTranslationKey, milestoneLabel, normalizeName, type PairSummary, pairKey, relationshipLabelTranslationKey } from "./pairs.js";
import { nameHtml, personLabels } from "./film/names.js";
import { sceneDate, storyClock, storyDayHeading } from "./film/scene.js";
import { accessLabel, accessLine, avatar, btn, cells, contactRow, editScreen, empty, field, filters, fold, formBar, formCard, icon, menu, seg, segField, type MenuItem } from "./film/ui.js";
import { promiseChainKey } from "./record-history.js";
import { sceneLocator, sceneNumbers } from "./scenes.js";
import { renderRelationshipFlow, type RelationshipFlowView, type RelationshipFlowMeta } from "./relationship-flow-view.js";

export type PairDiaryFilter = "all" | "key" | "intimacy" | "heart" | "promise" | "bookmark";
export type PairDiarySort = "newest" | "oldest";

type RelationshipAxisValue = { level: string; trend: string };

export type PairDetailRenderOptions = {
  accessEditing?: string;
  copy(canonical: string, translationKey: string): string;
  diaryFilter: PairDiaryFilter;
  diarySort: PairDiarySort;
  flowView?: RelationshipFlowView;
  anniversaryEditorEntryId?: string;
  /** The scene log shows 지정 on each scene while an anniversary is being picked from it. */
  picking?: boolean;
  /** Story time as recorded, by scene. */
  storyTimes?: ReadonlyMap<string, string>;
  /** 부르는 이름 rows offer their editor (needs the server's social knowledge). */
  canEditCalls?: boolean;
  axisLabels: Record<string, string>;
  levelLabels: Record<string, string>;
  trendLabels: Record<string, string>;
  axisValue(item: any, axis: string): RelationshipAxisValue;
};

const escapeHtml = (value: unknown): string => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#039;");
const relationshipFrom = (item: any): string => String(item?.from ?? item?.from_entity ?? "");
const relationshipTo = (item: any): string => String(item?.to ?? item?.to_entity ?? "");

const SCENE_FILTERS: Array<[PairDiaryFilter, string]> = [["all", "전체"], ["key", "주요 씬"], ["intimacy", "스킨십"], ["heart", "마음의 변화"], ["promise", "약속"], ["bookmark", "북마크"]];
const MARK_ICON: Partial<Record<SceneChip["kind"], string>> = {
  landmark: "landmark", love: "heart", up: "up", down: "down", promise_made: "check", promise_kept: "check", promise_broken: "close", bookmark: "bookmark",
};
const MARK_TONE: Partial<Record<SceneChip["kind"], string>> = { landmark: " is-key", love: " is-key", promise_broken: " is-cut", down: " is-cut" };

const renderMark = (chip: SceneChip, options: PairDetailRenderOptions): string => {
  const plain = chip.kind === "minor" ? (chip.trend === "down" ? "down" : "up") : MARK_ICON[chip.kind];
  // Use directional arrows for rises and falls.
  const name = plain ? ({ up: "rise", down: "fall" } as Record<string, string>)[plain] ?? plain : plain;
  const label = chip.translationKey ? options.copy(chip.label, chip.translationKey) : escapeHtml(chip.label);
  return `<span class="mark${MARK_TONE[chip.kind] ?? ""}">${name ? icon(name) : ""}${label}</span>`;
};

const renderScene = (scene: SceneCard, options: PairDetailRenderOptions): string => {
  const entryId = `scene:${scene.memoryId}`;
  const chips = scene.chips.filter((chip, index, all) => all.findIndex((other) => other.kind === chip.kind && other.label === chip.label) === index);
  const storyTime = options.storyTimes?.get(scene.memoryId);
  const slate = [
    escapeHtml(storyTime ? storyClock(storyTime) : scene.slate.time ?? ""),
    scene.slate.place ? (scene.slate.placeKey ? options.copy(scene.slate.place, scene.slate.placeKey) : escapeHtml(scene.slate.place)) : "",
  ].filter(Boolean).join(" · ");
  const title = scene.memoryId ? options.copy(scene.title, `${scene.memoryId}:title`) : escapeHtml(scene.title);
  const number = scene.slate.no > 0 ? `<span class="scene__no">S#${scene.slate.no}</span>` : "";
  const opener = scene.memoryId
    ? `<button class="scene__title" type="button" data-action="open-timeline-memory" data-memory-id="${escapeHtml(scene.memoryId)}">${title}</button>`
    : `<span class="scene__title">${title}</span>`;
  const actions = scene.memoryId && options.picking ? btn("지정", { kind: "quiet", action: "designate-anniversary", data: { entryId, memoryId: scene.memoryId }, hit: true }) : "";
  return `<article class="scene${scene.key ? " is-key" : ""}" data-scene="${escapeHtml(scene.memoryId)}">${opener}${slate || number || actions ? `<div class="scene__slug"><b>${slate}</b>${number}${actions}</div>` : ""}${chips.length ? `<div class="marks">${chips.map((chip) => renderMark(chip, options)).join("")}</div>` : ""}</article>`;
};

/** Native radio controls keep the selected kind in FormData without relying on host form submission. */
const anniversaryKindCard = (selected = "anniversary_basis"): string => formCard([segField("종류", "anniversaryKind", [
  ["first_met", "첫 만남"], ["romantic_relationship_established", "연애"], ["marriage", "결혼"], ["anniversary_basis", "기타"],
], selected)], { foot: "첫 만남 · 연애 · 결혼은 「다가오는 기념일」 날짜 계산의 기준이 돼요. 기타는 매년 챙겨요." });

const shortDate = (storyTime: string | null): string => sceneDate(storyTime) ?? storyTime ?? "날짜 미기록";

/** Changed scenes shown before the log folds; the cut falls at the end of a day. */
const SCENE_LOG_LIMIT = 10;

type LogEntry = { day: SceneDay; scene: SceneCard; quiet: boolean };

/**
 * The scene log is the pair's chronicle of change. With no filter, scenes where nothing between the two changed
 * collapse into one "그 사이 장면" line between the scenes that did.
 */
const renderChronicle = (entries: LogEntry[], options: PairDetailRenderOptions): string => {
  // The count covers the scenes shown under the date; the unchanged ones are counted by their own fold.
  const dayLabel = ({ day, scene }: LogEntry) => {
    const shown = entries.filter((entry) => entry.day === day && !entry.quiet).length;
    return `${storyDayHeading(options.storyTimes?.get(scene.memoryId) ?? day.date, day.date ? shortDate(day.date) : "날짜 미상")}${shown > 1 ? `<span class="day__n">${shown}장면</span>` : ""}`;
  };
  let html = "";
  let run: string[] = [];
  // Scenes of one day share a card; a new date or a quiet stretch closes it.
  const close = () => { html += cells(run); run = []; };
  let lastDay: SceneDay | null = null;
  for (let index = 0; index < entries.length;) {
    const entry = entries[index]!;
    if (!entry.quiet) {
      if (entry.day !== lastDay) { close(); html += `<div class="day">${dayLabel(entry)}</div>`; }
      lastDay = entry.day;
      run.push(renderScene(entry.scene, options));
      index += 1;
      continue;
    }
    close();
    const quiet: LogEntry[] = [];
    while (index < entries.length && entries[index]!.quiet) quiet.push(entries[index++]!);
    const rows = quiet.map(({ day, scene }) => {
      const slate = [scene.slate.no > 0 ? `S#${scene.slate.no}` : "", day.date ? shortDate(day.date) : ""].filter(Boolean).map(escapeHtml).join(" · ");
      const title = scene.memoryId ? options.copy(scene.title, `${scene.memoryId}:title`) : escapeHtml(scene.title);
      return `<li>${scene.memoryId ? `<button type="button" data-action="open-timeline-memory" data-memory-id="${escapeHtml(scene.memoryId)}"><span>${slate}</span>${title}</button>` : `<span><span>${slate}</span>${title}</span>`}</li>`;
    }).join("");
    html += `<details class="gap" data-preserve-open="gap:${escapeHtml(quiet[0]!.scene.memoryId || quiet[0]!.scene.title)}"><summary>그 사이 장면 ${quiet.length}개</summary><ul class="gap__list">${rows}</ul></details>`;
  }
  close();
  return `<div class="scenelog">${html}</div>`;
};

const renderSceneLog = (days: SceneDay[], options: PairDetailRenderOptions, preserveKey: string): string => {
  if (!days.length) return empty("이 조건에 맞는 장면이 없어요", "필터를 바꿔 봐 주세요.");
  const collapseQuiet = options.diaryFilter === "all";
  const entries: LogEntry[] = days.flatMap((day) => day.scenes.map((scene) => ({ day, scene, quiet: collapseQuiet && !scene.key && scene.chips.length === 0 })));
  let shown = 0;
  let cut = entries.length;
  for (let index = 0; index < entries.length; index++) {
    if (!entries[index]!.quiet) shown += 1;
    if (shown >= SCENE_LOG_LIMIT) {
      cut = index + 1;
      while (cut < entries.length && entries[cut]!.day === entries[index]!.day) cut += 1;
      break;
    }
  }
  const rest = entries.slice(cut);
  // An anniversary being named inside the folded part keeps the fold open.
  const editing = rest.some(({ scene }) => `scene:${scene.memoryId}` === options.anniversaryEditorEntryId);
  const more = rest.length
    ? fold("더 보기", renderChronicle(rest, options), { role: "more", count: rest.filter((entry) => !entry.quiet).length || rest.length, open: editing, preserveKey })
    : "";
  return `${renderChronicle(entries.slice(0, cut), options)}${more}`;
};

const renderView = (item: any | undefined, from: string, to: string, options: PairDetailRenderOptions, personLabel: (name: string) => string): string => {
  const directionKey = `${from}|${to}`;
  const items: MenuItem[] = [
    { label: "관계 수정", icon: "edit", action: "edit-relationship", data: { directionKey } },
    ...(Object.keys(item?.overrides ?? {}).length ? [{ label: "수동 수정 해제", icon: "refresh", action: "reset-relationship-auto", data: { key: directionKey } }] : []),
  ];
  // Projection pending is the server-owned placeholder, not a prose classification.
  const summary = ["Projection pending", "아직 계산 전"].includes(String(item?.summary).trim()) ? "" : String(item?.summary ?? "");
  const tensions = (item?.activeTensions ?? []).map((text: string, index: number) => `<li>${icon("cloud")}${options.copy(text, `relationship:${directionKey}:tension:${index}`)}</li>`).join("");
  const face = `<div class="pov__head"><h3>${avatar(personLabel(from), "sm")}${nameHtml(personLabel(from))}<span class="pov__to">→ ${escapeHtml(personLabel(to))}</span></h3></div><div class="pov__card">${summary ? `<p class="pov__text">${options.copy(summary, `relationship:${directionKey}:summary`)}</p>` : ""}${tensions ? `<ul class="beats tensions">${tensions}</ul>` : ""}${summary || tensions || item?.summary === "" ? "" : '<p class="pov__none">아직 관측되지 않음</p>'}</div>`;
  return `<div class="pov">${menu({ label: `${personLabel(from)}의 시선`, items, face: { html: face, className: "pov__face" } })}</div>`;
};

const canonicalAxes = Object.keys(RelationshipProjectionItemSchema.shape.axes.shape);

/** How far a level fills its meter on the phone; conflicted reads as a half bar with its own pattern. */
const LEVEL_FILL: Record<string, number> = {
  none: 0, faint: 16, low: 20, tentative: 26, fragile: 26, aversion: 30, distrust: 30, avoidant: 30,
  growing: 42, moderate: 50, developing: 55, conflicted: 55, established: 72, high: 72, strong: 86, deep: 100, extreme: 100,
};
const STRONG_LEVELS = ["strong", "deep", "high", "extreme"];

/**
 * Both directions' feelings as mirrored meters: the first direction grows left from the axis name, the second right,
 * each in its person's chart colour (the same pair of colours as 흐름).
 */
const emotionMeters = (directions: readonly Direction[], axes: string[], valueOf: (item: any, axis: string) => RelationshipAxisValue | undefined, options: PairDetailRenderOptions, label: string, personLabel: (name: string) => string, footer = ""): string => {
  let unobserved = false;
  const [first, second] = chartPersonColors(personLabel(directions[0]?.[0] ?? ""), personLabel(directions[1]?.[0] ?? ""));
  const tone = (color: { h: number; s: number; l: number }) => `--pc:hsl(${color.h} ${color.s}% ${color.l}%)`;
  const side = (item: any, axis: string, end: "l" | "r") => {
    const value = item ? valueOf(item, axis) : undefined;
    const known = value && value.level !== "unknown";
    if (!known) unobserved = true;
    const level = known ? options.levelLabels[value.level] ?? value.level : "—";
    const trend = known && value.trend ? options.trendLabels[value.trend] ?? value.trend : "";
    const arrow = known && value.trend === "rising" ? `<span class="feel__trend is-up">${icon("rise")}</span>` : known && value.trend === "falling" ? `<span class="feel__trend is-down">${icon("fall")}</span>` : "";
    const fill = known ? LEVEL_FILL[value.level] ?? 50 : 0;
    const cls = known && value.level === "conflicted" ? " is-conflicted" : "";
    const word = `<span class="feel__word${known && STRONG_LEVELS.includes(value.level) ? " is-strong" : ""}"${trend ? ` title="${escapeHtml(`${level} · ${trend}`)}"` : ""}>${end === "l" ? `${arrow}${escapeHtml(level)}` : `${escapeHtml(level)}${arrow}`}</span>`;
    return `<div class="feel__side feel__side--${end}"><span class="feel__bar${cls}"><i style="width:${fill}%"></i></span>${word}</div>`;
  };
  const dir = ([from, to]: Direction) => `<span class="meters__dir">${avatar(personLabel(from), "sm")}${icon("arrow-right")}${avatar(personLabel(to), "sm")}<span class="sr-only">${escapeHtml(personLabel(from))} → ${escapeHtml(personLabel(to))}</span></span>`;
  const rows = axes.map((axis) => `<div class="feel"><span class="feel__axis">${escapeHtml(options.axisLabels[axis] ?? axis)}</span>${side(directions[0]?.[2], axis, "l")}${side(directions[1]?.[2], axis, "r")}</div>`).join("");
  return `<div class="meters" role="group" aria-label="${escapeHtml(label)}" style="${tone(first)};--pc2:hsl(${second.h} ${second.s}% ${second.l}%)"><div class="meters__head">${directions[0] ? dir(directions[0]) : ""}${directions[1] ? dir(directions[1]) : ""}</div>${rows}${unobserved ? '<p class="meters__note">— 아직 관측되지 않음</p>' : ""}${footer}</div>`;
};

type Direction = readonly [string, string, any];

const renderEmotions = (data: DashboardData, directions: readonly Direction[], options: PairDetailRenderOptions, meta: RelationshipFlowMeta, footer = ""): string => {
  const others = [...new Set(directions.flatMap(([, , item]) => Object.keys(item?.axes ?? {})))].filter((axis) => !canonicalAxes.includes(axis)).sort();
  const axes = [...canonicalAxes, ...others];
  const switcher = seg("감정 보기", [
    { value: "now", label: "지금", pressed: options.flowView?.mode !== "flow", action: "pair-emotion-view" },
    { value: "flow", label: "흐름", pressed: options.flowView?.mode === "flow", action: "pair-emotion-view" },
  ]);
  return `<section class="psec"><div class="sec-head"><h2 class="sec">감정 <span class="n">${axes.length}</span></h2>${switcher}</div>${options.flowView?.mode === "flow" ? renderRelationshipFlow(data, directions, options, meta) : emotionMeters(directions, axes, options.axisValue, options, "서로의 감정", personLabels(data.entities ?? []), footer)}</section>`;
};


/** The all-scenes count is shared with list cells and the detail hero. */
export const pairSceneCount = (data: DashboardData, pair: PairSummary): number =>
  data.pairSceneCounts?.[pair.key] ?? buildSceneLog(data, pair, "all").reduce((sum, day) => sum + day.scenes.length, 0);

import { pairOpenPromises } from "@rcm/shared";
export { pairOpenPromises } from "@rcm/shared";

/** Who knows a record between two people, said only when it is not simply those two. It is edited where the record itself is. */
const othersKnow = (item: any, people: unknown[]): string => {
  const holders: Array<{ name: string; basis?: string }> = Array.isArray(item?.access?.holders) ? item.access.holders : [];
  const pair = new Set(people.map((name) => normalizeName(String(name ?? ""))));
  const usual = item?.access?.everyone !== true && holders.length === pair.size
    && holders.every((holder) => pair.has(normalizeName(holder.name)) && !["told", "heard", "inferred"].includes(holder.basis ?? ""));
  return usual ? "" : accessLine(accessLabel(item));
};

/** A promise as an app row: what was promised, then who → whom as small avatars, 예정 and its scene. Shared by the pair and person sheets. */
export function appPromiseRow(item: any, copy: (text: string, key: string) => string, sceneAt: (target: unknown) => { label: string } | null, personLabel: (name: string) => string): string {
  const from = personLabel(String(item.promisor ?? "")), to = personLabel(String(item.promisee ?? ""));
  const scene = sceneAt(item.source_memory_id ?? item.sourceMemoryId ?? item.lastMention?.ordinal);
  const meta = [item.scheduled_for ? `<span class="pair-pill">예정</span>${escapeHtml(formatStoryTime(item.scheduled_for))}` : "", scene ? escapeHtml(scene.label) : ""].filter(Boolean).join('<span class="dot">·</span>');
  return `<li class="entry"><button type="button" class="entry__face entry__tap pair-row" data-action="open-now-record" data-key="${escapeHtml(promiseChainKey(item))}"><span class="pair-row__ic is-blue">${icon("check")}</span><span class="pair-row__tx"><span class="pair-row__t">${copy(String(item.content ?? ""), `promise:${item.id ?? item.promise_key ?? ""}`)}</span><span class="pair-row__s"><span class="pair-row__who">${avatar(from, "sm")}${icon("arrow-right")}${avatar(to, "sm")}<span class="pair-row__names">${escapeHtml(from)} → ${escapeHtml(to)}</span></span>${meta}</span></span>${icon("chevron")}</button>${othersKnow(item, [item.promisor, item.promisee])}</li>`;
}

/** App rows in one card; past `limit` the rest fold behind 더 보기. */
export function appListCard(rows: string[], key: string, limit = 3): string {
  return cells(rows, { limit, preserveKey: key, list: "entries pair-list" });
}

export function renderRelationshipRow(pair: PairSummary, scenes: number, selectedKey = "", search = "", options: { translations?: ReadonlyMap<string, string>; display?: TranslationDisplay } = {}): string {
  const key = relationshipLabelTranslationKey(pair);
  const label = pair.label ? displayText(pair.label, options.translations?.get(key), options.display ?? "en") : "";
  const baseSearch = search || [pair.a, pair.b, pair.label].filter(Boolean).join(" ");
  return contactRow({ names: [pair.a, pair.b], titleHtml: `${nameHtml(pair.a)} &amp; ${nameHtml(pair.b)}`,
    secondary: "", secondaryHtml: [label, `${scenes}장면`].filter(Boolean).join(" · "), action: "open-relationship",
    data: { key: pair.key, search: options.translations ? translatedSearchText(baseSearch, key, options.translations) : baseSearch }, current: pair.key === selectedKey, kind: "relationship" });
}

export function renderPairDetail(data: DashboardData, pair: PairSummary, options: PairDetailRenderOptions): string {
  const personLabel = personLabels(data.entities ?? []);
  const anniversaries = buildAnniversaries(data, pair, data.viewPreferences?.hiddenAnniversaries ?? []);
  const firstMet = earliestFirstMetStoryTime(anniversaries);
  const days = daysSinceFirstMet(anniversaries, storyToday(data));
  const persona = normalizeName(data.personaEntity);
  const [lead, other] = persona && normalizeName(pair.b) === persona ? [pair.b, pair.a] : [pair.a, pair.b];
  const directions = [
    [lead, other, (data.relationships ?? []).find((item: any) => relationshipFrom(item) === lead && relationshipTo(item) === other)],
    [other, lead, (data.relationships ?? []).find((item: any) => relationshipFrom(item) === other && relationshipTo(item) === lead)],
  ] as const;
  const allScenes = pairSceneCount(data, pair);
  const socialKnowledge = (data.socialKnowledge ?? []) as SocialKnowledgeApiItem[];
  const isPersonaPair = Boolean(persona) && normalizeName(lead) === persona;
  const basicRelations = (data.assertions ?? []).filter((item: any) => item?.socialRelation?.kind === "interpersonal"
    && pairKey(String(item?.subject), String(item?.socialRelation?.target)) === pair.key);
  const pageMenu = menu({ label: "관계에 추가", title: "추가", trigger: { icon: "add", className: "pair-add" }, items: [
    { label: "기본 관계", icon: "add", action: "new-world", data: { kind: "assertion", social: "true", relationKind: "interpersonal", personName: lead, relationTarget: other } },
    { label: "스킨십 기록", icon: "heart", action: "new-intimacy", data: { a: pair.a, b: pair.b } },
    { label: "기념일", icon: "landmark", action: "new-anniversary", data: { key: pair.key } },
  ] });
  const bar = `<div class="reader__bar"><button type="button" class="back hit" data-action="back-relationship-list">${icon("back")}<span>관계</span></button><div class="reader__acts">${pageMenu}</div></div>`;
  const anniversaryScreen = (title: string, form: string, metaHtml = ""): string =>
    editScreen({ back: { label: "관계", action: "cancel-anniversary" }, title, who: [personLabel(lead), personLabel(other)], metaHtml, form });
  // A date the story never showed becomes a short 설정상 과거 scene of the two, so it lives on the timeline and can be recalled.
  const creatingFirstMet = options.anniversaryEditorEntryId === `new:first-met:${pair.key}`;
  if (creatingFirstMet || options.anniversaryEditorEntryId === `new:${pair.key}`) {
    return anniversaryScreen("기념일 추가", `<form id="anniversary-new-form" class="form" data-a="${escapeHtml(lead)}" data-b="${escapeHtml(other)}">${anniversaryKindCard(creatingFirstMet ? "first_met" : "anniversary_basis")}${formCard([
      `<div class="form__row">${field({ id: "anniversary-new-label", label: "기념일 이름", control: `<input id="anniversary-new-label" class="input" name="label" required maxlength="120" placeholder="예: 처음 만난 날"${creatingFirstMet ? ' value="처음 만난 날"' : ""}>` })}${field({ id: "anniversary-new-date", label: "작중 날짜", control: '<input id="anniversary-new-date" class="input" name="storyTime" required maxlength="240" placeholder="YYYY-MM-DD">' })}</div>`,
      field({ id: "anniversary-new-note", label: "메모 (선택)", control: '<textarea id="anniversary-new-note" class="textarea" name="note" rows="2" maxlength="2000"></textarea>' }),
    ], { foot: "타임라인에도 이 날짜의 랜드마크 장면으로 함께 남아요." })}${formBar({ cancel: "cancel-anniversary", save: "추가", formId: "anniversary-new-form" })}</form>`);
  }
  const markedScene = (data.memories ?? []).find((memory: any) => `scene:${memory?.id}` === options.anniversaryEditorEntryId);
  if (markedScene) {
    const id = String(markedScene.id);
    return anniversaryScreen("기념일로 지정", `<form id="anniversary-form" class="form" data-memory-id="${escapeHtml(id)}">${anniversaryKindCard()}${formCard([
      field({ id: "anniversary-label", label: "기념일 이름", control: '<input id="anniversary-label" class="input" name="label" maxlength="120" placeholder="예: 첫 여행" required>' }),
    ])}${formBar({ cancel: "cancel-anniversary", formId: "anniversary-form" })}</form>`, `<p class="reader__meta">${options.copy(String(markedScene.title ?? ""), `${id}:title`)}</p>`);
  }

  const sceneDays = buildSceneLog(data, pair, options.diaryFilter, options.diarySort);
  const sceneCount = sceneDays.reduce((sum, day) => sum + day.scenes.length, 0);
  const numbers = sceneNumbers(data.memories ?? []);
  const memoryById = new Map((data.memories ?? []).map((memory: any) => [String(memory?.id ?? ""), memory]));
  const anniversaryActions = (item: (typeof anniversaries)[number]): string => menu({ label: `${item.label} 더보기`, items: [
    { label: `항상 전달 · ${item.alwaysInject ? "켜짐" : "꺼짐"}`, icon: "pin", action: "toggle-anniversary-always", data: { memoryId: item.memoryId, landmarkIndex: String(item.index), value: String(!item.alwaysInject) } },
    item.userDefined
      ? { label: "기념일 삭제", icon: "delete", action: "delete-anniversary", data: { memoryId: item.memoryId, landmarkIndex: String(item.index) }, danger: true }
      : { label: "숨기기", icon: "inactive", action: "hide-anniversary", data: { hideKey: item.hideKey } },
    ] });
  const addMark = menu({ label: "기념일 추가", items: [
    { label: "날짜로 만들기", icon: "clock", action: "new-anniversary", data: { key: pair.key } },
    { label: "장면에서 고르기", icon: "film", action: "anniversary-pick", data: { key: pair.key } },
  ], face: { html: `${icon("add")}추가`, className: "btn btn--quiet hit" } });
  const intimacyItems = (data.physicalIntimacy ?? []).filter((item: any) => pairKey(String(item?.participantA), String(item?.participantB)) === pair.key);
  const sortControl = `<label class="sortpick"><span class="sr-only">씬 로그 정렬</span><select class="select" data-action="pair-diary-sort"><option value="newest" ${options.diarySort === "newest" ? "selected" : ""}>최신순</option><option value="oldest" ${options.diarySort === "oldest" ? "selected" : ""}>오래된순</option></select></label>`;
  const filterBar = filters(SCENE_FILTERS.map(([value, label]) => ({ label, pressed: options.diaryFilter === value, action: "pair-diary-filter", data: { value } })), "씬 로그 필터");
  // 처음 설정된 관계: the setup's feelings in the same table as 감정, then each direction's own words.
  const initialItems = (data.initialCalibration?.relationships ?? []).filter((item: any) => pairKey(String(item?.from), String(item?.to)) === pair.key);
  const initialDirections: Direction[] = directions.map(([from, to]) => [from, to, initialItems.find((item: any) => String(item?.from) === from && String(item?.to) === to)] as const);
  const initialAxis = (item: any, axis: string): RelationshipAxisValue | undefined => typeof item?.axes?.[axis] === "string" ? { level: item.axes[axis], trend: "" } : undefined;
  const initialFelt = initialItems.some((item: any) => canonicalAxes.some((axis) => (initialAxis(item, axis)?.level ?? "unknown") !== "unknown"));
  const basisIds = new Set(directions.flatMap(([, , item]) => item?.basisEventIds ?? []));
  const basisItems = (data.relationshipEvents ?? []).filter((item: any) => basisIds.has(item.id));
  const storyTimes = new Map([...memoryById].flatMap(([id, memory]) => { const time = String(memory?.story_time ?? memory?.storyTime ?? "").trim(); return time ? [[id, time] as const] : []; }));
  const picking = options.anniversaryEditorEntryId === `pick:${pair.key}`;
  const pickBar = picking ? `<div class="pickbar" role="status"><span>기념일로 만들 장면을 골라 주세요</span>${btn("취소", { kind: "quiet", action: "cancel-anniversary", hit: true })}</div>` : "";
  const log = `<section class="psec" data-pair-section="diary"><h2 class="sec">기록 <span class="n">${sceneCount}</span></h2>${pickBar}<div class="logbar">${filterBar}${sortControl}</div>${renderSceneLog(sceneDays, { ...options, picking, storyTimes }, `scenelog:${pair.key}:${options.diaryFilter}:${options.diarySort}`)}</section>`;
  const promises = pairOpenPromises(data, pair);
  const sceneAt = sceneLocator(data.memories ?? [], (time) => formatStoryTime(time, true));
  function relationMenuItems(item: any): Array<MenuItem | "sep"> {
    const data = { kind: "assertion", id: String(item.id), social: "true" };
    return [
      { label: "수정", icon: "edit", action: "edit-world", data },
      { label: "종료", icon: "inactive", action: "end-world", data },
      "sep",
      { label: "삭제", icon: "delete", action: "delete-world", data, danger: true },
    ];
  }
  const [firstTone, secondTone] = chartPersonColors(personLabel(lead), personLabel(other));
  const tones = `--pc:hsl(${firstTone.h} ${firstTone.s}% ${firstTone.l}%);--pc2:hsl(${secondTone.h} ${secondTone.s}% ${secondTone.l}%)`;
  const relationPills = basicRelations.map((item: any) => {
    const label = String(item?.socialRelation?.label ?? "기본 관계");
    // The pair's own label shares the list row's translation, so the hero and the row read the same.
    const text = pair.label && normalizeName(label) === normalizeName(pair.label) ? options.copy(label, relationshipLabelTranslationKey(pair)) : options.copy(label, `relation-label:${item.id}`);
    // A one-way relation (스승, 보호자…) also names its direction; a mutual one reads by its name alone.
    const way = item?.socialRelation?.direction === "mutual" ? "" : `<small class="pair-rel__way"> · ${escapeHtml(personLabel(String(item?.subject ?? "")))} 쪽</small>`;
    return menu({ label, items: relationMenuItems(item), face: { className: "pair-rel", html: `<span>${text}</span>${way}` } });
  }).join("");
  const names = [lead, other].map((name) => `<button type="button" class="pair-name__who" data-action="open-relationship-person" data-person-name="${escapeHtml(name)}">${nameHtml(personLabel(name))}</button>`).join('<span class="pair-name__amp">&amp;</span>');
  // Read the pair's numbers as one quiet line under the names.
  const facts = [
    days === null ? "" : `<span>함께한 지 <b>${days}일</b></span>`,
    firstMet ? `<span>첫 만남 <b>${escapeHtml(shortDate(firstMet))}</b></span>` : `<button type="button" class="pair-facts__add" data-action="new-first-met" data-key="${escapeHtml(pair.key)}">${icon("add")}첫 만남 추가</button>`,
    `<span><b>${allScenes}</b>장면</span>`,
  ].filter(Boolean).join("");
  const hero = `<section class="titles titles--plain pair-hero"><div class="pair-avs">${avatar(personLabel(lead), "xl")}${avatar(personLabel(other), "xl")}</div><h2 class="pair-name">${names}</h2>${relationPills ? `<div class="pair-rels">${relationPills}</div>` : ""}<p class="pair-facts">${facts}</p></section>`;

  const say = (holder: string, subject: string, end: "l" | "r", mine = false) => {
    const item = socialKnowledge.find((candidate) => normalizeName(candidate.holder) === normalizeName(holder) && normalizeName(candidate.subject) === normalizeName(subject));
    const met = socialKnowledge.some((candidate) => pairKey(candidate.holder, candidate.subject) === pair.key && candidate.level === "interacted");
    const known = item?.knownAs ?? [], terms = item?.addressTerms ?? [];
    if (!met && !known.length && !terms.length && !options.canEditCalls) return "";
    const others = known.filter((name) => !terms.some((term) => normalizeName(term) === normalizeName(name)));
    const words = [...terms.map((term) => `<b>${escapeHtml(term)}</b>`), ...others.map(escapeHtml)].join(" · ");
    const line = `<span class="say__bub notranslate${words ? "" : " is-empty"}" translate="no">${words || "아직 부르는 이름이 없어요"}</span>`;
    const inner = `${mine ? "" : avatar(personLabel(holder), "sm")}${line}`;
    return options.canEditCalls
      ? `<button type="button" class="say say--${end}${mine ? " is-mine" : ""}" data-action="edit-address" data-holder="${escapeHtml(holder)}" data-subject="${escapeHtml(subject)}" aria-label="${escapeHtml(personLabel(holder))} → ${escapeHtml(personLabel(subject))} 이름·호칭 ${known.length || terms.length ? "수정" : "추가"}">${inner}</button>`
      : `<div class="say say--${end}${mine ? " is-mine" : ""}">${inner}</div>`;
  };
  const says = isPersonaPair ? `${say(other, lead, "l")}${say(lead, other, "r", true)}` : `${say(lead, other, "l")}${say(other, lead, "r")}`;
  const callCard = says ? `<section class="psec pair-calls"><h2 class="sec">서로를 부르는 말</h2><div class="says" style="${tones}">${says}</div></section>` : "";

  const basisFooter = basisItems.length ? `<details class="meters__basis" data-preserve-open="pair-basis:${escapeHtml(pair.key)}"><summary>이 감정의 판단 근거 ${basisItems.length}</summary><ul>${basisItems.map((item: any) => `<li>${options.copy(String(item?.reason ?? ""), `relationship-event:${item.id}:reason`)}</li>`).join("")}</ul></details>` : "";
  const hearts = `<section class="psec"><h2 class="sec">서로의 마음</h2><div class="povs">${directions.map(([from, to, item]) => renderView(item, from, to, options, personLabel)).join("")}</div></section>`;

  const promiseList = promises.map((item: any) => appPromiseRow(item, options.copy, sceneAt, personLabel));
  const promiseCard = promises.length ? `<section class="psec"><h2 class="sec">약속 <span class="n">${promises.length}</span></h2>${appListCard(promiseList, `pair-promises:${pair.key}`)}</section>` : "";

  const currentStoryTime = storyToday(data);
  const next = calculateOccasions({ asOf: currentStoryTime, memories: data.memories.map((memory: any) => ({ ...memory,
    landmarkKinds: (memory.landmarkKinds ?? []).filter((mark: any) => mark.pair && pairKey(...mark.pair as [string, string]) === pair.key) })),
    hidden: data.viewPreferences?.hiddenAnniversaries,
    birthdays: birthdayPeople(data).filter(person => [pair.a, pair.b].some(name => person.names.includes(normalizeName(name)))),
    minOffset: -3, maxOffset: 366 * 8,
  })[0];
  const nextCard = next ? `<div class="pair-next"><span class="pair-cal">${next.month !== undefined ? `<span class="pair-cal__m">${next.month}월</span><span class="pair-cal__d">${next.day}</span>` : `<span class="pair-cal__icon">${icon("heart")}</span>`}</span><span class="pair-next__tx"><span class="pair-next__k">다가오는 기념일</span>${next.month !== undefined ? `<span class="pair-next__date">${next.month}월 ${next.day}일</span>` : ""}<span class="pair-next__t">${escapeHtml(next.label)}</span></span><span class="pair-next__dd">${occasionOffsetLabel(next.remaining)}</span></div>` : "";
  const anniversaryRows = anniversaries.map((item) => {
    const memory: any = memoryById.get(item.memoryId);
    const offset = anniversaryDayOffset(item, firstMet);
    const label = escapeHtml(item.label);
    const scene = [escapeHtml(`S#${numbers.get(item.memoryId) ?? "?"}`), item.place ? options.copy(item.place, `${item.memoryId}:location:0`) : ""].filter(Boolean).join(" · ");
    return `<article class="anni anni--row"><button type="button" class="anni__open" data-action="open-timeline-memory" data-memory-id="${escapeHtml(item.memoryId)}"><span class="anni__date">${escapeHtml(shortDate(item.storyTime))}${offset === null ? "" : `<small>D+${offset}</small>`}</span><span class="anni__tx"><span class="anni__label">${label}${item.alwaysInject ? `<span class="anni__pin" title="항상 전달">${icon("pin")}</span>` : ""}</span><span class="anni__slug">${scene}${memory ? ` · ${options.copy(String(memory.title ?? ""), `${item.memoryId}:title`)}` : ""}</span></span></button><div class="anni__acts">${anniversaryActions(item)}</div></article>`;
  }).join("");
  const markCard = `<section class="psec"><div class="sec-head"><h2 class="sec">기념일 <span class="n">${anniversaries.length}</span></h2>${addMark}</div>${nextCard}${anniversaryRows ? `<div class="reel">${anniversaryRows}</div>` : empty("아직 기념일이 없어요", "추가에서 날짜로 만들거나 기록의 장면에서 고를 수 있어요.")}</section>`;

  const keepsake = (item: any) => {
    const memoryId = String(item.source_memory_id ?? item.sourceMemoryId ?? "");
    const memory = memoryById.get(memoryId);
    const number = memory && memory.active !== false ? numbers.get(memoryId) : undefined;
    const scene = number === undefined ? "연결된 장면 없음"
      : [`S#${number}`, memory.story_time && formatStoryTime(memory.story_time, true)].filter(Boolean).join(" · ");
    const circumstance = String(item?.circumstance ?? "").trim();
    const labelKey = intimacyLabelTranslationKey(item);
    const label = labelKey ? options.copy(milestoneLabel(item), labelKey) : escapeHtml(milestoneLabel(item));
    const body = `<span class="pair-row__ic is-rose">${icon("heart")}</span><span class="pair-row__tx"><span class="pair-row__t"><b>${label}</b></span>${circumstance ? `<span class="pair-row__clamp">${options.copy(circumstance, `intimacy:${item.id}:circumstance`)}</span>` : ""}<span class="pair-row__s">${escapeHtml(scene)}</span></span>`;
    const row = number === undefined ? `<div class="pair-row">${body}</div>`
      : `<button type="button" class="entry__face entry__tap pair-row" data-action="open-timeline-memory" data-memory-id="${escapeHtml(memoryId)}">${body}</button>`;
    const actions = menu({ label: `${milestoneLabel(item)} 스킨십 기록 더보기`, items: [
      { label: "수정", icon: "edit", action: "edit-intimacy", data: { id: String(item.id) } },
      { label: "삭제", icon: "delete", action: "delete-intimacy", data: { id: String(item.id) }, danger: true },
    ] });
    return `<li class="entry entry--intimacy">${row}${actions}${othersKnow(item, [item.participantA, item.participantB])}</li>`;
  };
  const keepsakes = intimacyItems.map(keepsake);
  const addIntimacy = btn("추가", { kind: "quiet", icon: "add", action: "new-intimacy", data: { a: pair.a, b: pair.b }, hit: true });
  const intimacyCard = keepsakes.length ? `<section class="psec"><div class="sec-head"><h2 class="sec">스킨십 기록 <span class="n">${keepsakes.length}</span></h2>${addIntimacy}</div>${appListCard(keepsakes, `intimacy:${pair.key}`)}</section>` : "";

  const initialViews = initialDirections.filter(([, , item]) => item).map(([from, to, item]) => `<div class="pov"><div class="pov__head"><h3>${avatar(personLabel(from), "sm")}${nameHtml(personLabel(from))}<span class="pov__to">→ ${escapeHtml(personLabel(to))}</span></h3></div>${item?.summary ? `<p class="pov__text">${options.copy(String(item.summary), `initial-relationship:${item?.id ?? `${from}|${to}`}:summary`)}</p>` : ""}</div>`).join("");
  const initialCard = initialItems.length ? `<section class="psec"><h2 class="sec">처음 설정된 관계</h2>${fold("캐릭터 카드에서 읽은 처음 모습", `${initialFelt ? emotionMeters(initialDirections, canonicalAxes, initialAxis, options, "처음 설정된 감정", personLabel) : ""}<div class="povs povs--initial">${initialViews}</div>`, { role: "section", preserveKey: `pair-initial:${pair.key}` })}</section>` : "";

  const chronicle = log.replace('<h2 class="sec">기록 ', '<h2 class="sec">함께한 장면 ');
  return `<article class="reader pairsheet pairsheet--app appsheet">${bar}${hero}${callCard}${renderEmotions(data, directions, options, { anniversaries, days, scenes: allScenes }, basisFooter)}${hearts}${promiseCard}${renderProgress(data.pairProgress?.find(p => pairKey(p.persona,p.character)===pair.key),data.memories,data.pairProgressUnavailableReason,personLabel)}${intimacyCard}${markCard}${chronicle}${initialCard}</article>`;
}
