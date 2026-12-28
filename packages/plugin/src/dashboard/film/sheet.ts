import { avatar, cells, escapeHtml, sheetHtml } from "./ui.js";

/**
 * Opens a sheet and resolves with what `read` takes from it. Risu's plugin frame blocks form submission, method="dialog"
 * included, so any `button[value]` closes it explicitly; Escape, the ✕ and a press on the backdrop all count as cancelling.
 */
export async function presentSheet<T>(opts: { id: string; html: string; className?: string; ready?: (dialog: HTMLDialogElement) => void }, read: (value: string, dialog: HTMLDialogElement) => T): Promise<T> {
  const dialog = document.createElement("dialog");
  dialog.className = `dialog film${opts.className ? ` ${opts.className}` : ""}`;
  dialog.setAttribute("aria-labelledby", opts.id);
  dialog.innerHTML = opts.html;
  document.body.append(dialog);
  opts.ready?.(dialog);
  try {
    return await new Promise<T>((resolve) => {
      closeOnBackdrop(dialog);
      dialog.addEventListener("click", (event) => {
        const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[value]");
        if (button) dialog.close(button.value);
      });
      dialog.addEventListener("close", () => resolve(read(dialog.returnValue, dialog)), { once: true });
      dialog.showModal();
    });
  } finally { dialog.remove(); }
}

function closeOnBackdrop(dialog: HTMLDialogElement): void {
  // A text selection that ends outside the sheet must not close it.
  let pressedBackdrop = false;
  dialog.addEventListener("pointerdown", (event) => { pressedBackdrop = event.target === dialog; });
  dialog.addEventListener("click", (event) => { if (event.target === dialog && pressedBackdrop) dialog.close("cancel"); });
}

/** Opens a sheet that already sits in the page. Unless it closes with `confirm`, its fields go back to how they were. */
export function openPageSheet(dialog: HTMLDialogElement, restored: () => void): void {
  const body = dialog.querySelector<HTMLElement>(".dialog__body")!, before = body.cloneNode(true) as HTMLElement;
  // Cloning keeps typed text but not the chosen option.
  const chosen = [...body.querySelectorAll("select")].map(select => select.value);
  before.querySelectorAll("select").forEach((select, index) => { select.value = chosen[index]!; });
  if (!dialog.dataset.ready) { dialog.dataset.ready = "true"; closeOnBackdrop(dialog); }
  dialog.returnValue = "";
  dialog.addEventListener("close", () => {
    if (dialog.returnValue !== "confirm") { body.replaceWith(before); restored(); }
  }, { once: true });
  dialog.showModal();
}

/**
 * Confirm markup. A destructive confirm names its verb and turns red; `keep` marks a sheet whose safe default is the
 * cancel choice (an optional paid action), so cancel carries the emphasis.
 */
export function dialogHtml(opts: { id: string; title: string; body: string; confirm: string; cancel?: string; danger?: boolean; notice?: boolean; keep?: boolean }): string {
  const confirm = `<button type="button" class="btn ${opts.danger ? "btn--danger-solid" : opts.keep ? "btn--quiet" : "btn--primary"}" value="confirm"${opts.notice ? " autofocus" : ""}>${escapeHtml(opts.confirm)}</button>`;
  const cancel = opts.notice ? "" : `<button type="button" class="btn ${opts.keep ? "btn--primary" : "btn--quiet"}" value="cancel" autofocus>${escapeHtml(opts.cancel ?? "취소")}</button>`;
  // Closing a notice is reading it.
  return sheetHtml({ id: opts.id, title: opts.title, body: opts.body, foot: cancel + confirm, closeAttrs: ` value="${opts.notice ? "confirm" : "cancel"}"` });
}

/** What a sheet is about to delete, end or merge. The `Html` fields take translated text from `displayText`. */
export interface DialogItem { person?: string; image?: string; lead?: string; title?: string; titleHtml?: string; text?: string; textHtml?: string; sub?: string; subHtml?: string }

/** The things themselves as one card; past four the rest wait behind 더 보기. */
export const dialogItems = (items: DialogItem[]): string => cells(items.map((item) => {
  const title = item.titleHtml ?? (item.title ? escapeHtml(item.title) : ""), text = item.textHtml ?? (item.text ? escapeHtml(item.text) : "");
  const sub = item.subHtml ?? (item.sub ? escapeHtml(item.sub) : "");
  const face = item.person ? avatar(item.person) : item.image ? `<img src="${escapeHtml(item.image)}" alt="">` : "";
  return `<div class="dlgitem">${face}<div class="dlgitem__body">${item.lead ? `<small>${escapeHtml(item.lead)}</small>` : ""}${title ? `<b>${title}</b>` : ""}${text ? `<p>${text}</p>` : ""}${sub ? `<small>${sub}</small>` : ""}</div></div>`;
}), { limit: items.length > 5 ? 4 : 5 });

/** 을 or 를, after one of our own record names. */
export const objectOf = (noun: string): string => `${noun}${(noun.charCodeAt(noun.length - 1) - 0xAC00) % 28 ? "을" : "를"}`;

/**
 * Every delete asks here: what goes, as a card, then one line on what it takes with it. `confirm` names another final verb
 * (종료, 버리기); `danger: false` is for verbs that lose nothing.
 */
export function confirmDelete(opts: { title: string; items?: DialogItem[]; note?: string; confirm?: string; cancel?: string; danger?: boolean }): Promise<boolean> {
  const id = "rcm-delete-title";
  const body = `${opts.items ? dialogItems(opts.items) : ""}${opts.note ? `<p class="dialog__text">${escapeHtml(opts.note)}</p>` : ""}`;
  return presentSheet({ id, html: dialogHtml({ id, title: opts.title, body, confirm: opts.confirm ?? "삭제", cancel: opts.cancel, danger: opts.danger ?? true }) }, (value) => value === "confirm");
}

export const confirmAlbumDelete = (title: string): Promise<boolean> => confirmDelete({ title: "앨범을 삭제할까요?", items: [{ title }], note: "앨범 사진도 함께 사라지고, 되돌릴 수 없어요. 원본 채팅은 남아요." });
