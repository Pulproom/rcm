import { askScreen, avatar, btn, choiceRows, escapeHtml, fold, formCard, pairRow, recordRow } from "./film/ui.js";
import { SOCIAL_KNOWLEDGE_LEVEL_LABELS } from "./person.js";
import { resolveSourceQuote } from "@rcm/shared";

type SmallKind = "dialogue" | "passage" | "recognition";
const NOUN: Record<SmallKind, string> = { dialogue: "대사", passage: "발췌", recognition: "이름" };
const kindOf = (item: any): SmallKind => item?.kind === "recognition" ? "recognition" : item?.kind === "passage" ? "passage" : "dialogue";
const hasChoices = (item: any): boolean => kindOf(item) === "dialogue" && Number(item.sourceChoiceCount ?? item.sourceChoices?.length ?? 0) > 1;

/** Presentation only: use the product's exact quote rules, never infer support. */
function highlightedQuote(text: string, evidence: Array<{ quote: string }>, sourceMatches?: { segments: Array<{ textStart: number; textEnd: number }> }): { html: string; matched: boolean } {
  const ranges: Array<[number, number]> = sourceMatches?.segments.map(segment => [segment.textStart, segment.textEnd]) ?? [];
  for (const { quote } of sourceMatches ? [] : evidence) {
    if (resolveSourceQuote(quote, text)) return { html: `<mark class="is-found">${escapeHtml(text)}</mark>`, matched: true };
    const span = resolveSourceQuote(text, quote);
    if (span) {
      const start = text.indexOf(span);
      ranges.push([start, start + span.length]);
    }
  }
  const merged: Array<[number, number]> = [];
  for (const [start, end] of ranges.sort((a, b) => a[0] - b[0])) {
    const previous = merged.at(-1);
    if (previous && start <= previous[1]) previous[1] = Math.max(previous[1], end);
    else merged.push([start, end]);
  }
  if (!merged.length) return { html: escapeHtml(text), matched: false };
  let cursor = 0;
  let html = "";
  for (const [start, end] of merged) {
    if (start > cursor) html += `<span class="is-missing">${escapeHtml(text.slice(cursor, start))}</span>`;
    html += `<mark class="is-found">${escapeHtml(text.slice(start, end))}</mark>`;
    cursor = end;
  }
  if (cursor < text.length) html += `<span class="is-missing">${escapeHtml(text.slice(cursor))}</span>`;
  return { html, matched: true };
}

const nameSummary = (item: any): string => {
  const names = [...new Set<string>([...(item.knownAs ?? []), ...(item.addressTerms ?? [])])];
  return names.length ? names.slice(0, 3).join(" · ") + (names.length > 3 ? ` 외 ${names.length - 3}개` : "")
    : item.memoryTitle ? `「${item.memoryTitle}」` : "";
};

/** The list row and the reader ask the same question. */
export function smallReviewRow(item: any): { kind: string; title: string; summary: string } {
  const kind = kindOf(item);
  return {
    kind: NOUN[kind],
    title: hasChoices(item) ? "이 대사의 원문은 어느 쪽인가요?" : kind === "recognition" && item.canKeep ? "이 설명을 남길까요?" : `이 ${NOUN[kind]}${kind === "recognition" ? "을" : "를"} 남길까요?`,
    summary: (kind === "recognition" ? [`${item.holder ?? ""} → ${item.subject ?? ""}`, nameSummary(item)] : [item.speaker, item.text]).filter(Boolean).join(" · "),
  };
}

export function smallReviewDetail(item: any, bar: string, choice = ""): string {
  const kind = kindOf(item), title = smallReviewRow(item).title;
  const data = { auditId: String(item.auditId), id: String(item.id) };
  const verb = (label: string, resolution: string, opts: { kind?: "danger" | "primary"; disabled?: boolean; choice?: boolean } = {}) =>
    btn(label, { kind: opts.kind ?? "primary", action: "resolve-small-review", disabled: opts.disabled, data: { ...data, resolution, ...(opts.choice ? { needsChoice: "true" } : {}) } });
  const drop = verb("빼기", "discard", { kind: "danger" });
  const quotes: string[] = [...new Set<string>((item.verifiedEvidence ?? []).map((e: any) => String(e.quote ?? "")))].filter(Boolean);
  const foot = "빼도 장면은 그대로 남아요.";

  if (kind === "recognition") {
    const level = SOCIAL_KNOWLEDGE_LEVEL_LABELS[item.level as keyof typeof SOCIAL_KNOWLEDGE_LEVEL_LABELS];
    const names = (label: string, values: string[] = []) => values.length ? pairRow(label, values.map(escapeHtml).join(" · ")) : "";
    return askScreen({ bar, title, who: [item.holder, item.subject], between: "→",
      lead: item.canKeep ? "" : "설명은 원문에서 확인하지 못해서, 이름과 부르는 말만 남겨요.",
      body: formCard([
        item.canKeep && item.text ? recordRow("설명", escapeHtml(item.text)) : "",
        names("아는 이름", item.knownAs), names("부르는 말", item.addressTerms), level ? pairRow("사이", level) : "",
        quotes.length ? fold("원문 보기", quotes.map(quote => `<p class="recrow__src">${escapeHtml(quote)}</p>`).join(""),
          { count: quotes.length, role: "section", preserveKey: `small-review-source:${data.auditId}:${data.id}` }) : "",
      ], { foot }),
      verbs: drop + (item.canKeep ? verb("남기기", "keep") : item.canKeepNames ? verb("남기기", "keep_names") : "") });
  }

  const speaker = item.speaker ? `<span class="recrow__who">${avatar(String(item.speaker), "sm")}<span class="name notranslate" translate="no">${escapeHtml(item.speaker)}</span></span>` : "";
  const line = (html: string) => `<div class="recrow">${speaker}${kind === "dialogue" ? `<span class="say__bub">${html}</span>` : `<p>${html}</p>`}</div>`;
  if (hasChoices(item)) {
    return askScreen({ bar, title, lead: "같은 대사가 여러 곳에 있어요.",
      body: formCard([line(escapeHtml(item.text ?? item.sourceChoices?.[0]?.text ?? ""))]) + choiceRows("대사의 원문", (item.sourceChoices ?? []).map((source: any) => ({
        value: String(source.id), html: `<span class="recrow__src">${escapeHtml(source.before)}<mark class="is-found">${escapeHtml(source.text)}</mark>${escapeHtml(source.after)}</span>`,
      })), choice, { foot }),
      verbs: drop + verb("남기기", "keep_as_written", { choice: true, disabled: !choice }) });
  }
  const text = String(item.text ?? ""), highlighted = highlightedQuote(text, item.verifiedEvidence ?? [], item.sourceMatches);
  const shownQuotes = quotes.filter(quote => quote !== text);
  return askScreen({ bar, title,
    lead: item.canKeep ? "" : highlighted.matched ? "원문과 조금 달라요. 색칠한 부분은 원문에 있는 말이에요." : `원문에서 이 ${NOUN[kind]}를 찾지 못했어요.`,
    body: formCard([line(item.canKeep ? escapeHtml(text) : highlighted.html),
      ...(shownQuotes.length ? [`<div class="recrow"><small>원문</small>${shownQuotes.map(quote => `<p class="recrow__src">${escapeHtml(quote)}</p>`).join("")}</div>`] : [])], { foot }),
    verbs: drop + (item.canKeep ? verb("남기기", "keep") : item.canKeepAsWritten ? verb("남기기", "keep_as_written") : "") });
}
