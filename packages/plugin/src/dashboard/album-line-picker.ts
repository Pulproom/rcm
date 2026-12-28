import { AlbumItemSchema, albumCoverQuote, albumDay, albumLine, type AlbumDocument, type AlbumItem, type AlbumMaterials } from "@rcm/shared";
import { insertBlock } from "../album/edit.js";
import { albumSheet, sheetHeading } from "./album-sheet.js";
import { cells, escapeHtml as esc, seg, sheetRow } from "./film/ui.js";

export function albumMaterialLines(materials?: AlbumMaterials): { item: AlbumItem; scene: string; date: string }[] {
  if (!materials) return [];
  const rows = materials.blocks.story.flatMap(ch => (ch.children ?? []).flatMap(scene => (scene.children ?? []).map(item => ({ item, scene: scene.fields.title ?? "", date: item.fields.date ?? scene.fields.date ?? "" }))));
  rows.push(...materials.blocks.quotes.map(item => ({ item, scene: "", date: item.fields.date ?? "" })));
  const seen = new Set<string>();
  const key = (item: AlbumItem) => item.origin ? JSON.stringify([item.origin.kind, item.origin.sourceId]) : item.id;
  return rows.filter(row => { if (!albumLine(row.item).trim() || seen.has(key(row.item))) return false; seen.add(key(row.item)); return true; });
}

export function createAlbumLinePicker(root: HTMLElement, hooks: {
  document: () => AlbumDocument; materials: () => AlbumMaterials | undefined;
  apply: (next: AlbumDocument, blockId: string) => void;
}) {
  let active = false, blockId = "", adding = false, cover = false, all = false, search = "";
  let coverTab: "pick" | "write" = "pick", writtenText = "", writtenSpeaker = "", writtenId = "", customSpeaker = false;
  let anchor: DOMRect | undefined;
  let picked = new Set<string>(), previous: HTMLElement | null = null;
  const mount = () => root.querySelector<HTMLElement>(".ae-line-overlay");
  const button = (a: string, text: string, extra = "") => `<button type="button" data-line-action="${a}" ${extra}>${text}</button>`;
  const close = () => { active = false; mount()?.replaceChildren(); const base = root.querySelector<HTMLElement>(".ae-base"); if (base) base.inert = false; previous?.isConnected && previous.focus({ preventScroll: true }); };
  const sourceRows = () => {
    const rows = albumMaterialLines(hooks.materials()), doc = hooks.document();
    const existing = cover ? [albumCoverQuote(doc)].filter((i): i is AlbumItem => Boolean(i)) : doc.blocks.find(b => b.id === blockId)?.items ?? [];
    for (const item of existing) {
      const row = rows.find(r => r.item.id === item.id || item.origin && r.item.origin?.kind === item.origin.kind && r.item.origin.sourceId === item.origin.sourceId);
      if (row) row.item = item;
      else rows.push({ item, scene: "", date: item.fields.date ?? "" });
    }
    if (cover && writtenText.trim()) {
      const item = AlbumItemSchema.parse({ id: writtenId, fields: { text: writtenText, speaker: writtenSpeaker }, edited: { text: true, speaker: true } });
      const index = rows.findIndex(r => r.item.id === writtenId); if (index >= 0) rows[index] = { item, scene: "", date: "" }; else rows.push({ item, scene: "", date: "" });
    }
    return rows;
  };
  const paint = (focus = false) => {
    const m = mount(); if (!m || !active) return;
    const top = m.querySelector(".dialog__body")?.scrollTop ?? 0;
    const focused = document.activeElement?.matches(".alp-search"), selection = (document.activeElement as HTMLInputElement)?.selectionStart;
    const doc = hooks.document(), names = new Set([doc.people.me.name.trim(), doc.people.partner.name.trim()]);
    const rows = sourceRows().filter(r => (cover || all || names.has(r.item.fields.speaker?.trim() ?? "")) && `${albumLine(r.item)} ${r.scene}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
    const modes = (label: string, options: [string, string, boolean][]) => seg(label, options.map(([value, text, pressed]) => ({ value, label: text, pressed, data: { lineAction: value } })));
    const tabs = cover ? modes("표지 대사 입력", [["pick", "고르기", coverTab === "pick"], ["write", "직접 쓰기", coverTab === "write"]]) : modes("대사 범위", [["own", "두 사람", !all], ["all", "모든 인물", all]]);
    const speaker = (action: string, text: string, pressed: boolean, extra = "") => button(action, esc(text), `class="filter" aria-pressed="${pressed}" ${extra}`);
    const free = () => `<textarea class="alp-free-text" aria-label="문장" maxlength="20000" placeholder="표지에 남길 문장을 써 주세요">${esc(writtenText)}</textarea><small class="alp-char-count">${[...writtenText].length}자</small>${sheetHeading("누가 한 말인가요?")}<div class="filters">${[doc.people.me.name, doc.people.partner.name].map(name => speaker("speaker", name, !customSpeaker && writtenSpeaker === name, `data-speaker="${esc(name)}"`)).join("")}${speaker("speaker-custom", "직접 쓰기", customSpeaker)}${speaker("speaker-empty", "비우기", !writtenSpeaker && !customSpeaker)}</div>${customSpeaker ? `<input class="alp-free-speaker" aria-label="말한 사람" placeholder="이름" maxlength="20000" value="${esc(writtenSpeaker)}">` : ""}`;
    const line = (id: string, text: string, sub = "") => sheetRow({ tag: "label", leadHtml: `<input type="${cover ? "radio" : "checkbox"}" name="album-line-choice" data-line-id="${esc(id)}"${picked.has(id) ? " checked" : ""}>`, title: text, sub });
    // One card per scene; the cover's choices are a single list whose last line is 대사 없음.
    const groups: { heading: string; rows: string[] }[] = [];
    for (const { item, scene, date } of rows) {
      const heading = cover ? "" : [albumDay(date), scene].filter(Boolean).join(" · ");
      if (!groups.length || groups.at(-1)!.heading !== heading) groups.push({ heading, rows: [] });
      groups.at(-1)!.rows.push(line(item.id, albumLine(item), [item.fields.speaker, cover ? albumDay(date) : ""].filter(Boolean).join(" · ")));
    }
    const none = cover ? cells([line("", "대사 없이 표지 만들기")]) : "";
    const list = () => `<input type="search" class="alp-search" placeholder="대사나 장면에서 찾기" aria-label="대사 찾기" value="${esc(search)}">${none}${groups.map(g => (g.heading ? sheetHeading(g.heading) : "") + cells(g.rows)).join("")}${rows.length ? "" : '<p class="dialog__text">고를 대사가 없어요.</p>'}`;
    const writing = cover && coverTab === "write";
    m.innerHTML = albumSheet({ title: cover ? "표지 대사" : "대사 고르기", close: 'data-line-action="close"', pop: true, className: "alp-pop", body: `${tabs}${writing ? free() : list()}`,
      foot: `<span>${cover ? "" : `<b>${picked.size}줄</b> 골랐어요`}</span>${button("apply", cover ? "완료" : adding ? "넣기" : "바꾸기", `class="btn btn--primary"${(writing ? !writtenText.trim() : !picked.size) ? " disabled" : ""}`)}` });
    const base = root.querySelector<HTMLElement>(".ae-base"); if (base) base.inert = true;
    const body = m.querySelector(".dialog__body"); if (body) body.scrollTop = top;
    if (focused) { const input = m.querySelector<HTMLInputElement>(".alp-search")!; input.focus({ preventScroll: true }); if (selection != null) input.setSelectionRange(selection, selection); }
    else if (focus) m.querySelector<HTMLElement>("button")?.focus();
    else m.querySelector<HTMLInputElement>(`[data-line-id="${CSS.escape([...picked].at(-1) ?? "")}"]`)?.focus({ preventScroll: true });
    const pop = m.querySelector<HTMLElement>(".alp-pop")!;
    if (root.querySelector(".album-edit")!.clientWidth >= 768 && anchor) {
      const r = anchor, h = root.querySelector(".album-edit")!.getBoundingClientRect();
      pop.style.left = `${Math.max(12, Math.min(h.width - pop.offsetWidth - 12, r.left - h.left))}px`;
      pop.style.top = `${Math.max(12, Math.min(h.height - pop.offsetHeight - 12, r.bottom - h.top + 8))}px`;
    }
  };
  root.addEventListener("click", e => {
    const n = (e.target as HTMLElement).closest<HTMLElement>("[data-line-action]"); if (!active || !n) return;
    e.preventDefault(); e.stopPropagation();
    const a = n.dataset.lineAction;
    if (a === "close") { close(); return; }
    if (a === "all" || a === "own") { all = a === "all"; paint(); return; }
    if (cover && (a === "pick" || a === "write")) { coverTab = a; paint(); return; }
    if (cover && a?.startsWith("speaker")) {
      customSpeaker = a === "speaker-custom";
      writtenSpeaker = a === "speaker" ? n.dataset.speaker! : "";
      if (writtenText.trim()) picked = new Set([writtenId]);
      paint(); if (customSpeaker) mount()?.querySelector<HTMLInputElement>(".alp-free-speaker")?.focus(); return;
    }
    if (a === "apply" && (picked.size || cover && coverTab === "write" && writtenText.trim())) {
      let doc = hooks.document();
      if (!cover && adding) { doc = insertBlock(doc, blockId, "quotes"); blockId = doc.blocks[doc.blocks.findIndex(b => b.id === blockId) + 1]!.id; }
      const items = sourceRows().filter(r => picked.has(r.item.id)).map(r => AlbumItemSchema.parse({ ...r.item, fields: { ...r.item.fields, date: r.date } }));
      const userWritten = cover && (coverTab === "write" || picked.has(writtenId));
      if (userWritten && !writtenText.trim()) return;
      if (userWritten) { const line = AlbumItemSchema.parse({ id: writtenId, fields: { text: writtenText, speaker: writtenSpeaker }, edited: { text: true, speaker: true } }); close(); hooks.apply({ ...doc, coverLineId: line.id, coverLine: line, coverLineUserWritten: true }, blockId); return; }
      doc = cover ? { ...doc, coverLineUserWritten: false, coverLineId: picked.has("") ? "" : items[0]?.id ?? "", coverLine: picked.has("") ? undefined : items[0] } : { ...doc, blocks: doc.blocks.map(b => b.id === blockId ? { ...b, items } : b) };
      close(); hooks.apply(doc, blockId);
    }
  });
  root.addEventListener("input", e => { const n = e.target as HTMLInputElement;
    if (active && n.matches(".alp-free-text,.alp-free-speaker")) {
      if (n.matches(".alp-free-text")) writtenText = n.value; else writtenSpeaker = n.value;
      picked = new Set([writtenId]);
      const count = mount()?.querySelector(".alp-char-count"); if (count) count.textContent = `${[...writtenText].length}자`;
      const apply = mount()?.querySelector<HTMLButtonElement>('[data-line-action="apply"]'); if (apply) apply.disabled = !writtenText.trim(); return;
    }
    if (active && n.matches(".alp-search")) { search = n.value; paint(); } });
  root.addEventListener("change", e => { const n = e.target as HTMLInputElement; if (active && n.hasAttribute("data-line-id")) { if (cover) picked = new Set([n.dataset.lineId!]); else if (n.checked) picked.add(n.dataset.lineId!); else picked.delete(n.dataset.lineId!); paint(); } });
  root.addEventListener("keydown", e => {
    if (!active) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); }
    if (e.key === "Tab") { const nodes = [...mount()!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea')]; if (e.shiftKey && document.activeElement === nodes[0]) { e.preventDefault(); nodes.at(-1)?.focus(); } else if (!e.shiftKey && document.activeElement === nodes.at(-1)) { e.preventDefault(); nodes[0]?.focus(); } }
  }, true);
  return { open: (id: string, add: boolean, trigger?: HTMLElement, coverMode = false, rect?: DOMRect) => { anchor = rect ?? trigger?.getBoundingClientRect(); blockId = id; adding = add; cover = coverMode; all = false; search = ""; picked = new Set(cover ? [hooks.document().coverLineId ?? albumCoverQuote(hooks.document())?.id ?? ""] : add ? [] : hooks.document().blocks.find(b => b.id === id)?.items.map(i => i.id)); previous = trigger ?? document.activeElement as HTMLElement; const currentDoc = hooks.document(); writtenText = currentDoc.coverLineUserWritten && currentDoc.coverLine ? albumLine(currentDoc.coverLine) : ""; writtenSpeaker = currentDoc.coverLineUserWritten ? currentDoc.coverLine?.fields.speaker ?? "" : ""; writtenId = currentDoc.coverLineUserWritten && currentDoc.coverLine ? currentDoc.coverLine.id : `cover-written-${crypto.randomUUID()}`; customSpeaker = Boolean(writtenSpeaker && ![currentDoc.people.me.name, currentDoc.people.partner.name].includes(writtenSpeaker)); coverTab = currentDoc.coverLineUserWritten ? "write" : "pick"; active = true; paint(true); }, close, hydrate: () => paint(), get active() { return active; } };
}

export const ALBUM_LINE_PICKER_CSS = `
.ae-line-overlay:not(:empty){position:absolute;inset:0;z-index:65}
.alp-pop .seg{display:flex;width:100%;box-sizing:border-box}
.alp-pop .seg button{flex:1 1 0}
.alp-search,.alp-free-text,.alp-free-speaker{box-sizing:border-box;display:block;width:100%;border:0;border-radius:var(--r-card);background:var(--screen);color:var(--ink);font:var(--t-body)/1.5 var(--sans)}
.alp-search,.alp-free-speaker{height:44px;padding:0 14px}
.alp-free-text{min-height:112px;padding:12px 14px;resize:vertical}
:is(.alp-search,.alp-free-text,.alp-free-speaker)::placeholder{color:var(--ink-3)}
:is(.alp-search,.alp-free-text,.alp-free-speaker):focus-visible{outline:2px solid var(--focus);outline-offset:1px}
.dialog__body>.alp-char-count{display:block;margin:6px 4px 0;text-align:right;font-size:var(--t-meta);color:var(--ink-3);font-variant-numeric:tabular-nums}
@media(min-width:761px){.alp-pop{width:400px}}
`;
