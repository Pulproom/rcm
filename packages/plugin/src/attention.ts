import { syncCurrentSourceLedger } from './context.js';
import { cachedSourceReceipt } from './api-client.js';
import { setupPickerNeeded } from "./setup-sources.js";
import { currentLineageOperation, hasFreshChatStatus } from "./lineage-settings.js";
import { sourceRecoverySummary, operationLabel } from "@rcm/shared";
import { modelResponseFailureDetail } from "./support-diagnostics.js";
import { RISU_AUXILIARY_AUTH_FAILURE_MESSAGE } from "@rcm/shared";
import type { RuntimeState } from "./types.js";
import type { ServerClient } from "./api-client.js";
import { addLog, isChatMemoryEnabled, saveSettings } from "./settings.js";
import { describeServerConnectionIssue, isServerConnectionReady, noteServerConnectionFailure, SERVER_RESPONSE_DELAYED } from "./connection.js";
import { latestVisibleCompletedTiming, TIMING_COMPLETION_VISIBLE_MS, timingsForChat, type TimingEvent } from "./timing.js";
import { pluginUpdateNeeded } from "./updates.js";
import { quizEntryButton, quizReloadRow, quizViewHtml } from "./quiz-chip.js";
import type { QuizNextResponse } from "@rcm/shared";
import type { QuizView } from "./quiz-chip.js";
import { QuizSession } from "./quiz-session.js";

const BUTTON_ID = "risu-cognitive-memory-open";
export const MEMORY_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 8a8.5 8.5 0 1 0 .5 7"/><path d="M16 9a4.5 4.5 0 1 0 .4 5"/><path d="M12 12 19.5 8"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19.5" cy="8" r="1.6" fill="currentColor" stroke="none"/></svg>';
const ALERT_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e2735d" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2.8 19h18.4L12 3Z"/><path d="M12 9v4m0 3h.01"/></svg>';
const WIDGET_SELECTOR = '[x-rcm-status-widget="true"]';
const WIDGET_STYLE_SELECTOR = '[x-rcm-status-style="true"]';

/** The chip's tokens, inlined because it lives in the host page. */
export type ChipSkin = {
  screen: string; button: string; hover: string; rule: string; border: string; ink: string; ink2: string; ink3: string;
  accent: string; accentInk: string; accentHover: string; wait: string; cut: string; ok: string; sans: string;
  radius: string; radiusOpen: string; buttonRadius: string; buttonAlign: string; shadow: string; backdrop: string;
};
const PHONE_SANS = '-apple-system,BlinkMacSystemFont,"SF Pro Text","Pretendard Variable",Pretendard,"Pretendard JP","Noto Sans JP","Noto Sans SC",system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const PHONE_CHIP_LIGHT: ChipSkin = {
  screen: "rgba(255,255,255,.8)", button: "rgba(118,118,128,.12)", hover: "rgba(118,118,128,.2)", rule: "rgba(60,60,67,.18)", border: ".5px solid rgba(0,0,0,.08)",
  ink: "#000000", ink2: "rgba(60,60,67,.85)", ink3: "#6C6C70", accent: "#007AFF", accentInk: "#ffffff", accentHover: "#0A6CE0", wait: "#FF9500", cut: "#FF3B30", ok: "#34C759",
  sans: PHONE_SANS, radius: "50%", radiusOpen: "16px", buttonRadius: "10px", buttonAlign: "center", shadow: "0 10px 30px -8px rgba(0,0,0,.28)", backdrop: "blur(24px) saturate(1.8)",
};
const PHONE_CHIP_DARK: ChipSkin = {
  screen: "rgba(30,30,32,.8)", button: "rgba(118,118,128,.24)", hover: "rgba(118,118,128,.36)", rule: "rgba(84,84,88,.6)", border: ".5px solid rgba(255,255,255,.12)",
  ink: "#ffffff", ink2: "rgba(235,235,245,.82)", ink3: "rgba(235,235,245,.6)", accent: "#0A84FF", accentInk: "#ffffff", accentHover: "#3395FF", wait: "#FF9F0A", cut: "#FF453A", ok: "#30D158",
  sans: PHONE_SANS, radius: "50%", radiusOpen: "16px", buttonRadius: "10px", buttonAlign: "center", shadow: "0 10px 30px -8px rgba(0,0,0,.6)", backdrop: "blur(24px) saturate(1.8)",
};
export function chipSkin(settings: Pick<RuntimeState["settings"], "dashboardTheme">): ChipSkin {
  return settings.dashboardTheme === "light" ? PHONE_CHIP_LIGHT : PHONE_CHIP_DARK;
}
const chipSkinKey = (settings: Pick<RuntimeState["settings"], "dashboardTheme">): string => settings.dashboardTheme;
const STATUS_ICON_PATHS: Record<"ok" | "wait" | "bad" | "off", string> = {
  ok: '<path d="M5 12.5 9.5 17 19 7.5"/>',
  wait: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bad: '<path d="M12 3 2.8 19h18.4L12 3Z"/><path d="M12 9v4m0 3h.01"/>',
  off: '<circle cx="12" cy="12" r="8"/><path d="M6.3 6.3 17.7 17.7"/>',
};
export const STATUS_TIMED_ATTRIBUTE = "x-rcm-status-timed";
export const STATUS_ROW_TIMED_ATTRIBUTE = "data-rcm-status-row-timed";
export const STATUS_ELAPSED_SELECTOR = '[data-rcm-status-elapsed="true"]';

export function statusElapsedSeconds(startedAt: number, observedAt = Date.now()): number {
  return Math.max(0, Math.floor((observedAt - startedAt) / 1_000));
}

export function statusElapsedLabel(startedAt: number, observedAt = Date.now()): string {
  return `${statusElapsedSeconds(startedAt, observedAt)}초`;
}

export function completedTimingSeconds(elapsedMs = 0): string {
  return `${(Math.max(0, elapsedMs) / 1_000).toFixed(1)}초`;
}

export function shouldShowStatusWidget(state: RuntimeState, dashboardHidden = false): boolean {
  if (state.upgradeBlocked && (!state.current || state.upgradeBlocked.chatId === state.current.chatId)) return true;
  if (state.pendingPrepare?.visible) return true;
  return state.settings.statusWidgetVisible !== false && !dashboardHidden && !!state.current && isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId);
}

function widgetUpgradeLock(state: RuntimeState) {
  return state.upgradeBlocked && (!state.current || state.upgradeBlocked.chatId === state.current.chatId)
    ? state.upgradeBlocked.lock : state.statusSummary?.upgrade?.lock;
}

export interface FloatingWidgetState { kind: string; label: string; detail: string; startedAt?: number; expiresAt?: number }

export function otherChatMemoryWork(state: RuntimeState, worker = state.serverWorker) {
  if (state.currentJob?.kind !== 'quiz' && state.currentJob?.chatId === state.current?.chatId) return undefined;
  if (worker?.activeJob?.chatId === state.current?.chatId && worker?.activeJob) return undefined;
  const job = worker?.activeJob ?? worker?.otherChatActiveJob;
  return job?.chatId && job.chatId !== state.current?.chatId ? job : undefined;
}

export function manualRetryState(state: RuntimeState, pending = state.statusSummary?.progress?.manualRetry === true, running?: boolean): FloatingWidgetState | undefined {
  if (!pending) return undefined;
  const current = state.current?.chatId;
  const active = running ?? Boolean(current && (state.currentJob?.chatId === current && state.currentJob?.kind !== "quiz"
    || state.serverWorker?.activeJob?.chatId === current && (state.serverWorker?.activeCalls ?? 0) > 0));
  if (state.settings.workerPaused || state.serverWorker?.state === "paused") return {
    kind: "paused", label: "다시 시도 대기 중", detail: "기억 처리가 일시정지되어 있어요. 처리 재개를 눌러 주세요.",
  };
  if (state.settings.extractionEngine === "risu" && state.mainGeneration && state.mainGeneration.expiresAt > Date.now()) return {
    kind: "queued", label: "다시 시도 대기 중", detail: "메인 응답이 끝나면 다시 시도해요",
  };
  return active ? { kind: "running", label: "다시 시도 중", detail: "실패했던 기억 작업을 다시 처리하고 있어요." }
    : { kind: "queued", label: "다시 시도 대기 중", detail: "작업이 시작되기를 기다리고 있어요." };
}

interface FloatingTimingRow { id: string; label: string; startedAt: number }

function completedTimingState(event: TimingEvent): FloatingWidgetState {
  const failed = event.outcome === "failed";
  const base = event.kind === "automatic_injection"
    ? event.outcome === "reused" ? "준비된 기억 재사용" : "전체 기억 준비"
    : event.label.replace(/ 호출$/, "");
  return {
    kind: failed ? "error" : "completed",
    label: `${base} ${failed ? "실패" : "완료"} · ${completedTimingSeconds(event.elapsedMs)}`,
    detail: failed ? "작업을 완료하지 못했어요. 자세한 상태는 대시보드에서 확인해 주세요." : "요청한 기억 작업을 마쳤어요.",
    expiresAt: (event.completedAt ?? 0) + TIMING_COMPLETION_VISIBLE_MS,
  };
}

export const auxiliaryPurposeLabel = operationLabel;

function activeGroupSuffix(state: RuntimeState, event?: { purpose: string; groupOrdinal?: number; groupTotal?: number }): string {
  if (event?.groupOrdinal && event.groupTotal) return ` ${event.groupOrdinal}/${event.groupTotal}`;
  if (event && !["extraction", "extraction_repair", "audit", "audit_repair", "reconciliation", "reconciliation_repair", "state_response_repair"].includes(event.purpose)) return "";
  const progress = liveBackfillProgress(state);
  return progress?.activeGroupOrdinal && progress.activeGroupTotal
    ? ` ${progress.activeGroupOrdinal}/${progress.activeGroupTotal}`
    : "";
}

function activeAuxiliaryLabel(state: RuntimeState, event: { purpose: string; groupOrdinal?: number; groupTotal?: number }): string {
  return `${auxiliaryPurposeLabel(event.purpose)}${activeGroupSuffix(state, event)}`;
}

export function activeStatusTimingRows(state: RuntimeState): FloatingTimingRow[] {
  return [
    ...timingsForChat(state, state.current?.chatId)
      .filter((event) => event.outcome === "running")
      .map((event) => ({ id: `local:${event.id}`, label: event.label, startedAt: event.startedAt })),
    ...(state.serverWorker?.auxiliaryCalls ?? [])
      .filter((event) => event.outcome === "running")
      .map((event) => ({ id: `server:${event.id}`, label: activeAuxiliaryLabel(state, event), startedAt: event.startedAt })),
  ].sort((left, right) => right.startedAt - left.startedAt).slice(0, 6);
}

export function statusTimingKey(state: RuntimeState): string {
  return activeStatusTimingRows(state).map((event) => `${event.id}\u0000${event.label}\u0000${event.startedAt}`).join("\u0001");
}

export function statusVisualKey(state: FloatingWidgetState): string {
  return `${state.kind}\u0000${state.label}\u0000${state.detail}`;
}

export function statusDragStarted(startX: number, startY: number, currentX: number, currentY: number): boolean {
  return Math.hypot(currentX - startX, currentY - startY) >= 6;
}

export function statusPointerRegion(x: number, y: number, width: number, headerHeight = 36): "toggle" | "header" | undefined {
  if (y < 0 || y > headerHeight || x < 0 || x > width) return undefined;
  return x >= width - headerHeight ? "toggle" : "header";
}

export function statusPointInRect(x: number, y: number, rect: { left: number; right: number; top: number; bottom: number }): boolean {
  return Number.isFinite(x) && Number.isFinite(y) && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

export function statusWidgetWidth(expanded: boolean, viewportWidth: number): number {
  return Math.max(0, Math.min(expanded ? 232 : 32, viewportWidth - 16));
}

export function clampStatusPosition(left: number, top: number, viewportWidth: number, viewportHeight: number, widgetWidth = 32, widgetHeight = 32): { left: number; top: number } {
  const right = Math.max(8, viewportWidth - Math.max(32, widgetWidth) - 8);
  const bottom = Math.max(8, viewportHeight - Math.max(32, widgetHeight) - 8);
  return { left: Math.max(8, Math.min(right, left)), top: Math.max(8, Math.min(bottom, top)) };
}

function activeBackfillStage(state: RuntimeState): string | undefined {
  return state.currentJob?.phase ?? state.serverWorker?.phase ?? state.serverWorker?.activeJob?.kind;
}

function progressLabel(state: RuntimeState, stage = activeBackfillStage(state)): string {
  const progress = liveBackfillProgress(state);
  if (!progress?.totalGroups) return "";
  return ["first_extraction", "post_extraction_audit", "state_reconciliation", "storing", "retrying"].includes(stage ?? "") && progress.activeGroupOrdinal && progress.activeGroupTotal
    ? ` · ${progress.activeGroupOrdinal}/${progress.activeGroupTotal}`
    : ` · 완료 ${progress.processedGroups}/${progress.totalGroups}`;
}

function progressDetail(state: RuntimeState, fallback: string, activeStage = activeBackfillStage(state)): string {
  const progress = liveBackfillProgress(state);
  if (!progress?.totalGroups) return fallback;
  const stage = activeStage ? ` · ${operationLabel(activeStage)}` : "";
  const groupPosition = ["first_extraction", "post_extraction_audit", "state_reconciliation", "storing", "retrying"].includes(activeStage ?? "") && progress.activeGroupOrdinal && progress.activeGroupTotal
    ? `현재 묶음 ${progress.activeGroupOrdinal}/${progress.activeGroupTotal}`
    : `완료 ${progress.processedGroups}/${progress.totalGroups}`;
  return `${groupPosition}${stage} · 기억 ${progress.memories}개 · 세부 ${progress.details}개`;
}

function liveBackfillProgress(state: RuntimeState): NonNullable<NonNullable<RuntimeState["statusSummary"]>["progress"]> | undefined {
  const progress = state.statusSummary?.progress;
  return progress?.backfillRunId && progress.runComplete !== true ? progress : undefined;
}

function stageProgressDetail(state: RuntimeState, stage: "ledger" | "relationship" | "story", fallback: string): string {
  const progress = liveBackfillProgress(state);
  if (!progress) return fallback;
  if (stage === "ledger" && (progress.ledgerTotal ?? 0) > 0) {
    return `마지막 장부 대조 ${progress.ledgerProcessed ?? 0}/${progress.ledgerTotal} · 겹치거나 교체된 상태를 확인하고 있어요.`;
  }
  if (stage === "relationship" && (progress.relationshipTotal ?? 0) > 0) {
    return `관계 상태 ${progress.relationshipProcessed ?? 0}/${progress.relationshipTotal} · 인물 사이의 최신 상태를 반영하고 있어요.`;
  }
  if (stage === "story" && (progress.storyTotal ?? 0) > 0) {
    return `줄거리 ${progress.storyProcessed ?? 0}/${progress.storyTotal} · 완료된 기억을 장면과 이야기 흐름에 반영하고 있어요.`;
  }
  return fallback;
}

function activeStartedAt(state: RuntimeState): number | undefined {
  if (state.currentJob?.kind !== "quiz" && state.currentJob?.startedAt && state.currentJob.chatId === state.current?.chatId) return state.currentJob.startedAt;
  const active = state.serverWorker?.activeJob;
  return active && (!active.chatId || active.chatId === state.current?.chatId) ? active.startedAt : undefined;
}

export function widgetState(state: RuntimeState): FloatingWidgetState {
  const upgrade = widgetUpgradeLock(state);
  if (upgrade) return {kind:'upgrade',label:upgrade.phase === 1 ? `새 버전으로 다시 만드는 중 · ${upgrade.done}/${upgrade.total}` : '마무리하는 중 · 줄거리와 검색 정리',
    detail:upgrade.phase === 1 ? '보내기를 잠시 막았어요. 기억을 새 버전으로 다시 만드는 중이에요. 다른 채팅은 그대로 쓸 수 있어요.' : '거의 끝났어요. 끝나면 다시 보내 주세요.'};
  if (state.pendingPrepare?.visible) return { kind: "prepare-choice", label: "기억 준비 중", detail: "기다리면 기억을 담아 보내요. 3분이 지나도 끝나지 않으면 보내지 않아요.", startedAt: state.pendingPrepare.startedAt };
  const summary = state.statusSummary ?? { queuedJobs: 0, failedJobs: 0, pendingReviews: 0, pendingEmbeddings: 0, failedEmbeddings: 0 };
  if (state.current && !isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId)) return { kind: "disabled", label: "꺼짐", detail: state.settings.characterEnabled[state.current.characterId] === false ? "이 캐릭터에서는 RCM을 쓰지 않아요." : "현재 채팅에서는 새 기억 동기화·추출·도구 호출을 사용하지 않아요." };
  const lineageOperation = currentLineageOperation(state);
  if (lineageOperation?.kind === 'open') return lineageOperation.status === 'running'
    ? { kind: 'checking', label: '채팅 상태 확인 중', detail: '서버에서 현재 채팅을 확인하고 있어요.' }
    : { kind: 'connection', label: '채팅 상태 확인 필요', detail: '연결 후 현재 채팅을 다시 확인해 주세요.' };
  if (lineageOperation) return lineageOperation.status === "running"
    ? { kind: "running", label: "기억 이어받는 중", detail: "원본을 확인하고 기억을 가져오고 있어요. 대화가 길면 조금 걸려요." }
    : { kind: "review", label: "기억 이어받기 확인 필요", detail: "완료됐는지 확인하지 못했어요. 기억 홈에서 다시 시도해 주세요." };
  const connectionIssue = state.serverConnectionIssue ?? describeServerConnectionIssue(state.settings);
  if (connectionIssue) return {
    kind: ["unconfigured", "incompatible"].includes(connectionIssue.kind) ? "setup" : "connection",
    label: connectionIssue.kind === "incompatible" ? connectionIssue.title : connectionIssue.kind === "unconfigured" ? "서버 연결 필요" : "연결 정보 확인",
    detail: connectionIssue.detail,
  };
  if (state.activityStatusError === SERVER_RESPONSE_DELAYED) return {
    kind: "connection",
    label: "서버 응답 확인 중",
    detail: SERVER_RESPONSE_DELAYED,
  };
  if (auxiliaryModelMissing(state)) return { kind: "model-setup", label: "설정 필요", detail: MODEL_SETUP_DETAIL };
  if (state.updateApplying) return state.updateApplying.error ? {
    kind: "review",
    label: "업데이트 확인 필요",
    detail: state.updateApplying.error,
  } : {
    kind: "timing",
    label: "서버 업데이트 중",
    detail: `RCM ${state.updateApplying.targetVersion}을 적용하고 다시 연결하고 있어요.`,
    startedAt: state.updateApplying.startedAt,
  };
  if (state.updateStatus?.restartRequired) return {
    kind: "review",
    label: "서버 재시작 필요",
    detail: `RCM ${state.updateStatus.stagedVersion ?? state.updateStatus.latestServerVersion ?? "새 버전"} 설치를 마치려면 서버를 다시 시작해 주세요.`,
  };
  if (state.updateStatus?.available) return {
    kind: "review",
    label: "업데이트",
    detail: pluginUpdateNeeded(state.updateStatus)
      ? `${state.updateStatus.latestVersion ?? state.updateStatus.latestServerVersion ?? "새 버전"} 서버와 플러그인 업데이트가 필요해요. 대시보드에서 확인해 주세요.`
      : `${state.updateStatus.latestVersion ?? state.updateStatus.latestServerVersion ?? "새 버전"} 서버 업데이트를 설치할 수 있어요. 대시보드에서 확인해 주세요.`,
  };
  if (pluginUpdateNeeded(state.updateStatus)) return {
    kind: "review",
    label: "플러그인 업데이트 필요",
    detail: `Risu 플러그인 메뉴의 + 버튼으로 RCM ${state.updateStatus?.latestPluginVersion}을 설치해 주세요.`,
  };
  if (summary.auxiliaryAuthFailed) return { kind: "error", label: "보조 모델 인증 실패", detail: RISU_AUXILIARY_AUTH_FAILURE_MESSAGE };
  const retry = manualRetryState(state);
  if (retry && !(summary.blockingFailedJobs ?? summary.failedJobs)) return retry;
  const completedTiming = latestVisibleCompletedTiming(state, state.current?.chatId);
  if (completedTiming) return completedTimingState(completedTiming);
  const activeTiming = timingsForChat(state, state.current?.chatId).find((event) => event.outcome === "running");
  if (activeTiming) return {
    kind: "timing",
    label: activeTiming.kind === "automatic_injection" ? "전체 기억 준비 중" : activeTiming.kind === "mcp" ? "기억 도구 검색 중" : "보조 모델 처리 중",
    detail: activeTiming.label,
    startedAt: activeTiming.startedAt,
  };
  const activeServerTiming = state.serverWorker?.auxiliaryCalls?.find((event) => event.outcome === "running");
  if (activeServerTiming) return {
    kind: "timing",
    label: activeAuxiliaryLabel(state, activeServerTiming),
    detail: "현재 채팅의 기억을 정리하고 있어요.",
    startedAt: activeServerTiming.startedAt,
  };
  if (!state.activityReady || (state.current && (state.current.sourceMessageCount ?? 0) > 2 && !summary.lineage)) return { kind: "checking", label: "확인 중", detail: "현재 채팅의 대기열과 오류 상태를 확인하고 있어요." };
  const sourceNotice = state.current && cachedSourceReceipt(state.settings, state.current.chatId)?.sourceNotice;
  if (sourceNotice) return { kind: 'checking', label: '원문 변경 확인 중', detail: sourceNotice };
  const lineage = hasFreshChatStatus(state) ? state.current?.hostIdentity && ['choice_required', 'ambiguous'].includes(summary.lineage?.status ?? '') ? { status: 'none' as const } : summary.lineage : undefined;
  if (summary.lineage && !lineage) return { kind: 'checking', label: '채팅 상태 확인 중', detail: '서버에서 현재 채팅을 확인하고 있어요.' };
  const probe = state.lineageProbe;
  const probedChoice = probe?.status === "ready" && (!lineage || lineage.status === "none") ? probe.result : undefined;
  if (lineage?.status === "choice_required" || lineage?.status === "ambiguous" || probedChoice?.status === "unique" || probedChoice?.status === "ambiguous") return {
    kind: "review",
    label: "기억 이어받기 선택",
    detail: (lineage?.ambiguousCandidates?.length ?? probedChoice?.candidates.length ?? 0) > 1
      ? "메시지가 똑같은 채팅이 여러 개 있어요. 대시보드에서 원본을 골라 주세요."
      : "복사된 채팅이에요. 대시보드에서 기억을 이어받을지 골라 주세요.",
  };
  if (probe?.status === "checking") return { kind: "checking", label: "채팅 상태 확인 중", detail: "복사되거나 분기된 기록을 확인하고 있어요." };
  const blockingFailures = summary.blockingFailedJobs ?? summary.failedJobs;
  const calibration = summary.initialCalibration;
  const setupCaptured = Boolean(state.current && state.lastResolvedSetup?.chatId === state.current.chatId);
  const historicalBackfillPending = summary.ingestionState === "historical_pending" || Number(summary.historicalBackfillMessages ?? 0) > 0;
  if (setupPickerNeeded(calibration?.status, lineage, probe)) return { kind: "review", label: "설정 재료를 골라 주세요", detail: "기억 홈에서 읽을 설정 재료를 골라 주세요. 채팅은 계속할 수 있어요." };
  if (calibration?.status === "awaiting_confirmation") return { kind: "review", label: "초기 장부 확인 필요", detail: "분석된 인물과 초기 관계를 확인하면 과거 기억 생성을 이어서 시작해요." };
  if (calibration?.status === "queued") {
    const startedAt = activeStartedAt(state);
    return {
      kind: "initial",
      label: "초기 장부 생성 중",
      detail: startedAt ? "인물과 초기 관계를 설정 원문에서 정리하고 있어요." : "초기 장부 작업이 순서를 기다리고 있어요.",
      startedAt,
    };
  }
  if (setupCaptured && historicalBackfillPending && !calibration) return {
    kind: "review",
    label: "과거 기억 생성 준비됨",
    detail: "기억 홈에서 ‘과거 대화로 기억 생성’을 눌러 주세요.",
  };
  if (state.settings.workerPaused) return { kind: "paused", label: "일시정지", detail: "기억 처리가 재개될 때까지 대기해요." };
  const episode = state.episodeActivity;
  if (episode?.status === "failed") return { kind: "error", label: "캡슐 오류", detail: episode.lastError ?? "에피소드 캡슐을 만들지 못했어요. 처리 상태를 다시 확인해 주세요." };
  const currentJob = state.currentJob?.kind !== "quiz" && state.currentJob?.chatId === state.current?.chatId ? state.currentJob : undefined;
  if (episode?.status === "queued" || episode?.status === "processing" || currentJob?.phase === "capsule") return { kind: "capsule", label: "에피소드 정리 중", detail: `${episode?.turnCount ?? 0}턴, 약 ${Math.max(1, Math.round((episode?.sourceTokens ?? 0) / 100) / 10)}k 토큰을 정리하고 있어요.` };
  if (episode?.status === "holding") return { kind: "holding", label: "기억 보류 중", detail: `완료 ${episode.turnCount}턴 · 약 ${Math.max(0, Math.round(episode.sourceTokens / 100) / 10)}k 토큰` };
  const serverActiveJob = state.serverWorker?.activeJob;
  const otherChatJob = otherChatMemoryWork(state);
  if (otherChatJob) return {
    kind: "running", label: "다른 채팅 기억 처리 중", detail: "서버는 모든 채팅의 보조 모델 작업을 한 번에 하나씩 처리해요.", startedAt: otherChatJob.startedAt,
  };
  if (state.serverWorker?.phase === "storing") return { kind: "storing", label: "기억 반영 중", detail: progressDetail(state, "추출 결과를 검증하고 장기기억에 반영하고 있어요."), startedAt: activeStartedAt(state) };
  if (currentJob || (state.serverWorker?.activeCalls ?? 0) > 0) {
    const activeKind = serverActiveJob?.kind;
    const startedAt = activeStartedAt(state);
    const socialBackfill = currentJob?.phase === "social_backfill" || state.serverWorker?.phase === "social_backfill" || activeKind === "social_backfill";
    if (socialBackfill) return { kind: "running", label: "지인 관계 확인 중", detail: "기존 원문에서 직접 확인되는 만남과 인지 관계만 정리하고 있어요.", startedAt };
    if (currentJob?.phase === "relationship_projection" || state.serverWorker?.phase === "relationship_projection" || activeKind === "relationship_projection") return { kind: "running", label: "관계 변화 정리 중", detail: stageProgressDetail(state, "relationship", "인물 사이의 최신 관계 상태를 반영하고 있어요."), startedAt };
    if (currentJob?.phase === "story_consolidation" || state.serverWorker?.phase === "story_consolidation" || activeKind === "story_consolidation") return { kind: "running", label: "스토리 흐름 정리 중", detail: stageProgressDetail(state, "story", "완료된 기억을 장면과 이야기 흐름에 반영하고 있어요."), startedAt };
    const sourceRecovery = currentJob?.sourceRecovery === true || serverActiveJob?.sourceRecovery === true;
    if (sourceRecovery) return { kind: "running", label: "원문 발췌 보완 중", detail: sourceRecoverySummary(currentJob?.sourceRecoveryMetadata ?? serverActiveJob?.sourceRecoveryMetadata) || "검색에 직접 관련된 과거 원문에서 빠진 장기 회상용 발췌가 있는지 확인하고 있어요.", startedAt };
    const auditing = currentJob?.phase === "post_extraction_audit" || state.serverWorker?.phase === "post_extraction_audit";
    const reconciling = currentJob?.phase === "state_reconciliation" || state.serverWorker?.phase === "state_reconciliation";
    const checkingLedger = currentJob?.phase === "ledger_consistency" || state.serverWorker?.phase === "ledger_consistency" || activeKind === "ledger_consistency";
    const sourceMessageCount = currentJob?.sourceMessageCount ?? serverActiveJob?.sourceMessageCount;
    const sourceTurnCount = currentJob?.sourceTurnCount ?? serverActiveJob?.sourceTurnCount;
    const extractionDetail = sourceTurnCount
      ? `완결 ${sourceTurnCount}턴 · 원문 ${sourceMessageCount ?? 0}개를 정리하고 있어요.`
      : `원문 ${sourceMessageCount ?? "여러"}개를 정리하고 있어요.`;
    return {
      kind: "running",
      label: `${auditing ? "추출 결과 재검수 중" : reconciling ? "상태 장부 대조 중" : checkingLedger ? "최종 장부 대조 중" : "기억 추출 중"}${progressLabel(state)}`,
      detail: auditing
        ? progressDetail(state, "원문과 1차 기억 초안을 다시 대조하고 있어요.")
        : reconciling
          ? progressDetail(state, "기존 세계 사실·인물 인식·약속과 새 관측을 대조하고 있어요.")
          : checkingLedger
            ? stageProgressDetail(state, "ledger", "백필 전체에서 겹치거나 교체된 상태가 남았는지 제한적으로 확인하고 있어요.")
            : progressDetail(state, extractionDetail),
      startedAt,
    };
  }
  if (state.settings.workerAttention || blockingFailures > 0 || summary.failedEmbeddings > 0) return { kind: "error", label: "오류", detail: `실패 ${blockingFailures + summary.failedEmbeddings || 1}건, 확인이 필요해요.` };
  if (summary.progress?.retryAttempt) return {
    kind: "queued",
    label: `재시도 ${summary.progress.retryAttempt}/${summary.progress.retryMax ?? 3}`,
    detail: "같은 기억 묶음을 다시 처리한 뒤 다음 묶음으로 넘어가요.",
  };
  if (summary.pendingEmbeddings > 0 && state.serverWorker?.embeddingConfigured !== false) {
    if ((summary.embeddingRetryAt ?? 0) > Date.now()) return { kind: "queued", label: "다시 시도 대기 중", detail: `${new Date(summary.embeddingRetryAt!).toLocaleTimeString("ko-KR")}에 검색 인덱싱을 다시 시도해요.` };
    return { kind: "indexing", label: `검색 인덱싱 ${summary.pendingEmbeddings}`, detail: "새 기억의 벡터 검색 인덱스를 만들고 있어요." };
  }
  if (summary.queuedJobs > 0) {
    const count = summary.queuedJobs;
    return { kind: "queued", label: `대기 ${count}`, detail: "백그라운드 기억 작업이 순서를 기다려요." };
  }
  if (summary.pendingReviews > 0) return { kind: "review", label: `상태 확인 ${summary.pendingReviews}`, detail: `확인할 기록 ${summary.pendingReviews}개가 기다리고 있어요.` };
  if ((summary.advisoryFailedJobs ?? 0) > 0) return {
    kind: "review", label: `부가 정리 확인 ${summary.advisoryFailedJobs}`,
    detail: "기억 추출은 계속 완료됐어요. 관계·줄거리·최종 대조 실패는 처리 상태에서 확인할 수 있어요.",
  };
  // Translation is background work, but a failure must not stay silent; the next successful translation clears it.
  if (state.translationActivity?.error) return { kind: "error", label: "참고 번역 실패", detail: state.translationActivity.error };
  // Inheritance finished: a done notice (ok tone), not a warning.
  if (lineage?.status === "inherited" && !lineage.acknowledgedAt) return {
    kind: "inherited",
    label: lineage.kind === "branch" ? "분기 기억 이어받음" : "복사 기억 이어받음",
    detail: lineage.kind === "branch"
      ? "분기한 지점까지의 기억을 이어받았어요."
      : "고른 원본 채팅의 기억을 이어받았어요.",
  };
  const quiz = state.currentJob?.kind === "quiz" ? state.currentJob : state.serverWorker?.quizGenerating;
  if (state.current && quiz?.chatId === state.current.chatId) return {
    kind: "quiz", label: "퀴즈 만드는 중", detail: "보조 모델이 새 퀴즈를 만들고 있어요.",
  };
  if (state.translationBackgroundRunning) return { kind: "quiz", label: "백그라운드 번역 중", detail: "보조 모델이 참고 번역을 만들고 있어요." };
  return { kind: "idle", label: "정상", detail: "새 기억 작업을 기다리고 있어요." };
}

export const MODEL_SETUP_DETAIL = "보조 모델이 설정되지 않아 기억을 만들 수 없어요.";
export const EMBEDDING_SETUP_DETAIL = "검색 임베딩이 없어 키워드 검색만 사용해요.";
export function auxiliaryModelMissing(state: RuntimeState): boolean {
  return state.settings.extractionEngine === "server" ? state.serverWorker?.modelConfigured === false
    : !["main", "memory", "otherAx", "static"].includes(state.settings.auxiliaryMode)
      || (state.settings.auxiliaryMode === "static" && !state.settings.staticModel.trim());
}

const escapeHtml = (value: unknown): string => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);

function statusWidgetVisual(current: FloatingWidgetState, skin: ChipSkin) {
  const tone: keyof typeof STATUS_ICON_PATHS = current.kind === "disabled" ? "off"
    : current.kind === "model-setup" ? "wait"
    : current.kind === "error" || ["paused", "review", "queued", "holding", "checking", "setup", "connection"].includes(current.kind) ? "bad"
      : ["running", "initial", "capsule", "storing", "indexing", "timing", "quiz", "prepare-choice", "upgrade"].includes(current.kind) ? "wait" : "ok";
  const color = current.kind === "quiz" ? skin.ink3 : tone === "bad" ? skin.cut : tone === "wait" ? skin.wait : tone === "off" ? skin.ink3 : skin.ok;
  return { color, tone };
}

const COMPACT = '[x-rcm-status-widget][x-rcm-expanded="false"]';
const PANEL = '[x-rcm-status-widget][x-rcm-expanded="true"]';
const TOGGLE = '[data-rcm-toggle="true"]';

export const statusWidgetStyleText = (skin: ChipSkin) => `
.risu-chat[data-chat-id="supaMemory"]:has(.italic) { display: none !important; }
[x-rcm-status-widget] button:focus-visible{outline:1.5px solid ${skin.accent};outline-offset:-3px}
${PANEL} button:not([aria-disabled="true"]):not([data-rcm-quiz-scene]):hover{background:${skin.hover}!important}
${PANEL} button:is([data-rcm-open]:not([data-quiet]),[data-rcm-quiz-start],[data-rcm-quiz-next]):hover{background:${skin.accentHover}!important;color:${skin.accentInk}!important}
${COMPACT}{height:32px;overflow:visible!important}
${COMPACT} button{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);box-sizing:border-box;width:32px;height:32px;padding:0;border:0;border-radius:${skin.radius};background:transparent;display:grid;place-items:center;cursor:grab;touch-action:none}
${COMPACT} button:focus-visible{outline:2px solid ${skin.accent};outline-offset:2px}
${COMPACT}:has([data-rcm-tone="bad"]){background:${skin.cut}!important;border-color:transparent!important}
${COMPACT}:has([data-rcm-tone="off"]){opacity:.6}
${COMPACT} [data-rcm-ring]{position:absolute;inset:-4px;pointer-events:none;border-radius:50%;mask:radial-gradient(farthest-side,transparent calc(100% - 2.5px),#000 calc(100% - 2px))}
@keyframes rcmStatusBreath{0%,100%{box-shadow:${skin.shadow},0 0 0 0 ${skin.wait}66}50%{box-shadow:${skin.shadow},0 0 0 6px ${skin.wait}00}}
@media(prefers-reduced-motion:no-preference){${COMPACT}:has([data-rcm-breath]){animation:rcmStatusBreath 2.4s ease-in-out infinite}}
@media(pointer:coarse){
${PANEL} [data-rcm-drag]{height:44px!important}
${PANEL} button{min-height:36px!important}
${PANEL} [data-rcm-toggle]{width:44px!important;height:44px!important}
${COMPACT} button::after{content:"";position:absolute;inset:-6px}
}
`;

function statusButtonLabel(current: FloatingWidgetState, observedAt: number): string {
  return `RCM ${current.label}${current.startedAt ? ` · ${statusElapsedLabel(current.startedAt, observedAt)}` : ""}`;
}

const cutNotice = "✂️ 다음 턴에 채팅 자르기가 예상돼요.";

function showCutHint(state: RuntimeState): boolean {
  const hint = state.historyCutHint;
  return state.settings.historyCutEnabled && !!hint?.replyId && hint.chatId === state.current?.chatId
    && (!state.current.snapshot || state.current.snapshot.at(-1)?.id === hint.replyId);
}

function statusButton(current: FloatingWidgetState, skin: ChipSkin, label: string, cutting: boolean): string {
  const { tone, color } = statusWidgetVisual(current, skin);
  const name = escapeHtml(cutting ? `${label} · ${cutNotice}` : label);
  const badge = cutting ? `<span aria-hidden="true" style="position:absolute;right:-5px;top:-5px;width:16px;height:16px;border-radius:50%;font-size:11px;line-height:16px;background:${skin.screen};pointer-events:none">✂️</span>` : "";
  return `<button type="button" data-rcm-toggle="true" aria-expanded="false" aria-label="${name}" title="${name}" style="color:${tone === "bad" ? "#fff" : color}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${tone === "bad" ? 2 : 1.9}" stroke-linecap="round" stroke-linejoin="round">${STATUS_ICON_PATHS[tone]}</svg>${badge}</button>`;
}

export const statusWidgetSurface = (skin: ChipSkin): Record<string, string> => ({
  border: skin.border, borderRadius: skin.radius, backgroundColor: skin.screen, color: skin.ink, boxShadow: skin.shadow,
  fontFamily: skin.sans, backdropFilter: skin.backdrop, webkitBackdropFilter: skin.backdrop,
});

/** HTML only: the host bridge, timers, quiz requests and gestures stay in installStatusWidget. */
export function renderStatusWidget(state: RuntimeState, options: {
  current: FloatingWidgetState;
  expanded: boolean;
  connectionReady: boolean;
  quizEnabled: boolean;
  quizNext?: QuizNextResponse;
  quizLoadFailed?: boolean;
  quizView?: QuizView;
  actionError?: string;
  observedAt?: number;
}): string {
  const { current, expanded, connectionReady, quizEnabled, quizNext, quizLoadFailed, quizView, actionError = "", observedAt = Date.now() } = options;
  const skin = chipSkin(state.settings);
  const { color, tone } = statusWidgetVisual(current, skin);
  const pendingPrepare = state.pendingPrepare;
  const upgrade = current.kind === "upgrade" ? widgetUpgradeLock(state) : undefined;
  const showQuiz = quizEnabled && current.kind !== "upgrade";
  const quizReady = showQuiz && quizNext?.available && quizNext.question;
  if (!expanded) {
    const progress = upgrade?.phase === 1 ? Math.min(1, Math.max(0, upgrade.done / Math.max(1, upgrade.total))) : undefined;
    const ring = progress === undefined ? "" : `<span aria-hidden="true" data-rcm-ring style="background:conic-gradient(${skin.accent} ${progress * 360}deg,${skin.rule} 0)"></span>`;
    return `<span data-rcm-status-elapsed="true" data-rcm-tone="${tone}"${tone === "wait" && !ring ? " data-rcm-breath" : ""}>${statusButton(current, skin, statusButtonLabel(current, observedAt), showCutHint(state))}</span>${ring}`;
  }
  const compactButtonStyle = `min-width:0;min-height:32px;border:0;border-radius:${skin.buttonRadius};background:${skin.button};color:${skin.ink};cursor:pointer;text-align:${skin.buttonAlign};font-family:inherit;font-size:12px;font-weight:600;line-height:1.5;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;padding:6px 10px`;
  const activeRows = activeStatusTimingRows(state);
  const showDetail = !activeRows.some(event => event.label === current.detail);
  let body = showDetail ? `<div data-rcm-status-detail="true" style="color:${skin.ink2}">${escapeHtml(current.detail)}</div>` : "";
  if (showCutHint(state)) body += `<div>${cutNotice}</div>`;
  if (current.kind === 'upgrade' && upgrade) {
    if (upgrade.phase === 1) body += `<div style="display:flex;align-items:center;gap:8px"><progress aria-label="다시 만들기 진행" max="${Math.max(1,upgrade.total)}" value="${upgrade.done}" style="flex:1;min-width:0;accent-color:${skin.accent}"></progress><span style="font-variant-numeric:tabular-nums">${upgrade.done}/${upgrade.total}</span></div><button type="button" data-rcm-upgrade-cancel="true" style="${compactButtonStyle};width:100%">취소하고 이전 기억으로 계속</button>`;
  }
  const recovery = !state.currentJob && !state.serverWorker?.activeJob ? sourceRecoverySummary(state.statusSummary?.lastJobSourceRecovery) : "";
  if (recovery) body += `<div style="color:${skin.ink2}">${escapeHtml(recovery)}</div>`;
  body += modelResponseFailureDetail(state.statusSummary?.modelResponseDiagnostic, escapeHtml);
  if (current.kind === "prepare-choice" && pendingPrepare) body += `<div style="display:flex;gap:6px;margin-top:8px"><button data-rcm-prepare-omit="${escapeHtml(pendingPrepare.requestId)}" style="${compactButtonStyle};flex:1 1 0">기억 없이 보내기</button><button data-rcm-prepare-block="${escapeHtml(pendingPrepare.requestId)}" style="${compactButtonStyle};flex:1 1 0">보내지 않기</button></div>`;
  if (current.kind === "model-setup") body += `<button data-rcm-model-settings="true" style="${compactButtonStyle};width:100%;margin-top:6px">모델 설정 열기</button>`;
  if (connectionReady && state.serverWorker?.embeddingConfigured === false) body += `<p style="margin:8px 0 0;color:${skin.ink3};overflow-wrap:anywhere">${EMBEDDING_SETUP_DETAIL}</p><button data-rcm-embedding-settings="true" style="${compactButtonStyle};width:100%;margin-top:6px">검색 임베딩 설정 열기</button>`;
  const timingRows = activeRows.map((event, index) => {
    return `<div style="display:flex;gap:6px;justify-content:space-between;padding-top:4px;font-variant-numeric:tabular-nums"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(event.label)}</span><span style="color:${skin.ink3};white-space:nowrap">진행 중 · <span ${STATUS_ROW_TIMED_ATTRIBUTE}="${index}">${statusElapsedLabel(event.startedAt, observedAt)}</span></span></div>`;
  }).join("");
  if (timingRows) body += `<div${showDetail ? ` style="border-top:1px solid ${skin.rule};margin-top:8px;padding-top:4px"` : ""}><div style="font-size:11px;color:${skin.ink3}">진행 중인 작업</div>${timingRows}</div>`;
  const dashboardLabel = state.statusSummary?.initialCalibration?.status === "awaiting_confirmation" ? "초기 장부 확인" : "대시보드";
  const waitingSince = state.activeModelRequest?.chatId === state.current?.chatId ? state.activeModelRequest?.startedAt : undefined;
  const quizStart = quizEntryButton(showQuiz ? quizNext : undefined, skin, Boolean(waitingSince));
  const quizEntry = quizStart || (showQuiz && quizLoadFailed ? quizReloadRow(skin) : "");
  const dashboardTone = quizReady ? `background:${skin.button};color:${skin.ink}` : `background:${skin.accent};color:${skin.accentInk}`;
  // While the user decides how to send, the decision is the only action; the dashboard can wait.
  if (current.kind !== "prepare-choice") body += `${state.settings.workerPaused ? `<button data-rcm-resume="true" style="${compactButtonStyle};width:100%;margin-top:6px">처리 재개</button>` : ""}${quizEntry}<button data-rcm-open="true"${quizReady ? " data-quiet" : ""} style="${compactButtonStyle};width:100%;margin-top:6px;${dashboardTone}">${dashboardLabel} 열기</button>`;
  if (current.kind !== "prepare-choice" && showQuiz && quizView) body = quizViewHtml(quizView, skin);
  if (actionError) body = `<div role="alert" style="border-radius:${skin.buttonRadius};padding:7px 9px;margin-bottom:8px;background:rgba(226,115,93,.12);color:${skin.cut}">${escapeHtml(actionError)}</div>${body}`;
  return `<div data-rcm-drag="true" style="box-sizing:border-box;display:flex;align-items:center;gap:8px;height:34px;padding:0 4px 0 12px;cursor:grab;touch-action:none;white-space:nowrap"><span data-rcm-status-dot="true" aria-hidden="true" style="display:grid;place-items:center;width:14px;height:14px;flex:none;color:${color}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${STATUS_ICON_PATHS[tone]}</svg></span><strong data-rcm-status-label="true" title="${escapeHtml(current.label)}" style="display:flex;align-items:baseline;flex:1;min-width:0;line-height:1.4;white-space:nowrap;font-weight:600"><span aria-hidden="true" style="flex:none">RCM&nbsp;·&nbsp;</span><span data-rcm-status-label-text="true" style="min-width:0;overflow:hidden;text-overflow:ellipsis">${escapeHtml(current.label)}</span><span data-rcm-status-elapsed="true" aria-hidden="true" style="flex:none;font-weight:400;color:${skin.ink3};font-variant-numeric:tabular-nums">${current.startedAt ? ` · ${statusElapsedLabel(current.startedAt, observedAt)}` : ""}</span></strong><button type="button" data-rcm-toggle="true" aria-expanded="true" aria-label="접기" style="display:grid;place-items:center;width:28px;height:28px;flex:none;border:0;background:transparent;border-radius:${skin.buttonRadius};color:${skin.ink3};cursor:pointer"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(90deg)"><path d="m9 6 6 6-6 6"/></svg></button></div><div style="border-top:1px solid ${skin.rule};padding:10px;line-height:1.55;max-height:calc(100vh - 60px);max-height:calc(100dvh - 60px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box">${body}</div>`;
}

export async function installStatusWidget(state: RuntimeState, client: ServerClient): Promise<void> {
  let installedWidget: SafeRootElement | undefined;
  let installedWidgetStyle: SafeRootElement | undefined;
  let elapsedTimer: number | undefined;
  let completionTimer: number | undefined;
  let onResize: (() => void) | undefined;
  let elapsedClockStopped = false;
  const installedListeners: Array<{ owner: SafeRootElement; type: string; id: string }> = [];
  try {
    const root = await risuai.getRootDocument();
    const bodyHost = await root.querySelector("body");
    if (!bodyHost) throw new Error("Status widget requires a document body");
    await (await root.querySelector(WIDGET_SELECTOR))?.remove();
    await (await root.querySelector(WIDGET_STYLE_SELECTOR))?.remove();
    const widgetStyle = await root.createElement("style");
    installedWidgetStyle = widgetStyle;
    await widgetStyle.setAttribute("x-rcm-status-style", "true");
    await widgetStyle.setTextContent(statusWidgetStyleText(chipSkin(state.settings)));
    const styleHost = await root.querySelector("head") ?? bodyHost;
    await styleHost.appendChild(widgetStyle);
    const widget = await root.createElement("div");
    installedWidget = widget;
    await widget.setAttribute("x-rcm-status-widget", "true");
    const viewportWidth = await root.clientWidth();
    const viewportHeight = await root.clientHeight();
    const savedPosition = state.settings.statusWidgetPosition;
    const initialPosition = clampStatusPosition(savedPosition?.left ?? viewportWidth - statusWidgetWidth(false, viewportWidth) - 8, savedPosition?.top ?? viewportHeight - 140, viewportWidth, viewportHeight);
    let buttonPosition = initialPosition;
    let layoutWidth = 32;
    let layoutHeight = 32;
    let headerHeight = 34;
    let screenWidth = viewportWidth;
    let screenHeight = viewportHeight;
    let widgetLeft = initialPosition.left;
    let widgetTop = initialPosition.top;
    const baseStyles: Record<string, string> = {
      display: "none", position: "fixed", zIndex: "2147482900", boxSizing: "border-box", minWidth: "0", maxWidth: "calc(100vw - 16px)",
      fontSize: "12.5px", overflow: "hidden", left: `${widgetLeft}px`, top: `${widgetTop}px`,
    };
    for (const [name, value] of Object.entries(baseStyles)) await widget.setStyle(name, value);
    // The skin's surface: re-applied whenever the dashboard's skin or brightness changes.
    let appliedSkinKey = "";
    const applySkin = async (): Promise<ChipSkin> => {
      const skin = chipSkin(state.settings);
      const key = chipSkinKey(state.settings);
      if (key === appliedSkinKey) return skin;
      appliedSkinKey = key;
      const surface = statusWidgetSurface(skin);
      for (const [name, value] of Object.entries(surface)) await widget.setStyle(name, value);
      await widgetStyle.setTextContent(statusWidgetStyleText(skin));
      return skin;
    };
    await applySkin();
    let userExpanded = false;
    let expanded = false;
    let press: { x: number; y: number; region: "header" | "action" } | undefined;
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;
    let callObservedAt = 0;
    let actionError = "";
    let renderedStatusKey = "";
    // The quiz lives inside the expanded chip; QuizSession keeps its state and drops replies from another chat.
    const quizConnectionReady = (): boolean => isServerConnectionReady(state);
    const quizOn = (): boolean => {
      const setup = state.statusSummary?.initialCalibration?.status;
      return quizConnectionReady() && state.settings.statusWidgetVisible !== false
        && !currentLineageOperation(state)
        && state.settings.quizEnabled === true && state.quizSupported !== false
        && !!state.current && isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId)
        && setup !== "awaiting_setup" && setup !== "unseeded";
    };
    const quiz = new QuizSession({
      client, chatId: () => state.current?.chatId,
      connectionReady: quizConnectionReady,
      connectionFailed: (error) => { noteServerConnectionFailure(state, state.settings, error); },
      enabled: quizOn,
      setSupported: (supported) => { state.quizSupported = supported; },
      log: (message) => addLog(state.logs, "warn", message, "QUIZ_WIDGET_WARNING"),
    });
    let elapsedLabelElement: SafeRootElement | undefined;
    let elapsedRowElements: SafeRootElement[] = [];
    let elapsedMarkerErrorReported = false;
    const eventInsideWidget = (event: any): boolean => {
      if (!shouldShowStatusWidget(state, dashboardHidden)) return false;
      const pad = !expanded && window.matchMedia?.("(pointer:coarse)").matches ? 6 : 0;
      return statusPointInRect(Number(event.clientX), Number(event.clientY), {
        left: widgetLeft - pad, right: widgetLeft + layoutWidth + pad,
        top: widgetTop - pad, bottom: widgetTop + layoutHeight + pad,
      });
    };
    const currentVisual = () => {
      const current = widgetState(state);
      if (["running", "initial", "storing", "capsule", "timing"].includes(current.kind)) {
        if (current.startedAt) callObservedAt = current.startedAt;
        else if (!callObservedAt) callObservedAt = Date.now();
        current.startedAt = callObservedAt;
      } else callObservedAt = 0;
      return { current, ...statusWidgetVisual(current, chipSkin(state.settings)) };
    };
    const cacheElapsedClockElements = async (rowCount: number): Promise<void> => {
      elapsedLabelElement = await widget.querySelector(STATUS_ELAPSED_SELECTOR) ?? undefined;
      const nextRows = await Promise.all(Array.from({ length: rowCount }, (_, index) => (
        widget.querySelector(`[${STATUS_ROW_TIMED_ATTRIBUTE}="${index}"]`)
      )));
      elapsedRowElements = nextRows.filter((element): element is SafeRootElement => Boolean(element));
      const missingMarkers = !elapsedLabelElement || elapsedRowElements.length !== rowCount;
      if (missingMarkers && !elapsedMarkerErrorReported) {
        elapsedMarkerErrorReported = true;
        addLog(state.logs, "warn", "Status widget clock markers were removed by host HTML sanitization", "WIDGET_CLOCK_SANITIZED");
      } else if (!missingMarkers) elapsedMarkerErrorReported = false;
    };
    let buttonLabel = "";
    const focusToggle = async (parent: SafeRootElement): Promise<void> => {
      await (await parent.querySelector(TOGGLE))?.focus();
    };
    const syncElapsedClocks = async (current: FloatingWidgetState): Promise<void> => {
      const startedAt = current.startedAt ?? 0;
      const observedAt = Date.now();
      const updates: Promise<void>[] = [];
      // SafeRoot permits only x-* attribute writes. Replace the compact control
      // inside its clock marker so the native tooltip and accessible name agree.
      if (elapsedLabelElement && !expanded) {
        const label = statusButtonLabel(current, observedAt);
        const marker = elapsedLabelElement;
        if (label !== buttonLabel && !press && !await marker.querySelector("button:active")) {
          const focused = await marker.querySelector("button:focus");
          buttonLabel = label;
          await marker.setInnerHTML(statusButton(current, chipSkin(state.settings), label, showCutHint(state)));
          if (focused) await focusToggle(marker);
        }
      } else if (elapsedLabelElement) updates.push(elapsedLabelElement.setTextContent(startedAt ? ` · ${statusElapsedLabel(startedAt, observedAt)}` : ""));
      const rows = activeStatusTimingRows(state);
      for (let index = 0; index < Math.min(rows.length, elapsedRowElements.length); index += 1) {
        updates.push(elapsedRowElements[index]!.setTextContent(statusElapsedLabel(rows[index]!.startedAt, observedAt)));
      }
      await Promise.all(updates);
    };
    const keepInViewport = async (): Promise<void> => {
      screenWidth = await root.clientWidth();
      screenHeight = await root.clientHeight();
      layoutWidth = statusWidgetWidth(expanded, screenWidth);
      await widget.setStyle("width", `${layoutWidth}px`);
      const skin = chipSkin(state.settings);
      await widget.setStyle("borderRadius", expanded ? skin.radiusOpen : skin.radius);
      layoutHeight = expanded ? (await widget.getBoundingClientRect()).height || await widget.clientHeight() : 32;
      const position = clampStatusPosition(buttonPosition.left, buttonPosition.top, screenWidth, screenHeight, layoutWidth, layoutHeight);
      if (position.left !== widgetLeft) { widgetLeft = position.left; await widget.setStyle("left", `${widgetLeft}px`); }
      if (position.top !== widgetTop) { widgetTop = position.top; await widget.setStyle("top", `${widgetTop}px`); }
    };
    let dashboardHidden = false;
    let widgetChatId = state.current?.chatId;
    const lineageQuizKey = () => JSON.stringify([state.current?.chatId, state.statusSummary?.lineage?.status, state.statusSummary?.lineage?.parentChatId, state.statusSummary?.lineage?.forkOrdinal, state.statusSummary?.lineage?.appliedAt]);
    let widgetLineageQuizKey = lineageQuizKey();
    const syncChat = () => {
      if (widgetChatId !== state.current?.chatId) {
        widgetChatId = state.current?.chatId;
        userExpanded = false;
        actionError = "";
        quiz.reset();
      }
    };
    let shown = false;
    // Full renders, clock patches and resizes share the asynchronous SafeRoot surface.
    let layoutWork = Promise.resolve();
    const scheduleLayout = (work: () => Promise<void>) => {
      layoutWork = layoutWork.then(work, work);
      return layoutWork;
    };
    const patchStatus = async () => {
      if (!shown || !shouldShowStatusWidget(state, dashboardHidden)) return;
      await keepInViewport();
      const { current, color } = currentVisual();
      await (await widget.querySelector('[data-rcm-status-dot="true"]'))?.setStyle("color", color);
      await (await widget.querySelector('[data-rcm-status-label-text="true"]'))?.setTextContent(current.label);
      await syncElapsedClocks(current);
      await (await widget.querySelector('[data-rcm-status-detail="true"]'))?.setTextContent(current.detail);
    };
    const patchElapsedOnly = () => scheduleLayout(async () => {
      if (shown && shouldShowStatusWidget(state, dashboardHidden)) await syncElapsedClocks(currentVisual().current);
    });
    let elapsedClockErrorReported = false;
    const reportElapsedClockError = (error: unknown): void => {
      if (elapsedClockErrorReported) return;
      elapsedClockErrorReported = true;
      addLog(state.logs, "warn", `Status widget clock update failed: [오류 원문 제외]`, "WIDGET_CLOCK_FAILED");
    };
    const clearElapsedTick = (): void => {
      if (elapsedTimer === undefined) return;
      window.clearTimeout(elapsedTimer);
      elapsedTimer = undefined;
    };
    const clearCompletionExpiry = (): void => {
      if (completionTimer === undefined) return;
      window.clearTimeout(completionTimer);
      completionTimer = undefined;
    };
    const scheduleCompletionExpiry = (current: FloatingWidgetState): void => {
      clearCompletionExpiry();
      if (!current.expiresAt) return;
      const delay = Math.max(0, current.expiresAt - Date.now());
      completionTimer = window.setTimeout(() => {
        completionTimer = undefined;
        void render().then(scheduleElapsedTick, reportElapsedClockError);
      }, delay);
    };
    const scheduleElapsedTick = (): void => {
      if (elapsedClockStopped || elapsedTimer !== undefined || !shouldShowStatusWidget(state, dashboardHidden)) return;
      if (!currentVisual().current.startedAt) return;
      elapsedTimer = window.setTimeout(() => {
        elapsedTimer = undefined;
        // Schedule the next timeout only after the SafeRoot bridge answers. The
        // host message breaks Chrome's hidden-frame chained-timer sequence.
        void patchElapsedOnly().then(() => {
          elapsedClockErrorReported = false;
        }, reportElapsedClockError).finally(scheduleElapsedTick);
      }, 1_000);
    };
    const requestElapsedPatch = (): void => {
      void patchElapsedOnly().then(() => {
        elapsedClockErrorReported = false;
      }, reportElapsedClockError);
      scheduleElapsedTick();
    };
    state.setStatusWidgetHidden = async (hidden) => {
      dashboardHidden = hidden;
      if (hidden) clearElapsedTick();
      await render();
      scheduleElapsedTick();
    };
    const renderKey = (current: FloatingWidgetState) => [
      statusVisualKey(current), statusTimingKey(state), chipSkinKey(state.settings), state.serverWorker?.embeddingConfigured, showCutHint(state),
      sourceRecoverySummary(state.statusSummary?.lastJobSourceRecovery), quizOn(), shouldShowStatusWidget(state, dashboardHidden),
    ].join("\u0002");
    const render = () => scheduleLayout(async () => {
      syncChat();
      if (!shouldShowStatusWidget(state, dashboardHidden)) {
        shown = false;
        await widget.setStyle("display", "none");
        return;
      }
      const { current } = currentVisual();
      if (current.kind === "upgrade" && state.upgradeBlocked) userExpanded = true;
      elapsedLabelElement = undefined;
      const nextExpanded = userExpanded || current.kind === "prepare-choice";
      const transition = !shown || nextExpanded !== expanded;
      const focused = await widget.querySelector(`${TOGGLE}:focus`);
      if (transition) {
        shown = false;
        await widget.setStyle("visibility", "hidden");
        await widget.setStyle("display", "block");
      }
      expanded = nextExpanded;
      await applySkin();
      renderedStatusKey = renderKey(current);
      await widget.setAttribute("x-rcm-expanded", String(expanded));
      await widget.setAttribute("x-rcm-lineage-state", currentLineageOperation(state)?.status ?? "resolved");
      await widget.setAttribute(STATUS_TIMED_ATTRIBUTE, current.startedAt ? "true" : "false");
      const observedAt = Date.now();
      buttonLabel = statusButtonLabel(current, observedAt);
      await widget.setInnerHTML(renderStatusWidget(state, {
        current, expanded, observedAt, connectionReady: quizConnectionReady(), quizEnabled: quizOn(),
        quizNext: quiz.next, quizLoadFailed: quiz.loadFailed, quizView: quiz.view, actionError,
      }));
      await keepInViewport();
      if (transition) await widget.setStyle("visibility", "visible");
      shown = true;
      if (focused) await focusToggle(widget);
      if (expanded) headerHeight = await (await widget.querySelector('[data-rcm-drag="true"]'))?.clientHeight() || 34;
      await cacheElapsedClockElements(expanded ? activeStatusTimingRows(state).length : 0);
      await syncElapsedClocks(current);
      scheduleCompletionExpiry(current);
    });

    const toggleExpanded = async (): Promise<void> => {
      if (widgetState(state).kind === "prepare-choice") return;
      userExpanded = !expanded;
      await render();
      if (expanded && !quiz.view && quizOn()) {
        await quiz.refresh();
        if (expanded) await render();
      }
    };

    type WidgetAction = { key: string; selector: string; run: () => void | Promise<void> };
    const closeQuiz = async (): Promise<void> => { quiz.close(); await quiz.refresh(); await render(); };
    const widgetActions = (): WidgetAction[] => {
      const pending = state.pendingPrepare;
      const actions: WidgetAction[] = [
        {key:'upgrade-cancel',selector:'[data-rcm-upgrade-cancel="true"]',run:async () => {
          const blocked = state.upgradeBlocked;
          const lock = blocked?.lock ?? state.statusSummary?.upgrade?.lock;
          const chatId = blocked?.chatId ?? state.current?.chatId;
          if (!chatId || !lock || lock.phase !== 1) return;
          await client.cancelUpgrade(chatId,lock.runId);
          if (state.upgradeBlocked?.chatId === chatId) state.upgradeBlocked = undefined;
          if (state.current?.chatId === chatId && state.statusSummary?.upgrade) state.statusSummary.upgrade.lock = null;
          await render();
        }},
        ...(pending?.visible ? (["omit", "block"] as const).map(choice => ({ key: `prepare-${choice}`, selector: `[data-rcm-prepare-${choice}="${pending.requestId}"]`, run: () => pending.choose(choice) })) : []),
        { key: "toggle", selector: '[data-rcm-toggle="true"]', run: toggleExpanded },
        { key: "open", selector: '[data-rcm-open="true"]', run: () => state.openDashboard?.() },
        ...["model", "embedding"].map((section): WidgetAction => ({ key: `${section}-settings`, selector: `[data-rcm-${section}-settings="true"]`, run: () => { state.dashboardFocusSettings = section as "model" | "embedding"; state.openDashboard?.(); } })),
        { key: "quiz-start", selector: '[data-rcm-quiz-start="true"]', run: async () => { quiz.start(); await render(); } },
        ...[0, 1, 2, 3].map((index): WidgetAction => ({ key: `quiz-option-${index}`, selector: `[data-rcm-quiz-option="${index}"]`, run: async () => { await quiz.answer(index); await render(); } })),
        { key: "quiz-next", selector: '[data-rcm-quiz-next="true"]', run: async () => { await quiz.advance(); await render(); } },
        { key: "quiz-close", selector: '[data-rcm-quiz-close="true"]', run: closeQuiz },
        { key: "quiz-done", selector: '[data-rcm-quiz-done="true"]', run: closeQuiz },
        { key: "quiz-scene", selector: "[data-rcm-quiz-scene]", run: () => {
          const memoryId = quiz.view?.mode === "result" ? quiz.view.answer.scene?.memoryId : undefined;
          if (memoryId) state.dashboardFocusMemoryId = memoryId;
          state.openDashboard?.();
        } },
        { key: "quiz-reload", selector: '[data-rcm-quiz-reload="true"]', run: async () => { await quiz.refresh(); await render(); } },
        { key: "quiz-retry", selector: '[data-rcm-quiz-retry="true"]', run: async () => { await quiz.retryLast(); await render(); } },
        { key: "resume", selector: '[data-rcm-resume="true"]', run: async () => { const chatId = state.current?.chatId; if (chatId) await syncCurrentSourceLedger(client,state,chatId); state.settings.workerPaused = false; delete state.settings.workerAttention; await saveSettings(state.settings); if (state.settings.extractionEngine === "server") state.serverWorker = await client.resumeServerWorker(state.workerId,chatId); else void import("./worker.js").then(({ drainWorker }) => drainWorker(state, client)); state.requestActivityRefresh?.(); await render(); } },
      ];
      return actions;
    };
    const actionAt = async (x: number, y: number): Promise<WidgetAction | undefined> => {
      for (const action of widgetActions()) {
        const element = await widget.querySelector(action.selector);
        if (!element) continue;
        const rect = await element.getBoundingClientRect();
        if (statusPointInRect(x, y, rect)) return action;
      }
      return undefined;
    };
    const runAction = async (action: WidgetAction): Promise<void> => {
      actionError = "";
      try {
        await action.run();
      } catch (error) {
        actionError = error instanceof Error ? error.message : String(error);
        addLog(state.logs, "warn", `Episode action failed: [오류 원문 제외]`, "EPISODE_ACTION_FAILED");
        await render();
      }
    };
    // Polling may update the compact status, but it must not rebuild an open
    // picker/confirmation panel while the user is scrolling or deciding.
    state.refreshQuizWidget = async () => {
      quiz.reset();
      await quiz.refresh();
      await render();
    };
    let quizStatusPending = false;
    let inheritedQuizPending = false;
    const refreshWaitingQuiz = async (): Promise<void> => {
      // Status observation is read-only. Fetch a question only after the server
      // has one, regardless of the notice occupying the status header.
      if (quizStatusPending || !quizOn() || quiz.view) return;
      if (!inheritedQuizPending && (dashboardHidden || !expanded || !quiz.next || quiz.next.available)) return;
      const chatId = state.current!.chatId;
      const lineageKey = lineageQuizKey();
      quizStatusPending = true;
      try {
        // A newly selected chat must reset its old session before we load its pool.
        syncChat();
        const previous = quiz.next;
        const wasExpanded = expanded;
        const status = await client.quizStatus(chatId);
        if (state.current?.chatId !== chatId || lineageQuizKey() !== lineageKey || quiz.next !== previous || wasExpanded !== expanded || quiz.view || !quizOn()) return;
        inheritedQuizPending = false;
        if (status.unanswered > 0) {
          await quiz.refresh();
          await render();
        }
      } catch { /* Keep the existing entry; the next activity poll can retry. */ }
      finally { quizStatusPending = false; }
    };
    state.refreshStatusWidget = () => {
      // Inheritance refreshes the pool even while collapsed or dashboard-hidden.
      if (!quizOn()) quiz.reset();
      const nextLineageQuizKey = lineageQuizKey();
      if (nextLineageQuizKey !== widgetLineageQuizKey) {
        widgetLineageQuizKey = nextLineageQuizKey;
        inheritedQuizPending = state.statusSummary?.lineage?.status === "inherited";
        // Inheritance replaced the child's quiz pool. Acknowledge alone does not.
        if (state.statusSummary?.lineage?.status === "inherited") {
          quiz.reset();
        }
      }
      const chatChanged = widgetChatId !== state.current?.chatId;
      void refreshWaitingQuiz();
      const next = currentVisual().current;
      const nextKey = renderKey(next);
      // An open quiz is not rebuilt by status polls; only a chat or skin change redraws it.
      const quizHolds = !renderedStatusKey.startsWith("prepare-choice\u0000") && next.kind !== "prepare-choice" && next.kind !== 'upgrade' && quizOn() && Boolean(quiz.view) && chipSkinKey(state.settings) === appliedSkinKey;
      const blockedUpgradeCollapsed = next.kind === 'upgrade' && state.upgradeBlocked && !expanded;
      if (shown !== shouldShowStatusWidget(state, dashboardHidden) || blockedUpgradeCollapsed || chatChanged || (nextKey !== renderedStatusKey && !quizHolds)) {
        renderedStatusKey = nextKey;
        void render().then(scheduleElapsedTick, reportElapsedClockError);
      } else if (nextKey !== renderedStatusKey) {
        renderedStatusKey = nextKey;
        void scheduleLayout(patchStatus).then(scheduleElapsedTick, reportElapsedClockError);
      } else requestElapsedPatch();
    };
    await bodyHost.appendChild(widget);
    await render();
    const listen = async (type: string, callback: (event: any) => void | Promise<void>, owner: SafeRootElement = root): Promise<void> => {
      installedListeners.push({ owner, type, id: await owner.addEventListener(type, callback) });
    };
    await listen("pointerdown", async (event: any) => {
      if (!eventInsideWidget(event)) return;
      const x = Number(event.clientX), y = Number(event.clientY);
      const region = expanded ? statusPointerRegion(x - widgetLeft, y - widgetTop, layoutWidth, headerHeight) : "header";
      press = { x, y, region: region === "header" ? "header" : "action" };
      dragging = false;
      offsetX = Number(event.clientX) - widgetLeft; offsetY = Number(event.clientY) - widgetTop;
    });
    await listen("pointermove", async (event: any) => {
      if (!press) return;
      if (!dragging && !statusDragStarted(press.x, press.y, Number(event.clientX), Number(event.clientY))) return;
      if (press.region === "action") {
        press = undefined;
        return;
      }
      dragging = true;
      const position = clampStatusPosition(Number(event.clientX) - offsetX, Number(event.clientY) - offsetY, screenWidth, screenHeight, layoutWidth, layoutHeight);
      buttonPosition = position;
      widgetLeft = position.left;
      widgetTop = position.top;
      state.settings.statusWidgetPosition = { left: widgetLeft, top: widgetTop };
      await widget.setStyle("left", `${widgetLeft}px`); await widget.setStyle("top", `${widgetTop}px`);
    });
    await listen("pointerup", async (event: any) => {
      if (!press) return;
      const released = press;
      press = undefined;
      if (dragging) {
        dragging = false;
        await saveSettings(state.settings).catch(() => undefined);
        return;
      }
      if (!eventInsideWidget(event) || statusDragStarted(released.x, released.y, Number(event.clientX), Number(event.clientY))) return;
      if (released.region === "header") {
        await toggleExpanded();
        return;
      }
      const action = await actionAt(Number(event.clientX), Number(event.clientY));
      if (action) await runAction(action);
    });
    // Native button activation from Enter, Space or assistive technology has
    // zero client coordinates. Pointer clicks already ran through pointerup.
    await listen("click", async (event) => {
      if (event.clientX === 0 && event.clientY === 0 && (!expanded || await widget.querySelector(`${TOGGLE}:focus`))) await toggleExpanded();
    }, widget);
    await listen("pointercancel", async () => {
      press = undefined;
      dragging = false;
    });
    onResize = () => { void scheduleLayout(keepInViewport).catch(reportElapsedClockError); };
    window.addEventListener?.("resize", onResize);
    scheduleElapsedTick();
    await risuai.onUnload(async () => {
      elapsedClockStopped = true;
      clearElapsedTick();
      clearCompletionExpiry();
      if (onResize) window.removeEventListener?.("resize", onResize);
      state.refreshStatusWidget = undefined;
      state.refreshQuizWidget = undefined;
      state.setStatusWidgetHidden = undefined;
      for (const listener of installedListeners) await (listener.owner as any).removeEventListener(listener.type, listener.id);
      await widget.remove();
      await widgetStyle.remove();
    });
  } catch (error) {
    elapsedClockStopped = true;
    if (onResize) window.removeEventListener?.("resize", onResize);
    if (elapsedTimer !== undefined) window.clearTimeout(elapsedTimer);
    if (completionTimer !== undefined) window.clearTimeout(completionTimer);
    state.refreshStatusWidget = undefined;
    state.refreshQuizWidget = undefined;
    state.setStatusWidgetHidden = undefined;
    for (const listener of installedListeners) {
      await Promise.resolve((listener.owner as any).removeEventListener(listener.type, listener.id)).catch(() => undefined);
    }
    if (installedWidget) await installedWidget.remove().catch(() => undefined);
    if (installedWidgetStyle) await installedWidgetStyle.remove().catch(() => undefined);
    addLog(state.logs, "warn", `Status widget unavailable: [오류 원문 제외]`, "STATUS_WIDGET_UNAVAILABLE");
    // Chat menu state remains the fallback in hosts without SafeRoot support.
  }
}

export async function registerDashboardSetting(state: RuntimeState): Promise<void> {
  try {
    await risuai.registerSetting("Risu Cognitive Memory", () => state.openDashboard?.(), MEMORY_ICON, "html", "risu-cognitive-memory-settings");
  } catch (error) {
    addLog(state.logs, "warn", `Settings menu registration unavailable: [오류 원문 제외]`, "SETTINGS_MENU_UNAVAILABLE");
  }
}

export async function updateWorkerMenuButton(state: RuntimeState): Promise<void> {
  await risuai.registerButton(
    {
      name: state.settings.workerAttention ? "⚠ Cognitive Memory · 처리 멈춤" : "Cognitive Memory",
      icon: state.settings.workerAttention ? ALERT_ICON : MEMORY_ICON,
      iconType: "html",
      location: "chat",
      id: BUTTON_ID,
    },
    () => state.openDashboard?.(),
  );
}

export async function showWorkerPauseNotice(state: RuntimeState): Promise<void> {
  state.refreshStatusWidget?.();
  await updateWorkerMenuButton(state).catch((error) => {
    addLog(state.logs, "warn", `Worker menu unavailable: [오류 원문 제외]`, "WORKER_MENU_UNAVAILABLE");
  });
}
