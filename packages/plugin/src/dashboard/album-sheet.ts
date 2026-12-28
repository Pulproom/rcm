import { escapeHtml as esc, icon, sheetHtml } from "./film/ui.js";

/**
 * Every album window: the shared sheet frame (film/ui.ts `sheetHtml`) inside the album's own overlay slot, so the
 * album stays mounted behind it. `clear` leaves the album undimmed while a choice changes it; `pop` stands beside
 * what was pressed on a wide screen (the caller places it) and is an ordinary sheet on a phone.
 */
export function albumSheet(opts: { title: string; body: string; close: string; foot?: string; className?: string; clear?: boolean; pop?: boolean; busy?: boolean; form?: string }): string {
  const inner = sheetHtml({ id: "album-sheet-title", title: opts.title, body: opts.body, foot: opts.foot, closeAttrs: ` ${opts.close}` });
  return `<div class="asheet__scrim${opts.clear ? " asheet__scrim--clear" : opts.pop ? " asheet__scrim--pop" : ""}" ${opts.close}></div><div class="dialog film asheet${opts.pop ? " asheet--pop" : ""}${opts.className ? ` ${opts.className}` : ""}" role="dialog" aria-modal="true" aria-label="${esc(opts.title)}"${opts.busy === undefined ? "" : ` aria-busy="${opts.busy}"`}>${opts.form ? `<form ${opts.form}>${inner}</form>` : inner}</div>`;
}

/** A quiet heading over a card, with at most one verb at its end. */
export const sheetHeading = (title: string, endHtml = ""): string => `<h3 class="asheet__h"><span>${esc(title)}</span>${endHtml}</h3>`;

/** Album photos anywhere: one grid of squares. The first square adds a photo. */
export const photoGrid = (tiles: string[], className = ""): string => `<div class="agrid${className ? ` ${className}` : ""}">${tiles.join("")}</div>`;
export const uploadTile = (attrs: string): string => `<button type="button" class="agrid__add" ${attrs}>${icon("add")}<span>올리기</span></button>`;

export const ALBUM_SHEET_CSS = `
.asheet__scrim{position:absolute;inset:0;background:rgba(0,0,0,.35);pointer-events:auto}
.asheet__scrim--clear{background:none}
.asheet{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-height:calc(100% - 48px);pointer-events:auto}
.asheet--wide{width:min(720px,calc(100vw - 32px));height:min(680px,calc(100% - 48px))}
.asheet--wide .dialog__body{flex:1}
.asheet__h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:22px 4px 8px;font-size:var(--t-ui);font-weight:600;line-height:1.4;color:var(--ink-3)}
.asheet__h+*{margin-top:0}
.asheet__h>button{padding:0;border:0;background:none;color:var(--accent-text);font:500 var(--t-ui)/1.4 var(--sans);cursor:pointer;position:relative}
.asheet__h>button::after{content:"";position:absolute;inset:-11px -8px}
.asheet__h>button:disabled{opacity:.4;cursor:default}
.asheet__note{margin:-4px 4px 10px;font-size:var(--t-meta);line-height:1.5;color:var(--ink-3)}
.asheet__note:empty{display:none}
.dialog__body>.asheet__h:first-child,.asheet__note:empty+.asheet__h{margin-top:2px}
.asheet__note--error{color:var(--cut)}
.agrid{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:4px;border-radius:var(--r-card);overflow:hidden}
.agrid>*{position:relative;display:grid;place-items:center;box-sizing:border-box;min-width:0;width:100%;aspect-ratio:1;padding:0;border:0;overflow:hidden;background:var(--fill);color:var(--ink-2);font:500 var(--t-meta)/1.4 var(--sans);text-align:center}
.agrid>button{cursor:pointer}
.agrid>button:focus-visible{outline:2px solid var(--focus);outline-offset:-3px}
.agrid>button:disabled{cursor:default}
.agrid img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.agrid>.agrid__add{align-content:center;gap:4px;background:var(--tungsten-dim);color:var(--accent-text);font-size:var(--t-ui);font-weight:600}
.agrid__add .i{width:22px;height:22px}
.agrid__add:disabled{opacity:.5}
.agrid__tag{position:absolute;left:6px;bottom:6px;box-sizing:border-box;max-width:calc(100% - 12px);padding:1px 7px;border-radius:9px;background:#0009;color:#fff;font-size:11px;line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.agrid__mark{position:absolute;right:7px;top:7px;box-sizing:border-box;width:22px;height:22px;display:grid;place-items:center;border-radius:50%;border:1.5px solid #fff;background:#0003;color:#fff;font:600 12px/1 var(--sans);font-variant-numeric:tabular-nums}
.agrid [aria-pressed=true]>.agrid__mark,.agrid>[aria-pressed=true]>.agrid__mark{background:var(--tungsten);color:var(--tungsten-ink)}
.agrid>[aria-pressed=true] img{opacity:.72}
.agrid__state{align-content:center;gap:8px;padding:8px}
.agrid__state>button{padding:0;border:0;background:none;color:var(--accent-text);font:600 var(--t-meta)/1.4 var(--sans);cursor:pointer}
.agrid__spin{width:18px;height:18px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:agrid-spin .9s linear infinite}
@keyframes agrid-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.agrid__spin{animation:none}}
@media(min-width:761px){
.asheet--pop{left:12px;top:60px;transform:none;width:360px;max-height:min(560px,calc(100% - 84px))}
.asheet__scrim--pop{background:none}
}
@media(max-width:760px){
.asheet{left:0;top:auto;bottom:0;transform:none;margin:0;max-height:88%}
.asheet--wide{width:100%;height:88%}
}
`;
