import type { ServerClient } from "../api-client.js";
import type { DashboardData } from "../dashboard.js";

import { reconciliationTarget } from "@rcm/shared";
export { reconciliationTarget } from "@rcm/shared";

/** `answer` and `editingId` belong to one record, so another record never inherits them. */
export type AttentionViewState = { selectedId: string; query: string; mobileDetail: boolean; startGroup?: "line"; answer?: { id: string; value: string }; editingId?: string };
type AttentionData = Pick<DashboardData, "reconciliationReviews" | "extractionAudits">;

/** Hydrate only the record whose reader is open; list candidates stay compact. */
export async function loadAttentionDetail(client: Pick<ServerClient, 'request'>, chatId: string, data: AttentionData, selectedId: string): Promise<void> {
  const review = data.reconciliationReviews.find(item => `duplicate:${item.id}` === selectedId);
  const audit = data.extractionAudits.find(item => `audit:${item.id}` === selectedId || (item.smallReviews ?? []).some((candidate: any) => `small:${item.id}:${candidate.id}` === selectedId));
  const item = review ?? audit;
  if (!item || item.detailsLoaded !== false || item.detailLoading || item.detailError) return;
  item.detailLoading = true;
  try {
    const detail = await client.request<any>(`/v1/chats/${encodeURIComponent(chatId)}/${review ? 'reconciliation-reviews' : 'extraction-audits'}/${encodeURIComponent(item.id)}`);
    Object.assign(item,detail,{detailsLoaded:true});
  } catch (error) { item.detailError = String(error); }
  finally { item.detailLoading = false; }
}
type AttentionMutationAction = "resolve-reconciliation" | "resolve-small-review" | "resolve-small-review-bulk" | "retry-extraction-audit" | "resolve-conflict";
type ReconciliationResolution = "merge" | "distinct" | "update" | "discard";
type MutationResult = { kind: "reconciliation"; reviewId: string; resolution: ReconciliationResolution }
  | { kind: "small" | "audit" | "conflict" };

export const createAttentionView = (): AttentionViewState => ({ selectedId: "", query: "", mobileDetail: false });

export function isAttentionMutationAction(action: string | undefined): action is AttentionMutationAction {
  return ["resolve-reconciliation", "resolve-small-review", "resolve-small-review-bulk", "retry-extraction-audit", "resolve-conflict"].includes(action ?? "");
}

export interface AttentionController {
  /** Entering the tab starts a fresh list; `line` puts the reader on 대사와 이름 first. */
  open(group?: string): void;
  applySearch(): void;
  handleViewAction(action: string | undefined, target: HTMLElement): boolean;
  mutate(action: AttentionMutationAction, target: HTMLElement, chat: string, data: AttentionData,
    showSmallReviewSaved: (message: string) => void): Promise<MutationResult | undefined>;
}

/** The caller keeps the shared refresh, dirty-form and error boundaries. */
export function createAttentionController(view: AttentionViewState, root: HTMLElement,
  render: () => void, client: Pick<ServerClient, "request">, syncSources: (chatId: string) => Promise<void>): AttentionController {
  /** A two-way button names its answer; 저장 sends the picked row. */
  const answerOf = (target: HTMLElement, kind: "duplicate" | "conflict"): string | undefined => target.dataset.resolution
    ?? (view.answer?.id === `${kind}:${target.dataset.id}` ? view.answer?.value : undefined);
  return {
    open(group) {
      Object.assign(view, { selectedId: "", query: "", mobileDetail: false, startGroup: group === "line" ? group : undefined, answer: undefined, editingId: undefined });
    },
    applySearch() {
      const query = view.query.trim().toLocaleLowerCase();
      let visible = 0;
      root.querySelectorAll<HTMLElement>("[data-attention-row]").forEach((row) => {
        const match = !query || Boolean(row.textContent?.toLocaleLowerCase().includes(query));
        row.hidden = !match;
        if (match) visible += 1;
      });
      root.querySelectorAll<HTMLElement>("[data-attention-group]").forEach((group) => { group.hidden = !group.querySelector("[data-attention-row]:not([hidden])"); });
      const empty = root.querySelector<HTMLElement>("[data-attention-search-empty]");
      if (empty) empty.hidden = !query || visible > 0;
    },
    handleViewAction(action, target) {
      if (action === "choose-answer") {
        // The answer is kept here, not redrawn: the picked radio stays put and only the button wakes up.
        const input = target as HTMLInputElement;
        input.checked = true;
        view.answer = { id: root.querySelector<HTMLElement>("[data-attention-detail]")?.dataset.attentionDetail ?? view.selectedId, value: input.value };
        const save = root.querySelector<HTMLButtonElement>('[data-needs-choice="true"]');
        if (save) save.disabled = false;
        return true;
      }
      if (action === "edit-review") {
        view.editingId = target.dataset.id;
      } else if (action === "attention-later") {
        const rows = [...root.querySelectorAll<HTMLElement>("[data-attention-row]")].filter((row) => !row.hidden);
        const at = rows.findIndex((row) => row.getAttribute("aria-current") === "true");
        view.selectedId = rows[at + 1]?.dataset.id ?? rows[0]?.dataset.id ?? "";
        view.mobileDetail = false;
        view.editingId = undefined;
      } else if (action === "select-attention") {
        view.selectedId = target.dataset.id ?? "";
        view.editingId = undefined;
        view.mobileDetail = Boolean(view.selectedId);
      } else if (action === "attention-back") {
        view.mobileDetail = false;
        view.editingId = undefined;
      } else return false;
      render();
      if (action === "edit-review") root.querySelector<HTMLElement>(".reconciliation-edit :is(input, textarea)")?.focus({ preventScroll: true });
      return true;
    },
    async mutate(action, target, chat, data, showSmallReviewSaved) {
      if (action === "resolve-reconciliation") {
        const reviewId = target.dataset.id ?? "";
        const resolution = answerOf(target, "duplicate") as ReconciliationResolution | undefined;
        if (!resolution) return;
        const review = data.reconciliationReviews.find((item) => item.id === reviewId);
        if (!review) return;
        const targetId = resolution === "merge" || resolution === "update" ? reconciliationTarget(review)?.id : undefined;
        if ((resolution === "merge" || resolution === "update") && (!targetId || target.dataset.targetId !== targetId)) return;
        const form = root.querySelector<HTMLFormElement>(`.reconciliation-edit[data-review-id="${CSS.escape(reviewId)}"]`);
        const values = form ? new FormData(form) : undefined;
        const editedItem = { ...review.incoming };
        if (values) {
          if (review.itemKind === "memory") { editedItem.title = String(values.get("canonicalTitle") ?? editedItem.title); editedItem.content = String(values.get("canonicalContent") ?? editedItem.content); }
          else if ("value" in editedItem) editedItem.value = String(values.get("canonicalValue") ?? editedItem.value);
          else editedItem.content = String(values.get("canonicalValue") ?? editedItem.content);
        }
        await client.request(`/v1/chats/${chat}/reconciliation-reviews/${encodeURIComponent(reviewId)}`, { method: "PATCH", body: JSON.stringify({ action: resolution, targetId, editedItem }) });
        return { kind: "reconciliation", reviewId, resolution };
      }
      if (action === "resolve-small-review" || action === "resolve-small-review-bulk") {
        const visibleIds = new Set([...root.querySelectorAll<HTMLElement>("[data-attention-row]")].filter(row => !row.hidden).map(row => row.dataset.id));
        const items = action === "resolve-small-review-bulk"
          ? data.extractionAudits.flatMap(audit => (audit.smallReviews ?? []).filter((item: any) => item.status === "pending" && (target.dataset.resolution !== "keep_as_written" || (item.kind === "dialogue" || item.kind === "passage") && item.canKeepAsWritten) && visibleIds.has(`small:${audit.id}:${item.id}`)).map((item: any) => ({auditId: audit.id, candidateId: item.id})))
          : [{auditId: target.dataset.auditId, candidateId: target.dataset.id}];
        if (!items.length) return;
        if (target.dataset.needsChoice === "true") {
          if (view.answer?.id !== `small:${items[0]!.auditId}:${items[0]!.candidateId}`) return;
          Object.assign(items[0]!, { sourceChoiceId: view.answer.value });
        }
        if (target.dataset.resolution === 'retry') await syncSources(decodeURIComponent(chat));
        const response = await client.request<{items: Array<{message: string; status?: string; reason?:string}>; counts?:{kept:number;pending:number;missingSource:number;skipped:number;stale:number}}>(`/v1/chats/${chat}/small-reviews/resolve`, {method: "POST", body: JSON.stringify({items, action: target.dataset.resolution})});
        items.forEach((selection, index) => {
          const saved = response.items[index];
          const candidate = data.extractionAudits.find(audit => audit.id === selection.auditId)?.smallReviews?.find((item: any) => item.id === selection.candidateId);
          if (candidate && saved?.status) candidate.status = saved.status;
        });
        if (target.dataset.resolution === "keep_as_written" && action === "resolve-small-review-bulk" && response.counts) {
          const {kept,pending,missingSource,stale} = response.counts;
          showSmallReviewSaved([
            kept ? `${kept}개를 남겼어요.` : "",
            missingSource ? `${missingSource}개는 원문 위치가 없어 남겨 뒀어요.` : "",
            pending > missingSource ? `${pending - missingSource}개는 확인이 필요해 남겨 뒀어요.` : "",
            stale ? `${stale}개는 원문이 바뀌어 닫았어요.` : "",
          ].filter(Boolean).join(" ") || "후보를 처리했어요.");
        } else showSmallReviewSaved(response.items[0]?.message ?? "후보를 처리했어요.");
        if (target.dataset.resolution === "keep_as_written" && action !== "resolve-small-review-bulk" && response.items[0]?.status === "pending") return;
        view.mobileDetail = false;
        view.selectedId = "";
        return { kind: "small" };
      }
      if (action === "retry-extraction-audit") {
        const auditId = target.dataset.id ?? "";
        await syncSources(decodeURIComponent(chat));
        await client.request(`/v1/chats/${chat}/extraction-audits/${encodeURIComponent(auditId)}/retry`, { method: "POST" });
        return { kind: "audit" };
      }
      const resolution = answerOf(target, "conflict");
      if (!resolution) return;
      await client.request(`/v1/chats/${chat}/conflicts/${encodeURIComponent(target.dataset.id ?? "")}`, { method: "PATCH", body: JSON.stringify({ resolution }) });
      return { kind: "conflict" };
    },
  };
}
