import { detailAccessLine } from "./film/ui.js";
import { formatPromiseTime, formatStoryTime } from "@rcm/shared";
import type { DashboardData } from "../dashboard.js";
import { displayText } from "../translation.js";
import type { TranslationDisplay } from "../types.js";
import { sceneLocator, type SceneRef } from "./scenes.js";
import { icon, menu, signalIcon, type MenuItem } from "./film/ui.js";
import { nameHtml, personLabels } from "./film/names.js";

/**
 * A record's change history. Every version of a state, belief or promise stays in the ledger when it is
 * replaced or ended; versions sharing a subject and predicate (or a promise key) form one chain, newest first.
 * Only stored fields are compared (kind, polarity, status, user edits) — never the wording.
 */

export { RecordKind, RecordType, RecordVersion, RecordChain, STATE_KIND_LABELS, POLARITY_LABELS, PROMISE_STATUS_LABELS, predicateLabel, assertionChainKey, beliefChainKey, promiseChainKey, chainKeyFor, liveChainKey, buildRecordChains } from "@rcm/shared";
import { RecordKind, RecordVersion, RecordChain, STATE_KIND_LABELS, POLARITY_LABELS, PROMISE_STATUS_LABELS, predicateLabel } from "@rcm/shared";
const escapeHtml = (value: unknown): string => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#039;");

function transition(newer: RecordVersion, older: RecordVersion, kind: RecordKind): string {
  if (newer.userEdited && kind !== "promise") return "직접 수정함";
  if (newer.tag !== older.tag) return kind === "promise" ? `${older.tag}에서 ${newer.tag}` : kind === "belief" ? "인식이 바뀜" : "종류가 바뀜";
  return kind === "promise" ? "약속이 고쳐짐" : "새 내용으로 바뀜";
}

const sceneRange = (from: SceneRef | null, to: SceneRef | null): string => {
  const start = from?.number === undefined ? "" : `S#${from.number}`;
  const end = to?.number === undefined ? "" : `S#${to.number}`;
  return start && end && start !== end ? `${start}–${end}` : start || end;
};

export type RecordDetailOptions = {
  alwaysInject?: boolean;
  accessEditing?: string;
  translations: ReadonlyMap<string, string>;
  display: TranslationDisplay;
  back: string;
  actions: Array<MenuItem | "sep">;
  /** The world fact a belief is about, when there is one. */
  fact?: { text: string; key: string };
};

/** One record: what it says now (or last said), then every step it took to get there. */
export function renderRecordDetail(chain: RecordChain, data: Pick<DashboardData, "memories"> & Partial<Pick<DashboardData, "entities">>, options: RecordDetailOptions): string {
  const label = personLabels(data.entities ?? []);
  const sceneAt = sceneLocator(data.memories ?? [], (time) => formatStoryTime(time, true));
  const copy = (text: string, key?: string) => displayText(text || "내용 없음", key ? options.translations.get(key) : undefined, options.display);
  const top = chain.versions[0];
  const item = chain.current ?? top?.item ?? {};
  const ownerLink = (name: string) => name ? `<button type="button" class="linkbtn" data-action="open-now-owner" data-owner="${escapeHtml(name)}">${nameHtml(label(name))}</button>` : "World";
  const kindLabel = chain.kind === "belief" ? "인식" : chain.kind === "promise" ? "약속" : STATE_KIND_LABELS[chain.type] ?? "상태";
  const who = chain.kind === "belief"
    ? `${ownerLink(String(item.holder ?? ""))} → ${escapeHtml(label(item.subject ?? ""))} · ${kindLabel}`
    : chain.kind === "promise" ? `${kindLabel} · ${escapeHtml(PROMISE_STATUS_LABELS[String(item.status)] ?? "")}`
      : `${ownerLink(String(item.subject ?? ""))} · ${kindLabel}`;
  const title = chain.kind === "promise"
    ? `${escapeHtml(label(item.promisor ?? "미상"))} → ${escapeHtml(label(item.promisee ?? "미상"))}`
    : copy(predicateLabel(item.predicate), `${chain.kind}-predicate:${item.id}`);

  const first = top ? sceneAt(top.from) : null;
  const ended = chain.current === null && chain.kind !== "promise";
  const end = chain.endedAt === null ? null : sceneAt(chain.endedAt);
  const span = !first ? "" : chain.current ? `${sceneRange(first, null)}부터 지금까지` : ended && end ? `${sceneRange(first, null)}부터 ${sceneRange(end, null)}까지` : sceneRange(first, null);
  const meta: Array<[string, string]> = [];
  if (span) meta.push(["기록", escapeHtml(span)]);
  if (chain.kind === "belief") {
    meta.push(["인식", escapeHtml(POLARITY_LABELS[String(item.polarity ?? "believes")] ?? String(item.polarity ?? ""))]);
    if (String(item.source ?? "").trim() && !String(item.source).startsWith("user_")) meta.push(["근거", escapeHtml(item.source)]);
  }
  if (chain.kind === "promise" && item.scheduled_for) meta.push(["예정", escapeHtml(formatStoryTime(item.scheduled_for))]);
  const firstMade = chain.kind === "promise" && item.firstMade ? formatPromiseTime(item.firstMade, "ko") : "";
  if (firstMade) meta.push(["처음 약속", escapeHtml(firstMade)]);
  const deleted = Boolean(top?.deleted);
  const endLabel = deleted ? '<p class="rec-now__end">직접 삭제함</p>' : ended && end ? `<p class="rec-now__end">${escapeHtml(sceneRange(end, null) || "이전")}에 끝남</p>` : "";
  const card = `<div class="rec-now${ended ? " is-ended" : ""}">${endLabel}<p class="rec-now__text">${copy(top?.text ?? "", top?.textKey)}</p>${meta.length ? `<dl class="rec-now__meta">${meta.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>` : ""}</div>`;
  const truth = options.fact ? `<p class="rec-truth">${icon("clip")}<span>실제 상태 · ${copy(options.fact.text, options.fact.key)}</span></p>` : "";

  // A single live version has no history worth a section; an ended or changed record shows its steps.
  const showSteps = chain.versions.length > 1 || chain.current === null;
  const steps: string[] = [];
  if (ended && end && !deleted) steps.push(`<li class="chg__step is-end"><span class="chg__when"><b>${escapeHtml(sceneRange(end, null) || "끝남")}</b>${sceneLink(end, copy)}</span><p class="chg__text">여기서 끝났어요.</p></li>`, `<li class="chg__how">끝남</li>`);
  chain.versions.forEach((version, index) => {
    const older = chain.versions[index + 1];
    const isNow = index === 0 && chain.current !== null;
    const from = sceneAt(version.from);
    const to = version.to === null ? null : sceneAt(version.to);
    const when = isNow ? "지금" : sceneRange(from, to) || "시점 미상";
    const kindShift = older && chain.kind !== "promise" && older.tag !== version.tag ? `${older.tag} → ${version.tag}` : version.tag;
    const tag = [kindShift, older ? "" : "처음 기록"].filter(Boolean).join(" · ");
    const reason = version.reason ? `<p class="chg__why">${copy(version.reason, version.reasonKey)}</p>` : "";
    const state = isNow ? " is-now" : chain.kind === "promise" && index === 0 && chain.current === null ? (version.item?.status === "kept" ? " is-done" : " is-end") : "";
    // A wrong past version can be deleted on its own; the record itself keeps going.
    const own = !isNow && !version.deleted && chain.kind !== "promise" && version.id
      ? `<span class="chg__acts">${menu({ label: "이 버전 더보기", items: [{ label: "이 버전 삭제", icon: "delete", action: "delete-world", data: { kind: chain.kind, id: version.id }, danger: true }] })}</span>`
      : "";
    steps.push(`<li class="chg__step${state}${own ? " has-acts" : ""}">${own}<span class="chg__when"><b>${escapeHtml(when)}</b>${sceneLink(from, copy)}</span><p class="chg__text">${copy(version.text, version.textKey)}</p>${reason}<span class="chg__tag">${escapeHtml(tag)}</span></li>`);
    if (older) steps.push(`<li class="chg__how">${escapeHtml(transition(version, older, chain.kind))}</li>`);
  });
  const history = showSteps ? `<section class="psec rec-history"><h2 class="sec">변화 <span class="n">${chain.versions.length}</span></h2><ol class="chg">${steps.join("")}</ol></section>` : "";
  const actions = options.actions.length ? `<div class="reader__acts">${menu({ label: "기록 더보기", items: options.actions })}</div>` : "";
  return `<article class="reader rec"><div class="reader__bar"><button type="button" class="back hit" data-action="now-back">${icon("back")}<span>${escapeHtml(options.back)}</span></button>${actions}</div><p class="rec-who">${(options.alwaysInject ?? item.alwaysInject ?? item.pinned) ? signalIcon('pin','항상 전달') : ''}${who}</p><h2 class="reader__title">${title}</h2>${card}${chain.kind === "promise" && chain.current ? detailAccessLine("", chain.current, options.accessEditing === chain.current.id, "promise") : ""}${truth}${history}</article>`;
}

const sceneLink = (scene: SceneRef | null, copy: (text: string, key: string) => string): string => scene
  ? `<button type="button" class="linkbtn chg__scene" data-action="open-timeline-memory" data-memory-id="${escapeHtml(scene.memoryId)}">${scene.place && scene.placeKey ? copy(scene.place, scene.placeKey) : escapeHtml(scene.place ?? scene.label)}</button>`
  : "";
