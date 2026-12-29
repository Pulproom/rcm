import { dialogueSourceMatches, predicateLabel, reconciliationTarget } from "@rcm/shared";
import type { DashboardData } from "../dashboard.js";
import type { TranslationDisplay } from "../types.js";
import type { AttentionViewState } from "./attention-actions.js";
import { askScreen, btn, cells, choiceRows, empty, escapeHtml, field, fold, formatRelativeTime, formCard, icon, iconBtn, menu, notice, pairRow, recordRow } from "./film/ui.js";
import { SOCIAL_KNOWLEDGE_LEVEL_LABELS } from "./person.js";
import { smallReviewDetail, smallReviewRow } from "./small-review.js";

type AttentionData = Pick<DashboardData, "reconciliationReviews" | "extractionAudits" | "conflicts">;
type Translations = Map<string, string>;
type Group = "stopped" | "state" | "line";
type AttentionItem = { id: string; group: Group; kind: string; title: string; summary: string; time: unknown; value: any; owner: any; reader: (bar: string) => string };
type Shown = { text: string; original?: boolean };

const objectValue = (value: unknown): Record<string, any> => {
  if (value && typeof value === "object") return value as Record<string, any>;
  try { const parsed = JSON.parse(String(value ?? "")); return parsed && typeof parsed === "object" ? parsed : {}; }
  catch { return {}; }
};

/** Mark only the words that differ. Two texts with little in common are shown plain: marking everything says nothing. */
export function markChanges(before: string, after: string): [string, string] {
  const a = before.split(/\s+/).filter(Boolean), b = after.split(/\s+/).filter(Boolean);
  const plain: [string, string] = [escapeHtml(before), escapeHtml(after)];
  if (!a.length || !b.length || a.length * b.length > 90_000) return plain;
  const lengths = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    lengths[i]![j] = a[i] === b[j] ? lengths[i + 1]![j + 1]! + 1 : Math.max(lengths[i + 1]![j]!, lengths[i]![j + 1]!);
  const shared = lengths[0]![0]!;
  if (shared / Math.max(a.length, b.length) < .4) return plain;
  const keptA = new Set<number>(), keptB = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { keptA.add(i++); keptB.add(j++); }
    else if (lengths[i + 1]![j]! >= lengths[i]![j + 1]!) i++; else j++;
  }
  const render = (words: string[], kept: Set<number>, name: string) => {
    let html = "";
    for (let i = 0; i < words.length;) {
      let end = i + 1;
      while (end < words.length && kept.has(end) === kept.has(i)) end++;
      const run = escapeHtml(words.slice(i, end).join(" "));
      html += `${i ? " " : ""}${kept.has(i) ? run : `<mark class="${name}">${run}</mark>`}`;
      i = end;
    }
    return html;
  };
  return [render(a, keptA, "is-old"), render(b, keptB, "is-new")];
}

const original = (shown: Shown) => shown.original ? '<span class="orig-mark">원문</span>' : "";
/** 지금 기록 over 새 기록 in one card. Texts in different languages are not compared. */
function compareRows(current: Shown | undefined, incoming: Shown, action = "", incomingRow?: string): string[] {
  const [before, after] = current && Boolean(current.original) === Boolean(incoming.original)
    ? markChanges(current.text, incoming.text) : [escapeHtml(current?.text ?? ""), escapeHtml(incoming.text)];
  return [current ? recordRow("지금 기록", before + original(current)) : "", incomingRow ?? recordRow("새 기록", after + original(incoming), action)];
}

const later = btn("나중에", { kind: "quiet", action: "attention-later" });
const clip = (text: unknown): string => { const value = String(text ?? "").replace(/\s+/g, " ").trim(); return value.length > 120 ? `${value.slice(0, 119)}…` : value; };

const STATE_NOUN: Record<string, string> = { promise_event: "약속", world_fact: "사실", character_belief: "생각" };

function reconciliationItem(item: any, translations: Translations, display: TranslationDisplay, view: AttentionViewState): AttentionItem {
  const incoming = item.incoming ?? {}, target = reconciliationTarget(item) as any, id = String(item.id), key = `duplicate:${id}`;
  const noun = STATE_NOUN[item.itemKind] ?? "기억";
  const shown = (text: unknown, side: string): Shown => {
    const translated = translations.get(`reconciliation:${id}:${side}`);
    return display === "en" ? { text: String(text) } : translated ? { text: translated } : { text: String(text), original: true };
  };
  const next = shown(incoming.content ?? incoming.value ?? incoming.title ?? item.itemRef ?? "", "incoming");
  const title = target ? `이 ${noun}, 같은 ${noun}인가요?` : `이 ${noun}을 따로 남길까요?`;
  const who = item.itemKind === "promise_event" ? [incoming.promisor, incoming.promisee] : item.itemKind === "character_belief" ? [incoming.holder, incoming.subject] : [];
  return { id: key, group: "state", kind: noun, title, summary: clip(next.text), time: item.createdAt, value: item, owner: item, reader: (bar) => {
    const editing = view.editingId === key;
    const area = (name: string, value: unknown) => field({ id: `recon-${name}-${id}`, label: "새 기록", control: `<textarea id="recon-${escapeHtml(name)}-${escapeHtml(id)}" class="textarea" name="${name}">${escapeHtml(value ?? "")}</textarea>` });
    const form = editing ? `<form class="reconciliation-edit" data-review-id="${escapeHtml(id)}">${item.itemKind === "memory"
      ? field({ id: `recon-title-${id}`, label: "새 기록의 제목", control: `<input id="recon-title-${escapeHtml(id)}" class="input" name="canonicalTitle" value="${escapeHtml(incoming.title ?? "")}">` }) + area("canonicalContent", incoming.content)
      : area("canonicalValue", incoming.value ?? incoming.content)}</form>` : undefined;
    const current = target?.value?.content ?? target?.value?.value ?? target?.value?.title;
    const picked = view.answer?.id === key ? view.answer.value : "";
    const save = (label: string, resolution: string, kind: "primary" | "danger") => btn(label, { kind, action: "resolve-reconciliation", data: { id, resolution } });
    return askScreen({ bar, title, who, between: "→",
      lead: [item.itemKind === "world_fact" && incoming.subject ? [incoming.subject, incoming.predicateHint ? predicateLabel(incoming.predicateHint) : ""].filter(Boolean).join(" · ") : "",
        target ? "" : "비교할 지금 기록을 찾지 못했어요."].filter(Boolean).join(" · "),
      body: formCard(compareRows(target ? shown(current ?? "", "candidate") : undefined, next, iconBtn("edit", "새 기록 고치기", { action: "edit-review", data: { id: key } }), form),
        { foot: editing && target ? "고친 글은 내용이 바뀌었거나 다른 기록일 때 저장돼요." : "" })
        + (target ? choiceRows("답", [
          { value: "merge", label: `같은 ${noun}이에요`, hint: "지금 기록에 새 장면을 더해요." },
          { value: "update", label: "내용이 바뀌었어요", hint: "새 기록으로 바꿔요." },
          { value: "distinct", label: `다른 ${noun}이에요`, hint: "둘 다 남겨요." },
          { value: "discard", label: "새 기록이 틀렸어요", hint: "새 기록만 버려요." },
        ], picked) : ""),
      verbs: target ? later + btn("저장", { kind: "primary", action: "resolve-reconciliation", disabled: !picked, data: { id, targetId: String(target.id), needsChoice: "true" } })
        : save("빼기", "discard", "danger") + save("남기기", "distinct", "primary") });
  } };
}

type ConflictText = { kind: string; title: string; summary: string; lead?: string; who?: string[]; rows: string[]; foot?: string };
/** `value` is one stored row, or the list of rows the server kept together. */
const recordTexts = (value: Record<string, any>): string[] => (Array.isArray(value) ? value : [value])
  .map((row: any) => row?.value ?? row?.content).filter((text: unknown) => text !== undefined && text !== null && text !== "").map(String);

export function describeConflict(item: any): ConflictText {
  const existing = objectValue(item.existing_json), incoming = objectValue(item.incoming_json);
  const proposal = item.kind === "promise_replay_correspondence" ? objectValue(incoming.candidate) : incoming;
  const current = recordTexts(existing), next = recordTexts(proposal)[0] ?? "";
  const rows = [...(current.length === 1 ? compareRows({ text: current[0]! }, { text: next }).slice(0, next ? 2 : 1)
    : [...current.map(text => recordRow("지금 기록", escapeHtml(text))), next ? recordRow("새 기록", escapeHtml(next)) : ""])];
  const topic = [proposal.subject, proposal.predicate ? predicateLabel(proposal.predicate) : ""].filter(Boolean).join(" · ");
  const base = { rows, summary: clip(next || current[0] || "") };
  switch (item.kind) {
    case "assertion":
    case "unattributed_claim": {
      const claim = item.kind === "unattributed_claim" ? "인물이 한 말로 적힌 내용이에요." : "";
      return { ...base, kind: "사실", title: current.length ? "어느 쪽이 맞나요?" : "이 내용을 사실로 남길까요?", lead: [topic, claim].filter(Boolean).join(" · "),
        summary: clip([proposal.subject, next].filter(Boolean).join(" · ")) };
    }
    case "recognition_auto_protected": {
      const { current: known = existing.current ?? {}, additions = {}, higherLevel } = item.recognition ?? {};
      const names = (label: string, now: string[] = [], added: string[] = []) => added.length
        ? pairRow(label, [...now.map(escapeHtml), ...added.map(value => `<mark class="is-new">${escapeHtml(value)}</mark>`)].join(" · ")) : "";
      const levels = SOCIAL_KNOWLEDGE_LEVEL_LABELS, level = (value: unknown) => levels[value as keyof typeof levels] ?? "기록 없음";
      const added = [...(additions.knownAs ?? []), ...(additions.addressTerms ?? [])];
      return { kind: "이름", title: "새로 찾은 이름을 더할까요?", who: [proposal.holder, proposal.subject], lead: "직접 고친 기록이라 자동으로 더하지 않았어요.",
        summary: clip(`${proposal.holder ?? ""} → ${proposal.subject ?? ""}${added.length ? ` · ${added.join(" · ")}` : ""}`),
        rows: [names("아는 이름", known.knownAs, additions.knownAs), names("부르는 말", known.addressTerms, additions.addressTerms),
          higherLevel ? pairRow("사이", `${level(known.level)} → <mark class="is-new">${level(higherLevel)}</mark>`) : ""] };
    }
    case "assertion_auto_protected":
    case "belief_auto_protected":
    case "belief_user_override":
    case "promise_auto_protected": {
      const promise = item.kind === "promise_auto_protected", fact = item.kind === "assertion_auto_protected";
      return { ...base, kind: promise ? "약속" : fact ? "사실" : "생각", title: "직접 고친 기록이라 그대로 뒀어요",
        who: promise ? [proposal.promisor, proposal.promisee] : fact ? [] : [proposal.holder, proposal.subject], lead: fact ? topic : "",
        foot: "새 기록이 맞으면 현재 화면에서 고쳐 주세요." };
    }
    case "belief_action_target":
      return { ...base, kind: "생각", title: "어느 기록을 바꿀지 찾지 못했어요", who: [proposal.holder, proposal.subject], foot: "새 기록은 저장하지 않았어요. 맞으면 현재 화면에서 더해 주세요." };
    case "temporal_boundary_review":
      return { ...base, rows: [recordRow("약속", escapeHtml(next))], kind: "약속", title: "분기 전에 한 약속인지 알 수 없어요", who: [proposal.promisor, proposal.promisee], foot: "이 채팅으로 가져오지 않았어요. 맞으면 현재 화면에서 더해 주세요." };
    case "promise_replay_correspondence":
      return { ...base, kind: "약속", title: "이어지는 약속을 찾지 못했어요", who: [proposal.promisor, proposal.promisee], foot: "새 기록은 저장하지 않았어요. 맞으면 현재 화면에서 더해 주세요." };
    case "source_revision": {
      const count = Array.isArray(existing.memoryIds) ? existing.memoryIds.length : 0;
      return { kind: "기억", title: "원문이 바뀐 기억이 있어요", summary: `기억 ${count}개를 껐어요`, rows: [pairRow("끈 기억", `${count}개`)],
        lead: "바뀌기 전 원문으로 만든 기억이라 껐어요.", foot: "직접 고쳤거나, 번역 플러그인이 본문을 바꾸면 생겨요." };
    }
    default:
      return { ...base, kind: "기록", title: "새 기록을 반영하지 않았어요", foot: "지금 기록과 맞지 않았어요." };
  }
}

function conflictItem(item: any, view: AttentionViewState): AttentionItem {
  const text = describeConflict(item), id = String(item.id), key = `conflict:${id}`;
  const verb = (label: string, resolution: string, kind: "primary" | "danger" | "quiet") => btn(label, { kind, action: "resolve-conflict", data: { id, resolution } });
  return { id: key, group: "state", kind: text.kind, title: text.title, summary: text.summary, time: item.created_at, value: item, owner: item, reader: (bar) => {
    const picked = view.answer?.id === key ? view.answer.value : "";
    const choose = ["assertion", "unattributed_claim"].includes(item.kind) && recordTexts(objectValue(item.existing_json)).length > 0;
    return askScreen({ bar, title: text.title, who: text.who, between: "→", lead: text.lead,
      body: formCard(text.rows, { foot: text.foot }) + (choose ? choiceRows("답", [
        { value: "accept_incoming", label: "새 기록이 맞아요", hint: "새 기록으로 바꿔요." },
        { value: "keep_existing", label: "지금 기록이 맞아요", hint: "새 기록만 버려요." },
        ...(item.canKeepBoth ? [{ value: "keep_both", label: "둘 다 맞아요", hint: "두 사실을 따로 남겨요." }] : []),
      ], picked) : ""),
      verbs: choose ? later + btn("저장", { kind: "primary", action: "resolve-conflict", disabled: !picked, data: { id, needsChoice: "true" } })
        : ["assertion", "unattributed_claim"].includes(item.kind) ? verb("빼기", "keep_existing", "danger") + verb("남기기", "accept_incoming", "primary")
          : item.kind === "recognition_auto_protected" ? verb("그대로 두기", "keep_existing", "quiet") + verb("더하기", "accept_incoming", "primary")
            : later + verb("확인했어요", "acknowledged", "primary") });
  } };
}

/** The matching words with a little of the message around them; the whole message stays one tap away. */
function sourceExcerpt(quote: string, content: string): string {
  const segments = quote ? dialogueSourceMatches(quote, content).segments : [];
  if (!segments.length) return "";
  const start = Math.max(0, segments[0]!.startOffset - 80), end = Math.min(content.length, segments.at(-1)!.endOffset + 80);
  let cursor = start, html = start ? "…" : "";
  for (const segment of segments) {
    html += `${escapeHtml(content.slice(cursor, segment.startOffset))}<mark class="is-found">${escapeHtml(content.slice(segment.startOffset, segment.endOffset))}</mark>`;
    cursor = segment.endOffset;
  }
  return `${html}${escapeHtml(content.slice(cursor, end))}${end < content.length ? "…" : ""}`;
}

function auditItem(item: any): AttentionItem {
  const review = item.evidenceReview ?? {}, id = String(item.id);
  const ordinals = (review.sourceMessages ?? []).map((source: any) => Number(source.ordinal) + 1).filter(Number.isFinite);
  const first = Math.min(...ordinals), last = Math.max(...ordinals);
  const range = ordinals.length ? first === last ? `${first}번째 메시지` : `${first}–${last}번째 메시지` : `메시지 ${(item.sourceMessageIds ?? []).length}개`;
  return { id: `audit:${id}`, group: "stopped", kind: "기억", title: "아직 저장하지 못한 기억이 있어요", summary: range, time: item.updatedAt, value: item, owner: item, reader: (bar) => {
    const issues: any[] = (review.issues ?? []).filter((issue: any) => issue.blocking !== false);
    const sources = new Map<string, any>((review.sourceMessages ?? []).map((source: any) => [source.id, source]));
    const cards = issues.map((issue, index) => {
      const source = sources.get(issue.messageId), quote = String(issue.quote ?? "");
      const where = source ? `원문 · ${Number(source.ordinal) + 1}번째 메시지` : "원문";
      const content = String(source?.content ?? ""), whole = content.length <= 300;
      const excerpt = sourceExcerpt(quote, content) || (whole ? escapeHtml(content) : "");
      return formCard([
        quote ? recordRow("보조 모델이 적은 글", escapeHtml(quote)) : "",
        excerpt ? recordRow(where, `<span class="recrow__src">${excerpt}</span>`) : "",
        source ? whole ? "" : fold(excerpt ? "메시지 전체 보기" : where, `<p class="recrow__src">${escapeHtml(source.content)}</p>`, { role: "section", preserveKey: `evidence-issue:${id}:${index}` })
          : recordRow("원문", "가리키는 메시지를 찾지 못했어요."),
      ], { foot: issue.reason === "access_unverified" ? "누가 아는 내용인지 확인하지 못했어요." : "" });
    });
    const reason = !issues.length ? "이 구간의 기억을 끝까지 정리하지 못했어요."
      : issues.every(issue => issue.reason === "quote_not_found") ? "보조 모델이 적은 글이 원문과 달라요."
      : issues.every(issue => issue.reason === "access_unverified") ? "보조 모델이 적은 글을 누가 아는지 확인하지 못했어요."
      : "기억의 근거를 확인하지 못했어요.";
    return askScreen({ bar, title: "기억 정리가 멈췄어요",
      lead: `${reason} 다시 확인해서 해결되면 이어서 정리해요.`,
      body: `${cards.slice(0, 3).join("")}${cards.length > 3 ? fold("나머지 보기", cards.slice(3).join(""), { count: cards.length - 3, role: "section", preserveKey: `evidence-more:${id}` }) : ""}<p class="fcard__foot">필요하면 보조 모델을 다시 불러요.</p>`,
      verbs: later + btn("다시 확인", { kind: "primary", action: "retry-extraction-audit", data: { id } }) });
  } };
}

function smallItem(audit: any, candidate: any, view: AttentionViewState): AttentionItem {
  const id = `small:${audit.id}:${candidate.id}`, value = { ...candidate, auditId: audit.id };
  return { id, group: "line", ...smallReviewRow(candidate), time: audit.updatedAt, value, owner: audit,
    reader: (bar) => smallReviewDetail(value, bar, view.answer?.id === id ? view.answer.value : "") };
}

const GROUPS: ReadonlyArray<readonly [Group, string]> = [["stopped", "기억 정리가 멈췄어요"], ["state", "약속과 상태"], ["line", "대사와 이름"]];

function attentionItems(data: AttentionData, translations: Translations, display: TranslationDisplay, view: AttentionViewState): AttentionItem[] {
  const pending = (item: any) => item.status === "pending";
  const all = [
    ...data.extractionAudits.filter((item) => (item.status === "pending_review" || item.status === "failed") && item.evidenceReview?.blocking !== false).map(auditItem),
    ...data.reconciliationReviews.filter(pending).map((item) => reconciliationItem(item, translations, display, view)),
    ...data.conflicts.filter(pending).map((item) => conflictItem(item, view)),
    ...data.extractionAudits.flatMap((audit) => (audit.smallReviews ?? []).filter(pending).map((candidate: any) => smallItem(audit, candidate, view))),
  ].sort((left, right) => Number(right.time ?? 0) - Number(left.time ?? 0));
  return GROUPS.flatMap(([group]) => all.filter((item) => item.group === group));
}

/** What a bug report needs, exactly as stored. */
export function attentionTechnical(data: AttentionData, id: string): string {
  const item = attentionItems(data, new Map(), "en", { selectedId: id, query: "", mobileDetail: false }).find((entry) => entry.id === id);
  return item ? JSON.stringify(item.value, null, 2) : "";
}

export function attentionPage(data: AttentionData, translations: Translations, display: TranslationDisplay, view: AttentionViewState): string {
  const all = attentionItems(data, translations, display, view), heading = '<div class="intro"><h2 class="sr-only">확인 필요</h2></div>';
  if (!all.length) return `<div class="attention">${heading}${empty("확인할 기록이 없어요", "새로 확인이 필요한 기록이 생기면 여기에 모여요.")}</div>`;
  const selected = all.find((item) => item.id === view.selectedId) ?? (view.startGroup && all.find((item) => item.group === view.startGroup)) ?? all[0]!;
  const row = (item: AttentionItem) => `<button type="button" class="row" data-action="select-attention" data-id="${escapeHtml(item.id)}" data-attention-row${item.id === selected.id ? ' aria-current="true"' : ""}><div class="row__slug"><b>${escapeHtml(item.kind)}</b><span>${escapeHtml(formatRelativeTime(item.time))}</span></div><div class="row__title">${escapeHtml(item.title)}</div>${item.summary ? `<div class="row__sub">${escapeHtml(item.summary)}</div>` : ""}</button>`;
  const lists = GROUPS.map(([group, label]) => {
    const items = all.filter((item) => item.group === group);
    if (!items.length) return "";
    const bulk = group !== "line" ? "" : `<div class="attention__bulk">${items.some((item) => item.value.kind !== "recognition" && item.value.canKeepAsWritten) ? btn(items.some((item) => item.value.kind === "recognition") ? "대사 모두 남기기" : "모두 남기기", { kind: "quiet", action: "resolve-small-review-bulk", data: { resolution: "keep_as_written" } }) : ""}${btn("모두 빼기", { kind: "danger", action: "resolve-small-review-bulk", data: { resolution: "discard" } })}</div>`;
    return `<section data-attention-group aria-label="${label}"><h3 class="sec">${label}</h3>${cells(items.map(row))}${bulk}</section>`;
  }).join("");
  const waiting = GROUPS.filter(([group]) => group !== "stopped" && all.some((item) => item.group === group)).map(([, label]) => label);
  const back = `<div class="reader__bar"><button type="button" class="back hit" data-action="attention-back">${icon("back")}<span>확인 필요</span></button>${menu({ label: "더보기", items: [{ label: "기술 정보 복사", icon: "copy", action: "copy-attention-technical", data: { id: selected.id } }] })}</div>`;
  const detail = selected.owner.detailsLoaded !== false ? selected.reader(back)
    : `<article class="reader">${back}${selected.owner.detailError ? notice(selected.owner.detailError, { tone: "cut", action: btn("다시 시도", { kind: "quiet", action: "retry-attention-detail", data: { id: selected.id } }) }) : empty("불러오는 중이에요", "")}</article>`;
  return `<div class="attention${view.mobileDetail ? " is-detail" : ""}">${heading}<div class="split"><div class="listcol"><div class="tl-tools"><label class="search">${icon("search")}<span class="sr-only">확인 항목 검색</span><input class="input" type="search" data-action="attention-search" value="${escapeHtml(view.query)}" placeholder="내용 검색"></label></div>`
    + `<div class="tl-rows" data-preserve-scroll="attention-list">${lists}${waiting.length ? `<p class="fcard__foot">${waiting.join(", ")}${waiting.at(-1) === "대사와 이름" ? "은" : "는"} 나중에 골라도 기억 정리가 계속돼요.</p>` : ""}<div data-attention-search-empty hidden>${empty("검색 결과가 없어요", "다른 단어로 찾아봐 주세요.")}</div></div></div>`
    + `<div class="readercol" data-attention-detail="${escapeHtml(selected.id)}" data-preserve-scroll="reader:attention:${escapeHtml(selected.id)}">${detail}</div></div></div>`;
}
