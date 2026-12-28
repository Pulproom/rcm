import type { PairProgress, PairProgressItem, PairProgressUnavailableReason } from "@rcm/shared";
import { nameHtml } from "./film/names.js";
import { avatar, btn, escapeHtml, field, fold, formCard, icon, menu, segField } from "./film/ui.js";
import { sceneNumbers } from "./scenes.js";

/** What each default item asks of one person, said about the other. Custom items keep the owner's own wording. */
const ITEM_FOR: Record<string, (name: string) => string> = {
  knows_residence: name => `${name}네 집 위치 알기`,
  visited_home: name => `${name}네 집에 가 보기`,
  met_family_friends: name => `${name}네 가족·친구 만나기`,
};

export function renderProgress(pair: PairProgress | undefined, memories: any[], reason?: PairProgressUnavailableReason, personLabel = (name: string) => name): string {
  if (!pair) {
    const messages: Record<PairProgressUnavailableReason, string> = {
      persona_missing: "페르소나를 찾지 못했어요. 인물 메뉴에서 ‘페르소나로 지정’을 선택해 주세요.",
      persona_ambiguous: "페르소나 이름과 맞는 인물이 여럿이에요. 인물 메뉴에서 ‘페르소나로 지정’해 주세요.",
      not_primary_character: "진도는 페르소나와 주요 인물 사이에만 표시해요.",
    };
    // Pairs outside persona ↔ primary simply have no checklist; only a broken persona link earns a line.
    return reason && reason !== "not_primary_character" ? `<p class="psec hint">${messages[reason]}</p>` : "";
  }
  const items = pair.items.filter(item => !item.hidden);
  const hidden = pair.items.filter(item => item.hidden);
  const cells = items.flatMap(item => item.cells);
  const count = cells.filter(cell => cell.state === "not_yet").length;
  const hasUnknown = pair.items.some(item => item.cells.some(cell => cell.state === "unknown"));
  const data = { persona: pair.persona, character: pair.character };
  const numbers = sceneNumbers(memories);
  const mixed = count > 0 && hasUnknown;
  /** One thing one person does toward the other, or both do together. A cell is stored under whose home, family or side it is: `owner`. */
  const row = (item: PairProgressItem, doer: string | null, owner: string) => {
    const cell = item.cells.find(candidate => candidate.side === owner);
    if (!cell) return "";
    const on = cell.state === "done";
    const template = item.custom ? undefined : ITEM_FOR[item.id];
    const label = doer !== null && template ? template(personLabel(owner)) : item.label;
    const memory = on && cell.source === "scene" ? memories.find(candidate => candidate.id === cell.memoryId) : undefined;
    const source = memory ? `<button type="button" class="prog__source hit" data-action="open-timeline-memory" data-memory-id="${escapeHtml(memory.id)}" aria-label="S#${numbers.get(String(memory.id)) ?? "?"} 장면 열기">S#${numbers.get(String(memory.id)) ?? "?"}</button>`
      : on && cell.source === "setup" ? '<span class="prog__note">처음 설정</span>'
      : mixed && cell.state === "unknown" ? '<span class="prog__note">확인 전</span>' : "";
    const who = doer === null ? "서로" : `${personLabel(doer)} → ${personLabel(owner)}`;
    const tick = `<button type="button" class="prog__tick${cell.state === "unknown" ? " is-unknown" : ""}" aria-pressed="${on}" aria-label="${escapeHtml(who)} · ${escapeHtml(label)} · ${on ? "아직으로 되돌리기" : "했음으로 바꾸기"}" data-action="progress-cell" data-persona="${escapeHtml(pair.persona)}" data-character="${escapeHtml(pair.character)}" data-item-id="${escapeHtml(item.id)}" data-side="${escapeHtml(owner)}" data-state="${on ? "not_yet" : "done"}"><span>${on ? icon("check") : ""}</span></button>`;
    // The item is one record for both directions, so removing it says so.
    const both = item.mode === "each" ? "둘 다 " : "";
    const rowMenu = menu({ label: item.label, items: [{
      label: `${both}${item.custom ? "삭제" : "숨기기"}`, icon: item.custom ? "delete" : "eye",
      action: item.custom ? "progress-remove" : "progress-hide", data: { ...data, itemId: item.id }, danger: item.custom,
    }], face: { className: "prog__t", html: escapeHtml(label) } });
    return `<div class="prog__row${on ? " is-done" : ""}">${tick}${rowMenu}${source}</div>`;
  };
  const group = (head: string, rows: string[]) => rows.length ? `<div class="prog__group"><div class="pov__head"><h3>${head}</h3></div>${rows.join("")}</div>` : "";
  const direction = (doer: string, owner: string) => group(`${avatar(personLabel(doer), "sm")}${nameHtml(personLabel(doer))}<span class="pov__to">→ ${escapeHtml(personLabel(owner))}</span>`,
    items.filter(item => item.mode === "each").map(item => row(item, doer, owner)));
  const groups = direction(pair.persona, pair.character) + direction(pair.character, pair.persona)
    + group(`<span class="prog__two">${avatar(personLabel(pair.persona), "sm")}${avatar(personLabel(pair.character), "sm")}</span><span class="name">서로</span>`, items.filter(item => item.mode === "mutual").map(item => row(item, null, "mutual")));
  const ring = '<i></i>';
  const form = `<details class="prog__add" data-preserve-open="progress-add"><summary class="btn btn--quiet hit">추가</summary><form id="pair-progress-form" class="form" data-persona="${escapeHtml(pair.persona)}" data-character="${escapeHtml(pair.character)}">${formCard([
    field({ id: "progress-label", label: "진도 이름", control: '<input id="progress-label" class="input" name="label" maxlength="120" required placeholder="예: 처음 손잡기">' }),
    segField("방식", "mode", [["each", "각자"], ["mutual", "서로"]], "each"),
    `<div class="prog__ways" aria-hidden="true"><span data-way="each">${ring}${escapeHtml(personLabel(pair.persona))} → ${escapeHtml(personLabel(pair.character))}</span><span data-way="each">${ring}${escapeHtml(personLabel(pair.character))} → ${escapeHtml(personLabel(pair.persona))}</span><span data-way="mutual">${ring}서로 한 번</span></div>`,
  ])}<div class="form__bar">${btn("추가", { kind: "primary", action: "submit-form", data: { formId: "pair-progress-form" } })}</div></form></details>`;
  const restore = hidden.length ? fold("숨긴 항목", hidden.map(item => `<div class="prog__restore"><span>${escapeHtml(item.label)}</span>${btn("복원", { kind: "quiet", action: "progress-restore", data: { ...data, itemId: item.id } })}</div>`).join(""), { count: hidden.length }) : "";
  const confirm = hasUnknown ? `<div class="prog__actions">${btn("나머지는 아직", { kind: "quiet", action: "progress-remaining_not_yet", data })}</div>` : "";
  const card = `<div class="prog__card">${items.length ? `${groups}` : '<p class="sub">표시할 항목이 없어요.</p>'}${confirm}</div>`;
  const body = `<div class="sec-head"><h2 class="sec">두 사람의 진도 <span class="n">${!count && hasUnknown ? "확인 전" : `아직 ${count}`}</span></h2>${form}</div>${card}${restore}`;
  return `<section class="psec prog">${items.length > 0 && cells.every(cell => cell.state === "done") ? fold("두 사람의 진도 · 모두 했음", body, { role: "section" }) : body}</section>`;
}
