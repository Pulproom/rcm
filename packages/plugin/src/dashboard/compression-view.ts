import {
  MemoryCompressionPreviewRequestSchema, memoryLocationTranslationRecords, type CompressedMemoryChild, type CompressedMemoryItem,
  type MemoryCompressionPreview, type MemoryCompressionPreviewItem, type MemoryCompressionPreviewRequest, type MemoryCompressionVividReason
} from "@rcm/shared";
import { displayText } from "../translation.js";
import type { TranslationDisplay } from "../types.js";
import type { OrganizationView } from "../memory-organization.js";
import { storyClock, storyDayText } from "./film/scene.js";
import { presentSheet } from "./film/sheet.js";
import { btn, cells, empty, escapeHtml as html, filters, fold, formCard, icon, menu, notice, row, segField, selectionBar, sheetHtml } from "./film/ui.js";

export function createCompressionState() {
  return {
    settings: MemoryCompressionPreviewRequestSchema.parse({}), excludedGroupIds: [] as string[],
    preview: undefined as MemoryCompressionPreview | undefined, manualSelectedIds: [] as string[],
    /** Members of the bundle being read. Taking a memory out renames its group, so the group is found again by these. */
    openMemberIds: [] as string[], openCardId: "",
    compressedItems: [] as CompressedMemoryItem[], loading: false, executing: false, notice: "",
    progress: undefined as { done: number; total: number; failed: number } | undefined,
    cancelRequested: false,
  };
}

const cutoffControls = {
  recent_count: { key: "recentKeepCount", tab: "최근", label: "최근 기억 그대로 두기", suffix: "개", min: 10, max: 100, summary: (n: number) => `최근 ${n}개 빼고` },
  story_days: { key: "olderThanDays", tab: "날짜", label: "이보다 오래된 기억만 묶기", suffix: "일", min: 14, max: 365, summary: (n: number) => `${n}일 지난 기억만` },
  turns: { key: "olderThanTurns", tab: "턴", label: "이보다 오래된 기억만 묶기", suffix: "턴", min: 30, max: 500, summary: (n: number) => `${n}턴 지난 기억만` },
} as const;
const cutoffEntries = Object.entries(cutoffControls) as Array<[MemoryCompressionPreviewRequest["cutoffMode"], (typeof cutoffControls)[keyof typeof cutoffControls]]>;
const units = { scene: "장면", week: "주", month: "달" } as const;

const reasonLabels: Record<MemoryCompressionVividReason, string> = {
  pinned: "검색 우선", always_inject: "항상 전달", bookmarked: "북마크", landmark: "주요 사건", open_promise: "약속",
  relationship_event: "관계 변화", intimacy_milestone: "스킨십", high_salience: "고중요도", high_recall: "자주 회상", user_keep: "직접 뺌",
};

export function segments(label: string, action: string, selected: string, choices: Record<string, string>, extraClass = "") {
  return `<div class="seg${extraClass ? ` ${extraClass}` : ""}" role="group" aria-label="${html(label)}">${Object.entries(choices).map(([id, text]) =>
    `<button type="button" data-action="${action}" data-id="${html(id)}" aria-pressed="${selected === id}">${html(text)}</button>`).join("")}</div>`;
}

/** Asks how bundles are cut. Nothing changes until 적용. */
export function chooseCompressionSettings(settings: MemoryCompressionPreviewRequest): Promise<Partial<MemoryCompressionPreviewRequest> | undefined> {
  const id = "rcm-compress-settings";
  const range = ([mode, ctl]: (typeof cutoffEntries)[number]) => `<div class="field field--range" data-cutoff="${mode}"${settings.cutoffMode === mode ? "" : " hidden"}><label for="${id}-${mode}">${ctl.label}</label><output for="${id}-${mode}">${settings[ctl.key]}${ctl.suffix}</output><input id="${id}-${mode}" type="range" name="${ctl.key}" min="${ctl.min}" max="${ctl.max}" value="${settings[ctl.key]}"></div>`;
  const toggle = (name: string, label: string, on: boolean) => `<label class="check"><input type="checkbox" name="${name}"${on ? " checked" : ""}><span>${label}</span></label>`;
  const body = formCard([
    segField("기준", "cutoffMode", cutoffEntries.map(([mode, ctl]) => [mode, ctl.tab] as const), settings.cutoffMode), ...cutoffEntries.map(range),
    segField("묶는 단위", "unit", Object.entries(units), settings.unit),
    toggle("allowMixedAccess", "아는 인물이 달라도 함께 묶기", settings.allowMixedAccess),
    toggle("includeAlreadyCompressed", "압축한 기억도 다시 묶기", settings.includeAlreadyCompressed),
  ]);
  const input = (dialog: HTMLElement, name: string) => dialog.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
  const picked = (dialog: HTMLElement, name: string) => dialog.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.value;
  return presentSheet({ id, html: sheetHtml({ id, title: "묶는 기준", body, foot: '<button type="button" class="btn btn--primary" value="confirm">적용</button>' }),
    ready: (dialog) => dialog.addEventListener("input", () => {
      for (const [mode, ctl] of cutoffEntries) {
        const field = dialog.querySelector<HTMLElement>(`[data-cutoff="${mode}"]`)!;
        field.hidden = mode !== picked(dialog, "cutoffMode");
        field.querySelector("output")!.textContent = `${input(dialog, ctl.key).value}${ctl.suffix}`;
      }
    }) },
  (value, dialog) => value !== "confirm" ? undefined : {
    cutoffMode: picked(dialog, "cutoffMode") as MemoryCompressionPreviewRequest["cutoffMode"], unit: picked(dialog, "unit") as MemoryCompressionPreviewRequest["unit"],
    recentKeepCount: Number(input(dialog, "recentKeepCount").value), olderThanDays: Number(input(dialog, "olderThanDays").value), olderThanTurns: Number(input(dialog, "olderThanTurns").value),
    allowMixedAccess: input(dialog, "allowMixedAccess").checked, includeAlreadyCompressed: input(dialog, "includeAlreadyCompressed").checked,
  });
}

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

/** "5월 12일 – 14일": the first day and the last, the month said once. */
function daySpan(times: Array<string | null>): string {
  const known = times.filter((time): time is string => Boolean(time));
  if (!known.length) return "시간 미상";
  const first = storyDayText(known[0]!), last = storyDayText(known.at(-1)!.split(" ~ ").at(-1)!);
  const month = first.match(/^\d+월 /)?.[0];
  return first === last ? first : `${first} – ${month && last.startsWith(month) ? last.slice(month.length) : last}`;
}

const pickRow = (attrs: string, checked: boolean, body: string, tag: "label" | "div") =>
  `<${tag} class="pickrow${checked ? " is-on" : ""}">${tag === "div" ? "<label" : "<span"} class="org-check"><input type="checkbox"${attrs}${checked ? " checked" : ""}></${tag === "div" ? "label" : "span"}>${body}</${tag}>`;

export function compressionPanel(view: OrganizationView, memories: any[], tr: Translations, display: TranslationDisplay) {
  const c = view.compression, settings = c.settings, sub = view.compressSubTab;
  const items = c.preview?.items ?? [], groups = c.preview?.groups ?? [];
  const copy = (id: string, title: string) => displayText(title, tr.get(id + ":title"), display);
  const link = (label: string, action: string, id: string) => btn(label, { kind: "quiet", action, data: { id }, disabled: c.executing });

  const bar = (title: string, hint: string, action: string, disabled: boolean) => {
    if (c.executing && c.progress) return selectionBar({
      title: c.cancelRequested ? "지금 묶음까지만 하고 멈춰요" : `압축 중 ${c.progress.done} / ${c.progress.total}`,
      verbs: btn("중단", { kind: "secondary", action: "organization-compress-cancel", disabled: c.cancelRequested }),
      progress: c.progress.total ? Math.min(100, Math.round((c.progress.done / c.progress.total) * 100)) : 0,
    });
    return selectionBar({ title, hint, verbs: btn("압축하기", { kind: "primary", action, disabled: disabled || c.loading || c.executing }) });
  };
  const split = (list: string, dock: string, key: string, reader: string) => `<div class="split"><div class="listcol"><div class="tl-rows" data-preserve-scroll="compression-${sub}">${list}</div>${dock}</div><div class="readercol" data-preserve-scroll="reader:compression:${html(key)}">${reader}</div></div>`;

  let body: string;
  if (sub === "list") {
    const card = c.compressedItems.find(item => item.memoryId === c.openCardId) ?? c.compressedItems[0];
    const time = (item: CompressedMemoryItem) => item.storyTime ? daySpan([item.storyTime]) : daySpan(item.children.map(child => child.storyTime));
    const reader = card ? `<article class="reader"><div class="reader__bar"><button type="button" class="back hit" data-action="organization-compress-back">${icon("back")}<span>압축한 기억</span></button><div class="reader__acts">${menu({ label: "압축한 기억 더보기", items: [
        { label: "압축 풀기", icon: "layers", action: "organization-compress-unpack", data: { id: card.memoryId }, disabled: c.executing }] })}</div></div>
      <p class="sub">${html(time(card))}</p><h2 class="reader__title">${copy(card.memoryId, card.title)}</h2>
      ${cells([`<p class="org-text">${displayText(card.content, tr.get(card.memoryId + ":content"), display)}</p>`])}
      <h3 class="sec">원본 기억 <span class="n">${card.children.length}</span></h3>
      ${cells(card.children.map(child => fold("", `<p>${displayText(child.content, tr.get(child.id + ":content"), display)}</p>`, { summaryHtml: copy(child.id, child.title), preserveKey: "original:" + child.id })))}</article>` : "";
    body = split(cells(c.compressedItems.map(item => row({ slug: time(item), title: item.title, titleHtml: copy(item.memoryId, item.title), end: `${item.children.length}개`,
      action: "organization-compress-card", data: { id: item.memoryId }, current: item === card }))) || (c.loading ? "" : empty("아직 압축한 기억이 없어요", "")), "", card?.memoryId ?? "", reader);
  } else if (sub === "manual") {
    const selected = c.manualSelectedIds, issue = manualSelectionIssue(items, selected, settings.allowMixedAccess);
    const byId = new Map(memories.map(memory => [memory.id, memory]));
    const days: Array<{ day: string; rows: string[] }> = [];
    for (const m of items) {
      const day = storyDayText(m.storyTime), place = memoryLocationTranslationRecords(byId.get(m.id) ?? {})[0];
      const meta = [m.storyTime ? html(storyClock(m.storyTime)) : "", place ? displayText(place.text, tr.get(place.itemId), display) : "",
        settings.allowMixedAccess ? "" : `<span class="notranslate" translate="no">${html(m.knownBy.includes("__everyone__") ? "모두" : m.knownBy.join(", ") || "작가만")}</span>`, m.compressed ? "압축한 기억" : ""].filter(Boolean).join(" · ");
      if (days.at(-1)?.day !== day) days.push({ day, rows: [] });
      days.at(-1)!.rows.push(pickRow(` data-action="organization-compress-pick" data-id="${html(m.id)}"`, selected.includes(m.id),
        `<span class="pickrow__body"><b>${copy(m.id, m.title)}</b>${meta ? `<small>${meta}</small>` : ""}</span>`, "label"));
    }
    body = `<div class="org-picks">${days.map(({ day, rows }) => `<h3 class="sec">${html(day)}</h3>${cells(rows)}`).join("") || (c.loading ? "" : empty("압축할 기억이 없어요", ""))}</div>
      ${items.length ? bar(`${selected.length}개 선택`, issue || "보조 모델을 한 번 불러요", "organization-compress-manual", !!issue) : ""}`;
  } else {
    const ctl = cutoffControls[settings.cutoffMode];
    const chosen = groups.filter(g => !c.excludedGroupIds.includes(g.id));
    const bundled = chosen.reduce((n, g) => n + g.memoryIds.length, 0);
    const byId = new Map(items.map(m => [m.id, m]));
    const membersOf = (ids: string[]) => ids.map(id => byId.get(id)!);
    const opened = groups.find(g => g.memoryIds.some(id => c.openMemberIds.includes(id))), shown = opened ?? groups[0];
    const name = (members: MemoryCompressionPreviewItem[]) => `${copy(members[0]!.id, members[0]!.title)} <i>외 ${members.length - 1}개</i>`;
    const memberRows = (members: MemoryCompressionPreviewItem[], className: string) => members.map(m => row({ title: m.title, titleHtml: copy(m.id, m.title), className,
      sub: m.storyTime ? [storyDayText(m.storyTime), storyClock(m.storyTime)].filter(Boolean).join(" ") : "", end: link("빼기", "organization-compress-keep", m.id) }));
    const bundles = groups.flatMap(g => {
      const members = membersOf(g.memoryIds), on = !c.excludedGroupIds.includes(g.id), open = g === opened;
      return [pickRow(` aria-label="이 묶음 압축하기" data-action="organization-compress-group" data-id="${html(g.id)}"`, on,
        `<button type="button" class="pickrow__body" data-action="organization-compress-open" data-id="${html(g.id)}" aria-expanded="${open}"${g === shown ? ' aria-current="true"' : ""}><small>${html(daySpan(members.map(m => m.storyTime)))}</small><b>${name(members)}</b><span class="chev" aria-hidden="true">${icon("chevron")}</span></button>`, "div"),
      ...(open ? memberRows(members, "org-in") : [])];
    });
    const grouped = new Set(groups.flatMap(g => g.memoryIds));
    const kept = items.filter(m => m.eligible && !grouped.has(m.id)).map(m => row({ title: m.title, titleHtml: copy(m.id, m.title), className: "org-keep",
      sub: m.state === "vivid" ? m.reasons.map(reason => reasonLabels[reason]).join(", ") : "앞뒤로 묶을 기억이 없어요",
      end: m.state === "vivid" ? link("묶기", "organization-compress-include", m.id) : settings.forceCompressIds.includes(m.id) ? link("되돌리기", "organization-compress-keep", m.id) : "" }));
    const list = `${cells([`<button type="button" class="linkrow" data-action="organization-compress-settings"${c.executing ? " disabled" : ""}><span>묶는 기준</span><small>${html(`${ctl.summary(settings[ctl.key])}, ${units[settings.unit]} 단위`)}</small><span class="chev" aria-hidden="true">${icon("chevron")}</span></button>`])}
      ${groups.length ? `<h3 class="sec">묶음 <span class="n">${groups.length}</span></h3>${cells(bundles)}<p class="fcard__foot">원본은 그대로 남아서 언제든 다시 펼칠 수 있어요.</p>`
        : c.preview && !c.loading ? empty("이 기준으로 묶을 기억이 없어요", "묶는 기준을 바꾸거나 직접 골라 보세요.") : ""}
      ${kept.length ? `<h3 class="sec">그대로 두는 기억 <span class="n">${kept.length}</span></h3>${cells([...kept.slice(0, 5), ...(kept.length > 5 ? [fold("", kept.slice(5).join(""), { role: "more", count: kept.length - 5, preserveKey: "compression-kept" })] : [])])}` : ""}`;
    const members = shown ? membersOf(shown.memoryIds) : [];
    body = split(list, groups.length ? bar(c.loading ? "묶음을 나누는 중…" : chosen.length ? `기억 ${bundled}개 → ${chosen.length}장` : "고른 묶음이 없어요", chosen.length ? `보조 모델을 ${chosen.length}번 불러요` : "", "organization-compress-execute", !chosen.length) : "",
      shown?.id ?? "", shown ? `<article class="reader"><p class="sub">${html(daySpan(members.map(m => m.storyTime)))}</p><h2 class="reader__title">${name(members)}</h2>${cells(memberRows(members, "org-keep"))}</article>` : "");
  }
  return `${filters([
      { id: "auto", label: "자동 추천" }, { id: "manual", label: "직접 고르기" }, { id: "list", label: "압축한 기억", count: c.compressedItems.length || undefined },
    ].map(({ id, ...tab }) => ({ ...tab, pressed: sub === id, action: "organization-compress-tab", data: { id } })), "압축 방식")}
    ${c.loading && !(sub === "list" ? c.compressedItems.length : c.preview) ? `<p class="sub" role="status">불러오는 중…</p>` : ""}
    ${c.notice ? notice(c.notice) : ""}
    ${body}`;
}
