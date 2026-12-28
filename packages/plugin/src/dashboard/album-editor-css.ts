import { ALBUM_SHEET_CSS } from "./album-sheet.js";
import { ALBUM_UPDATE_CSS } from "./album-update-css.js";
// Like the shell reset, keep defaults below component selectors. Explicit album roots and
// @scope proximity beat host button/button:hover rules in every state, including late styles.
export const ALBUM_CONTROLS_CSS = `
:is(.album-shelf,.album-wizard,.album-view) :is(button,summary):where(:not(.dialog *,.ae-panel *,.menu *)):where(:not(:hover),:hover,:focus-visible,:active,:disabled){
 appearance:none;background:transparent;color:inherit;border:0;border-radius:0;box-shadow:none;font:inherit;padding:0;cursor:pointer
}
:is(.album-shelf,.album-wizard,.album-view) :is(button,summary):where(:not(.dialog *,.ae-panel *,.menu *)):where(:focus-visible){outline:2px solid var(--focus,var(--accent,#2f6fd6));outline-offset:3px}
:is(.album-shelf,.album-wizard,.album-view) :is(button,summary):where(:not(.dialog *,.ae-panel *,.menu *)):where(:active){filter:brightness(.95)}
:is(.album-shelf,.album-wizard,.album-view) :is(button,summary):where(:not(.dialog *,.ae-panel *,.menu *)):where(:disabled){cursor:default}
/* Album shelves share the dashboard ground and toolbar treatment. */
.app .main:has(.album-shelf,.album-wizard),.app .page:has(.album-shelf,.album-wizard),.app .album-shelf,.app .album-wizard{background:transparent}
`;
export const ALBUM_VIEW_CSS = `
.album-view{position:fixed;inset:0;z-index:30;background:var(--house,#0f1012);color:var(--ink,#ebe8e2);font:14px/1.5 "Pretendard Variable",sans-serif;word-break:keep-all;container-type:inline-size}
.app .album-view{left:208px}
@media(min-width:900px){.app .album-view[data-skin=phone]{left:252px}}
.album-view *{box-sizing:border-box}
.album-view button:where(:not(.dialog *,.ae-panel *,.menu *)){font:inherit;color:inherit;cursor:pointer;border:0;background:none;min-height:44px}
.album-view button:focus-visible,.album-view [tabindex]:focus-visible{outline:2px solid var(--tungsten,#007aff);outline-offset:3px}
.av-base{height:100%;display:grid;grid-template-rows:56px minmax(0,1fr)}
.av-restore-notice{position:absolute;z-index:19;top:calc(60px + env(safe-area-inset-top));right:12px;max-width:calc(100% - 24px);pointer-events:none}
.av-restore-notice:not(:empty){pointer-events:auto;cursor:pointer;padding:10px 14px;border:1px solid var(--rule-2);border-radius:4px;background:var(--screen-2);color:var(--ink);box-shadow:0 12px 28px -12px #0008}
.av-restore-notice:not(:empty){border-radius:14px}
.av-head{display:flex;align-items:center;gap:6px;padding:0 16px 0 12px;z-index:4}
.album-view .i:where(:not(.dialog *,.ae-panel *,.menu__item *)){width:20px;height:20px;flex:none}
.album-view .av-back{display:inline-flex;align-items:center;gap:2px;padding:0 10px 0 4px;color:var(--ink-2);flex:none}
.av-title{min-width:0;flex:1;display:flex;align-items:baseline;gap:10px;padding-left:12px;border-left:1px solid var(--rule-2);margin-left:4px}
.av-title b{font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.av-title small{font-size:12px;color:var(--ink-3);white-space:nowrap}
.album-view .av-icon{width:44px;display:grid;place-items:center;border-radius:4px;flex:none}
.album-view .av-icon:hover,.album-view .av-back:hover{background:var(--screen-3)}
.album-view .av-toc-trigger{display:inline-flex;align-items:center;gap:7px;padding:0 12px;border:1px solid var(--rule-2);border-radius:4px;max-width:260px;white-space:nowrap}
.album-view .av-head>button{height:44px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px;border-radius:4px}
.av-toc-trigger .i,.av-pill .i{transform:rotate(90deg);width:16px;height:16px}
.av-toc-trigger .av-current{overflow:hidden;text-overflow:ellipsis;color:var(--ink-3)}
.av-scroll{overflow:auto;min-height:0;min-width:0;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--rule-2) transparent}
.album-view .av-pill{display:none}
.av-status{padding:20px}
.av-together-slot{position:absolute;z-index:3;top:72px;left:50%;transform:translateX(-50%);max-width:calc(100% - 32px)}
.av-together-chip{display:flex;align-items:center;gap:12px;padding:6px 6px 6px 16px;border:1px solid var(--rule-2);border-radius:14px;background:var(--screen-2);box-shadow:0 20px 44px -18px #0009;white-space:nowrap}
.av-together-chip span{font-size:13px;color:var(--ink-2)}
.album-view .av-together-chip button{min-height:44px;padding:0 16px;border-radius:8px;font-size:13px;font-weight:600}
.album-view .av-together-chip button:disabled{opacity:.36;cursor:progress}
.album-view .av-danger{color:var(--cut,#e36b65)}
.av-board{width:480px}.av-board p{line-height:1.65}.av-board-addresses{margin-top:20px;border-top:1px solid var(--rule-2);padding-top:8px}.av-board-addresses summary{min-height:44px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;color:var(--ink);list-style:none}.av-board-addresses summary::-webkit-details-marker{display:none}.av-board-addresses summary::after{content:"";width:7px;height:7px;margin-right:6px;border-right:1.5px solid var(--ink-2);border-bottom:1.5px solid var(--ink-2);transform:rotate(45deg)}.av-board-addresses[open] summary::after{transform:rotate(-135deg)}.av-board-addresses label{display:block;padding:10px 0;border:0;border-bottom:1px solid var(--rule)}.av-board-addresses label span{display:block;font-size:12px;color:var(--ink-2);margin-bottom:6px}.av-board-addresses input{width:100%;height:44px;padding:8px;background:var(--screen);color:var(--ink);border:1px solid var(--rule-2);border-radius:6px;font:inherit}.av-board-code{width:100%;height:150px;resize:vertical;background:var(--screen);color:var(--ink);border:1px solid var(--rule-2);padding:10px}.av-board button:disabled{opacity:.45;cursor:default}
.av-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%)}
.av-lightbox{position:absolute;inset:0;width:100%;max-width:100%;min-width:0;grid-template-columns:minmax(0,1fr);z-index:40;background:#0b0b0c;color:#f1eee8;display:grid;grid-template-rows:56px minmax(0,1fr) auto}
.av-lb-top{display:flex;align-items:center;justify-content:space-between;padding:0 8px 0 20px;color:#a9a59d;font-variant-numeric:tabular-nums}
.av-lb-top,.av-lb-bottom{min-width:0;max-width:100%}
.av-stage{min-width:0;grid-template-columns:minmax(0,1fr);min-height:0;position:relative;display:grid;place-items:center;padding:8px 88px;touch-action:pan-y}
.av-stage img{width:100%;max-width:100%;min-width:0;height:100%;min-height:0;object-fit:contain;display:block;filter:drop-shadow(0 30px 60px #0009)}
.album-view .av-arrow{position:absolute;top:50%;transform:translateY(-50%);width:48px;height:48px;display:grid;place-items:center;background:#ffffff14;border-radius:50%}
.av-prev{left:16px}.av-next{right:16px}
.av-caption{padding:16px 24px 8px;text-align:center}.av-caption p{margin:0;font-size:15px}.av-caption small{display:block;color:#a9a59d;font-size:12px;margin-top:3px}
.av-thumbs{display:flex;gap:6px;padding:10px 24px 20px;overflow-x:auto;overflow-y:hidden;width:100%;min-width:0;max-width:100%;scrollbar-width:thin}
.av-thumbs::before,.av-thumbs::after{content:"";margin:auto}
.album-view .av-thumbs button{flex:none;width:52px;height:44px;min-height:44px;padding:0;opacity:.45;background:#222;border-radius:3px;overflow:hidden}
.av-thumbs img{width:100%;height:100%;object-fit:cover}.album-view .av-thumbs .is-current{opacity:1;outline:2px solid #f1eee8;outline-offset:2px}
.av-dots{display:none;justify-content:center;gap:6px;padding:6px 20px 26px;flex-wrap:wrap}.av-dots i{width:6px;height:6px;border-radius:50%;background:#ffffff47}.av-dots .is-current{background:#f1eee8}
.album-view[data-skin=phone] .av-back,.album-view[data-skin=phone] .av-head .av-icon{color:var(--accent-text,#0066d6)}
.album-view[data-skin=phone] .av-toc-trigger{border-radius:999px}
.film:has(.album-view)::after{display:none}
body:has(.album-view){overflow:hidden}
:root:has(.album-view){scrollbar-gutter:auto}
@media(max-width:899px){.app .album-view{left:0}.app:has(.album-view)>.nav,.app:has(.album-view)>.topbar{display:none}}
@container(max-width:640px){
.av-base{grid-template-rows:52px minmax(0,1fr)}.av-head{padding:0 6px 0 2px;gap:0}.av-title{border:0;padding:0;margin:0;justify-content:center}.av-title b{font-size:16px}.av-title small,.album-view .av-toc-trigger{display:none}
.av-scroll{padding-bottom:80px}
.album-view .av-head .av-toc-trigger{display:none}
.album-view .av-pill{position:absolute;z-index:20;left:50%;bottom:calc(22px + env(safe-area-inset-bottom));transform:translateX(-50%);display:inline-flex;align-items:center;gap:8px;max-width:calc(100% - 32px);height:44px;padding:0 16px;border-radius:999px;background:#141416e8;color:#f4f2ee;box-shadow:0 10px 28px -10px #0009}
.av-pill .av-current{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.av-pill i{font:500 11px "Archivo",sans-serif;opacity:.7}
.album-view[data-skin=phone] .av-pill{background:#fffffff0;color:#1c1c1e;box-shadow:0 8px 26px -8px #0005}
.av-lightbox{grid-template-rows:52px minmax(0,1fr) auto}.av-stage{padding:0}.album-view .av-arrow,.av-thumbs{display:none}.av-dots{display:flex}.av-caption{padding:14px 20px 4px}
}
@media(prefers-reduced-motion:reduce){.album-view *{scroll-behavior:auto!important}}

.av-toc-no{flex:none;width:24px;font:500 var(--t-meta)/1.4 var(--sans);font-variant-numeric:tabular-nums;color:var(--ink-3)}
.av-toc [aria-current=location]{background-color:var(--tungsten-dim)}
.av-toc [aria-current=location] .dlgitem__body{font-weight:600}
.av-head .av-menu{flex:none}
.av-head .av-menu>summary{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;color:var(--accent-text);cursor:pointer}
/* The bar blurs what is behind it, so a fixed bottom sheet would be trapped inside it: this menu hangs from its button at every width. */
.album-view .av-menu[open]>.menu__pop{position:absolute;inset:calc(100% + 8px) 0 auto auto;width:236px;max-height:none;padding:6px;border-radius:var(--r-card);background:var(--screen);box-shadow:var(--shadow),0 0 0 .5px var(--rule);-webkit-backdrop-filter:none;backdrop-filter:none}
.album-view .av-menu[open]>.menu__pop .menu__title{display:none}
@media(min-width:761px){.av-toc.asheet--pop{left:auto;right:16px;top:64px;width:320px}}
.av-overlay:not(:empty){position:absolute;inset:0;z-index:30}
.dialog__body>.av-export-note{margin-top:12px}
.av-export-check{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--ok-dim,#e3f4e7);color:var(--ok,#248a3d);font-size:18px}
.av-export-link{display:flex;align-items:center;gap:8px;padding:4px 6px 4px 16px;min-height:50px}
.av-export-link :is(input,textarea){width:0;min-width:0;flex:1;padding:0;border:0;background:none;color:var(--ink-2);font:var(--t-ui)/1.45 var(--sans);overflow-wrap:anywhere;resize:none}
.av-export-link :is(input,textarea):focus-visible{outline:2px solid var(--focus);outline-offset:4px;border-radius:2px}
.av-copy{flex:none;min-height:44px;padding:0 10px;border:0;background:none;color:var(--accent-text);font:600 var(--t-ui)/1.3 var(--sans);cursor:pointer}
.av-export-done :is(input,textarea){-webkit-user-select:text}
`;

/** Skin chrome is shared; album paper remains inside its own reading scope. */
export const ALBUM_SCREEN_CSS = ALBUM_SHEET_CSS + ALBUM_UPDATE_CSS + `
.album-view .screen-bar{grid-column:1/-1;grid-row:1}
.au-screen{position:absolute;inset:0;z-index:40;isolation:isolate;display:grid;grid-template-rows:56px minmax(0,1fr);background:var(--house)}
:root[data-skin=phone] :is(.album-wizard,.au-picker){--ink-3:var(--ink-2)}
:root[data-skin=phone] .album-wizard{background:transparent;--wz-top:62px}
:root[data-skin=phone] .album-wizard .whead{background:transparent}
:root[data-skin=phone] .album-wizard :is(.wizard-main>div:first-child,.foot){background:var(--house)}
:root[data-skin=phone] .album-view,:root[data-skin=phone] .au-screen{background:var(--house)}
:root[data-skin=phone] .album-view :is(.av-base,.ae-base,.au-screen){grid-template-rows:0 minmax(0,1fr)}
:root[data-skin=phone] .album-view .screen-bar{grid-row:1;grid-column:1/-1;position:sticky;z-index:20;flex-shrink:0;min-width:0}
:root[data-skin=phone] .album-view :is(.av-scroll,.ae-scroll){padding-top:76px;background:transparent}
:root[data-skin=phone] .album-view .ae-panel{margin-top:76px}
:root[data-skin=phone] .au-screen>.au-picker{padding-top:64px;background:transparent}
@container(max-width:767px){:root[data-skin=phone] .album-view .ae-base{grid-template-rows:0 minmax(0,1fr) auto}}
`;
