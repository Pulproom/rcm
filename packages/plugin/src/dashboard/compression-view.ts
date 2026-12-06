import {
  MemoryCompressionPreviewRequestSchema, type CompressedMemoryChild, type CompressedMemoryItem,
  type MemoryCompressionPreview, type MemoryCompressionPreviewItem, type MemoryCompressionVividReason
} from "@rcm/shared";
import { displayText } from "../translation.js";
import type { TranslationDisplay } from "../types.js";
import type { OrganizationView } from "../memory-organization.js";
import { btn, escapeHtml as html, fold, empty, icon, notice } from "./film/ui.js";

export function createCompressionState() {
  return {
    settings: MemoryCompressionPreviewRequestSchema.parse({}), excludedGroupIds: [] as string[],
    preview: undefined as MemoryCompressionPreview | undefined, manualSelectedIds: [] as string[],
    compressedItems: [] as CompressedMemoryItem[], loading: false, executing: false, notice: "",
    progress: undefined as { done: number; total: number; failed: number } | undefined,
    cancelRequested: false,
  };
}

export const cutoffControls = {
  recent_count: { key: "recentKeepCount", label: "최근 N개 제외", desc: "최근 기억은 그대로 남김", suffix: "개", min: 10, max: 100 },
  story_days: { key: "olderThanDays", label: "N일 이전", desc: "이 기간보다 오래된 기억 대상", suffix: "일", min: 14, max: 365 },
  turns: { key: "olderThanTurns", label: "N턴 이전", desc: "이 턴 수보다 오래된 기억 대상", suffix: "턴", min: 30, max: 500 },
} as const;

const unitOptions = [
  { id: "scene", title: "장면 단위", sub: "3~5개씩" },
  { id: "week", title: "주 단위", sub: "같은 주" },
  { id: "month", title: "월 단위", sub: "같은 달" },
] as const;

const reasonLabels: Record<MemoryCompressionVividReason, string> = {
  pinned: "검색 우선", always_inject: "항상 전달", bookmarked: "북마크", landmark: "전환점", open_promise: "약속",
  relationship_event: "관계 변화", intimacy_milestone: "스킨십", high_salience: "고중요도", high_recall: "자주 회상", user_keep: "직접 유지",
};

export function segments(label: string, action: string, selected: string, choices: Record<string, string>, extraClass = "") {
  return `<div class="org-segments${extraClass ? ` ${extraClass}` : ""}" role="group" aria-label="${html(label)}">${Object.entries(choices).map(([id, text]) =>
    `<button type="button" data-action="${action}" data-id="${html(id)}" aria-pressed="${selected === id}">${html(text)}</button>`).join("")}</div>`;
}

function modePills(label: string, action: string, selected: string, items: Array<{ id: string; text: string; count?: number }>) {
  return `<div class="org-pills" role="tablist" aria-label="${html(label)}">${items.map(item =>
    `<button type="button" class="org-pill" role="tab" data-action="${action}" data-id="${html(item.id)}" aria-selected="${selected === item.id}" aria-pressed="${selected === item.id}">${html(item.text)}${item.count ? `<span class="org-pill__n">${item.count}</span>` : ""}</button>`).join("")}</div>`;
}

const quietBtn = (label: string, action: string, id: string, disabled = false) => btn(label, { action, data: { id }, kind: "quiet", disabled });
const badge = (text: string, tone = "", iconName = "") =>
  `<span class="org-badge${tone ? ` org-badge--${tone}` : ""}">${iconName ? icon(iconName) : ""}${html(text)}</span>`;
type Translations = ReadonlyMap<string, string>;

export function foldedOriginals(children: CompressedMemoryChild[], translations: Translations, display: TranslationDisplay, parent: string) {
  return fold(`접혀 있는 원본 기억 ${children.length}개 보기`, children.map(m =>
    `<article class="org-mem"><small class="sub">${html(m.storyTime ?? "")}</small><h4>${displayText(m.title, translations.get(m.id + ":title"), display)}</h4><p>${displayText(m.content, translations.get(m.id + ":content"), display)}</p></article>`
  ).join(""), { preserveKey: "originals:" + parent });
}

export function manualSelectionIssue(items: MemoryCompressionPreviewItem[], ids: string[], allowMixedAccess = true) {
  const selected = items.filter(m => ids.includes(m.id));
  if (selected.length < 2 || selected.length > 16) return "연속된 기억 2~16개를 골라 주세요.";
  if (selected.length !== ids.length || selected.some((m, i) => m.position !== selected[0]!.position + i)) return "중간을 건너뛰지 않고 연속된 기억을 골라 주세요.";
  if (!allowMixedAccess && selected.some(m => m.scope !== selected[0]!.scope)) return "아는 인물 범위가 다른 기억은 함께 묶을 수 없어요.";
  return "";
}

export function compressionPanel(view: OrganizationView, tr: Translations, display: TranslationDisplay) {
  const c = view.compression, settings = c.settings, sub = view.compressSubTab;
  const items = c.preview?.items ?? [], groups = c.preview?.groups ?? [];
  const copy = (id: string, title: string) => displayText(title, tr.get(id + ":title"), display);

  const cta = (summaryHtml: string, label: string, action: string, disabled: boolean) => {
    if (c.executing && c.progress) {
      const pct = c.progress.total ? Math.min(100, Math.round((c.progress.done / c.progress.total) * 100)) : 0;
      return `<div class="org-compress-cta org-compress-cta--busy" role="status">
        <div class="org-compress-cta__prog">
          <div class="org-compress-cta__prog-row">
            <b>${c.cancelRequested ? "현재 묶음 마무리 후 중단…" : `압축 중 ${c.progress.done} / ${c.progress.total}`}</b>
            <span>${pct}%</span>
          </div>
          <div class="org-progbar"><span style="width:${pct}%"></span></div>
        </div>
        ${btn(c.cancelRequested ? "중단 중…" : "중단", { kind: "secondary", action: "organization-compress-cancel", disabled: c.cancelRequested })}
      </div>`;
    }
    return `<div class="org-compress-cta"><div class="org-compress-cta__meta">${summaryHtml}</div>${btn(label, { kind: "primary", action, disabled: disabled || c.loading || c.executing })}</div>`;
  };

  let body: string;
  if (sub === "list") {
    body = c.compressedItems.map(card => `<article class="org-card org-card--saved">
      <div class="org-card-head">
        <div class="org-card-head__left">${badge(`${card.children.length}개 장면 압축`, "accent", "layers")}${card.storyTime ? `<small class="org-date">${html(card.storyTime)}</small>` : ""}</div>
        ${quietBtn("압축 풀기", "organization-compress-unpack", card.memoryId, c.executing)}
      </div>
      <h3 class="org-card__title">${copy(card.memoryId, card.title)}</h3>
      <p class="org-card__body">${displayText(card.content, tr.get(card.memoryId + ":content"), display)}</p>
      ${foldedOriginals(card.children, tr, display, card.memoryId)}
    </article>`).join("") || (c.loading ? "" : empty("아직 압축된 카드가 없어요", "자동 추천이나 직접 골라 묶기에서 기억을 압축하면 여기에 모여요."));
  } else if (sub === "manual") {
    const selected = c.manualSelectedIds, issue = manualSelectionIssue(items, selected, settings.allowMixedAccess);
    const pickerRows = items.map(m => `<label class="org-pick-row${selected.includes(m.id) ? " is-picked" : ""}">
      <span class="org-check"><input type="checkbox" data-action="organization-compress-pick" data-id="${html(m.id)}" ${selected.includes(m.id) ? "checked" : ""}></span>
      <span class="org-pick-row__body">
        <span class="org-pick-row__meta">
          <span class="org-scene-no">S#${m.position + 1}</span>
          ${m.storyTime ? `<span>${html(m.storyTime)}</span>` : ""}
          ${badge(m.knownBy.includes("__everyone__") ? "모두" : m.knownBy.join(", ") || "작가만")}
          ${m.compressed ? badge("압축됨", "accent", "layers") : ""}
        </span>
        <b class="org-pick-row__title">${copy(m.id, m.title)}</b>
      </span>
    </label>`).join("");
    body = `<p class="org-lead">기준 없이 기억 목록을 보면서 <b>연속된 기억 2개 이상</b>을 골라 1장으로 압축해요.</p>
      <div class="org-picker">${pickerRows || (c.loading ? "" : empty("압축할 기억이 없어요", ""))}</div>
      ${cta(`<span role="status">${html(issue || "보조 모델 1회 호출 · 원본 미삭제")}</span>`, `선택한 ${selected.length}개 기억 1장으로 압축`, "organization-compress-manual", !!issue)}`;
  } else {
    const ctl = cutoffControls[settings.cutoffMode];
    const currentValue = settings[ctl.key];
    const selected = groups.filter(g => !c.excludedGroupIds.includes(g.id));
    const bundled = selected.reduce((n, g) => n + g.memoryIds.length, 0);
    const eligibleItems = items.filter(m => m.eligible);
    const keptCount = eligibleItems.length - bundled;
    const byId = new Map(items.map(m => [m.id, m]));
    const first = new Map(groups.map(g => [g.memoryIds[0], g]));

    // Group consecutive standalone items inside a single clean iOS grouped card.
    const cards: string[] = [];
    let standaloneRun: MemoryCompressionPreviewItem[] = [];
    const flushStandalone = () => {
      if (!standaloneRun.length) return;
      const inner = standaloneRun.map(m => `<div class="org-single-row">
        <div class="org-single-row__body">
          <small class="org-single-row__meta">유지 · 단독 장면${m.storyTime ? ` · ${html(m.storyTime)}` : ""}</small>
          <span class="org-single-row__title">${copy(m.id, m.title)}</span>
          <small class="org-single-row__hint">앞뒤 중요 기억이나 기간 경계 사이라 혼자 남았어요. 위·아래를 압축에 포함하면 같이 묶여요.</small>
        </div>
        ${settings.forceCompressIds.includes(m.id) ? quietBtn("유지로 되돌리기", "organization-compress-keep", m.id) : ""}
      </div>`).join("");
      cards.push(`<div class="org-card org-single-group">${inner}</div>`);
      standaloneRun = [];
    };

    for (const m of eligibleItems) {
      const g = first.get(m.id);
      if (g) {
        flushStandalone();
        const members = g.memoryIds.map(id => byId.get(id)!);
        const included = !c.excludedGroupIds.includes(g.id);
        const span = [...new Set([m.storyTime, members.at(-1)?.storyTime])].filter(Boolean).join(" ~ ");
        cards.push(`<article class="org-card org-bundle${included ? "" : " is-muted"}">
          <label class="org-card-head org-card-head--toggle">
            <span class="org-card-head__left">
              <span class="org-kind org-kind--accent">${icon("layers")}<b>묶음 압축</b></span>
              ${badge(`${members.length}개 → 1장`, "accent")}
            </span>
            <span class="org-check org-check--sm"><input type="checkbox" aria-label="묶음 포함" data-action="organization-compress-group" data-id="${html(g.id)}" ${included ? "checked" : ""}></span>
          </label>
          <p class="org-card__meta">${html([span, `약 ${g.estimatedTokens.toLocaleString()}토큰`].filter(Boolean).join(" · "))}</p>
          <div class="org-members">${members.map(member => `<div class="org-member">
            <span class="org-member__title"><small>S#${member.position + 1}</small> ${copy(member.id, member.title)}</span>
            ${quietBtn("유지", "organization-compress-keep", member.id)}
          </div>`).join("")}</div>
        </article>`);
        continue;
      }
      if (m.state === "compress") continue;
      if (m.state === "vivid") {
        flushStandalone();
        cards.push(`<article class="org-card org-vivid">
          <div class="org-card-head">
            <span class="org-card-head__left">
              <span class="org-kind org-kind--warm">${icon("bookmark")}<b>그대로 유지</b></span>
              ${m.storyTime ? `<small class="org-date">${html(m.storyTime)}</small>` : ""}
            </span>
            ${quietBtn("압축에 포함", "organization-compress-include", m.id)}
          </div>
          <p class="org-card__title-sm">${copy(m.id, m.title)}</p>
          ${m.reasons.length ? `<div class="org-reasons">${m.reasons.map(r => badge(reasonLabels[r], "warm")).join("")}</div>` : ""}
        </article>`);
        continue;
      }
      standaloneRun.push(m);
    }
    flushStandalone();
    const rows = cards.join("");

    const cutoffChips = `<div class="org-chips" role="group" aria-label="압축 기준">${Object.entries(cutoffControls).map(([id, x]) =>
      `<button type="button" class="org-chip" data-action="organization-compress-cutoff" data-id="${id}" aria-pressed="${settings.cutoffMode === id}">${html(x.label)}</button>`).join("")}</div>`;

    const unitCards = `<div class="org-units" role="group" aria-label="묶음 단위">${unitOptions.map(u =>
      `<button type="button" class="org-unit" data-action="organization-compress-unit" data-id="${u.id}" aria-pressed="${settings.unit === u.id}"><b>${u.title}</b><small>${u.sub}</small></button>`).join("")}</div>`;

    body = `<div class="org-compress-grid">
      <section class="org-controls">
        <div class="org-group">
          <h3 class="org-h">압축 기준</h3>
          <div class="org-panel">
            ${cutoffChips}
            <div class="org-slider-box">
              <div class="org-slider-box__head">
                <span class="org-slider-box__desc">${html(ctl.desc)}</span>
                <b class="org-slider-box__val" data-cutoff-badge>${html(ctl.label.replace("N", String(currentValue)))}</b>
              </div>
              <input type="range" name="compression-cutoff" min="${ctl.min}" max="${ctl.max}" value="${currentValue}" aria-label="${html(ctl.label)}">
              <div class="org-slider-box__scale"><span>${ctl.min}${ctl.suffix}</span><span>${ctl.max}${ctl.suffix}</span></div>
            </div>
          </div>
        </div>

        <div class="org-group">
          <h3 class="org-h">묶음 단위</h3>
          <div class="org-panel">
            ${unitCards}
            <p class="org-hint">한 묶음 최대 8장면(약 5,000토큰) 초과 시 자동 분할해요.</p>
            <div class="org-toggles">
              <label class="org-toggle-row">
                <span class="org-toggle-row__copy">
                  <b>아는 인물 달라도 함께 묶기</b>
                  <small>장면별 목격자·비밀 경계를 문장에 구분해 적어요.</small>
                </span>
                <span class="org-check org-check--sm"><input type="checkbox" data-action="organization-compress-mixed" ${settings.allowMixedAccess ? "checked" : ""}></span>
              </label>
              <label class="org-toggle-row">
                <span class="org-toggle-row__copy">
                  <b>이미 압축된 카드도 함께 재압축</b>
                  <small>원본은 항상 1단계로 유지돼요.</small>
                </span>
                <span class="org-check org-check--sm"><input type="checkbox" data-action="organization-compress-recompress" ${settings.includeAlreadyCompressed ? "checked" : ""}></span>
              </label>
            </div>
          </div>
        </div>

        <div class="org-group">
          <div class="org-summary">
            <div class="org-summary__head">
              <b>압축 예상 결과</b>
              ${badge(`보조 모델 ${selected.length}회 호출`, "accent")}
            </div>
            <div class="org-summary__tiles">
              <div class="org-tile"><b>${keptCount}</b><small>${icon("bookmark")}그대로 유지</small></div>
              <div class="org-tile org-tile--accent"><b>${bundled} → ${selected.length}</b><small>${icon("layers")}묶음 압축</small></div>
            </div>
            <p class="org-hint">줄거리 요약은 그대로 유지돼요 (재작성 호출 0회).</p>
          </div>
        </div>
      </section>

      <section class="org-preview">
        <div class="org-preview__head">
          <h3 class="org-h">미리보기</h3>
          <small class="org-hint">눌러서 유지·압축 조정</small>
        </div>
        <div class="org-preview__list">${rows || (c.loading ? "" : empty("이 기준으로 묶을 기억이 없어요", "기준 값을 줄이거나 '직접 골라 묶기'에서 골라 보세요."))}</div>
      </section>
    </div>
    ${cta(`<b>기억 ${bundled}개 → ${selected.length}장</b><small>묶음별 즉시 저장 · 보조 모델 ${selected.length}회</small>`, `선택한 ${selected.length}개 묶음 압축 실행`, "organization-compress-execute", !selected.length)}`;
  }

  return `<div class="org-compression">
    <aside class="org-safety">
      <span class="org-safety__ic" aria-hidden="true">${icon("shield")}</span>
      <div class="org-safety__copy">
        <b>원본 기억은 삭제되지 않아요</b>
        <p>접힌 원본은 DB에 남고 검색·임베딩에서만 빠져요. 언제든 펼쳐 보거나 압축을 풀 수 있고, 분기·앨범도 안전해요.</p>
      </div>
    </aside>
    ${modePills("압축 방식", "organization-compress-tab", sub, [
      { id: "auto", text: "자동 추천" },
      { id: "manual", text: "직접 골라 묶기" },
      { id: "list", text: "압축된 카드", count: c.compressedItems.length || undefined },
    ])}
    ${c.loading && !c.executing ? `<p class="org-status" role="status">불러오는 중…</p>` : ""}
    ${c.notice ? notice(c.notice) : ""}
    ${body}
  </div>`;
}
