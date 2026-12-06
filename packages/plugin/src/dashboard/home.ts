import { latestStoryTime } from "@rcm/shared";
import type { DashboardData } from "../dashboard.js";
import type { RuntimeState, TranslationDisplay } from "../types.js";
import { displayText, memoryLocationTranslationRecords } from "../translation.js";
import { buildAnniversaries, daysSinceFirstMet } from "./diary.js";
import { recentScenes, storyScenes } from "./scenes.js";
import { buildNowPage, overduePromiseEntries } from "./now.js";
import { buildPairs, pairKey, normalizeName, type PairSummary } from "./pairs.js";
import { formatStoryTime, type TurnPrepareResponse } from "@rcm/shared";

export type InjectionManifest = NonNullable<RuntimeState["cache"][string]["lastInjectionManifest"]>;
export type HomeTranslationRecord = { kind: string; itemId: string; text: string };
export type HomePair = { key: string; a: string; b: string; label: string | null; days: number | null; scenes: number; lastScene: string | null };

const text = (value: unknown): string => String(value ?? "").trim();
const byId = <T extends { id?: unknown }>(items: T[] | undefined, id: unknown): T | undefined =>
  (items ?? []).find((item) => String(item?.id ?? "") === String(id ?? ""));
const safeText = (value: unknown): string => displayText(text(value), undefined, "en");
const unavailableDelivery = "전달 당시 기록을 불러오지 못했어요.";

export type InjectedStateRow = import("./sent.js").SentState;

/** Every 현재 record that went this turn, in the 현재 tab's order: states, beliefs, promises. */
export function injectedStateRows(
  manifest: InjectionManifest,
  data: Pick<DashboardData, "assertions" | "promises" | "beliefs"> & Partial<Pick<DashboardData, "relationships" | "socialKnowledge">>,
  translations: ReadonlyMap<string, string>,
  display: TranslationDisplay = "ko",
  snapshots: TurnPrepareResponse["stateSnapshots"] = [],
): InjectedStateRow[] {
  const rows: InjectedStateRow[] = [];
  const append = (kind: InjectedStateRow["kind"], id: string) => {
    if (rows.some(row => row.kind === kind && row.id === id)) return;
    const item: any = byId(kind === "belief" ? data.beliefs : kind === "promise" ? data.promises : data.assertions, id);
    if (kind === "world_fact" || kind === "basic_relation") {
      const relation = item?.socialRelation;
      rows.push({ kind: relation ? "basic_relation" : kind, id, ...(relation ? { key: pairKey(item.subject, relation.target) } : {}),
        tag: relation ? "관계" : "상태", whoHtml: safeText(item?.subject),
        textHtml: item ? displayText(text(item.value), translations.get(`assertion:${id}`), display) : unavailableDelivery });
    } else if (kind === "belief" || kind === "promise") {
      rows.push({ kind, id, tag: kind === "belief" ? "인식" : "약속",
        whoHtml: item ? `${safeText(item.holder ?? item.promisor)} → ${safeText(item.subject ?? item.promisee)}` : "",
        textHtml: item ? displayText(text(item.value ?? item.content), translations.get(`${kind}:${id}`), display) : unavailableDelivery });
    } else if (kind === "relationship") {
      const pair = (data.relationships ?? []).find((row: any) => `${row.from ?? row.from_entity}:${row.to ?? row.to_entity}` === id);
      const from = pair?.from ?? pair?.from_entity, to = pair?.to ?? pair?.to_entity;
      rows.push({ kind, id, key: pair ? pairKey(from, to) : undefined, tag: "관계",
        whoHtml: pair ? `${safeText(from)} → ${safeText(to)}` : "", textHtml: pair ? safeText(pair.summary) : unavailableDelivery });
    } else {
      const person: any = (data.socialKnowledge ?? []).find((row: any) => `${row.holder}:${row.subject}` === id);
      const cognition = (person?.cognition ?? []).filter((detail: any) => text(detail.text))
        .map((detail: any) => displayText(String(detail.text), detail.userEdited ? undefined : translations.get(`social-cognition:${detail.id}`), display)).join(" ");
      rows.push({ kind, id, key: person?.subject, tag: "인지", whoHtml: person ? `${safeText(person.holder)} → ${safeText(person.subject)}` : "",
        textHtml: cognition || unavailableDelivery });
    }
  };
  // Manifest IDs are product-owned typed addresses, never prose to interpret.
  const typed = (manifest.stateEvidenceIds ?? []).map(value => { const colon = value.indexOf(":"); return { kind: value.slice(0, colon), id: value.slice(colon + 1) }; });
  for (const id of manifest.assertionIds) append(typed.some(row => row.kind === "basic_relation" && row.id === id) ? "basic_relation" : "world_fact", id);
  for (const id of manifest.beliefIds ?? []) append("belief", id);
  for (const id of manifest.promiseIds) append("promise", id);
  for (const row of typed) if (["world_fact", "basic_relation", "belief", "promise", "relationship", "recognition"].includes(row.kind)) append(row.kind as InjectedStateRow["kind"], row.id);
  // These are product-owned XML-escaped renderer lines, not arbitrary HTML.
  // The receipt is only a fallback for records that can no longer be resolved; live rows keep their
  // structured, translatable display instead of the raw packet line.
  return rows.map(row => {
    if (row.textHtml !== unavailableDelivery) return row;
    const snapshot = snapshots.find(item => item.id === `${row.kind}:${row.id}`);
    if (!snapshot) return row;
    const line = snapshot.text.replace(/^- /, '').replace(/&(amp|lt|gt);/g,
      (_, entity: string) => ({ amp: '&', lt: '<', gt: '>' })[entity]!);
    // Product-owned packet line: "Who [scope]: text". Show it in the same who · text shape as live rows.
    const parsed = /^(.+?) \[[^\]]*\]: ([\s\S]+)$/.exec(line);
    return { ...row, whoHtml: parsed ? safeText(parsed[1]!) : '', textHtml: safeText(parsed ? parsed[2]! : line) };
  });
}

/** The poster scene and the three before it, newest first. */
export function homeRecentMemories(memories: DashboardData["memories"]): DashboardData["memories"] {
  return recentScenes(memories, 4);
}

export { homeTranslationRecords } from "@rcm/shared";

import { buildHomePairs as sharedHomePairs } from "@rcm/shared";
export function buildHomePairs(data:DashboardData):HomePair[] { return data.homeView?.pairs ?? sharedHomePairs(data); }
export function homePencilCounts(data: DashboardData): { overdue: number; attention: number } {
  if(data.homeView) return {overdue:data.homeView.dueCount,attention:data.homeView.attention};
  const page = buildNowPage(data, data.personaEntity, "promise", "recent");
  return {
    overdue: overduePromiseEntries(page).length,
    attention: page.pendingAttention,
  };
}
