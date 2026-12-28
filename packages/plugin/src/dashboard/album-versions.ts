import { renderAlbumMiniCover } from "./album-shelf.js";
import type { AlbumDocument } from "@rcm/shared";
import type { AlbumVersionRow } from "../album/api.js";
import { albumSheet } from "./album-sheet.js";
import { escapeHtml as esc, sheetHtml } from "./film/ui.js";

/** Leafing through kept looks: `doc` is set once a past look is on screen. */
export interface AlbumVersionsState {
  list?: AlbumVersionRow[];
  index: number;
  doc?: AlbumDocument;
  loading?: boolean;
  restoring?: boolean;
  error?: string;
}

const button = (action: string, text: string, extra = "") => `<button type="button" data-album-action="${action}" ${extra}>${text}</button>`;

/** Local wall-clock label, e.g. `11. 2. 오후 8:27`; the year appears only when it is not this year. */
export function albumVersionWhen(createdAt: number, now = Date.now()): string {
  const d = new Date(createdAt), hour = d.getHours();
  const year = d.getFullYear() === new Date(now).getFullYear() ? "" : `${d.getFullYear()}. `;
  return `${year}${d.getMonth() + 1}. ${d.getDate()}. ${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function cover(row: AlbumVersionRow): string {
  return `<span class="ae-mini" aria-hidden="true"><span class="album-mini-stage">${renderAlbumMiniCover({ id: "version", title: row.title ?? "", theme: row.theme, tint: row.tint, names: [], coverPhotoId: null })}</span></span>`;
}

function meta(row: AlbumVersionRow, currentTitle: string): string {
  return [
    row.title && row.title !== currentTitle ? `「${esc(row.title)}」` : "",
    row.sceneCount === undefined ? "" : `장면 ${row.sceneCount}`,
    row.photoCount === undefined ? "" : `사진 ${row.photoCount || "없음"}`,
  ].filter(Boolean).join(" · ");
}

/** Shown from the menu until a past look is ready, and when there is nothing kept yet. */
export function renderAlbumVersionsDialog(state: AlbumVersionsState | undefined): string {
  const busy = !state || state.loading;
  const body = `<p class="dialog__text" role="${state?.error ? "alert" : "status"}">${state?.error ? esc(state.error) : busy ? "남겨 둔 모습을 불러오는 중…" : "아직 남겨 둔 모습이 없어요. 앨범을 다시 고치기 시작하면 고치기 전 모습이 여기에 남아요."}</p>`;
  return albumSheet({ title: "버전 기록", body, close: 'data-album-action="album-overlay-close"', busy: busy && !state?.error });
}

/**
 * The kept looks as a strip of covers, newest first, standing under the album they change. It is part of the page, not a
 * window over it: the past look stays readable and can be scrolled while choosing.
 */
export function renderAlbumVersionBar(state: AlbumVersionsState, currentTitle: string): string {
  const list = state.list ?? [], row = list[state.index];
  if (!row) return "";
  const covers = list.map((item, i) => {
    const when = albumVersionWhen(item.createdAt), split = when.lastIndexOf(" 오");
    return button("album-version-pick", `${cover(item)}<b>${when.slice(0, split)}</b><small>${when.slice(split + 1)}</small>`, `data-value="${i}" aria-label="${when}"${i === state.index ? ' aria-current="true"' : ""}${state.restoring ? " disabled" : ""}`);
  }).join("");
  return `<section class="dialog film avh-bar" aria-label="버전 기록" aria-busy="${Boolean(state.loading || state.restoring)}">${sheetHtml({ id: "album-versions-title", title: "버전 기록", closeAttrs: ' data-album-action="album-versions-close"',
    body: `<div class="avh-strip">${covers}</div><p class="avh-meta"${state.error ? ' role="alert"' : ""}>${state.error ? esc(state.error) : meta(row, currentTitle)}</p>`,
    foot: button("album-version-restore", state.restoring ? "되돌리는 중…" : "이 모습으로 되돌리기", `class="btn btn--primary"${state.loading || state.restoring ? " disabled" : ""}`) })}</section>`;
}

export const ALBUM_VERSIONS_CSS = `
.av-base.is-past .av-scroll{padding-bottom:320px}
.avh-chip{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:99px;background:var(--accent-soft,var(--tungsten-dim));color:var(--accent-text,var(--tungsten));font-size:11.5px;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums;flex:none;align-self:center}
.dialog.avh-bar{display:flex;position:absolute;z-index:20;left:50%;bottom:24px;transform:translateX(-50%);max-width:calc(100% - 32px)}
.avh-strip{display:flex;gap:12px;margin:0 -16px;padding:4px 20px;overflow-x:auto;scrollbar-width:none}
.avh-strip button{flex:none;width:78px;padding:0;border:0;background:none;color:var(--ink-3);font:400 var(--t-meta)/1.4 var(--sans);font-variant-numeric:tabular-nums;text-align:center;cursor:pointer}
.avh-strip button:disabled{opacity:.5;cursor:default}
.avh-strip .ae-mini{border-radius:6px;margin-bottom:8px}
.avh-strip b,.avh-strip small{display:block;font:inherit;white-space:nowrap}
.avh-strip [aria-current=true]{color:var(--accent-text);font-weight:600}
.avh-strip [aria-current=true] .ae-mini{outline:2.5px solid var(--tungsten);outline-offset:2.5px}
.dialog__body>.avh-meta{margin:14px 0 0;font-size:var(--t-ui);line-height:1.45;color:var(--ink-2);text-align:center;font-variant-numeric:tabular-nums}
.avh-meta[role=alert]{color:var(--cut)}
.avh-bar .dialog__body{padding-bottom:16px}
.avh-bar .dialog__foot>.btn{flex:1}
.avh-bar[aria-busy=true] .btn{cursor:progress}
@media(max-width:760px){
.dialog.avh-bar{left:0;right:0;bottom:0;transform:none;max-width:none;margin:0}
.avh-chip{font-size:11px;padding:0 7px}
}
`;
