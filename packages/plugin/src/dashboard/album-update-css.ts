import { ALBUM_SCENE_PICKER_CSS } from "./album-scene-picker.js";
/** The update screen: the creation picker's own page, with the counts and the two verbs at its foot. */
export const ALBUM_UPDATE_CSS = `${ALBUM_SCENE_PICKER_CSS}
.au-picker{--asp-accent:var(--accent-text);--asp-fill:var(--tungsten);--asp-soft:var(--tungsten-dim);min-width:0;min-height:0;height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;overflow:hidden;color:var(--ink)}
.au-head,.au-body,.au-foot,.au-error{padding-inline:max(24px,calc((100% - 920px)/2))}
.au-head{padding-block:8px}
.au-head h3{margin:0;font-size:22px;font-weight:700;letter-spacing:-.02em;line-height:1.3}
.au-head p{margin:6px 0 0;font-size:var(--t-ui);line-height:1.6;color:var(--ink-2)}
.au-summary{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;margin:16px 0 4px;font-size:var(--t-ui);color:var(--ink-2)}
.au-summary>span{display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}
.au-summary .au-tag{margin-left:0}
.au-filter{margin-left:auto}
.au-tag{display:inline-flex;margin-left:6px;border-radius:6px;padding:2px 6px;font-size:11.5px;line-height:1.4;font-style:normal;font-weight:700;white-space:nowrap}
.au-tag.new{background:#eaf3ff;color:#1f5da6}.au-tag.chg{background:#fff3d6;color:#7d5200}.au-tag.out{background:#ffe5e3;color:#b3261e}
.au-body{min-height:0;overflow-y:auto;padding-bottom:8px;scrollbar-width:thin;scrollbar-color:var(--rule-2) transparent;overscroll-behavior:contain;overflow-wrap:anywhere}
.au-body .asp-check:disabled{cursor:default;opacity:.55}
.au-section{padding:18px 0 6px;border-top:1px solid var(--rule)}
.au-section h4{margin:0;font-size:15.5px;font-weight:700}
.au-row{display:grid;grid-template-columns:24px minmax(0,1fr);gap:12px;align-items:start;padding:12px 2px;border-bottom:1px solid var(--rule);line-height:1.5;cursor:pointer}
.au-row input{appearance:none;display:grid;place-items:center;width:22px;height:22px;margin:0;border:1.5px solid var(--rule-2);border-radius:50%;background:var(--screen);cursor:pointer}
.au-row input:checked{background:var(--tungsten);border-color:var(--tungsten)}
.au-row input:checked::after{content:"";width:9px;height:5px;border:solid var(--tungsten-ink);border-width:0 0 2px 2px;transform:translateY(-1px) rotate(-45deg)}
.au-row input:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.au-record-change{padding:12px 2px;border-bottom:1px solid var(--rule)}.au-record-change b{font-weight:600}
.au-diff{margin:8px 0 4px;padding:12px 14px;border-radius:12px;background:var(--screen);font-size:var(--t-ui);line-height:1.6}
.au-diff del{color:var(--ink-3)}.au-diff ins{color:var(--ink);background:var(--tungsten-dim);text-decoration:none}
.au-diff p{margin:6px 0 0;color:var(--ink-3)}
.au-diff .au-acts{margin-top:10px}
.au-compare>summary{min-height:44px;display:flex;align-items:center;gap:8px;list-style:none;font-size:var(--t-ui);color:var(--ink-2);cursor:pointer}
.au-compare>summary::-webkit-details-marker{display:none}
.au-compare>summary::after{content:"";width:7px;height:7px;border:solid var(--ink-3);border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}
.au-compare[open]>summary::after{transform:rotate(-135deg)}
.au-outnote{margin:6px 0;color:var(--cut);font-size:var(--t-meta);line-height:1.6}
.au-empty{padding:36px 0;margin:0;text-align:center;color:var(--ink-2)}
.au-empty-note{margin:18px 0 6px;padding:16px;border-radius:var(--r-card);background:var(--screen);color:var(--ink-2);line-height:1.6}
.au-error{margin:0;padding-block:8px;color:var(--cut);font-size:var(--t-ui)}
.au-error button,.au-empty button{color:var(--accent-text);margin-left:8px;font-weight:600}
.au-foot{display:flex;align-items:center;gap:10px;padding-block:12px max(14px,env(safe-area-inset-bottom));box-shadow:0 -.5px 0 var(--rule)}
.au-foot>span{flex:1;text-align:right;font-size:var(--t-ui);color:var(--ink-3);font-variant-numeric:tabular-nums}.au-foot b{color:var(--ink)}
.album-view .au-foot .btn{height:44px;padding:0 24px;border-radius:var(--r-pill);font-size:var(--t-body);font-weight:600}
.album-view .au-foot .btn--quiet{background:var(--fill);color:var(--accent-text)}
.album-view .au-foot .btn--primary{background:var(--tungsten);color:var(--tungsten-ink)}
.au-foot .btn:disabled{opacity:.4;cursor:default}
@container(max-width:640px){
.au-head,.au-body,.au-foot,.au-error{padding-inline:18px}
.au-summary{gap:10px 12px}.au-filter{margin-left:0}
.au-foot>span{text-align:center;font-size:var(--t-meta)}
.album-view .au-foot .btn{padding:0 18px}
.au-body .asp-date{top:0}
}
`;
