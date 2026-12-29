import { hasOuterQuotes } from "../../dialogue-quotes.js";
import { avatarColorStyle } from "../person-colors.js";
export { avatarHue } from "../person-colors.js";
// Film component helpers. Each returns an HTML string; every label and attribute value is escaped here,
// while `body`, `control`, `end`, `record`, and `action` slots take caller-built HTML.
import { formatStoryTime } from "@rcm/shared";

export const escapeHtml = (value: unknown): string => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#039;");

/** Let the browser supply quotation marks only for bare text. */
export function inlineQuote(text: string | undefined, className?: string): string {
  const style = hasOuterQuotes(text ?? "") ? ' style="quotes:none"' : "";
  return `<q${className ? ` class="${escapeHtml(className)}"` : ""}${style}>${escapeHtml(text)}</q>`;
}

/** Promise text and its scene fill the row; only the meta line shares space with the menu. */
export const formatRelativeTime = (value: unknown): string => {
  const time = Number(value);
  if (!Number.isFinite(time) || time <= 0) return "아직 없음";
  const seconds = Math.max(0, Math.floor((Date.now() - time) / 1_000));
  if (seconds < 60) return "방금 전";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return days < 30 ? `${days}일 전` : new Date(time).toLocaleDateString();
};

export function promiseEntry(parts: { direction: string; scheduledFor?: string; status?: string; body: string; src: string; actions?: string; access?: string }): string {
  const meta = [parts.direction, parts.status, parts.scheduledFor ? `예정 · ${formatStoryTime(parts.scheduledFor)}` : ""].filter(Boolean).join(" · ");
  return `<li class="entry entry--promise"><div class="entry__head"><span class="entry__who">${escapeHtml(meta)}</span>${parts.actions ?? ""}</div><span class="entry__body">${parts.body}</span>${parts.access ?? ""}${parts.src ? `<div class="entry__src">${parts.src}</div>` : ""}</li>`;
}

type Data = Record<string, string>;

const dataAttrs = (data?: Data): string => Object.entries(data ?? {})
  .map(([key, value]) => ` data-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${escapeHtml(value)}"`).join("");

export const actionAttrs = (action?: string, data?: Data): string =>
  `${action ? ` data-action="${escapeHtml(action)}"` : ""}${dataAttrs(data)}`;

export const signalIcon = (name: string, label: string): string =>
  `<span class="signal" role="img" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${icon(name)}</span>`;

export const ICONS: Record<string, string> = {
  sprout: '<path d="M12 20.5V12"/><path d="M12 12.5C12 8.6 9.6 6 5.5 6c0 3.9 2.4 6.5 6.5 6.5Z"/><path d="M12 10.5c0-3.3 2.1-5.5 6-5.5 0 3.3-2.1 5.5-6 5.5Z"/>',
  overview: '<path d="M4 5h7v6H4zM13 5h7v10h-7zM4 13h7v6H4zM13 17h7v2h-7z"/>',
  timeline: '<path d="M6 3v18M6 7h8M6 12h12M6 17h9"/>',
  relationships: '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="12" cy="17" r="3"/><path d="m9.7 8.2 4.5-.5m1.1 3-2 3.6m-3.2.2-1.8-4.8"/>',
  world: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/>',
  conflicts: '<path d="M12 4.2 2.8 20.2h18.4L12 4.2Z"/><path d="M12 10.2v4m0 3h.01"/>',
  reviews: '<path d="M5 4h14v16H5zM8 8h8M8 12h5"/><path d="m14 16 2 2 4-5"/>',
  operations: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="10" cy="18" r="1.5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.4.25.74.6 1 .99.25.4.4.85.4 1.32V11h.2v4h-.09A1.7 1.7 0 0 0 19.4 15Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  album: '<rect x="4" y="6" width="13" height="15" rx="1.5"/><path d="M7 3.5h12.5a1 1 0 0 1 1 1V18M7 17l3-3.5 2.5 2.5 1.5-1.5 2 2.5"/>',
  home: '<path d="m4 11 8-6 8 6v8a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M8 5 6 9m7-4-2 4m7-4-2 4"/>',
  people: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.8-3 3-4.6 5.5-4.6s4.7 1.6 5.5 4.6"/><circle cx="17" cy="8" r="2.6"/><path d="M16 13.2c2.4.2 4 1.8 4.6 4.3"/>',
  clip: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5h6v3H9zm-.5 8 2 2 4-4m-6 7h7"/>',
  sliders: '<path d="M4 7h10m4 0h2M4 17h4m4 0h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
  check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ring: '<circle cx="12" cy="12" r="9"/>',
  error: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>',
  send: '<path d="M20.5 3.5 10 14"/><path d="M20.5 3.5 14 20.5 10 14 3.5 10Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  edit: '<path d="M4 20h4l11-11-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="1"/><path d="M16 8V3H3v13h5"/>',
  save: '<path d="M4.5 5h15v14h-15z"/><path d="M7.5 5v5h8V5M8 19v-6h8v6"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M5 19h14"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
  delete: '<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7M10 11v6m4-6v6"/>',
  bookmark: '<path d="m12 3 2.7 5.47 6.03.88-4.36 4.25 1.03 6-5.4-2.84L6.6 19.6l1.03-6-4.36-4.25 6.03-.88L12 3Z"/>',
  pin: '<path d="M7 3h10l-1 7 4 4H4l4-4-1-7Z"/><path d="M12 14v7"/>',
  inactive: '<circle cx="12" cy="12" r="8"/><path d="M6.3 6.3 17.7 17.7"/>',
  "arrow-right": '<path d="M5 12h14M15 8l4 4-4 4"/>',
  branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10M18 10c0 4-6 3-11.2 7"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  landmark: '<path d="M12 3.5 20.5 12 12 20.5 3.5 12z"/>',
  down: '<path d="m7 10 5 5 5-5"/>',
  up: '<path d="m7 14 5-5 5 5"/>',
  rise: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
  fall: '<path d="M12 5v14m-6-6 6 6 6-6"/>',
  swap: '<path d="M7 7h12m-3-3 3 3-3 3M17 17H5m3-3-3 3 3 3"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/>',
  rings: '<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z"/>',
  flame: '<path d="M12 21c-3.5 0-6-2.4-6-5.6 0-3 2-4.6 3.3-6.6.2 1.6 1 2.6 2 3 0-3.2 1.4-5.8 3.7-7.8 0 3.8 3 5.6 3 10 0 4.2-2.6 7-6 7z"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  sparkle: '<path d="M12 3.5c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z"/>',
  quote: '<path d="M5 18c4-1 6-4 6-9V6H5v6h4M14 18c4-1 6-4 6-9V6h-6v6h4"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  pencil: '<path d="m4.5 19.5 4-1 11-11-3-3-11 11z"/><path d="m14.5 5.5 3 3"/>',
  alert: '<path d="M12 4.2 2.8 20.2h18.4L12 4.2Z"/><path d="M12 10.2v4m0 3h.01"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  layers: '<path d="m12 3.5 9 4.5-9 4.5-9-4.5 9-4.5Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
};

export const icon = (name: string): string =>
  `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] ?? ICONS.overview}</svg>`;

export type ButtonKind = "primary" | "secondary" | "quiet" | "danger" | "danger-solid";

export function avatar(name: string, size: "sm" | "md" | "xl" = "md"): string {
  const text = String(name ?? "").trim();
  const initial = Array.from(text)[0]?.toLocaleUpperCase() ?? "?";
  return `<span class="av av--${size}" style="${avatarColorStyle(text)}" aria-hidden="true">${escapeHtml(initial)}</span>`;
}

export function btn(label: string, opts: {
  kind?: ButtonKind; icon?: string; iconEnd?: string; action?: string; data?: Data; disabled?: boolean; busy?: boolean; hit?: boolean; type?: "button" | "submit";
} = {}): string {
  const cls = `btn btn--${opts.kind ?? "secondary"}${opts.hit ? " hit" : ""}`;
  return `<button type="${opts.type ?? "button"}" class="${cls}"${actionAttrs(opts.action, opts.data)}${opts.disabled ? " disabled" : ""}${opts.busy ? ' aria-busy="true"' : ""}>${opts.icon ? icon(opts.icon) : ""}${escapeHtml(label)}${opts.iconEnd ? icon(opts.iconEnd) : ""}</button>`;
}

export function iconBtn(name: string, label: string, opts: { action?: string; data?: Data; expanded?: boolean } = {}): string {
  const expanded = opts.expanded === undefined ? "" : ` aria-expanded="${opts.expanded}"`;
  return `<button type="button" class="iconbtn hit" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"${actionAttrs(opts.action, opts.data)}${expanded}>${icon(name)}</button>`;
}

/** Reveals only this input's current value, never a credential from the server. */
export function secretInput(name: string, label: string, opts: { value?: string; placeholder?: string; disabled?: boolean; form?: string } = {}): string {
  return `<span class="secret-input"><input${opts.form ? ` form="${escapeHtml(opts.form)}"` : ""} name="${escapeHtml(name)}" type="password" aria-label="${escapeHtml(label)}" value="${escapeHtml(opts.value ?? "")}" autocomplete="new-password" spellcheck="false" autocapitalize="off" placeholder="${escapeHtml(opts.placeholder ?? "")}"${opts.disabled ? " disabled" : ""}><button type="button" class="iconbtn" data-action="toggle-secret" data-secret-label="${escapeHtml(label)}" aria-label="${escapeHtml(label)} 표시" title="${escapeHtml(label)} 표시" aria-pressed="false"${opts.disabled ? " disabled" : ""}>${icon("eye")}</button></span>`;
}

export function toggleSecretInput(button: HTMLElement, visible?: boolean): void {
  const input = button.closest(".secret-input")?.querySelector<HTMLInputElement>("input");
  if (!input || input.disabled) return;
  const show = visible ?? input.type === "password";
  input.type = show ? "text" : "password";
  const label = `${button.dataset.secretLabel ?? "입력값"} ${show ? "숨기기" : "표시"}`;
  button.setAttribute("aria-label", label);
  button.setAttribute("title", label);
  button.setAttribute("aria-pressed", String(show));
}

export function maskSecretInputs(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-action="toggle-secret"]').forEach(button => toggleSecretInput(button, false));
}

export function connectionCheck(target: "risu" | "server" | "mcp" | "voyage" | "translation"): string {
  const label = { risu: "Risu 보조 모델", server: "서버 보조 모델", mcp: "검색 보조 모델", voyage: "Voyage", translation: "참고 번역" }[target];
  const description = "짧은 확인 요청을 보내요. 호출 비용이 발생하며 설정은 저장하지 않아요.";
  return `<div class="connection-check" data-connection-check="${target}"><button type="button" class="linkrow linkrow--act" data-action="test-connection" data-target="${target}" title="${description}" aria-describedby="connection-help-${target}"><span>연결 확인</span></button><span class="sr-only" id="connection-help-${target}">${description}</span><span class="connection-result" role="status" aria-live="polite" aria-label="${label} 연결 확인 결과" data-connection-result></span></div>`;
}

/** A row that opens something: its name, what is chosen now, a chevron. */
export function linkRow(opts: { label: string; valueHtml?: string; action: string; data?: Data; disabled?: boolean; attrs?: string }): string {
  return `<button type="button" class="linkrow"${actionAttrs(opts.action, opts.data)}${opts.attrs ?? ""}${opts.disabled ? " disabled" : ""}><span>${escapeHtml(opts.label)}</span>${opts.valueHtml === undefined ? "" : `<small>${opts.valueHtml}</small>`}<span class="chev" aria-hidden="true">${icon("chevron")}</span></button>`;
}

type ModelCard = { name: string; provider: string; key: boolean; keyText?: string };
export const modelCardBody = (model: ModelCard): string =>
  `<b>${escapeHtml(model.name)}</b><span>${escapeHtml(model.provider)}</span><em class="${model.key ? "is-ok" : ""}">${model.key ? icon("check") : ""}${escapeHtml(model.keyText ?? (model.key ? "키 저장됨" : "키 없음"))}</em>`;
/** The model a job uses, as the first row of its card. Without `model` the settings page fills it from the form. */
export const modelCard = (key: string, attrs = "", model?: ModelCard): string => `<div class="modelcard"${model ? "" : ` data-model-card="${key}"`}${attrs}>${model ? modelCardBody(model) : ""}</div>`;

/** A sheet that lives inside the settings page so its fields stay part of the form. Each string is one card. */
export function settingsSheet(id: string, title: string, cards: string[]): string {
  return `<dialog class="dialog film" id="${id}" data-settings-sheet aria-labelledby="${id}-title">${sheetHtml({ id: `${id}-title`, title, closeAttrs: ' data-action="settings-sheet-close"',
    body: cards.filter(Boolean).map(card => `<div class="cells form-rows">${card}</div>`).join(""), foot: btn("적용", { kind: "primary", action: "settings-sheet-apply" }) })}</dialog>`;
}

export function seg(name: string, options: Array<{ value: string; label: string; pressed: boolean; action?: string; data?: Data }>): string {
  const buttons = options.map((option) =>
    `<button type="button" aria-pressed="${option.pressed}" data-value="${escapeHtml(option.value)}"${actionAttrs(option.action, option.data)}>${escapeHtml(option.label)}</button>`).join("");
  return `<div class="seg" role="group" aria-label="${escapeHtml(name)}">${buttons}</div>`;
}

export function tabs(items: Array<{ label: string; selected: boolean; count?: number; action: string; data?: Data }>, label: string): string {
  const buttons = items.map((item) => {
    const count = item.count ? `<span class="count">${item.count}</span>` : "";
    return `<button type="button" class="tab" role="tab" aria-selected="${item.selected}"${actionAttrs(item.action, item.data)}>${escapeHtml(item.label)}${count}</button>`;
  }).join("");
  return `<div class="tabs" role="tablist" aria-label="${escapeHtml(label)}">${buttons}</div>`;
}

/** The one chip row: list filters, ranges and modes that are not a two- or three-way switch (`seg`). */
export function filters(items: Array<{ label: string; pressed: boolean; count?: number; icon?: string; action: string; data?: Data }>, label: string, className = ""): string {
  const buttons = items.map((item) => {
    const count = item.count === undefined ? "" : ` <span class="n">${item.count}</span>`;
    // Draw icon filters as tiles.
    const mark = item.icon ? `<span class="filter__ic" aria-hidden="true">${icon(item.icon)}</span>` : "";
    return `<button type="button" class="filter"${actionAttrs(item.action, item.data)} aria-pressed="${item.pressed}">${mark}${escapeHtml(item.label)}${count}</button>`;
  }).join("");
  return `<div class="filters${className ? ` ${className}` : ""}" role="group" aria-label="${escapeHtml(label)}">${buttons}</div>`;
}

export type MenuItem = { label: string; icon?: string; action: string; data?: Data; danger?: boolean; count?: number | string; hint?: string; disabled?: boolean };

/**
 * `trigger` swaps the ··· button for another symbol (the phone skin's reminder ring) and adds its class.
 * `face` makes the given markup the trigger instead, so a whole card opens its own verbs.
 */
export function menu(opts: { label: string; title?: string; items: Array<MenuItem | "sep">; trigger?: { icon: string; className: string }; face?: { html: string; className: string } }): string {
  const safe = opts.items.filter((item) => item === "sep" || !item.danger);
  const danger = opts.items.filter((item): item is MenuItem => item !== "sep" && Boolean(item.danger));
  const sequence: Array<MenuItem | "sep"> = danger.length ? [...safe, "sep", ...danger] : safe;
  // Separators only ever sit between two items.
  const cleaned = sequence.filter((item, index, all) => item !== "sep"
    || (index > 0 && all[index - 1] !== "sep" && all.slice(index + 1).some((next) => next !== "sep")));
  const body = cleaned.map((item) => {
    if (item === "sep") return '<div class="menu__sep" role="separator"></div>';
    const count = item.count === undefined ? "" : `<span class="k">${item.count}</span>`;
    return `<button type="button" class="menu__item${item.danger ? " menu__item--danger" : ""}" role="menuitem"${actionAttrs(item.action, item.data)}${item.disabled ? item.hint ? ' disabled aria-disabled="true"' : " disabled" : ""}>${item.icon ? icon(item.icon) : ""}<span>${escapeHtml(item.label)}${item.hint ? `<small class="menu__hint">${escapeHtml(item.hint)}</small>` : ""}</span>${count}</button>`;
  }).join("");
  const title = `<div class="menu__title">${escapeHtml(opts.title ?? opts.label)}</div>`;
  const summary = opts.face
    ? `<summary class="${opts.face.className}" aria-label="${escapeHtml(opts.label)}">${opts.face.html}</summary>`
    : `<summary class="iconbtn hit" aria-label="${escapeHtml(opts.label)}" title="${escapeHtml(opts.label)}">${icon(opts.trigger?.icon ?? "more")}</summary>`;
  return `<details class="menu${opts.trigger ? ` ${opts.trigger.className}` : ""}${opts.face ? " cardmenu" : ""}" data-menu>${summary}<div class="menu__pop menu__list" role="menu" aria-label="${escapeHtml(opts.label)}">${title}${body}</div></details>`;
}

/** `actions` (a `menu()`) sits at the summary's right edge, outside the summary so it never toggles the fold. */
export function fold(summary: string, body: string, opts: { summaryHtml?: string; count?: number; open?: boolean; preserveKey?: string; actions?: string; role?: "more" | "section" | "hidden-lines"; marks?: string; className?: string } = {}): string {
  const more = opts.role === "more";
  const label = more ? `${opts.count ?? 0}개 더 보기` : summary;
  const count = more || opts.count === undefined ? "" : `<span class="n">${opts.count}</span>`;
  const preserve = opts.preserveKey ? ` data-preserve-open="${escapeHtml(opts.preserveKey)}"` : "";
  const details = `<details class="fold${opts.role ? ` fold--${opts.role}` : ""}${opts.className ? ` ${escapeHtml(opts.className)}` : ""}"${opts.open ? " open" : ""}${preserve}><summary><span>${!more && opts.summaryHtml !== undefined ? opts.summaryHtml : escapeHtml(label)}</span>${opts.marks ?? ""}${count}<span class="chev" aria-hidden="true">${icon("chevron")}</span></summary><div class="fold__body">${body}</div></details>`;
  return opts.actions ? `<div class="foldbox">${details}<div class="foldbox__acts">${opts.actions}</div></div>` : details;
}

/**
 * Rows for a card. Past `limit` the rest wait behind 더 보기, which is itself the card's last row.
 * Pass `list` when the rows are `<li>`.
 */
export function cellRows(rows: string[], opts: { limit?: number; preserveKey?: string; open?: boolean; list?: string } = {}): string {
  const wrap = (items: string[]) => opts.list === undefined ? items.join("") : `<ul class="${opts.list}">${items.join("")}</ul>`;
  const limit = opts.limit ?? rows.length;
  const rest = rows.slice(limit);
  return wrap(rows.slice(0, limit)) + (rest.length ? fold("더 보기", wrap(rest), { role: "more", count: rest.length, open: opts.open, preserveKey: opts.preserveKey }) : "");
}

/**
 * The one card every list sits in. The card paints the background, the corners and the hairlines between its
 * children; a row only holds content. Anything added inside (a switch, a fold, 더 보기) is therefore joined to it.
 */
export function cells(rows: string[], opts: Parameters<typeof cellRows>[1] & { className?: string } = {}): string {
  return rows.length ? `<div class="cells${opts.className ? ` ${opts.className}` : ""}">${cellRows(rows, opts)}</div>` : "";
}

/** Shared contact cell; `secondaryHtml` accepts escaped translation markup from `displayText`. */
export function contactRow(opts: { names: string[]; titleHtml: string; secondary: string; secondaryHtml?: string; action: string; data?: Data; current?: boolean; kind: "person" | "relationship"; count?: string }): string {
  return `<button type="button" class="row contact-row ${opts.kind}-row"${actionAttrs(opts.action, opts.data)} data-${opts.kind === "person" ? "person" : "relationship"}-row${opts.current ? ' aria-current="true"' : ""}><span class="contact-row__avs">${opts.names.map((name) => avatar(name)).join("")}</span><span class="contact-row__body"><span class="row__title">${opts.titleHtml}</span><span class="row__sub">${opts.secondaryHtml ?? escapeHtml(opts.secondary)}</span></span><span class="row__end">${opts.count ? `<span class="row__count">${escapeHtml(opts.count)}</span>` : ""}${icon("chevron")}</span></button>`;
}

/** `titleHtml` / `subHtml` take caller-built HTML (translated text from `displayText`) in place of `title` / `sub`; `lead` is a number or symbol in its own column. */
export function row(opts: {
  lead?: string; slug?: string; slugEnd?: string; title: string; titleHtml?: string; sub?: string; subHtml?: string; end?: string; current?: boolean; action?: string; data?: Data; className?: string;
}): string {
  const tag = opts.action ? "button" : "div";
  const type = opts.action ? ' type="button"' : "";
  const current = opts.current ? ' aria-current="true"' : "";
  const slug = opts.slug || opts.slugEnd
    ? `<div class="row__slug">${opts.slug ? `<b>${escapeHtml(opts.slug)}</b>` : ""}${opts.slugEnd ? `<span>${escapeHtml(opts.slugEnd)}</span>` : ""}</div>`
    : "";
  const subContent = opts.subHtml ?? (opts.sub ? escapeHtml(opts.sub) : "");
  const sub = subContent ? `<div class="row__sub">${subContent}</div>` : "";
  const end = opts.end ? `<div class="row__end">${opts.end}</div>` : "";
  return `<${tag}${type} class="row${opts.lead ? " row--lead" : ""}${opts.className ? ` ${opts.className}` : ""}"${current}${actionAttrs(opts.action, opts.data)}>${opts.lead ? `<span class="row__lead">${opts.lead}</span>` : ""}${slug}<div class="row__title">${opts.titleHtml ?? escapeHtml(opts.title)}</div>${end}${sub}</${tag}>`;
}

export function errorDetails(report: string | undefined): string {
  if (!report) return "";
  return fold("오류 자세히", `<pre tabindex="0" class="error-report" aria-label="오류 로그">${escapeHtml(report)}</pre>${btn("복사", { kind: "quiet", icon: "copy", action: "copy-error-details", hit: true })}`, { preserveKey: "error-details", className: "fold--error-details" });
}

export function notice(text: string, opts: { tone?: "cut" | "plain"; body?: string; action?: string; errorReport?: string } = {}): string {
  const cut = opts.tone === "cut";
  return `<div class="notice${cut ? " notice--cut" : ""}" role="status">${icon(cut ? "alert" : "clock")}<span>${escapeHtml(text)}${opts.body ? `<br><span class="sub">${escapeHtml(opts.body)}</span>` : ""}</span>${opts.action ?? ""}</div>${errorDetails(opts.errorReport)}`;
}

const statusIcons = { ok: "check", wait: "clock", bad: "error" } as const;

export function statusList(items: Array<{ tone: "ok" | "wait" | "bad"; text: string }>): string {
  return `<ul class="status">${items.map((item) => `<li class="${item.tone}">${icon(statusIcons[item.tone])}<span>${escapeHtml(item.text)}</span></li>`).join("")}</ul>`;
}

export function empty(title: string, body: string, action?: string): string {
  return `<div class="empty"><b>${escapeHtml(title)}</b>${escapeHtml(body)}${action ?? ""}</div>`;
}

export function loading(): string {
  return `<div class="empty is-loading" role="status">${icon("clock")}<b>불러오는 중…</b></div>`;
}

export function field(opts: { id: string; label: string; control: string; hint?: string; error?: string }): string {
  const hint = opts.hint ? `<p class="hint">${escapeHtml(opts.hint)}</p>` : "";
  const error = opts.error ? `<p class="err" role="alert">${escapeHtml(opts.error)}</p>` : "";
  return `<div class="field"><label for="${escapeHtml(opts.id)}">${escapeHtml(opts.label)}</label>${opts.control}${hint}${error}</div>`;
}

const readerWho = (who: string[], between: "→" | "·" = "·"): string => who.length
  ? `<p class="reader__who">${who.map((name) => `<span>${avatar(name, "sm")}<span class="name notranslate" translate="no">${escapeHtml(name)}</span></span>`).join(`<i>${between}</i>`)}</p>` : "";

/**
 * An edit or add screen, top to bottom: `editScreen` (back, title, who it is about, the form),
 * `formCard` (fields as rows of one card, its hint as a footer), `formBar` (취소 and 저장, nothing else).
 * A form never sits inside another list, and a delete is a `formDelete` row above the bar.
 */
export function editScreen(opts: { back: { label: string; action: string }; title: string; titleData?: string; who?: string[]; between?: "→" | "·"; metaHtml?: string; form: string; className?: string }): string {
  const who = (opts.who ?? []).filter(Boolean);
  return `<article class="reader is-editing${opts.className ? ` ${opts.className}` : ""}"><div class="reader__bar"><button type="button" class="back hit" data-action="${opts.back.action}">${icon("back")}<span>${escapeHtml(opts.back.label)}</span></button></div>`
    + `<h2 class="reader__title"${opts.titleData ?? ""}>${escapeHtml(opts.title)}</h2>`
    + readerWho(who, opts.between)
    + (opts.metaHtml ?? "") + opts.form + "</article>";
}

export function formCard(rows: string[], opts: { title?: string; foot?: string; attrs?: string; className?: string } = {}): string {
  const body = rows.filter(Boolean).join("");
  if (!body) return "";
  return `<section class="fcard"${opts.attrs ?? ""}>${opts.title ? `<h3 class="sec">${escapeHtml(opts.title)}</h3>` : ""}<div class="cells form-rows${opts.className ? ` ${opts.className}` : ""}"${opts.title ? ` role="group" aria-label="${escapeHtml(opts.title)}"` : ""}>${body}</div>${opts.foot ? `<p class="fcard__foot">${escapeHtml(opts.foot)}</p>` : ""}</section>`;
}

/** One choice of a few, on one line: the label leads and the segments follow. */
export function segField(label: string, name: string, options: ReadonlyArray<readonly [string, string]>, selected: string): string {
  return `<div class="field field--seg"><span class="label">${escapeHtml(label)}</span><div class="seg" role="radiogroup" aria-label="${escapeHtml(label)}">${options.map(([value, text]) => `<label><input type="radio" name="${name}" value="${escapeHtml(value)}"${selected === value ? " checked" : ""}><span>${escapeHtml(text)}</span></label>`).join("")}</div></div>`;
}

export function formDelete(label: string, action: string, data?: Data): string {
  return formCard([`<button type="button" class="form-delete"${actionAttrs(action, data)}>${escapeHtml(label)}</button>`]);
}

export function formBar(opts: { cancel: string; save?: string; action?: string; formId?: string; data?: Data; disabled?: boolean }): string {
  const data = { ...(opts.formId ? { formId: opts.formId } : {}), ...opts.data };
  return `<div class="form__bar">${btn("취소", { kind: "quiet", action: opts.cancel, disabled: opts.disabled })}${btn(opts.save ?? "저장", { kind: "primary", action: opts.action ?? "submit-form", data, disabled: opts.disabled })}</div>`;
}

/**
 * The one bar that acts on chosen rows: how many on the left, the verbs on the right, a hint above only when it helps.
 * It floats over the end of the list (or of the page), above the phone's tab bar.
 */
export function selectionBar(opts: { title: string; hint?: string; verbs: string; progress?: number; errors?: string[] }): string {
  return `<div class="selbar">${opts.hint ? `<p class="selbar__hint">${escapeHtml(opts.hint)}</p>` : ""}<b class="selbar__n" role="status">${escapeHtml(opts.title)}</b><div class="selbar__acts">${opts.verbs}</div>${opts.progress === undefined ? "" : `<div class="selbar__prog"><span style="width:${opts.progress}%"></span></div>`}${opts.errors?.length ? `<ul class="selbar__errors" role="alert">${opts.errors.map((error) => `<li>${escapeHtml(error)}</li>`).join("")}</ul>` : ""}</div>`;
}

/**
 * A screen that asks one question: the title is the question, one line says why, a card shows what is compared.
 * More than two answers are `choiceRows`; two answers are the buttons themselves.
 */
export function askScreen(opts: { bar: string; title: string; who?: string[]; between?: "→" | "·"; lead?: string; body: string; verbs: string }): string {
  return `<article class="reader">${opts.bar}<h2 class="reader__title">${escapeHtml(opts.title)}</h2>${readerWho((opts.who ?? []).filter(Boolean), opts.between)}`
    + `${opts.lead ? `<p class="reader__lead">${escapeHtml(opts.lead)}</p>` : ""}<div class="form">${opts.body}${opts.verbs ? `<div class="form__bar">${opts.verbs}</div>` : ""}</div></article>`;
}

/** One record inside a card: a small name over what was written. */
export function recordRow(label: string, html: string, action = ""): string {
  return `<div class="recrow${action ? " recrow--act" : ""}"><small>${escapeHtml(label)}</small><p>${html}</p>${action}</div>`;
}

/** A short name and its value on one line. */
export function pairRow(label: string, valueHtml: string): string {
  return `<div class="pairrow"><span>${escapeHtml(label)}</span><b>${valueHtml}</b></div>`;
}

/** Answers to pick from. Nothing is picked until the user picks; the button that needs it carries `needsChoice`. */
export function choiceRows(label: string, options: Array<{ value: string; label?: string; hint?: string; html?: string }>, picked: string, opts: { foot?: string } = {}): string {
  return formCard(options.map((option) => `<label class="check check--pick"><input type="radio" name="answer" value="${escapeHtml(option.value)}" data-action="choose-answer"${option.value === picked ? " checked" : ""}><span>${option.html ?? `${escapeHtml(option.label)}${option.hint ? `<small>${escapeHtml(option.hint)}</small>` : ""}`}</span></label>`),
    { foot: opts.foot, attrs: ` role="radiogroup" aria-label="${escapeHtml(label)}"` });
}

/**
 * The one frame every dialog uses: a sheet from the bottom on a phone, a centred panel on a wide screen.
 * The title asks the question, the confirming button names its verb. Goes inside `<dialog class="dialog film">`.
 */
/** `titleHtml` takes translated text from `displayText` in place of `title`. */
export function sheetHtml(opts: { id: string; title: string; titleHtml?: string; body: string; foot?: string; closeAttrs?: string }): string {
  return `<div class="dialog__grip" aria-hidden="true"></div><header class="dialog__bar"><h2 id="${opts.id}">${opts.titleHtml ?? escapeHtml(opts.title)}</h2><button type="button" class="dialog__close" aria-label="닫기" title="닫기"${opts.closeAttrs ?? ' value="cancel"'}>${icon("close")}</button></header><div class="dialog__body">${opts.body}</div>${opts.foot ? `<footer class="dialog__foot">${opts.foot}</footer>` : ""}`;
}

/**
 * One line in a sheet's card: a picture or symbol, what it is, its value at the end, and a chevron when it opens something.
 * The `Html` slots take caller-built HTML; `attrs` carries the action.
 */
export function sheetRow(opts: { title: string; sub?: string; icon?: string; leadHtml?: string; end?: string; endHtml?: string; opens?: boolean; tone?: "accent" | "danger"; tag?: "button" | "label" | "div"; attrs?: string }): string {
  const tag = opts.tag ?? "button";
  return `<${tag}${tag === "button" ? ' type="button"' : ""} class="dlgitem dlgitem--row${opts.tone ? ` is-${opts.tone}` : ""}"${opts.attrs ? ` ${opts.attrs}` : ""}>${opts.leadHtml ?? ""}${opts.icon ? icon(opts.icon) : ""}<span class="dlgitem__body">${escapeHtml(opts.title)}${opts.sub ? `<small>${escapeHtml(opts.sub)}</small>` : ""}</span>${opts.end ? `<span class="dlgitem__end">${escapeHtml(opts.end)}</span>` : ""}${opts.endHtml ?? ""}${opts.opens ? `<span class="dlgitem__go" aria-hidden="true">${icon("chevron")}</span>` : ""}</${tag}>`;
}

/** A symbol over a word, for a handful of verbs or kinds that sit side by side. */
export const sheetTile = (iconName: string, label: string, attrs: string): string =>
  `<button type="button" class="dlgtile" ${attrs}>${icon(iconName)}<span>${escapeHtml(label)}</span></button>`;

export type AccessEditorKind = "memory" | "detail" | "dialogue" | "promise" | "physical_milestone";
// Only second-hand knowing is named; seeing or living it is the default reading of a name.
const ACCESS_BASIS_LABELS: Record<string, string> = { told: "전해 들음", heard: "간접 전언·소문", inferred: "추측" };

/** 모두 아는: visible to whoever recalls it, characters who appear later included. Shared by 기본 관계 and memory details. */
export const everyoneCheck = (name: string, checked: boolean, label: string): string => `<label class="check"><input type="checkbox" name="${name}"${checked ? " checked" : ""}><span>${label}<small>누가 떠올려도 보여요. 나중에 등장하는 인물도 포함돼요.</small></span></label>`;

const ACCESS_BASIS_OPTIONS: Record<import("@rcm/shared").ItemAccessBasis, string> = {
  experienced: "직접 참여", witnessed: "직접 목격·청취", told: "직접 전달받음", heard: "간접 전언·소문", inferred: "추론", internal: "자신의 생각·감정",
};
export function accessHolderRow(name = "", basis = "witnessed", index = 0): string {
  const id = `access-holder-${index}`;
  return `<div class="form__row access-holder-row">${field({ id, label: "인물", control: `<input id="${id}" class="input notranslate" translate="no" name="holder" value="${escapeHtml(name)}" placeholder="인물 이름">` })}${field({ id: `${id}-basis`, label: "알게 된 경로", control: `<select id="${id}-basis" class="select" name="basis">${Object.entries(ACCESS_BASIS_OPTIONS).map(([value, label]) => `<option value="${value}"${value === basis ? " selected" : ""}>${label}</option>`).join("")}</select>` })}${iconBtn("close", "제외", { action: "remove-access-holder" })}</div>`;
}

/** Uses the same active grants as retrieval, for both details and dialogue. */
export function accessLine(labelHtml: string, action = "", heading = "아는 인물"): string {
  return `<div class="detail-know"><span class="detail-know__k" role="img" aria-label="${heading}">${icon("eye")}</span><span class="detail-know__v notranslate" translate="no">${labelHtml}</span>${action}</div>`;
}

/** Who knows an item, as display markup. Names carry their basis only when it is second-hand. */
export function accessLabel(detail: any): string {
  const holders: Array<{ name: string; basis?: string }> = Array.isArray(detail?.access?.holders) ? detail.access.holders : [];
  const names = holders.map((item) => `${escapeHtml(item.name)}${ACCESS_BASIS_LABELS[item.basis ?? ""] ? `<span class="detail-know__how">(${ACCESS_BASIS_LABELS[item.basis ?? ""]})</span>` : ""}`).join(" · ");
  return detail?.access?.everyone === true ? "모두" : names || (detail?.access?.narratorOnly ? "작가만" : "확인 필요");
}

/** What the names of an access record mean: a single-card scene lists who was there. */
export const accessHeading = (detail: any, kind: AccessEditorKind): string => kind === "memory" && detail.cardShape === 1 ? "장면에 있던 인물" : "아는 인물";

export function detailAccessLine(memoryId: string, detail: any, editing: boolean, kind: AccessEditorKind = "detail", participants: string[] = [], canHideDialogue = false): string {
  const holders: Array<{ name: string; basis?: string }> = Array.isArray(detail?.access?.holders) ? detail.access.holders : [];
  if (editing) {
    const speakers = [...new Set([...participants, String(detail.speaker ?? "")].map(name => name.trim()).filter(Boolean))];
    const speaker = kind === "dialogue" ? field({ id: "dialogue-speaker", label: "말한 사람", control: `<select id="dialogue-speaker" class="select notranslate" translate="no" name="speaker" required>${speakers.map(name => `<option value="${escapeHtml(name)}"${name === String(detail.speaker ?? "").trim() ? " selected" : ""}>${escapeHtml(name)}</option>`).join("")}</select>` }) : "";
    const people = formCard([`<div class="access-holder-list">${holders.map((item, index) => accessHolderRow(item.name, item.basis, index)).join("")}</div>`,
      `<button type="button" class="form-add" data-action="add-access-holder">인물 추가</button>`], { foot: "인물이 없으면 작가만 아는 기록이에요. 직접 들은 대사는 ‘직접 목격·청취’, 대사로 전달받은 별개의 사건은 ‘직접 전달받음’을 골라 주세요." });
    return `<form id="detail-access-form" class="form detail-know-form" data-memory-id="${escapeHtml(memoryId)}" data-detail-id="${escapeHtml(String(detail.id))}" data-item-kind="${kind}">${formCard([speaker])}${people}${formCard([everyoneCheck("detailAccessEveryone", detail?.access?.everyone === true, "모두 아는 기억")])}${kind === "dialogue" && canHideDialogue ? formDelete("대사 빼기", "hide-dialogue", { memoryId, dialogueId: String(detail.id) }) : ""}${formBar({ cancel: "cancel-detail-access", formId: "detail-access-form" })}</form>`;
  }
  return accessLine(accessLabel(detail), iconBtn("edit", "아는 인물 수정", { action: "edit-detail-access", data: { itemKind: kind, memoryId, detailId: String(detail.id) }, expanded: false }), accessHeading(detail, kind));
}
