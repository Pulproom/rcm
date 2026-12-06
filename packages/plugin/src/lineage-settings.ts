import { addLog, saveSettings } from "./settings.js";
import type { ChatLineageStatus, MemoryLanguage } from "@rcm/shared";
import type { PluginSettings, RuntimeState } from "./types.js";
import type { ServerClient } from "./api-client.js";
import { makePrepareRequest, readCurrentContext } from "./context.js";
import { isChatUpgrading, runBackgroundChatWrite } from "./activity-state.js";

export function lineageFailureMessage(error: unknown): string {
  const message = String(error);
  if (message.includes('SOURCE_SNAPSHOT_') || message.includes('HOST_SOURCE_')) return '전체 원문을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.';
  if (message.includes("TARGET_MEMORY_WORK_ACTIVE") || message.includes("Queued or active memory work must finish first")) return "지금 이 채팅의 기억을 정리하는 중이라, 끝난 뒤에 가져올 수 있어요.";
  if (message.includes("SOURCE_MEMORY_WORK_PENDING")) return "원본 채팅의 기억을 정리하고 있어요. 작업이 끝난 뒤에 가져와 주세요.";
  if (message.includes("PREVIEW_STALE") || message.includes("LINEAGE_PROBE_STALE")) return "확인하는 동안 채팅이나 작업 상태가 바뀌었어요. 다시 기억 가져오기를 눌러 확인해 주세요.";
  if (message.includes("TARGET_HAS_DERIVED_DATA")) return "현재 채팅에 기억이 생겼어요. 다시 확인하고 기존 기억을 교체할지 선택해 주세요.";
  if (message.includes("TARGET_INVENTORY_REQUIRED")) return "현재 채팅의 전체 원문을 확인하지 못했어요. 채팅을 다시 열고 시도해 주세요.";
  if (message.includes("different content") || message.includes("not in the same order")) return "같은 메시지의 내용이나 순서가 달라 기억을 연결할 수 없어요. 원본 채팅을 다시 확인해 주세요.";
  if (message.includes("At least two exact message IDs")) return "같은 대화의 메시지를 확인하지 못했어요. RCM ZIP 백업으로 가져와 주세요.";
  if (message.includes("not found")) return "가져올 채팅이나 기억을 찾지 못했어요. 채팅 목록을 새로 확인해 주세요.";
  if (message.includes("LINEAGE_CYCLE") || message.includes("must be different")) return "이 채팅을 원본으로 연결할 수 없어요. 다른 원본 채팅을 선택해 주세요.";
  if (message.includes("LINEAGE_ALREADY_APPLIED") || message.includes("LINEAGE_CHOICE_NOT_PENDING")) return "이미 기억 이어받기 선택이 처리됐어요. 현재 상태를 다시 확인해 주세요.";
  return "기억 가져오기를 완료했는지 확인하지 못했어요. 서버 연결과 현재 채팅 상태를 확인한 뒤 다시 시도해 주세요.";
}

export function needsOpenedChatResolution(state: RuntimeState, calibration: { status: string; locked?: boolean } | undefined, lineage: ChatLineageStatus | undefined): boolean {
  return Boolean(state.current) && !state.current?.hostIdentity && !calibration?.locked && lineage?.status === "none"
    && currentLineageOperation(state)?.status !== "failed"
    && ["unseeded", "awaiting_setup", "queued", "awaiting_confirmation", "failed", "ready", "skipped"].includes(calibration?.status ?? "")
    && (state.chatOpen?.key !== `${state.settings.serverUrl}\0${state.current!.chatId}` || !state.chatOpen.resolved);
}

export function currentLineageOperation(state: RuntimeState): RuntimeState["lineageOperation"] {
  return state.lineageOperation?.chatId === state.current?.chatId
    && (!state.lineageOperation?.serverUrl || state.lineageOperation.serverUrl === state.settings.serverUrl) ? state.lineageOperation : undefined;
}

export function hasFreshChatStatus(state: RuntimeState): boolean {
  return !state.statusStale && state.statusScope?.chatId === state.current?.chatId && state.statusScope?.serverUrl === state.settings.serverUrl;
}

type LineageResult = { lineage: ChatLineageStatus; memoryLanguage?: MemoryLanguage; initialCalibration?: NonNullable<RuntimeState["statusSummary"]>["initialCalibration"] };

/** A timeout ends the HTTP wait, not the server transaction. Accept its later receipt. */
export function reconcileLineageOperation(state: RuntimeState, chatId: string, lineage?: ChatLineageStatus): void {
  const operation = currentLineageOperation(state);
  if (!operation || operation.chatId !== chatId || operation.status !== 'failed' || !lineage) return;
  const previous = operation.previousLineage;
  const completed = operation.kind === 'open' ? true
    : lineage.status === 'inherited' && lineage.parentChatId === operation.parentChatId
      && (previous?.status !== 'inherited' || (lineage.appliedAt ?? 0) > (previous.appliedAt ?? 0));
  if (completed) {
    if (operation.kind === 'open') state.chatOpen = { key: `${state.settings.serverUrl}\0${chatId}`, resolved: true };
    state.lineageOperation = undefined;
    if (operation.kind !== 'transfer' && lineage.status === 'inherited' && lineage.parentChatId) {
      void inheritLineageSettings(state,chatId,lineage.parentChatId);
    }
  }
}

export function syncLineageActivity(state: RuntimeState, chatId: string, lineage: ChatLineageStatus, initialCalibration?: LineageResult["initialCalibration"]): void {
  if (state.current?.chatId !== chatId) return;
  state.statusScope = { chatId, serverUrl: state.settings.serverUrl };
  state.statusStale = false;
  if (state.current.hostIdentity && ['choice_required', 'ambiguous'].includes(lineage.status)) lineage = { status: 'none' };
  reconcileLineageOperation(state,chatId,lineage);
  state.statusSummary = {
    ...(state.statusSummary ?? { queuedJobs: 0, failedJobs: 0, pendingReviews: 0, pendingEmbeddings: 0, failedEmbeddings: 0 }),
    lineage, ...(initialCalibration ? { initialCalibration } : {}),
  };
  state.activityReady = true;
  // Invalidate older status polls before publishing the mutation response.
  state.publishStatusSummary?.();
}

/** Publish the mutation itself; dashboard refresh and the next poll are observers. */
export async function runLineageOperation(state: RuntimeState, chatId: string, kind: "open" | "select" | "transfer", action: () => Promise<LineageResult>, parentChatId?: string): Promise<void> {
  if (currentLineageOperation(state)?.status === "running") return;
  const serverUrl = state.settings.serverUrl;
  const operation: NonNullable<RuntimeState["lineageOperation"]> = { chatId, serverUrl, kind, status: "running", previousLineage:state.statusSummary?.lineage, ...(parentChatId ? { parentChatId } : {}) };
  state.lineageOperation = operation;
  state.publishActivity?.();
  try {
    const result = await action();
    if (state.current?.chatId !== chatId || state.settings.serverUrl !== serverUrl || state.lineageOperation !== operation) return;
    state.lineageOperation = undefined;
    syncLineageActivity(state, chatId, result.lineage, result.initialCalibration);
    if (kind !== 'transfer' && result.lineage.status === "inherited" && result.lineage.parentChatId) {
      await inheritLineageSettings(state, chatId, result.lineage.parentChatId, result.memoryLanguage);
    }
  } catch (error) {
    if (kind === "open" && isChatUpgrading(error)) {
      if (state.lineageOperation === operation) { state.lineageOperation = undefined; state.publishActivity?.(); }
      throw error;
    }
    addLog(state.logs, "error", `Lineage operation failed: ${String(error)}`, "LINEAGE_OPERATION_FAILED");
    if (state.current?.chatId === chatId && state.settings.serverUrl === serverUrl && state.lineageOperation === operation) {
      state.statusStale = true;
      state.lineageOperation = { ...operation, status: "failed", error: kind === 'open' ? '채팅 상태를 확인하지 못했어요. 연결 후 다시 확인해 주세요.' : lineageFailureMessage(error) };
      state.publishActivity?.();
    }
    throw error;
  }
}

/** Shared by host selection polling and dashboard entry; never captures a prompt. */
export async function resolveOpenedChat(state: RuntimeState, client: ServerClient): Promise<void> {
  const chatId = state.current?.chatId;
  if (!chatId) return;
  await runBackgroundChatWrite(state, chatId, "open", async () => {
    if (state.current?.chatId !== chatId) return;
    const key = `${state.settings.serverUrl}\0${chatId}`;
    if (state.chatOpen?.key === key) return state.chatOpen.pending;
    let sourceHeld = false;
    const pending = runLineageOperation(state, chatId, "open", async () => {
      const context = await readCurrentContext(state);
      if (context.chatId !== chatId || key !== `${state.settings.serverUrl}\0${state.current?.chatId}`) throw new Error("Chat changed before lineage resolution");
      const result = await client.request<LineageResult & { sourceChangeHeld?: string }>(
        `/v1/chats/${encodeURIComponent(chatId)}/open`, {
          method: "POST", body: JSON.stringify({ ...makePrepareRequest(context, 0, { deferExtraction: true }), workerId: state.workerId }),
        }, 60_000);
      sourceHeld = Boolean(result.sourceChangeHeld);
      return result;
    });
    const opening: NonNullable<RuntimeState["chatOpen"]> = { key, pending };
    state.chatOpen = opening;
    try {
      await pending;
      if (sourceHeld) { if (state.chatOpen === opening) state.chatOpen = undefined; }
      else opening.resolved = true;
    }
    catch (error) { if (state.chatOpen === opening) state.chatOpen = undefined; throw error; }
  });
}

export async function inheritLineageSettings(state: RuntimeState, target: string | { chatId: string }, parentId: string, inheritedMemoryLanguage?: MemoryLanguage): Promise<void> {
  const chatId = typeof target === "string" ? target : target.chatId;
  if (inheritedMemoryLanguage) {
    state.activeMemoryLanguages = { ...state.activeMemoryLanguages, [chatId]: inheritedMemoryLanguage };
    if (state.current?.chatId === chatId) state.current.memoryLanguage = inheritedMemoryLanguage;
  }
  await stageLineageSettings(state, chatId, parentId).commit();
}

type LineageSetting = "chatEnabled" | "profiles" | "includeUserMessages" | "upcomingOccasions" | "pairProgress"
  | "memoryOnlyInjection" | "extractionGroupTurns" | "memoryLanguages" | "memoryBudgets" | "narrationViewpoint" | "statusClock";

/** Stage explicit parent choices once; absent entries continue to follow common settings. */
export function stageLineageSettings(state: RuntimeState, chatId: string, parentId: string) {
  const settings = { ...state.settings };
  const pending: Array<() => void> = [];
  const applied = state.settings.lineageSettingsFrom[chatId] === parentId;
  const copy = <Key extends LineageSetting>(key: Key): void => {
    const record = state.settings[key];
    if (applied || Object.hasOwn(record, chatId) || !Object.hasOwn(record, parentId)) return;
    const value = structuredClone(record[parentId]);
    Object.assign(settings, { [key]: { ...record, [chatId]: value } });
    pending.push(() => { if (!Object.hasOwn(state.settings[key], chatId)) Object.assign(state.settings[key], { [chatId]: value }); });
  };
  for (const key of ["chatEnabled", "profiles", "includeUserMessages", "upcomingOccasions", "pairProgress", "memoryOnlyInjection",
    "extractionGroupTurns", "memoryLanguages", "memoryBudgets", "narrationViewpoint", "statusClock"] as const) copy(key);
  if (!applied) settings.lineageSettingsFrom = { ...settings.lineageSettingsFrom, [chatId]: parentId };
  return { settings, async commit(): Promise<void> {
    if (applied || state.settings.lineageSettingsFrom[chatId] === parentId) return;
    for (const write of pending) write();
    state.settings.lineageSettingsFrom[chatId] = parentId;
    try { await saveSettings(state.settings); }
    catch { addLog(state.logs, "warn", "Lineage setting persistence failed: [오류 원문 제외]", "LINEAGE_SETTINGS_SAVE_FAILED"); }
  } };
}
