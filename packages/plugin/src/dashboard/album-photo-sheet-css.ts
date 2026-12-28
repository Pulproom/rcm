export const ALBUM_PHOTO_SHEET_CSS = `
.ae-photo-overlay{position:absolute;inset:0;z-index:80;pointer-events:none}
.ap-tabs{position:sticky;top:-4px;z-index:2;margin:-4px -16px 0;padding:4px 16px 12px;background:var(--house)}
.ap-tabs+*{margin-top:0}
.ap-tabs+.asheet__h{margin-top:2px}
.ap-tabs .seg{display:flex;width:100%;box-sizing:border-box;font-variant-numeric:tabular-nums}
.ap-tabs .seg button{flex:1 1 0}
.ap-tabs .filters{margin:12px 0 0}
.ap-grid{--cols:6}
.dialog__body>.ap-grid+.asheet__h{margin-top:22px}
.dialog__foot b{font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.ap-where{display:flex;align-items:center;gap:2px;flex:none;max-width:48%;min-height:36px;padding:0;border:0;background:none;color:var(--accent-text);font:500 var(--t-ui)/1.35 var(--sans);text-align:right;cursor:pointer}
.ap-where>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ap-where .i{flex:none;width:16px;height:16px;transition:transform var(--fast) var(--ease)}
.ap-where[aria-expanded=true] .i{transform:rotate(90deg)}
.ap-where:focus-visible,.ap-picker summary:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.ap-picker{margin:0 12px 12px;border-radius:12px;background:var(--fill);overflow:hidden;font-size:var(--t-ui)}
.ap-picker summary{list-style:none;display:flex;align-items:center;gap:10px;min-height:44px;padding:0 14px;cursor:pointer;font-weight:600}
.ap-picker summary::-webkit-details-marker{display:none}
.ap-picker summary>span,.ap-picker label>span{flex:1;min-width:0}
.ap-picker summary i,.ap-picker small{flex:none;font-style:normal;font-weight:400;font-size:var(--t-meta);color:var(--ink-3);font-variant-numeric:tabular-nums}
.ap-picker label{display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 14px;cursor:pointer}
.ap-picker input{accent-color:var(--tungsten);width:18px;height:18px;margin:0;flex:none}
@media(max-width:760px){.ap-grid{--cols:3}}
`;
