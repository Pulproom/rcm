import { ALBUM_PHOTO_TOOLS_CSS } from "./album-photo-tools.js";
import { ALBUM_LINE_PICKER_CSS } from "./album-line-picker.js";
/** Chrome stays outside the dashboard's album boundary. Only the second sheet styles the book.
 *  Windows are album-sheet.ts; the --ae-pop-* colours are for what floats over the paper itself. */
export const ALBUM_EDIT_CSS = ALBUM_LINE_PICKER_CSS + `

.album-edit{--ae-pop-bg:#111214;--ae-pop-ink:#ecebe8;--ae-pop-muted:#aaa8a2;--ae-pop-rule:#33363c;--ae-pop-hover:#202226;--ae-pop-selected:#ecebe8;--ae-pop-selected-ink:#111214;--ae-pop-accent:#dba35a;--ae-pop-accent-ink:#1b1308;--ae-pop-shadow:0 16px 40px -20px #0009}
:root:not([data-theme=night]) .album-edit[data-skin=phone]{--ae-pop-bg:#fff;--ae-pop-ink:#1c1c1e;--ae-pop-muted:#5b5b61;--ae-pop-rule:#d1d1d6;--ae-pop-hover:#f2f2f7;--ae-pop-selected:var(--tungsten);--ae-pop-selected-ink:var(--tungsten-ink);--ae-pop-accent:#0066d6;--ae-pop-accent-ink:#fff;--ae-pop-shadow:0 14px 34px -18px #0004}
.ae-base{height:100%;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:56px minmax(0,1fr);position:relative;z-index:0}
.ae-base.ae-has-panel{grid-template-columns:minmax(0,1fr) 320px}
.ae-head{grid-column:1/-1;display:flex;align-items:center;gap:4px;padding:0 12px 0 16px;z-index:6;min-width:0}
.album-edit :where(.ae-head,.ae-dock,.ae-tools,.ae-scroll) button{min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:12px;padding:0 10px;font-size:13px}
.album-edit :where(.ae-head,.ae-dock,.ae-tools,.ae-scroll) button:where(:hover:not(:disabled)){background:var(--screen-3)}
.album-edit button:disabled{opacity:.38;cursor:default}
.album-edit button[hidden]{display:none}
.album-edit .ae-done{min-height:36px;padding:0 18px;border-radius:var(--r-pill);background:var(--tungsten);color:var(--tungsten-ink);font-size:var(--t-ui);font-weight:600}
.album-edit .ae-done:hover{background:var(--tungsten);filter:brightness(1.05)}
.ae-title{min-width:0;flex:1;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.ae-title b{font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.ae-status{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-3)}
.ae-status::before{content:'';width:6px;height:6px;flex:none;border-radius:50%;background:#6fbf8b}
.ae-status[data-status=saving]::before{background:var(--ae-pop-accent)}
.ae-status[data-status=conflict]::before,.ae-status[data-status=error]::before{background:var(--cut,#e5806f)}
.ae-status[data-status=conflict],.ae-status[data-status=error]{color:var(--cut)}
.ae-scroll{position:relative;overflow:auto;min-height:0;min-width:0;padding:24px 0 120px;background:var(--house);scrollbar-width:thin;scrollbar-color:var(--rule-2) transparent;overscroll-behavior:contain}
.ae-panel{min-height:0;overflow:auto;padding:0 16px 28px;background:var(--house);box-shadow:inset .5px 0 var(--rule);scrollbar-width:thin}
.ae-panel>*+*{margin-top:16px}
.ae-panel>.asheet__h{margin-top:22px}
.ae-panel>.asheet__h+*{margin-top:0}
/* 모양 · 사진 · 블록 stay put while the tab under them scrolls */
.ae-tabs{position:sticky;top:0;z-index:3;margin:0 -16px;padding:4px 16px 12px;background:var(--house)}
.ae-tabs+*{margin-top:0}
.ae-tabs+.asheet__h{margin-top:4px}
.ae-tabs .seg{display:flex;width:100%;box-sizing:border-box;font-variant-numeric:tabular-nums}
.ae-tabs .seg button{flex:1 1 0}
.ae-themes{display:grid;grid-template-columns:1fr 1fr;gap:16px 14px;padding:4px 3px 6px}
.ae-themes button{display:block;min-width:0;padding:0;border:0;background:none;color:var(--ink-2);font:400 var(--t-ui)/1.4 var(--sans);text-align:center;cursor:pointer}
.ae-themes button>span:last-child{display:block;margin-top:8px}
.ae-mini{container-type:inline-size;position:relative;display:block;width:100%;aspect-ratio:4/5;border-radius:8px;overflow:hidden}
.ae-themes [aria-pressed=true]{color:var(--accent-text);font-weight:600}
.ae-themes [aria-pressed=true] .ae-mini{outline:2.5px solid var(--tungsten);outline-offset:2.5px}
.ae-tints{display:flex;flex-wrap:wrap;gap:4px;padding:8px 10px}
.ae-tints button{position:relative;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;cursor:pointer}
.ae-tints button::before{content:"";position:absolute;inset:6px;border-radius:50%;background:var(--swatch);box-shadow:inset 0 0 0 .5px #0003}
.ae-tints [aria-pressed=true]::before{outline:2.5px solid var(--tungsten);outline-offset:2.5px}
.ae-noimg{flex:none;width:44px;height:44px;border-radius:10px;background:var(--fill)}
.dlgitem>.is-round{border-radius:50%}
.ae-cover{overflow:visible}
.ae-block-list{position:relative;list-style:none;margin:0;padding:0}
.ae-block-list>li{display:flex;align-items:center;min-height:50px;min-width:0;user-select:none;--cell-inset:44px}
.ae-block-list button{display:flex;align-items:center;justify-content:center;align-self:stretch;flex:none;width:44px;min-height:44px;padding:0;border:0;background:none;color:var(--ink-3);font:inherit;cursor:pointer}
.ae-block-list .i{width:18px;height:18px}
.ae-block-list [data-drag-id]{cursor:grab;touch-action:none}
.ae-block-list [data-edit-action=select]{flex:1;justify-content:flex-start;gap:8px;width:auto;min-width:0;color:var(--ink);text-align:left}
.ae-block-list [data-edit-action=select]>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ae-block-list [data-edit-action=select]>small{flex:none;font-size:var(--t-meta);color:var(--ink-3)}
.ae-block-list .is-hidden [data-edit-action=select]>span{color:var(--ink-3)}
.ae-block-list [aria-pressed=true]{color:var(--accent-text);font-weight:600}
.ae-block-list button:focus-visible{outline:2px solid var(--focus);outline-offset:-3px}
.ae-tools{position:absolute;z-index:15;display:flex;align-items:center;gap:2px;padding:4px;border-radius:10px;background:var(--ae-pop-bg);color:var(--ae-pop-ink);border:1px solid var(--ae-pop-rule);box-shadow:var(--ae-pop-shadow);overflow-x:auto;white-space:nowrap;font:13px/1 'Pretendard Variable',sans-serif;transform:translateX(-50%);width:max-content}
.ae-tools[hidden]{display:none}
.album-edit .ae-tools button{flex:none;height:36px;min-height:36px;min-width:36px;padding:0 8px;border-radius:6px;color:inherit}
.album-edit .ae-tools button:hover{background:var(--ae-pop-hover)}
.album-edit .ae-tools .ae-danger{color:var(--cut,#e5806f)}
.ae-tools b{padding:0 10px 0 4px;font-size:13px;font-weight:600}
.album-edit .ae-tools .ae-toolbar-grip{color:var(--ae-pop-muted);cursor:default}
.ae-tool-sep{width:1px;height:20px;background:var(--ae-pop-rule);margin:0 4px;flex:none}
.album-edit .ae-tools .ae-more{color:var(--ae-pop-accent);font-weight:600}
.ae-more i{font-style:normal;display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:color-mix(in srgb,var(--ae-pop-accent) 15%,transparent);font-size:12px}
.album-edit:has(.ae-cards) .ae-tools [data-edit-action=cards]{background:var(--ae-pop-hover)}
.ae-dragging{opacity:.35}
.ae-drag-ind{position:absolute;left:6px;right:6px;height:3px;border-radius:2px;background:var(--tungsten);opacity:.55;pointer-events:none;z-index:2}
.ae-ghost{position:fixed;z-index:80;pointer-events:none;height:44px;display:flex;align-items:center;gap:8px;padding:0 16px;border-radius:12px;background:var(--ae-pop-hover);color:var(--ae-pop-ink);box-shadow:0 14px 30px -10px #000c;font-size:15px;transform:rotate(-1.5deg)}
.ae-drop-line{position:absolute;height:4px;border-radius:2px;background:var(--drop-accent,#2f6fd6);opacity:.35;pointer-events:none;z-index:10}
.ae-overlay:not(:empty){position:absolute;inset:0;z-index:50;isolation:isolate}
.ae-dock{display:none}
.ae-picker{overflow:visible}
@media(min-width:761px){.ae-picker{width:320px}}
.ae-choices{display:flex;gap:8px;flex-wrap:wrap}
.ae-choices button{flex:1 1 auto;min-height:44px;padding:0 16px;border:0;border-radius:var(--r-card);background:var(--screen);color:var(--ink);font:500 var(--t-ui)/1.3 var(--sans);cursor:pointer}
.ae-choices [aria-pressed=true]{background:var(--tungsten);color:var(--tungsten-ink);font-weight:600}
.ae-fieldrow{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ae-fieldrow label{display:grid;gap:6px;min-width:0;font-size:var(--t-meta);color:var(--ink-3)}
.ae-fieldrow input{box-sizing:border-box;width:100%;min-width:0;height:44px;padding:0 12px;border-radius:var(--r-card);border:0;background:var(--screen);color:var(--ink);font:var(--t-ui)/1.2 var(--sans)}
.ae-fieldrow input:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
.ae-people{--cols:4}
.asheet__h>small{font-size:var(--t-meta);font-weight:400}
@container(max-width:767px){
.ae-base,.ae-base.ae-has-panel{grid-template-columns:minmax(0,1fr);grid-template-rows:56px minmax(0,1fr) auto}
.ae-head{padding:0 8px 0 4px}.ae-title{justify-content:center;text-align:center;gap:0;flex-direction:column;align-items:center;flex-wrap:nowrap}
.ae-title b{font-size:14px}.ae-status{font-size:10px}.ae-head .ae-undo{order:-1}
.album-edit .ae-head .ae-pc,.ae-panel,.ae-tools,.ae-tools[hidden]{display:none}
.album-edit .ae-done{padding:0 16px}.ae-scroll{padding:22px 0 100px}
.ae-dock{display:flex;justify-content:space-around;padding:6px 8px max(8px,env(safe-area-inset-bottom));background:var(--screen);border-top:1px solid var(--rule);z-index:10}
.album-edit .ae-dock button{flex-direction:column;gap:2px;min-width:80px;font-size:11px}
/* 꾸미기 leaves the album in view: a low sheet for looks, one steady height for the long tabs */
.ae-deco:is(.is-photos,.is-blocks){height:min(560px,72%)}
.ae-deco .dialog__body{flex:1;padding-top:0}
.ae-deco .ae-themes{display:flex;gap:12px;margin-inline:-16px;padding:4px 16px 6px;overflow-x:auto;scrollbar-width:none}
.ae-deco .ae-themes button{flex:none;width:112px}
.ae-people{--cols:3}
.ae-title [data-edit-action=reload],.ae-title [data-edit-action=retry]{min-height:20px;font-size:10px;padding:0 2px}
}
`;

// Deliberately album-owned: the global dashboard scope must still stop at .alb-album.
export const ALBUM_EDIT_CONTENT_CSS = ALBUM_PHOTO_TOOLS_CSS + `
.alb-album.alb-mode--edit .ae-fresh{animation:ae-fresh 1.6s ease-out}
@keyframes ae-fresh{0%{background:#2f6fd626}100%{background:transparent}}
@media(prefers-reduced-motion:reduce){.alb-album.alb-mode--edit .ae-fresh{animation:none}}
.alb-album.alb-mode--edit{--editor-accent:#2f6fd6;--editor-soft:#2f6fd61f;overflow:visible}
.alb-album.alb-mode--edit [data-album-block]{position:relative;scroll-margin-top:20px}
.alb-album.alb-mode--edit [data-album-block]::before{content:"";position:absolute;inset:0;border:1.5px solid transparent;border-radius:8px;pointer-events:none;transition:border-color .12s;z-index:2}
.alb-album.alb-mode--edit [data-album-block]:hover::before{border-color:#2f6fd633}
.alb-album.alb-mode--edit [data-album-block].alb-editor-selected::before{border-color:var(--editor-accent)}
.alb-album.alb-mode--edit .alb-block--together.alb-editor-selected::before{inset:-14px;border:2px solid #dba35a;border-radius:16px}
.alb-album.alb-mode--edit [data-album-field]{cursor:text;border-radius:3px;min-height:1em;white-space:pre-wrap;outline:1.5px solid transparent;outline-offset:3px;transition:outline-color .12s,background-color .12s}
.alb-album.alb-mode--edit [data-album-field]:hover{outline-color:var(--editor-soft);background:var(--editor-soft)}
.alb-album.alb-mode--edit [data-album-field]:focus{outline:1.5px solid var(--editor-accent);background:transparent}
.alb-album.alb-mode--edit [data-placeholder]:empty::before{content:attr(data-placeholder);color:#9b968c;font-style:normal;pointer-events:none}
.alb-album.alb-mode--edit [data-pick]{cursor:pointer;text-decoration:underline dotted 1px;text-underline-offset:4px;text-decoration-color:color-mix(in srgb,currentColor 45%,transparent)}
.alb-album.alb-mode--edit [data-pick]:empty::before{content:attr(aria-label);opacity:.65}
.alb-album.alb-mode--edit [data-pick]:hover{color:var(--editor-accent);text-decoration-color:var(--editor-accent)}
.alb-album.alb-mode--edit .alb-editor-edited{position:relative}
.alb-album.alb-mode--edit .alb-editor-edited::after{content:"";position:absolute;left:-10px;top:.55em;width:5px;height:5px;border-radius:50%;background:var(--editor-accent)}
.alb-album.alb-mode--edit .alb-photo-image{position:relative}
.alb-album.alb-mode--edit .alb-photo-image .ph{display:block;width:100%;height:auto}
.alb-album.alb-mode--edit .rd-cover .alb-photo-image{position:relative;inset:auto}
.alb-album.alb-mode--edit .rd-cover .alb-photo-image .ph{height:100%;object-fit:cover}
.alb-album.alb-mode--edit .ptools{position:absolute;top:8px;right:8px;display:flex;gap:4px;opacity:0;transition:opacity .12s;z-index:3}
.alb-album.alb-mode--edit .alb-photo:hover .ptools,.alb-album.alb-mode--edit .alb-photo:focus-within .ptools,.alb-album.alb-mode--edit .alb-editor-selected .ptools{opacity:1}
.alb-album.alb-mode--edit .ptools button{appearance:none;border:0;min-width:34px;min-height:34px;width:34px;height:34px;padding:0;display:grid;place-items:center;border-radius:8px;background:var(--ae-pop-bg);color:var(--ae-pop-ink);backdrop-filter:blur(6px);font:20px/1 var(--sans);cursor:pointer}
.alb-album.alb-mode--edit .ptools button:is([data-album-action=fit-photo]){width:auto;padding:0 8px;font:600 12px/1 var(--sans)}
.alb-album.alb-mode--edit .ptools button:hover{background:var(--ae-pop-bg)}
.alb-album.alb-mode--edit .alb-photo-caption{position:relative;padding-right:28px}
.alb-album.alb-mode--edit .caption-x{position:absolute;right:0;top:0;width:24px;height:24px;min-height:24px;padding:0;border:0;border-radius:50%;background:var(--ink);color:var(--paper);box-shadow:none;font:600 14px/1 var(--sans);appearance:none;opacity:0;cursor:pointer}
.alb-album.alb-mode--edit .alb-photo-caption:hover .caption-x,.alb-album.alb-mode--edit .alb-photo-caption:focus-within .caption-x{opacity:1}
.alb-album.alb-mode--edit figcaption[data-placeholder]{min-height:1.6em}
.alb-album.alb-mode--edit figcaption[data-placeholder]:empty::before{width:auto;height:auto;background:none;flex:initial}
.alb-album.alb-mode--edit .alb-photo-slot{display:flex;width:100%;min-height:80px;border:1.5px dashed var(--ink-2);border-radius:6px;background:transparent;color:var(--ink-2);font:500 13px/1.5 var(--sans);align-items:center;justify-content:center;cursor:pointer}
.alb-album.alb-mode--edit .rd-cover .alb-photo-slot{min-height:180px;color:inherit;border-color:currentColor}
.alb-album.alb-mode--edit .rd-cover .alb-photo:has(>.alb-photo-slot){display:flex}
.alb-album.alb-mode--edit .rd-cover .alb-photo-slot{flex:1;align-self:stretch;margin:0}
.alb-album.alb-mode--edit [data-album-action=cover-tools]{cursor:pointer}
.alb-album.alb-mode--edit .rd-face{position:relative;cursor:pointer}
.alb-album.alb-mode--edit .rd-face-overlay{position:absolute;inset:0;display:grid;place-items:center;background:#0008;color:#fff;font:600 12px/1 var(--sans);opacity:0;transition:opacity .12s}
.alb-album.alb-mode--edit .rd-face:hover .rd-face-overlay,.alb-album.alb-mode--edit .rd-face:focus-within .rd-face-overlay{opacity:1}
.alb-album.alb-mode--edit .rd-face-empty{border:1.5px dashed var(--rule);box-shadow:none}
.alb-album.alb-mode--edit .rd-face-slot{display:grid;place-items:center;width:100%;height:100%;font:500 12px/1 var(--sans);color:var(--ink-3)}

.alb-album.alb-mode--edit .rd-edit-words .rd-call-word{position:relative;outline:1.5px solid transparent;outline-offset:2px;white-space:normal;cursor:text}
.alb-album.alb-mode--edit .rd-call-word:hover{background:var(--editor-soft);outline-color:var(--editor-soft)}
.alb-album.alb-mode--edit .rd-call-word [data-album-field]{display:inline;min-width:1ch}
.alb-album.alb-mode--edit .rd-call-word [data-placeholder]:empty::before{content:""}
.alb-album.alb-mode--edit .rd-call-word .rd-call-new{display:inline-block;min-width:7ch;padding:3px 8px;border:1px solid var(--ink);border-radius:6px;color:var(--ink);background:var(--paper);font:inherit;line-height:inherit}
.alb-album.alb-mode--edit .rd-call-word .rd-call-new:empty::before{content:attr(data-placeholder);color:var(--ink-2);pointer-events:none}
.alb-album.alb-mode--edit .rd-call-word .rd-call-new:focus{outline:2px solid var(--editor-accent);outline-offset:3px}
.alb-album.alb-mode--edit .rd-line{position:relative}
.alb-album.alb-mode--edit .quote-x{appearance:none;position:absolute;right:0;top:0;width:20px;height:20px;min-width:20px;min-height:20px;border:0;border-radius:50%;background:var(--ae-pop-bg);color:var(--ae-pop-ink);box-shadow:none;font:700 12px/20px var(--sans);padding:0;cursor:pointer;z-index:2;opacity:0}
.alb-album.alb-mode--edit .rd-line:is(:hover,:focus-within) .quote-x{opacity:1}
@media(max-width:767px),(hover:none){.alb-album.alb-mode--edit .quote-x{opacity:1}}

.alb-album.alb-mode--edit .rd-call-sep{color:var(--ink-3)}
.alb-album.alb-mode--edit .rd-call-word .call-x{appearance:none;position:absolute;right:-9px;top:-9px;width:18px;height:18px;min-width:18px;min-height:18px;border:0;border-radius:50%;background:var(--ae-pop-bg);color:var(--ae-pop-ink);box-shadow:none;font:700 11px/18px var(--sans);padding:0;text-align:center;font-style:normal;cursor:pointer;z-index:2;opacity:0}
.alb-album.alb-mode--edit .rd-call-word:hover .call-x,.alb-album.alb-mode--edit .rd-call-word:focus-within .call-x{opacity:1}
.alb-album.alb-mode--edit .rd-call-add{appearance:none;display:inline-block;margin-left:8px;font:600 12.5px/1 var(--sans);font-style:normal;color:var(--ink-3);padding:5px 8px;border:0;border-radius:6px;background:transparent;box-shadow:none;vertical-align:2px;cursor:pointer}
.alb-album.alb-mode--edit .rd-call-add:hover{color:var(--editor-accent);background:var(--editor-soft)}
@media(max-width:767px),(hover:none){.alb-album.alb-mode--edit .ptools,.alb-album.alb-mode--edit .caption-x{opacity:1}.alb-album.alb-mode--edit .rd-call-word:not(:focus-within) .call-x{opacity:0}}
@media(prefers-reduced-motion:reduce){.alb-album.alb-mode--edit [data-album-field],.alb-album.alb-mode--edit [data-album-block]::before{transition:none}}

:root:not([data-theme=night]) .album-edit[data-skin=phone] .alb-album .caption-x{background:var(--ae-pop-bg);color:var(--ae-pop-ink);border:1px solid var(--ae-pop-rule)}
`;
