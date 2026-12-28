import type { ServerClient } from "../api-client.js";
import type { DashboardData } from "../dashboard.js";
import type { RuntimeState } from "../types.js";
import { accessHolderRow, type AccessEditorKind } from "./film/ui.js";
import { invalidateAutomaticTurnPacket, saveMemoryAccess } from "./memory-delivery.js";
import type { TimelineViewState } from "./organization-actions.js";

type LineKind = "detail" | "event" | "dialogue";
type LinePatch = { text?: string; hidden?: boolean; rewriteStory?: boolean };

interface MemoryEditHost {
  readonly data: DashboardData;
  translations: Map<string, string>;
  translationRequested: Set<string>;
  setDirty(value: boolean): void;
  editorHasChanges(): boolean;
  render(): void;
  confirm(message: string, notice: boolean, labels: { title: string; confirm: string }): Promise<boolean>;
  confirmDiscard(): Promise<boolean>;
  confirmHide(message: string, title: string): Promise<{ confirmed: boolean; rewriteStory: boolean }>;
  showError(error: unknown): void;
}

const editActions = new Set([
  "edit-detail-text", "edit-event-reason", "cancel-memory-line",
  "hide-detail", "hide-event", "hide-dialogue", "restore-detail", "restore-event", "restore-dialogue",
  "add-access-holder", "remove-access-holder", "edit-detail-access", "cancel-detail-access",
]);

export function isMemoryEditAction(action: string): boolean {
  return editActions.has(action);
}

export function createMemoryEditController(timelineView: TimelineViewState, root: HTMLElement, state: RuntimeState,
  client: Pick<ServerClient, "request">, host: MemoryEditHost) {
  function canEdit(kind: LineKind) {
    const capabilities = host.data.health?.capabilities;
    return kind === "dialogue" ? capabilities?.dialogueHiding : capabilities?.memoryLineEditing;
  }

  async function saveMemoryLine(memoryId: string, id: string, kind: LineKind, patch: LinePatch) {
    if (!state.current || !canEdit(kind)) throw new Error("서버 업데이트가 필요해요.");
    const chatId = state.current.chatId;
    const segment = kind === "detail" ? "details" : kind === "dialogue" ? "dialogues" : "events";
    const supportsRewrite = kind === "dialogue" || host.data.health?.capabilities?.memoryLineStoryRewriteOption;
    const path = `/v1/chats/${encodeURIComponent(chatId)}/memories/${encodeURIComponent(memoryId)}/${segment}/${encodeURIComponent(id)}`;
    const result = await client.request<{ text: string; userEdited: boolean; hidden: boolean }>(path, {
      method: "PATCH",
      body: JSON.stringify({ ...patch, rewriteStory: supportsRewrite ? patch.rewriteStory : undefined }),
    });
    invalidateAutomaticTurnPacket(state, chatId);
    const data = host.data;
    const memory = data.memories.find(item => item.id === memoryId);
    const item = kind === "event" ? data.relationshipEvents.find(event => event.id === id)
      : memory?.[kind === "detail" ? "details" : "keyDialogues"]?.find((row: { id: string }) => row.id === id);
    if (item) Object.assign(item, {
      [kind === "event" ? "reason" : "text"]: result.text, userEdited: result.userEdited, hidden: result.hidden,
    });
    if (kind === "detail" && memory) {
      memory.detailCount = (memory.details ?? []).filter((detail: { hidden?: boolean }) => !detail.hidden).length;
    }
    // Server patchMemoryLine already clears translation_cache rows; drop only local entries to avoid redundant HTTP round-trips.
    if (kind === "dialogue") {
      const prefix = `${memoryId}:dialogue:`;
      for (const key of [...host.translations.keys()]) if (key.startsWith(prefix)) host.translations.delete(key);
      for (const key of [...host.translationRequested]) if (key.startsWith(prefix)) host.translationRequested.delete(key);
    } else if (kind === "detail") {
      host.translations.delete(`${memoryId}:detail:${id}`);
      host.translations.delete(`social-cognition:${id}`);
    } else {
      host.translations.delete(`relationship-event:${id}:reason`);
    }
  }

  async function handleClick(action: string, target: HTMLElement, event: MouseEvent) {
    if (action === "add-access-holder") {
      const list = root.querySelector(".access-holder-list");
      const index = Math.max(-1, ...Array.from(list?.querySelectorAll<HTMLInputElement>('input[name="holder"]') ?? []).map(input => Number(input.id.replace("access-holder-", "")))) + 1;
      list?.insertAdjacentHTML("beforeend", accessHolderRow("", "witnessed", index));
      list?.querySelector<HTMLInputElement>(`#access-holder-${index}`)?.focus();
      host.setDirty(true);
      return;
    }
    if (action === "remove-access-holder") {
      target.closest(".access-holder-row")?.remove();
      host.setDirty(true);
      root.querySelector<HTMLButtonElement>('[data-action="add-access-holder"]')?.focus();
      return;
    }
    if (action === "edit-detail-access") {
      // Selecting a quote for copying must not open its editor on pointer release.
      const selection = root.ownerDocument.getSelection();
      if (target.matches(".lines .subtitle") && event.detail > 0 && selection?.toString()
        && (target.contains(selection.anchorNode) || target.contains(selection.focusNode))) return;
      if (host.editorHasChanges() && !await host.confirmDiscard()) return;
      host.setDirty(false);
      timelineView.textEditing = undefined;
      timelineView.accessEditing = timelineView.accessEditing === target.dataset.detailId
        ? undefined : target.dataset.detailId ?? "";
      host.render();
      root.querySelector<HTMLElement>('#detail-access-form select[name="speaker"], #detail-access-form input[name="holder"]')?.focus();
      return;
    }
    if (action === "cancel-detail-access") {
      timelineView.accessEditing = undefined;
      host.setDirty(false);
      host.render();
      return;
    }
    const isDialogue = action.includes("dialogue");
    const kind = isDialogue ? "dialogue" : action.includes("event") ? "event" : "detail";
    if (!state.current || !canEdit(kind)) return;
    if (!isDialogue && host.editorHasChanges() && !await host.confirmDiscard()) return;
    const id = kind === "dialogue" ? target.dataset.dialogueId : kind === "event" ? target.dataset.eventId : target.dataset.detailId;
    if (action === "cancel-memory-line" || action.startsWith("edit-")) {
      const editing = action !== "cancel-memory-line";
      timelineView.textEditing = editing ? { id: id ?? "", kind: kind === "event" ? "event" : "detail" } : undefined;
      if (editing) timelineView.accessEditing = undefined;
      host.setDirty(false);
      host.render();
      const input = editing && root.querySelector<HTMLTextAreaElement>('#memory-line-form textarea');
      if (input) {
        input.style.height = `${input.scrollHeight}px`;
        input.focus();
      }
      return;
    }
    const hidden = action.startsWith("hide-");
    let rewriteStory: boolean | undefined;
    if (hidden && isDialogue) {
      if (!await host.confirm("기억 검색과 전달에서 빠져요. 나중에 되돌릴 수 있어요.", false, { title: "이 대사를 뺄까요?", confirm: "빼기" })) return;
      rewriteStory = false;
    } else if (hidden) {
      const title = kind === "detail" ? "이 세부 기억을 뺄까요?" : "이 관계 사건을 뺄까요?";
      const message = kind === "detail"
        ? "기억 검색과 전달에서 빠져요. 나중에 되돌릴 수 있어요."
        : "기억 검색과 전달에서 빠져요. 나중에 되돌릴 수 있어요. 이미 반영된 관계 수치는 그대로예요.";
      if (host.data.health?.capabilities?.memoryLineStoryRewriteOption) {
        const answer = await host.confirmHide(message, title);
        if (!answer.confirmed) return;
        rewriteStory = answer.rewriteStory;
      } else if (!await host.confirm(message, false, { title, confirm: "빼기" })) return;
    }
    target.setAttribute("disabled", "true");
    try {
      await saveMemoryLine(target.dataset.memoryId ?? "", id ?? "", kind, { hidden, rewriteStory });
      timelineView.textEditing = undefined;
      if (isDialogue) timelineView.accessEditing = undefined;
      host.setDirty(false);
      host.render();
    } catch (error) {
      target.removeAttribute("disabled");
      host.showError(error);
    }
  }

  async function submit(form: HTMLFormElement, values: Record<string, FormDataEntryValue>, chatId: string): Promise<string> {
    if (form.id === "memory-line-form") {
      await saveMemoryLine(form.dataset.memoryId ?? "", form.dataset.lineId ?? "",
        form.dataset.kind === "event" ? "event" : "detail", { text: String(values.text ?? "") });
      timelineView.textEditing = undefined;
      return "세부 기억을 저장했어요";
    }

    const memoryId = form.dataset.memoryId ?? "", detailId = form.dataset.detailId ?? "";
    const grants = Array.from(form.querySelectorAll<HTMLElement>(".access-holder-row")).map(row => ({
      name: row.querySelector<HTMLInputElement>('input[name="holder"]')!.value.trim(),
      basis: row.querySelector<HTMLSelectElement>('select[name="basis"]')!.value as import("@rcm/shared").ItemAccessBasis,
    })).filter(item => item.name);
    if (new Set(grants.map(item => item.name.normalize("NFKC").toLocaleLowerCase())).size !== grants.length) throw new Error("같은 인물을 두 번 입력하지 말아 주세요.");
    const holders = grants.map(item => item.name), bases = Object.fromEntries(grants.map(item => [item.name, item.basis]));
    const itemKind = form.dataset.itemKind as AccessEditorKind;
    const result = await saveMemoryAccess(client, state, chatId, memoryId, detailId, itemKind, {
      holders, bases,
      everyone: (form.elements.namedItem("detailAccessEveryone") as HTMLInputElement | null)?.checked ?? false,
      ...(itemKind === "dialogue" ? { speaker: String(values.speaker ?? "") } : {}),
    });
    const data = host.data;
    const items = itemKind === "memory" ? data.memories
      : itemKind === "promise" ? data.promises
      : itemKind === "physical_milestone" ? data.physicalIntimacy
      : data.memories.find(item => item.id === memoryId)?.[itemKind === "dialogue" ? "keyDialogues" : "details"];
    const detail = items?.find((item: { id: string }) => item.id === detailId);
    if (detail) {
      detail.access = result.access;
      detail.knownBy = result.knownBy;
      detail.knownByEveryone = result.access.everyone;
      if (itemKind === "dialogue") detail.speaker = result.speaker;
    }
    timelineView.accessEditing = undefined;
    return itemKind === "dialogue" ? "대사를 저장했어요" : "아는 인물과 인지 경로 저장됨";
  }

  return { handleClick, submit };
}
