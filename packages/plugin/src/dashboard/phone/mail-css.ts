import { mailIconUrl, plainMailIconUrl } from "./mail-icon.js";

export const LETTER_PAPER_CSS = `
.letter-paper {
  --paper:#fcf7ee; --ink:#49382d; --red:#c8423b; --green:#3f6b4d; --hand:"Kyobo25","Nanum Pen Script","Gowun Batang",serif;
  --lh:28px; --gutter:24px; color:var(--ink);
  position:relative; flex:none; box-sizing:border-box; width:min(100%,540px); margin:auto; overflow-wrap:anywhere;
  --letter-top:45px; padding:var(--letter-top) var(--gutter) 30px; background:var(--paper); border-radius:12px;
  box-shadow:0 0 0 1px #6e503414,0 1px 2px #281c1224,0 22px 48px -16px #281c126b;
}
.letter-paper::before {
  content:""; position:absolute; inset:0 0 auto; height:7px; border-radius:12px 12px 0 0;
  background:repeating-linear-gradient(-45deg,var(--red) 0 6px,var(--paper) 6px 9px,var(--green) 9px 15px,var(--paper) 15px 18px);
}
.letter-paper::after { content:""; position:absolute; inset:15px 8px 8px; border:1px solid #c8423b26; border-radius:7px; pointer-events:none; }
.letter-bow { position:absolute; top:-13px; left:50%; translate:-50% 0; width:58px; height:auto; filter:drop-shadow(0 1px 1px #3c141038); }
.letter-to, .letter-from { font:400 19px/1.4 var(--hand); }
.letter-to { color:#8e2f2a; margin:0 0 12px 2px; }
.letter-from { color:var(--green); text-align:right; margin:0 2px 0 25%; }
.letter-paper p {
  margin:0; padding:0 2px; font:400 16px/var(--lh) var(--hand); user-select:text; -webkit-user-select:text;
  white-space:pre-wrap; word-break:keep-all; overflow-wrap:anywhere;
  background:linear-gradient(transparent calc(var(--lh) - 1px),var(--letter-rule,#b08c6838) 0) 0 0 / 100% var(--lh);
}
.letter-sprig { display:block; width:112px; height:auto; margin:20px auto 8px; }
.letter-new-year {
  --ink:#f4efe5; --green:#e6cfaa; --letter-rule:#cbd6ec28;
  --letter-top:51px;
  background:
    url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.71' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect filter='url(%23n)' opacity='.063' width='120' height='120'/%3E%3C/svg%3E") 0 0 / 120px,
    linear-gradient(#14233c,#192944 115px);
  background-blend-mode:screen;
  print-color-adjust:exact; -webkit-print-color-adjust:exact;
}
.letter-new-year::before {
  inset:25px 9px auto; height:1px;
  background:linear-gradient(to right,#ddc49c46 calc(50% - 39px),transparent calc(50% - 39px) calc(50% + 39px),#ddc49c46 calc(50% + 39px));
}
.letter-new-year::after { inset:25px 9px 9px; border:1px solid #ddc49c36; border-top:0; border-radius:0 0 6px 6px; }
.letter-firework { position:absolute; top:0; left:50%; translate:-50% 0; width:78px; height:54px; pointer-events:none; }
.letter-new-year .letter-to { color:#ebce9e; }
.letter-greeting { display:block; margin:15px auto 7px; width:176px; max-width:100%; }
@media (min-width:600px) { .letter-paper { --gutter:44px; --letter-top:56px; } }
`;

export const MAIL_CSS = `
.lock .lock-post { position:absolute; z-index:2; right:10px; top:18px; width:54px; aspect-ratio:1; }
body:has(> .christmas-snow:not([hidden])) { --mail-icon:url("${mailIconUrl}"); }
.lock-post::before, .postbox-empty::before { content:""; display:block; width:100%; aspect-ratio:1; background:center / contain no-repeat var(--mail-icon,url("${plainMailIconUrl}")); }
.lock-post::before { filter:drop-shadow(0 2px 2px #260c1733); }
@container lock-home (max-width: 520px) {
  .lock .lock__date { margin-inline:50px; font-size:clamp(45px,16vw,80px); }
  .lock .lock__date--free { font-size:26px; }
}
@container lock-home (min-width: 900px) { .lock .lock-post { top:30px; right:6px; width:68px; } }
dialog.postbox { margin:auto 0 0 auto; width:min(100%,440px); max-width:100%; height:min(86dvh,820px); max-height:100dvh; padding:0; border:0; border-radius:24px 24px 0 0; background:var(--house); color:var(--ink); font:var(--t-body)/1.5 var(--sans); box-shadow:var(--shadow); overflow:hidden; }
.postbox[open] { display:grid; grid-template-rows:auto minmax(0,1fr) auto; }
.postbox::backdrop { background:var(--scrim); }
.postbox button { cursor:pointer; color:var(--accent-text); background:none; border:0; padding:0; min-height:44px; font:inherit; }
.postbox button:disabled { opacity:.45; cursor:default; }
.postbox header { display:grid; grid-template-columns:56px 1fr 56px; align-items:center; text-align:center; min-height:56px; border-bottom:1px solid var(--rule); }
.postbox header svg { width:20px; margin:auto; }
.postbox-scroll { padding:16px; overflow:auto; overscroll-behavior:contain; overflow-wrap:anywhere; }
.postbox .seg { display:flex; margin-bottom:8px; }
.postbox .seg button { flex:1; padding-inline:4px; min-height:40px; }
.postbox section .postbox-row { width:100%; }
.postbox section .postbox-row + .postbox-row { border-top:1px solid var(--rule); }
.postbox-empty { display:grid; justify-items:center; text-align:center; gap:12px; padding:64px 0; }
.postbox-empty::before { width:82px; }
.postbox section { padding:12px 16px; border-radius:18px; background:var(--screen); margin-bottom:16px; }
.postbox section :is(label,div), .postbox .postbox-row { display:flex; align-items:center; gap:12px; min-height:44px; justify-content:space-between; color:var(--ink); }
.postbox-item { display:flex; align-items:center; gap:8px; border-bottom:1px solid var(--rule); }
.postbox .postbox-row { flex:1; min-width:0; padding:14px 4px; text-align:left; }
.postbox .postbox-delete { min-width:44px; }
.postbox-time { display:block; text-align:right; }
.postbox-scroll:not(.is-editing) :is(.postbox-delete,.postbox-time), .postbox-scroll.is-editing .postbox-row > svg { display:none; }
.postbox-row > span { flex:1; min-width:0; }
.postbox-row > svg { width:18px; color:var(--ink-3); }
.postbox section label:has(input) { justify-content:flex-start; padding:10px 0; cursor:pointer; }
.postbox section label.post-note { border-top:0.5px solid var(--sep); margin-top:10px; padding-bottom:0; }
.postbox .post-books-head { margin-block:-8px; }
.postbox #post-notes { font-size:var(--t-ui); }
.postbox .post-book { border-bottom:0.5px solid var(--sep); }
.postbox .post-book:last-child { border:0; }
.postbox .post-book.is-note small::before { content:"번역 노트 · "; color:var(--accent-text); }
.postbox input[type=checkbox] { width:20px; height:20px; flex:none; accent-color:#cc242d; }
.postbox .post-books [hidden] { display:none; }
.postbox input[type=search] { display:block; width:100%; margin:10px 0; padding:10px; color:var(--ink); background:var(--screen-2); font:inherit; border:0; border-radius:10px; }
.postbox #post-selected { color:var(--accent-text); }
.postbox select { background:var(--screen-2); color:var(--ink); border:none; border-radius:10px; padding:8px; max-width:62%; font:inherit; }
.postbox small { display:block; color:var(--ink-3); font-size:var(--t-meta); line-height:1.55; }
.postbox footer { display:grid; padding:12px 16px max(16px,env(safe-area-inset-bottom)); text-align:center; gap:6px; border-top:1px solid var(--rule); }
.postbox footer:empty { display:none; }
.postbox .postbox-primary { background:#c82030; color:white; border-radius:16px; margin-top:6px; font-weight:650; min-height:48px; }
.postbox .postbox-delete,.postbox [role=alert] { color:var(--cut); }
@media(min-width: 600px) { dialog.postbox { margin:auto 18px auto auto; border-radius:24px; height:min(92dvh,900px); } }
/* The sheet is only the scroll surface. The paper is the entire visible reader. */
dialog.postbox.postbox-reading {
  position:fixed; inset:0; width:100%; height:100dvh; max-width:none; max-height:none; box-sizing:border-box;
  margin:0; border-radius:0; box-shadow:none; background:transparent;
  padding:max(26px,env(safe-area-inset-top)) 14px max(28px,env(safe-area-inset-bottom));
  overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin;
}
dialog.postbox-reading[open] { display:flex; flex-direction:column; }
dialog.postbox-reading::backdrop { background:rgba(28,20,14,.30); backdrop-filter:blur(5px); }
${LETTER_PAPER_CSS}
.letter-tools {
  position:absolute; top:var(--letter-top); right:calc(var(--gutter) - 14px);
  display:flex; align-items:center; height:calc(19px * 1.4);
}
.postbox .letter-tool { display:grid; place-items:center; width:44px; height:44px; color:#786659; }
.letter-tool svg { display:block; width:20px; height:20px; }
.letter-download svg { translate:0 1px; }
.postbox .letter-to { margin-right:80px; }
.letter-actions { display:grid; gap:8px; margin-top:20px; text-align:center; }
.letter-actions .postbox-primary { margin:0; }
.letter-actions [role=alert], .postbox .letter-tool:hover { color:#a12a28; }
.letter-new-year .letter-tool { color:#c8d2e3; }
.letter-new-year .letter-tool:hover, .letter-new-year .letter-actions [role=alert] { color:#ffe3a9; }
.letter-paper button:focus-visible { outline:2px solid var(--green); outline-offset:-5px; }
@media (min-width:600px) {
  dialog.postbox.postbox-reading { padding-block:48px; }
}
@media (prefers-reduced-motion:no-preference) { .letter-paper { animation:letter-in .3s ease-out; } }
@keyframes letter-in { from { opacity:0; transform:translateY(10px); } }
`;
