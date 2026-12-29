import { memoryStoryTime } from "./story-time.js";
import type { DashboardModel as DashboardData } from './dashboard-model.js';
import type { TranslationRecord, TranslationSource } from './translation-cache.js';
import { TRANSLATION_CONTEXT_LIMITS } from './reference-translation.js';
import { buildHomePairs } from './dashboard-home-pairs.js';
import { buildPairs, intimacyLabelTranslationKey, milestoneLabel, relationshipLabelTranslationKey } from './dashboard-pairs.js';
import { buildSceneLog } from './dashboard-scene-log.js';
import { pairOpenPromises } from './dashboard-pairs.js';
import { sceneNumbers, storyScenes } from './scene-order.js';
import { actScenes, pickFrames, storyGroups, storySelection } from './dashboard-story.js';
import { buildRecordChains, predicateLabel } from './dashboard-records.js';
import { buildNowPage, overduePromiseEntries } from './dashboard-now.js';
import { buildUpcomingCalendarEntries, resolveCalendarAnchor } from './dashboard-calendar.js';
import { storyReaderGroupKey as storyGroupKey } from './reference-translation.js';
import { storyTimeToIsoDate } from './calendar.js';
const relationshipFrom = (item: any): string => String(item?.from ?? item?.from_entity ?? '');
const relationshipTo = (item: any): string => String(item?.to ?? item?.to_entity ?? '');
type StructuredTranslationRecord = TranslationRecord;
type HomeTranslationRecord = TranslationRecord;
export type TranslationManifest = {
  memoryIds: string[];
  assertionIds: string[];
  promiseIds: string[];
  beliefIds?: string[];
  stateEvidenceIds?: string[];
};
const text = (value: unknown): string => String(value ?? '').trim();
const byId = <T extends {
  id?: unknown;
}>(items: T[] | undefined, id: unknown): T | undefined => (items ?? []).find(item => String(item?.id ?? '') === String(id ?? ''));
export const homeRecentMemories = (memories: any[]) => storyScenes(memories).filter(memory => memory.active !== false).slice(-4).reverse();
const storyTranslationKey = (groupKey: string, field: string, index?: number): string => `story:${groupKey}:${field}${index == null ? '' : `:${index}`}`;
/** Locations share stable reader keys across all scene surfaces; stored values stay untouched. */
export function memoryLocationTranslationRecords(memory: any): TranslationRecord[] {
  const locations = Array.isArray(memory?.locations) ? memory.locations : memory?.location ? [memory.location] : [];
  return locations.map((text: unknown, index: number) => ({ kind: "memory-location", itemId: `${memory.id}:location:${index}`, text: String(text ?? "") }))
    .filter((record: TranslationRecord) => record.text.trim());
}
/** Stored names, participant sets and source order only; no inference from dialogue text. */
export function withSceneTranslationContext(records: TranslationRecord[], data: {
  memories?: any[];
  relationships?: any[];
}): TranslationRecord[] {
  const byRecord = new Map<string, {
    scene: NonNullable<TranslationSource["scene"]>;
    dialogue?: TranslationSource["dialogue"];
  }>();
  const from = (row: any) => String(row.from ?? row.from_entity ?? "");
  const to = (row: any) => String(row.to ?? row.to_entity ?? "");
  for (const memory of data.memories ?? []) {
    const participants = [...new Set<string>((memory.participants ?? []).map(String))].map(name => name.slice(0, TRANSLATION_CONTEXT_LIMITS.speaker)).slice(0, 100);
    const speakers = [...new Set<string>((memory.keyDialogues ?? []).map((line: any) => String(line.speaker ?? "")))];
    const relationships = [...new Set(speakers.flatMap(speaker => participants.filter(name => name !== speaker).flatMap(other => {
        const pair = (data.relationships ?? []).filter(row => row.summaryReady !== false && String(row.summary ?? "").trim()
          && (from(row) === speaker && to(row) === other || from(row) === other && to(row) === speaker));
        const row = pair.find(row => from(row) === speaker) ?? pair[0];
        return row ? [`${from(row)} → ${to(row)}: ${row.summary}`.slice(0, TRANSLATION_CONTEXT_LIMITS.relationship)] : [];
      }).slice(0, 3)))];
    const scene = { memoryId: String(memory.id), participants, relationships, storyOrder: memory.source_ordinal == null ? undefined : Number(memory.source_ordinal) };
    for (const field of ["title", "content"])
      byRecord.set(`${memory.id}:${field}`, { scene });
    for (const record of memoryLocationTranslationRecords(memory))
      byRecord.set(record.itemId, { scene });
    for (const detail of memory.details ?? []) {
      byRecord.set(`${memory.id}:detail:${detail.id}`, { scene });
      for (const record of memoryLocationTranslationRecords({ ...detail, id: `${memory.id}:detail:${detail.id}` }))
        byRecord.set(record.itemId, { scene });
    }
    // These IDs are the reader builders' owned record grammar, not prose matching.
    for (const record of records)
      if (record.kind === "evidence" && record.itemId.startsWith(`${memory.id}:evidence:`))
        byRecord.set(record.itemId, { scene });
    (memory.keyDialogues ?? []).forEach((line: any, index: number) => byRecord.set(`${memory.id}:dialogue:${index}`, {
      scene, dialogue: { speaker: String(line.speaker ?? "").slice(0, TRANSLATION_CONTEXT_LIMITS.speaker) },
    }));
  }
  return records.map(record => byRecord.has(record.itemId) ? { ...record, ...byRecord.get(record.itemId)! } : record);
}
/** `number` and `place` let a caller write a short range (S#12–S#31) or name where it happened. */
export type SceneRef = {
  memoryId: string;
  label: string;
  number?: number;
  place?: string;
  placeKey?: string;
};
/**
 * Finds the scene a source ordinal belongs to: the active scene whose first source message is the
 * latest one at or before it. A scene's `source_ordinal` is its first source message.
 */
export function sceneLocator(memories: any[], formatDate: (storyTime: string) => string): (ordinal: unknown) => SceneRef | null {
  const numbers = sceneNumbers(memories);
  const scenes = storyScenes(memories)
    .filter((memory) => memory.active !== false && Number.isFinite(Number(memory.source_ordinal)))
    .sort((left, right) => Number(left.source_ordinal) - Number(right.source_ordinal));
  const ref = (memory: any): SceneRef => {
    const date = memory.story_time ? formatDate(String(memory.story_time)) : "";
    const number = numbers.get(String(memory.id));
    const location = memoryLocationTranslationRecords(memory)[0];
    const place = location?.text.trim() ?? "";
    return { memoryId: String(memory.id), label: [`S#${number ?? "?"}`, date].filter(Boolean).join(" · "), ...(number === undefined ? {} : { number }), ...(place ? { place, placeKey: location!.itemId } : {}) };
  };
  const byId = new Map(scenes.map((memory) => [String(memory.id), memory]));
  return (target: unknown) => {
    if (typeof target === "string" && byId.has(target))
      return ref(byId.get(target));
    const ordinal = Number(target);
    if (target === null || target === undefined || target === "" || !Number.isFinite(ordinal))
      return null;
    let found: any = null;
    for (const memory of scenes) {
      if (Number(memory.source_ordinal) > ordinal)
        break;
      found = memory;
    }
    return found ? ref(found) : null;
  };
}
export function reconciliationTarget(review: {
  candidates: Array<{
    id: string;
    value?: Record<string, unknown>;
  }>;
  decision?: {
    targetIds?: unknown;
    targetId?: unknown;
  };
}) {
  const decision = review.decision;
  const ids = decision?.targetIds ?? (typeof decision?.targetId === "string" ? [decision.targetId] : []);
  if (!Array.isArray(ids) || ids.length !== 1 || typeof ids[0] !== "string")
    return undefined;
  return review.candidates.find(candidate => candidate.id === ids[0]);
}
export function intimacyTranslationRecords(item: any): StructuredTranslationRecord[] {
  const labelKey = intimacyLabelTranslationKey(item);
  return [
    ...(labelKey ? [{ kind: "physical-intimacy", itemId: labelKey, text: milestoneLabel(item) }] : []),
    { kind: "physical-intimacy", itemId: `intimacy:${item.id}:circumstance`, text: String(item.circumstance ?? "") },
  ].filter(record => record.text);
}
export function relationshipSceneTranslationRecords(data: DashboardData, selectedKey: string): StructuredTranslationRecord[] {
  if (!selectedKey)
    return [];
  const pair = buildPairs(data, data.personaEntity ?? null).find((item) => item.key === selectedKey);
  if (!pair)
    return [];
  const sceneMemoryIds = new Set(buildSceneLog(data, pair, "all")
    .flatMap((day) => day.scenes.map((scene) => scene.memoryId))
    .filter(Boolean));
  const sceneRecords = data.memories.filter((memory: any) => sceneMemoryIds.has(String(memory?.id ?? ""))).flatMap((memory: any) => [
    { kind: "memory-title", itemId: `${memory.id}:title`, text: String(memory.title ?? "") },
    ...memoryLocationTranslationRecords(memory),
    { kind: "memory-content", itemId: `${memory.id}:content`, text: String(memory.content ?? "") },
  ]);
  const promiseRecords = pairOpenPromises(data, pair)
    .map((item: any) => ({ kind: "promise", itemId: `promise:${item.id ?? item.promise_key ?? ""}`, text: String(item.content ?? "") }));
  return [...sceneRecords, ...promiseRecords];
}
export function storyTranslationRecords(spine: any): Array<{
  kind: string;
  itemId: string;
  text: string;
}> {
  const records: Array<{
    kind: string;
    itemId: string;
    text: string;
  }> = [];
  const visit = (group: any, fallback: string) => {
    if (!group)
      return;
    const groupKey = storyGroupKey(group, fallback);
    [["title", group.title], ["summary", group.summary]].forEach(([field, text]) => {
      if (text)
        records.push({ kind: `story-${field}`, itemId: storyTranslationKey(groupKey, field), text: String(text) });
    });
    (group.beats ?? []).forEach((text: string, index: number) => { if (text)
      records.push({ kind: "story-beat", itemId: storyTranslationKey(groupKey, "beat", index), text: String(text) }); });
    (group.activeTransitions ?? []).forEach((text: string, index: number) => { if (text)
      records.push({ kind: "story-transition", itemId: storyTranslationKey(groupKey, "transition", index), text: String(text) }); });
    (group.flows ?? []).forEach((flow: any, flowIndex: number) => {
      const flowKey = storyGroupKey(flow, `${groupKey}:flow-${flowIndex}`);
      [["title", flow.title], ["summary", flow.summary]].forEach(([field, text]) => { if (text)
        records.push({ kind: `story-flow-${field}`, itemId: storyTranslationKey(flowKey, field), text: String(text) }); });
      (flow.beats ?? []).forEach((text: string, index: number) => { if (text)
        records.push({ kind: "story-flow-beat", itemId: storyTranslationKey(flowKey, "beat", index), text: String(text) }); });
      (flow.activeTransitions ?? []).forEach((text: string, index: number) => { if (text)
        records.push({ kind: "story-flow-transition", itemId: storyTranslationKey(flowKey, "transition", index), text: String(text) }); });
    });
    (group.segments ?? []).forEach((segment: any, index: number) => visit(segment, `${groupKey}:segment-${index}`));
  };
  visit(spine?.overview, "overview");
  (spine?.arcs ?? []).forEach((group: any, index: number) => visit(group, `arc-${index}`));
  (spine?.currentProgress ?? []).forEach((group: any, index: number) => visit(group, `current-${index}`));
  return records;
}
const STRIP_FRAMES = 3;
/** Story translation work in reading order: the logline, the act on screen, the open scene, the contents (part titles and every act's face), that act's scenes, its part, then the rest of the story. */
export function storyScreenTranslationRecords(data: DashboardData, view: {
  selectedGroupId?: string;
  selectedPart?: string;
  expandedMemoryId?: string;
} = {}): StructuredTranslationRecord[] {
  const spine = data.storySpine;
  const all = storyTranslationRecords(spine);
  const { seasons, season, act } = storySelection(spine, view);
  const groupRecords = (key: string | undefined) => key ? all.filter((item) => item.itemId.startsWith(`story:${key}:`)) : [];
  const sceneRecords = (memory: any, dialogue: boolean) => {
    const lines: any[] = Array.isArray(memory.keyDialogues) ? memory.keyDialogues : [];
    const index = dialogue ? lines.findIndex((line) => String(line?.text ?? "").trim()) : -1;
    return [
      { kind: "memory-title", itemId: `${memory.id}:title`, text: String(memory.title ?? "") },
      ...memoryLocationTranslationRecords(memory),
      ...(index < 0 ? [] : [{ kind: "dialogue", itemId: `${memory.id}:dialogue:${index}`, text: String(lines[index].text) }]),
    ];
  };
  const expanded = view.expandedMemoryId ? data.memories.find((memory) => String(memory.id) === view.expandedMemoryId) : undefined;
  const faces = (item: ReturnType<typeof storyGroups>[number]) => [...groupRecords(item.key).filter((record) => record.itemId.endsWith(":title")), ...pickFrames(actScenes(item.group, data.memories), STRIP_FRAMES).slice(0, 1).flatMap((memory: any) => sceneRecords(memory, true))];
  const records = [
    ...groupRecords(storyGroupKey(spine?.overview, "overview")),
    ...groupRecords(act?.key),
    ...(expanded ? [...sceneRecords(expanded, true), { kind: "memory-content", itemId: `${expanded.id}:content`, text: String(expanded.content ?? "") }] : []),
    ...seasons.flatMap((item) => [...(item.part ? groupRecords(item.key).filter((record) => record.itemId === storyTranslationKey(item.key, "title")) : []), ...item.acts.flatMap(faces)]),
    ...(act ? actScenes(act.group, data.memories).flatMap((memory: any) => sceneRecords(memory, true)) : []),
    ...groupRecords(season?.part ? season.key : undefined),
    ...all,
    ...storyGroups(spine).slice().reverse().flatMap((item) => actScenes(item.group, data.memories)).flatMap((memory: any) => sceneRecords(memory, false)),
  ].filter((item) => item.text);
  return withSceneTranslationContext([...new Map(records.map((item) => [item.itemId, item])).values()], data);
}
export function memoryListTranslationRecords(memory: any): StructuredTranslationRecord[] {
  return [
    { kind: "memory-title", itemId: `${memory.id}:title`, text: String(memory.title ?? "") },
    { kind: "memory-content", itemId: `${memory.id}:content`, text: String(memory.content ?? "") },
  ];
}
export function memoryListCacheRecords(memory: any): StructuredTranslationRecord[] {
  return [...memoryListTranslationRecords(memory), ...memoryLocationTranslationRecords(memory).slice(0, 1)];
}
export function memoryTranslationRecords(memory: any, data: Pick<DashboardData, "messages" | "relationshipEvents" | "physicalIntimacy"> & Partial<Pick<DashboardData, "memories" | "relationships">>): StructuredTranslationRecord[] {
  const relationshipEvents = data.relationshipEvents.filter((item) => item.sourceMemoryId === memory.id);
  const intimacyMilestones = data.physicalIntimacy.filter((item) => item.sourceMemoryId === memory.id);
  return withSceneTranslationContext([
    ...memoryListTranslationRecords(memory),
    ...memoryLocationTranslationRecords(memory),
    ...(memory.details ?? []).filter((item: any) => !item.hidden).flatMap((item: any) => [
      ...(!item.userEdited ? [{ kind: "memory-detail", itemId: `${memory.id}:detail:${item.id}`, text: String(item.text ?? "") }] : []),
      ...memoryLocationTranslationRecords({ ...item, id: `${memory.id}:detail:${item.id}` }),
    ]),
    ...relationshipEvents.filter((item: any) => !item.userEdited && !item.hidden).map((item: any) => ({ kind: "relationship-event", itemId: `relationship-event:${item.id}:reason`, text: String(item.reason ?? "") })),
    ...intimacyMilestones.flatMap(intimacyTranslationRecords),
    ...(memory.keyDialogues ?? []).filter((item: any) => !item.hidden).map((item: any, index: number) => ({ kind: "dialogue", itemId: `${memory.id}:dialogue:${index}`, text: String(item.text) })),
    // Source evidence is never queued for translation: it repeats the source
    // text at length. Translations cached earlier still display.
  ], { ...data, memories: [memory, ...(data.memories ?? []).filter(item => item.id !== memory.id)] });
}
export function calendarSceneTitleRecords(data: Pick<DashboardData, "memories">, view?: {
  year?: number;
  month?: number;
  selectedDate?: string;
}): StructuredTranslationRecord[] {
  const { year, month, selectedDate } = resolveCalendarAnchor(data, view);
  const monthPrefix = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-`;
  const selectedFirst: StructuredTranslationRecord[] = [];
  const restOfMonth: StructuredTranslationRecord[] = [];
  for (const memory of data.memories ?? []) {
    if (memory.active === false || memory.capsule_parent_id || memory.recognitionOnly)
      continue;
    const title = String(memory.title ?? "").trim();
    if (!title)
      continue;
    const iso = storyTimeToIsoDate(memoryStoryTime(memory));
    if (!iso || !iso.startsWith(monthPrefix))
      continue;
    const record: StructuredTranslationRecord = { kind: "memory-title", itemId: `${memory.id}:title`, text: title };
    if (iso === selectedDate)
      selectedFirst.push(record);
    else
      restOfMonth.push(record);
  }
  return [...selectedFirst, ...restOfMonth];
}
export function homeTranslationRecords(manifest: TranslationManifest | undefined, data: Pick<DashboardData, "memories" | "assertions" | "promises" | "beliefs"> & Partial<Pick<DashboardData, "socialKnowledge">>,
/** The full view of this turn's delivery is open, so every 현재 record it lists is visible. */
sentOpen = false, dailyMemory?: any): HomeTranslationRecord[] {
  const visible = [
    // Injected scene titles are short and lead the widget; 현재 records show only in the full view.
    ...(manifest?.memoryIds ?? []).flatMap((id) => {
      const memory: any = byId(data.memories as any[], id);
      return memory ? [{ kind: "memory-title", itemId: `${memory.id}:title`, text: text(memory.title) }, ...memoryLocationTranslationRecords(memory)] : [];
    }),
    ...[...homeRecentMemories(data.memories), ...(dailyMemory ? [dailyMemory] : [])].flatMap((memory) => {
      const lines: any[] = Array.isArray(memory.keyDialogues) ? memory.keyDialogues : [];
      const index = lines.findIndex((line) => text(line?.text));
      return [
        { kind: "memory-title", itemId: `${memory.id}:title`, text: text(memory.title) },
        ...memoryLocationTranslationRecords(memory),
        ...(index < 0 ? [] : [{ kind: "dialogue", itemId: `${memory.id}:dialogue:${index}`, text: text(lines[index].text) }]),
      ];
    }),
    ...(manifest && sentOpen ? [
      ...manifest.assertionIds.flatMap((id) => { const item: any = byId(data.assertions as any[], id); return item ? [{ kind: "assertion", itemId: `assertion:${item.id}`, text: text(item.value) }] : []; }),
      ...(manifest.beliefIds ?? []).flatMap((id) => { const item: any = byId(data.beliefs as any[], id); return item ? [{ kind: "belief", itemId: `belief:${item.id}`, text: text(item.value) }] : []; }),
      ...manifest.promiseIds.flatMap((id) => { const item: any = byId(data.promises as any[], id); return item ? [{ kind: "promise", itemId: `promise:${item.id ?? item.promise_key}`, text: text(item.content) }] : []; }),
      ...(data.socialKnowledge ?? []).filter((item: any) => manifest.stateEvidenceIds?.includes(`recognition:${item.holder}:${item.subject}`))
        .flatMap((item: any) => (item.cognition ?? []).filter((detail: any) => !detail.userEdited)
        .map((detail: any) => ({ kind: "social-cognition", itemId: `social-cognition:${detail.id}`, text: String(detail.text ?? "") }))),
    ] : []),
    // The phone home leads with the first overdue promise; it reads the same promise key as the ledger.
    ...((data as DashboardData).homeView?.dueRows ?? overduePromiseEntries(buildNowPage(data as DashboardData, (data as DashboardData).personaEntity ?? null, "promise", "recent")).map(({ row }) => row)).slice(0, 1)
      .map((row: any) => ({ kind: "promise", itemId: `promise:${row.id}`, text: text(row.text) })),
  ];
  return [...new Map(visible.filter((record) => record.text).map((record) => [record.itemId, record])).values()];
}
/** The running act and the dated records in the home widgets, under the keys the story and 현재 screens use. */
function homeWidgetTranslationRecords(data: DashboardData): StructuredTranslationRecord[] {
  const running: any = data.homeView?.chapter ?? storyGroups(data.storySpine).at(-1);
  const title = String(running?.group?.title ?? "");
  const upcoming = data.screenCalendar?.upcoming
    ?? buildUpcomingCalendarEntries(data, resolveCalendarAnchor(data).asOfIso, new Map(), "en", 30);
  return [
    ...(running && title ? [{ kind: "story-title", itemId: storyTranslationKey(running.key, "title"), text: title }] : []),
    ...upcoming.slice(0, 3).flatMap((item: any) => item.nowKind && item.nowId
      ? [{ kind: item.nowKind, itemId: `${item.nowKind}:${item.nowId}`, text: String(item.title ?? "") }] : []),
  ];
}
export type DashboardTranslationView = {
  storyView?: {
    selectedGroupId?: string;
    selectedPart?: string;
    expandedMemoryId?: string;
  };
  selectedRelationship?: string;
  sentOpen?: boolean;
  dailyMemory?: any;
  manifest?: TranslationManifest;
  calendarView?: {
    year?: number;
    month?: number;
    selectedDate?: string;
  };
  nowMode?: 'now' | 'past' | 'calendar';
  selectedRecord?: string;
};
export function dashboardStructuredTranslationRecords(data: DashboardData, activeTab: string, view: DashboardTranslationView = {}): TranslationRecord[] {
  const { storyView = {}, selectedRelationship = '', sentOpen = false, dailyMemory, manifest, calendarView, nowMode = calendarView ? 'calendar' : 'now', selectedRecord = '' } = view;
  const relationshipLabels = (activeTab === "overview" ? (data.homeView?.pairs ?? buildHomePairs(data)) : ["initial", "relationships"].includes(activeTab) ? buildPairs(data, data.personaEntity) : [])
    .flatMap((pair: any) => pair.label ? [{ kind: "relationship-label", itemId: relationshipLabelTranslationKey(pair), text: pair.label }] : []);
  const past = activeTab === "world" && nowMode === "past";
  const showDetail = activeTab === "world" && nowMode === "now" && Boolean(selectedRecord);
  const chains = activeTab === "initial" || past || showDetail ? buildRecordChains(data) : undefined;
  const selectedChain = showDetail ? chains?.get(selectedRecord) : undefined;
  const visibleChains = showDetail ? (selectedChain && [selectedChain]) : chains?.values();
  let recordPlaces: StructuredTranslationRecord[] = [];
  if (visibleChains) {
    const sceneAt = sceneLocator(data.memories, time => time);
    const ids = new Set([...visibleChains].flatMap(chain => [chain.endedAt, ...chain.versions.flatMap(version => [version.from, version.to])])
      .flatMap(ordinal => sceneAt(ordinal)?.memoryId ?? []));
    recordPlaces = data.memories.filter(memory => ids.has(String(memory.id))).flatMap(memory => memoryLocationTranslationRecords(memory).slice(0, 1));
  }
  return activeTab === "overview"
    ? [...relationshipLabels, ...withSceneTranslationContext(homeTranslationRecords(manifest, data, sentOpen, dailyMemory), data), ...homeWidgetTranslationRecords(data)]
    : activeTab === "story"
      ? storyScreenTranslationRecords(data, storyView)
      : ["initial", "relationships"].includes(activeTab)
        ? [
          ...relationshipLabels,
          ...recordPlaces,
          ...(activeTab === "initial" ? data.assertions : data.assertions.filter(item => item.socialRelation)).flatMap(item => [
            { kind: "assertion", itemId: `assertion:${item.id}`, text: String(item.value) },
            { kind: "assertion-predicate", itemId: `assertion-predicate:${item.id}`, text: String(item.predicate) },
          ]),
          // The person sheet's ended-state fold shares the ledger's history keys.
          ...(activeTab === "initial" ? data.endedAssertions.filter((item) => !item.socialRelation).flatMap((item, index) => [
            { kind: "assertion-history", itemId: `history:assertions:${item.id ?? index}`, text: String(item.value) },
            { kind: "assertion-predicate", itemId: `assertion-predicate:${item.id ?? index}`, text: String(item.predicate) },
          ]) : []),
          ...(activeTab === "initial" ? data.beliefs.map((item, index) => ({ kind: "belief", itemId: `belief:${item.id ?? index}`, text: String(item.value) })) : []),
          ...(activeTab === "initial" ? data.promises.map((item, index) => ({ kind: "promise", itemId: `promise:${item.id ?? item.promise_key ?? index}`, text: String(item.content) })) : []),
          ...data.relationships.flatMap((item) => [
            { kind: "relationship", itemId: `relationship:${relationshipFrom(item)}|${relationshipTo(item)}:summary`, text: String(item.summary ?? "") },
            ...(item.activeTensions ?? []).map((text: string, index: number) => ({ kind: "relationship-tension", itemId: `relationship:${relationshipFrom(item)}|${relationshipTo(item)}:tension:${index}`, text })),
          ]),
          ...(data.socialKnowledge ?? []).flatMap((item: any) => (item.cognition ?? []).filter((detail: any) => !detail.userEdited).map((detail: any) => ({ kind: "social-cognition", itemId: `social-cognition:${detail.id}`, text: String(detail.text ?? "") }))),
          ...data.relationshipEvents.filter(item => !item.userEdited && !item.hidden).map((item) => ({ kind: "relationship-event", itemId: `relationship-event:${item.id}:reason`, text: String(item.reason ?? "") })),
          ...data.physicalIntimacy.flatMap(intimacyTranslationRecords),
          ...(activeTab === "relationships" ? relationshipSceneTranslationRecords(data, selectedRelationship) : []),
          ...(activeTab === "initial" ? data.memories.flatMap((memory: any) => (memory?.landmarkKinds ?? []).flatMap((landmark: any, index: number) => landmark?.kind === "anniversary_basis" && String(landmark?.label ?? "").trim()
            ? [{ kind: "landmark-label", itemId: `landmark:${memory.id}#${index}:label`, text: String(landmark.label) }] : []))
            : []),
          ...(data.initialCalibration?.socialKnowledge ?? []).filter((item: any) => String(item?.description ?? "").trim()).map((item: any) => ({
            kind: "initial-social",
            itemId: `initial-social:${item.holder}|${item.subject}`,
            text: String(item.description ?? ""),
          })),
          ...(data.initialCalibration?.relationships ?? []).map((item: any) => ({
            kind: "initial-relationship",
            itemId: `initial-relationship:${item.id ?? `${item.from}|${item.to}`}:summary`,
            text: String(item.summary ?? ""),
          })),
        ]
        : activeTab === "reviews"
          ? (data.reconciliationReviews ?? []).filter((item) => item.status === "pending").flatMap((item) => {
            const incoming = item.incoming ?? {};
            const candidate = reconciliationTarget(item);
            return [
              { kind: "reconciliation", itemId: `reconciliation:${item.id}:incoming`, text: String(incoming.content ?? incoming.value ?? incoming.title ?? "") },
              { kind: "reconciliation", itemId: `reconciliation:${item.id}:candidate`, text: String(candidate?.value?.content ?? candidate?.value?.value ?? candidate?.value?.title ?? "") },
            ];
          })
          : activeTab === "world"
            ? [
              ...(nowMode === "calendar" ? calendarSceneTitleRecords(data, calendarView) : []),
              ...recordPlaces,
              ...(data.seeds ?? []).filter(seed => nowMode !== "calendar" && !seed.userEdited && (seed.status !== "open") === past)
                .map(seed => ({ kind: "memory-detail", itemId: `${seed.memoryId}:detail:${seed.id}`, text: seed.text })),
              ...(past ? [] : data.assertions).flatMap((item, index) => [
                { kind: "assertion", itemId: `assertion:${item.id ?? index}`, text: String(item.value) },
                { kind: "assertion-predicate", itemId: `assertion-predicate:${item.id ?? index}`, text: String(item.predicate) },
              ]),
              ...(nowMode === "now" ? data.beliefs : []).flatMap((item, index) => [
                { kind: "belief", itemId: `belief:${item.id ?? index}`, text: String(item.value) },
                { kind: "belief-predicate", itemId: `belief-predicate:${item.id ?? index}`, text: predicateLabel(item.predicate) },
              ]),
              ...data.promises.filter(item => (item.status === "open") !== past).map((item, index) => ({ kind: "promise", itemId: `promise:${item.id ?? item.promise_key ?? index}`, text: String(item.content) })),
              ...(past ? data.endedAssertions : []).flatMap((item, index) => [
                { kind: "assertion-history", itemId: `history:assertions:${item.id ?? index}`, text: String(item.value) },
                { kind: "assertion-predicate", itemId: `assertion-predicate:${item.id ?? index}`, text: String(item.predicate) },
              ]),
              ...(past ? data.endedBeliefs : []).flatMap((item, index) => [
                { kind: "belief-history", itemId: `history:beliefs:${item.id ?? index}`, text: String(item.value) },
                { kind: "belief-predicate", itemId: `belief-predicate:${item.id ?? index}`, text: predicateLabel(item.predicate) },
              ]),
              ...(past ? data.promiseHistory : []).flatMap((item, index) => [
                { kind: "promise-history", itemId: `history:promises:${item.id ?? index}`, text: String(item.content) },
                ...(String(item.status_reason ?? "").trim() ? [{ kind: "promise-reason", itemId: `promise-reason:${item.id ?? index}`, text: String(item.status_reason) }] : []),
              ]),
              ...(selectedChain ? selectedChain.versions.flatMap(version => [
                ...(version.textKey.startsWith("history:") ? [{ kind: `${selectedChain.kind}-history`, itemId: version.textKey, text: version.text }] : []),
                ...(version.reasonKey && version.reason ? [{ kind: "promise-reason", itemId: version.reasonKey, text: version.reason }] : []),
              ]) : []),
            ]
            : [];
}
