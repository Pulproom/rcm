import { currentStatusClock, observeMemoryClock, selectStatusClock, statusClockHint } from "./status-clock.js";
import { normalizeStatusClocks, latestStoryTime, storyNowTime } from "@rcm/shared";
import { seedDashboardTranslations, mergeDashboardTranslations } from "./translation.js";
import type { DashboardTranslations } from "@rcm/shared";
import { dashboardStructuredTranslationRecords, memoryListTranslationRecords, memoryListCacheRecords, memoryTranslationRecords, calendarSceneTitleRecords, storyScreenTranslationRecords, storyTranslationRecords, relationshipSceneTranslationRecords, intimacyTranslationRecords } from '@rcm/shared';
export { memoryListTranslationRecords, memoryListCacheRecords, memoryTranslationRecords, calendarSceneTitleRecords, storyScreenTranslationRecords, storyTranslationRecords, relationshipSceneTranslationRecords, intimacyTranslationRecords } from '@rcm/shared';
import { DashboardLoadTiming, recordDashboardHost } from "./dashboard/load-timing.js";
import { storySceneSpan } from "@rcm/shared";
import {dashboardPeople} from "@rcm/shared";
import {timelineMemoryKindLabel} from "@rcm/shared";
function dashboardSceneNumbers(memories:any[]):Map<string,number> {
  if(memories.some(memory=>Object.hasOwn(memory,'sceneNumber'))) return new Map(memories.filter(memory=>memory.sceneNumber != null).map(memory=>[String(memory.id),Number(memory.sceneNumber)]));
  return sceneNumbers(memories);
}
import { storyGroups, storyActPlaces, storySeasons, storySelection, storyStartOrder } from "@rcm/shared";
import { createTranslationTemplate } from "./translation.js";
import {sourcePdfSettings, syncSourcePdfSettings} from './source-pdf-settings.js';
import {sourcePdfUnavailable} from '@rcm/shared';
import { resolveChatSetting, normalizeCommonSettings } from "./settings.js";
import { ProcessingController, createProcessingView, renderProcessingHistory, type ProcessingView } from './dashboard/processing-history.js';
import { memoryHasCanonicalScriptIssue, CANONICAL_LANGUAGE_UI_NAMES, validateContiguousSceneMerge, type CanonicalTranslationPreview } from '@rcm/shared';
import { canonicalTranslationConfirmation, canonicalSelectionBar, sceneMergeConfirmation, loadCanonicalMenuPreview, followCanonicalTranslation } from './dashboard/canonical-translation.js';
import { classifyEntityType, isMainCharacterEntity, isPersonEntityType } from "@rcm/shared";
import { copyText, MANUAL_COPY_MESSAGE } from "./clipboard.js";
import { clearPrepareFailures, safePrepareFailure, prepareFailureLabel } from "./prepare-diagnostics.js";
import { renderScreenBar } from "./dashboard/shell.js";
import { ALBUM_FONT_CSS, ALBUM_FONT_LINKS } from "./album/themes/index.js";
import { ALBUM_EDIT_CSS } from "./dashboard/album-edit-css.js";
import { ALBUM_PHOTO_SHEET_CSS } from "./dashboard/album-photo-sheet-css.js";
import { createAlbumViewController } from "./dashboard/album-editor.js";
import { ALBUM_SCREEN_CSS, ALBUM_CONTROLS_CSS, ALBUM_VIEW_CSS } from "./dashboard/album-editor-css.js";
import { ALBUM_VERSIONS_CSS } from "./dashboard/album-versions.js";
import { albumClient } from "./album/api.js";
import { createAlbumWizardController } from "./dashboard/album-wizard-controller.js";
import { ALBUM_WIZARD_CSS } from "./dashboard/album-wizard-css.js";
import { createAlbumShelfController } from "./dashboard/album-shelf-controller.js";
import { ALBUM_SHELF_CSS } from "./dashboard/album-shelf-css.js";
import { setToastDashboard } from './toasts.js';
import { estimateBackfillCalls } from '@rcm/shared';
import { createMemoryEvidenceLoader, groupMemoryEvidence, memoryEvidence } from './dashboard/memory-evidence.js';
import { cachedSourceReceipt } from './api-client.js';
import { MAX_MEMORY_BUDGET, storyReaderGroupKey as storyGroupKey } from "@rcm/shared";
import { SETTINGS_FAILURE_GUIDANCE, settingsFailureCode, settingsFailureMessage } from "@rcm/shared";
import { errorMessage, formatServerError, upgradeErrorReason, ServerConnectionError, ServerRequestError } from "./server-errors.js";
import { createSetupController, createSetupView, isInitialSetupAction, setupPendingIn } from "./dashboard/setup-actions.js";
export { filterTimelineMemories, timelineDefaultMemoryId, type TimelineViewState } from "./dashboard/organization-actions.js";
import { beginRetryMemorySelection, deleteRetryMemorySelection, createOrganizationController, createTimelineController, createTimelineView, timelineMemoryView, timelineDefaultMemoryId, type TimelineViewState } from "./dashboard/organization-actions.js";
import { createPeopleController, createPeopleView, isPeopleManagementAction, type PeopleViewState, type PeopleManagementState, type SocialEditor } from "./dashboard/people-actions.js";
import { createPairController, createPairView, isAnniversaryAction } from "./dashboard/pair-actions.js";
import { saveChatEnableSettings, readChatSettingsChange, readChatTurnLimits, readChatMemorySettings, assertChatMemoryLanguageSupported, applyChatWorkSettings, applyCurrentChatSettings, syncChatEnabledControl, syncMemoryBudgetControls, syncScopedSettingsControls, validateSettingsNumbers } from "./dashboard/chat-settings-actions.js";
import { createDataController, createDataView, type DataConfirmation, type DataViewState, withExtractionReviewOverride, syncCompleteSourceLedger, syncCurrentSourceLedger, requireChatMemoryEnabled, clearDeletedChatState, invalidateRestoredChatState, deletedHostChats, setRetrievalDiagnostics, transferCountSummary } from "./dashboard/data-actions.js";
export { type HostChatInventoryItem, withExtractionReviewOverride, syncCompleteSourceLedger, requestBackupArchive, type MemoryTransferMode, type MemoryTransferConfirmation, manualMemoryLineageRequest, isMissingLineageIdentityError, type MemoryTransferPreviewResult, previewMemoryTransfer, memoryTransferConfirmation, triggerBackupDownload, clearDeletedChatState, readHostChatInventory, deletedHostChats, scanDeletedHostChats, deleteServerChatRecords, cleanupDeletedHostChats, setRetrievalDiagnostics } from "./dashboard/data-actions.js";
import { createAttentionController, createAttentionView, loadAttentionDetail, isAttentionMutationAction, reconciliationTarget, type AttentionFilter, type AttentionViewState } from "./dashboard/attention-actions.js";
import { smallReviewDetail, smallReviewMark } from "./dashboard/small-review.js";
import { birthdayMonthDays, CHAT_WORK_HELD_MESSAGE } from "@rcm/shared";
import { googleTranslationRecords, retranslateGoogleRecords, invalidateChatTranslations, retranslateChatRecords } from "./translation.js";
import { setupPickerNeeded, discardSetupCapture } from "./setup-sources.js";
import { setupSourcesPage } from "./dashboard/setup-sources.js";
import { setAvatarColors } from "./dashboard/person-colors.js";
import { operationLabel } from "@rcm/shared";
import { AUXILIARY_CENSORSHIP_RELAXATION } from "@rcm/shared";
import { isProviderAuthenticationError, isProviderContextLimitError, RISU_AUXILIARY_AUTH_FAILURE_MESSAGE } from "@rcm/shared";
import { displayedTranslationConnection, translationOutputSettingsChanged, translationConnectionSettings, readTranslationConnectionSettings, updateTranslationConnectionControls } from "./translation-connection-settings.js";
import { auxiliaryModelMissing, MODEL_SETUP_DETAIL, EMBEDDING_SETUP_DETAIL } from "./attention.js";
import type { TranslationConnectionPublicConfig } from "@rcm/shared";
import { backgroundTranslationEnabled, callTranslationBatch, withSceneTranslationContext, memoryLocationTranslationRecords, type TranslationRecord } from "./translation.js";
import { sanitizeDiagnosticText } from "@rcm/shared";
import { defaultAuxiliaryModelConfig, SERVER_LLM_PROVIDER_OPTIONS } from "@rcm/shared";
import { diagnosticReason, shareDiagnostic, shareLog, supportFailure, supportJobs, supportTime } from "./support-diagnostics.js";
import { providerCapability, updateProviderFields } from "./provider-settings.js";
import { mcpSelectorSettings, readMcpSelectorSettings, updateMcpSelectorControls } from "./mcp-selector-settings.js";
import { mcpRequestTimeoutMs, type McpSelectorPublicConfig } from "@rcm/shared";
declare const __RCM_DISTRIBUTION__: boolean;
import { ANNIVERSARY_KINDS, LANDMARK_KIND_VALUES, StoredLandmarkKindSchema as LandmarkKindSchema, RelationshipProjectionItemSchema, RCM_API_REVISION, RCM_PRODUCT_VERSION, RCM_PLUGIN_VERSION, compareNumericVersions, formatStoryTime, parseStoryTime, estimateTokens, joinDialogueSpans, validateCanonicalRemovalRule, extractDatedScheduleFromText, storyTimeToIsoDate, type CalendarEvent, type CalendarRecurrence, type CanonicalRemovalRule, type ChatLineageStatus, type StoredLandmarkKind as LandmarkKind, type LineageProbeRequest, type LineageProbeResponse, type MemoryLanguage, type RpProfile, type ServerLlmPublicConfig, type ServerWorkerStatus } from "@rcm/shared";
import { SERVER_STATUS_TIMEOUT_MS, type ChatViewPreferences, ServerClient } from "./api-client.js";
import { makePrepareRequest, readDashboardContext, readMessageSourceInputs, sameMessageSourceInputs, readCurrentChatScope, readCurrentContext, readOptionalCurrentContext, readOptionalDashboardContext, readDashboardLineageRequest, sha256 } from "./context.js";
import { addLog, rememberDiagnosticSecrets, defaults, isChatMemoryEnabled, normalizeMemoryOnlyInjection, supportedSettingsRevision, readNarrationViewpoints, saveSettings, serverScopeKey, CACHE_KEY, loadStoredJson, saveStoredJson } from "./settings.js";
import type { ActivityProgress, InitialCalibrationActivity, PluginSettings, RuntimeState, TranslationDisplay } from "./types.js";
import { drainWorker, reconcileAutomaticServerPause } from "./worker.js";
import { readServerModelConnection, testSettingsConnection } from "./connection-tests.js";
import { connectionCheck } from "./dashboard/film/ui.js";
import { manualRetryState, otherChatMemoryWork, updateWorkerMenuButton, widgetState } from "./attention.js";
import { foldedOriginals } from "./dashboard/compression-view.js";
import { createOrganizationView, memoryOrganization } from './memory-organization.js';
import { subscribeActivity } from "./activity-state.js";
import { translatePacket, clearTranslationCache, displayText, prefetchTranslationRecords, translationCooldownMs, invalidateTranslationCache, readCachedTranslations, shownAsWritten, translateRecords, translationCacheStats, type TranslationCacheStats, type TranslationSource } from "./translation.js";
export { syncLineageActivity } from "./lineage-settings.js";
import { syncLineageActivity, currentLineageOperation, runLineageOperation, inheritLineageSettings, needsOpenedChatResolution, resolveOpenedChat, lineageFailureMessage, hasFreshChatStatus } from "./lineage-settings.js";
import {restoreChatSettings} from "./backup-settings.js";
import { ServerCompatibilityError, describeServerConnectionIssue, isServerConfigured, noteServerConnectionFailure, noteServerConnectionSuccess, SERVER_RESPONSE_DELAYED, type ServerConnectionIssue } from "./connection.js";
import { syncQuizSettings } from "./quiz-sync.js";
import { installServerUpdate, observeServerUpdateVersion, pluginUpdateNeeded, refreshUpdateStatus } from "./updates.js";
import { createDashboardNavigationController, dashboardScrollOwner, documentScroller, handleDashboardNavigationAction, handleSentNowNavigation, NavigationStack, type DashboardNavigationRefresh, type ViewSnapshot } from "./dashboard/navigation.js";
import { matchPersonaEntity } from "./persona.js";
import { buildPairs, normalizeName, entityForName, entityProminence, intimacyLabelTranslationKey, milestoneLabel, pairKey, PERSON_PROMINENCE_OPTIONS, relationshipLabelTranslationKey, relationshipSummaryLabel } from "./dashboard/pairs.js";
import { installRelationshipFlowScrub, layoutRelationshipFlow, renderFlowReadout, type RelationshipFlowView } from "./dashboard/relationship-flow-view.js";
import { pairOpenPromises, pairSceneCount, renderRelationshipRow, renderPairDetail, type PairDiaryFilter, type PairDiarySort } from "./dashboard/pair-detail.js";
import { buildSceneLog } from "./dashboard/scene-log.js";
import { landmarkLabel } from "./dashboard/diary.js";
import { isRecognitionMemory } from "@rcm/shared";
import { addressEditorForm, affiliationLabel, buildPersonDetail, organizationMark, renderPersonDetail, SOCIAL_KNOWLEDGE_LEVEL_LABELS } from "./dashboard/person.js";
import { buildNowPage, overduePromiseEntries, pendingAttentionCount, renderNowPage, toggleNowAlwaysInject, type NowFilter, type NowSort, type NowView } from "./dashboard/now.js";
import { buildRecordChains, POLARITY_LABELS, predicateLabel, PROMISE_STATUS_LABELS, STATE_KIND_LABELS } from "./dashboard/record-history.js";
import { renderLockHome, HOME_WIDGET_DEFS, type HomeWidgetKey } from "./dashboard/phone/home.js";
import { promiseScheduledFor, renderHomeCalendarWidget, resolveCalendarAnchor, storyDateCalendarView, type CalendarViewState } from "./dashboard/calendar.js";
import { dailyMemoryKey, selectDailyMemory, type DailyMemoryView } from "./dashboard/daily-memory.js";
import { holidayForStoryDate } from "./dashboard/holidays.js";
import { birthdayPeople, birthdaysForStoryDate } from "./dashboard/birthdays.js";
import { birthdayMark, holidayMark, HOLIDAY_CSS } from "./dashboard/holiday-view.js";
import { createHomeSnow, SNOW_CSS } from "./dashboard/snow.js";
import { renderDailyMemory } from "./dashboard/daily-memory-view.js";
import { MemoryLandmarkPatchQueue } from "./dashboard/landmark-mutations.js";
import { buildCrumbs, decorateFoldSummaries, handleShellNavigationAction, icon, renderFoldSummary, renderShell } from "./dashboard/shell.js";
import { PHONE_CSS } from "./dashboard/phone/css.js";
import { lex } from "./dashboard/lexicon.js";
import { accessHolderRow, detailAccessLine, everyoneCheck, type AccessEditorKind, avatar, btn, contactRow, empty, errorDetails, field, filters, fold, frame, iconBtn, loading, menu, notice, row, statusList, secretInput, toggleSecretInput, maskSecretInputs, tabs as filmTabs, type MenuItem } from "./dashboard/film/ui.js";
import { nameHtml } from "./dashboard/film/names.js";
import { sceneDate, slugline } from "./dashboard/film/scene.js";
import { actScenes, orderStoryMemories, isScene, pickFrames, sceneLocator, sceneNumbers, storyScenes } from "./dashboard/scenes.js";
import { buildCast } from "./dashboard/film/cast.js";
import { installMenuController } from "./dashboard/film/menu.js";
import { chatFamilies, familyShortTitle } from "./dashboard/chat-families.js";
import { buildHomePairs, homePencilCounts, homeRecentMemories, homeTranslationRecords, injectedStateRows, type InjectionManifest } from "./dashboard/home.js";
import { sentPage, sentWidget, type SentData, type SentPerson, type SentScene, type SentView } from "./dashboard/sent.js";

import { recoveryCard, recoverySheet, recoveryProgress } from './dashboard/gap-recovery.js';
import { renderUpgradeCard, renderUpgradeLine, openUpgradeSheet } from './dashboard/upgrade.js';
import { memoryDeliveryTokens, saveMemoryAccess, invalidateAutomaticTurnPacket, toggleAlwaysInject } from './dashboard/memory-delivery.js';

export type Tab = "albums" | "overview" | "initial" | "story" | "timeline" | "relationships" | "world" | "reviews" | "conflicts" | "operations" | "data" | "settings";

export function mergeCompleteBackupSettings(current: PluginSettings, restored: unknown): PluginSettings {
  if (!restored || typeof restored !== "object" || !supportedSettingsRevision((restored as { settingsRevision?: unknown }).settingsRevision)) return current;
  const settings = normalizeCommonSettings(restored as Partial<PluginSettings>);
  return { ...defaults, ...settings, settingsRevision: defaults.settingsRevision,
    statusClock: normalizeStatusClocks(settings.statusClock),
    narrationViewpoint: readNarrationViewpoints(settings),
    perspectives: settings.perspectives ?? {},
    detectedPerspectives: settings.detectedPerspectives ?? {},
    characterEnabled: normalizeMemoryOnlyInjection(settings.characterEnabled),
    upcomingOccasions: normalizeMemoryOnlyInjection(settings.upcomingOccasions),
    pairProgress: normalizeMemoryOnlyInjection(settings.pairProgress),
    memoryOnlyInjection: normalizeMemoryOnlyInjection(settings.memoryOnlyInjection),
    serverUrl: current.serverUrl, serverToken: current.serverToken };
}

/** PocketRisu may transfer request buffers across a window boundary and detach them. */
export function backupRequestBody(bytes: ArrayBuffer): ArrayBuffer {
  return bytes.slice(0);
}
type NavGroupId = "home" | "memory" | "people" | "world" | "manage";
type NavItem = { tab: Tab; label: string; count?: number };
type NavGroup = { id: NavGroupId; label: string; icon: string; defaultTab: Tab; items: NavItem[] };
type ActionState = { kind: "success" | "error" | "info"; message: string; errorReport?: string };
type ScopedActionError = ActionState & { tab: Tab; chatId?: string; action?: string };
export function currentDashboardActionError(error: ScopedActionError | undefined, tab: Tab, chatId?: string, succeededAction?: string): ScopedActionError | undefined {
  return error && error.tab === tab && error.chatId === chatId && (!succeededAction || error.action !== succeededAction) ? error : undefined;
}
export function isBenignDashboardActionError(action: string | undefined, error: unknown): boolean {
  return (error instanceof Error && ["AbortError", "CanceledError", "CancelledError"].includes(error.name))
    || (error instanceof ServerRequestError && error.status === 409 && (action === "initial-confirm" || action === "initial-skip"));
}
type WorldEditor = { promiseStatus?: string; social?: boolean; kind: "assertion" | "belief" | "promise"; id?: string; mode: "create" | "edit" | "end" | "delete"; stateKind?: string; subject?: string; target?: string; relationKind?: string; lockSubject?: boolean };
type IntimacyEditor = { id?: string; participantA?: string; participantB?: string };
export function relationshipSheetEditorsAfterSwitch(
  dirty: boolean,
  discardConfirmed: boolean,
): {
  intimacyEditor: undefined;
  relationshipEditing: false;
  relationshipEditingDirection: string;
  anniversaryEditorEntryId: string;
  socialEditor: undefined;
  worldEditor: undefined;
  worldEditorOnNow: false;
} | undefined {
  if (dirty && !discardConfirmed) return undefined;
  return {
    intimacyEditor: undefined,
    relationshipEditing: false,
    relationshipEditingDirection: "",
    anniversaryEditorEntryId: "",
    socialEditor: undefined,
    worldEditor: undefined,
    worldEditorOnNow: false,
  };
}

const relationshipLandmarkKinds = new Set(["first_met", "romantic_relationship_established", "engagement", "marriage", "separation", "romantic_relationship_ended", "reunion", "divorce", "anniversary_basis"]);

// Product-owned action IDs and form IDs shared by dashboard editors.
const upgradeEditActions = new Set(`add-access-holder add-initial-entity anniversary-pick apply-probed-lineage approve-backfill backfill-social confirm-data-operation confirm-delete-world confirm-end-world confirm-entity-delete confirm-deleted-chat-cleanup decline-lineage delete delete-anniversary delete-conflict delete-initial-entity delete-intimacy delete-memory delete-queue delete-social delete-world designate-anniversary edit-address edit-detail-access edit-intimacy edit-memory edit-person edit-relationship edit-social edit-story-overview edit-world end-world go-entity-merge hide-anniversary inherit-from-chat initial-confirm initial-retry initial-skip load-story-overview-backup merge-entities-final new-anniversary new-first-met new-intimacy new-manual-memory new-person new-social new-world open-data-operation open-deleted-chat-cleanup open-entity-delete open-person-color open-setup-sources preview-entity-merge progress-remaining_not_yet progress-restore rebuild rebuild-story-spine regenerate-canonical regenerate-episode remove-access-holder reset-person-color reset-relationship-auto resolve-conflict resolve-reconciliation resolve-small-review resolve-small-review-bulk restore-cancelled restore-crumb retry-extraction-audit retry-failed revert-lineage save-initial-entity save-initial-relationship select-lineage set-persona set-profile setup-skip setup-submit swap-relation toggle-always-inject toggle-anniversary-always toggle-bookmark toggle-memory toggle-pin toggle-story-hidden toggle-story-index toggle-story-memory toggle-story-pin`.split(' '));
for (const action of ['edit-seed','now-cleanup','resplit-extraction','gap-start','gap-retry','progress-cell','organization-add-memory','organization-compress-execute','organization-compress-manual','organization-compress-unpack','organization-create-group','organization-discard-group','organization-ungroup','organization-memory-exclusion','organization-release-hold','organization-apply-regeneration','organization-discard-regeneration']) upgradeEditActions.add(action);
upgradeEditActions.add('toggle-now-always-inject');
upgradeEditActions.add('translate-canonical');
upgradeEditActions.add('merge-scenes');
const upgradeEditForms = new Set(`cleanup-opened-chats-form pair-progress-form memory-form manual-memory-form story-overview-form relationship-form social-form world-state-form intimacy-form anniversary-form anniversary-new-form detail-access-form memory-line-form calendar-event-form person-color-form organization-addition-form entity-merge-form`.split(' '));
for (const action of ['edit-detail-text','edit-event-reason','hide-detail','hide-event','hide-dialogue','restore-detail','restore-event','restore-dialogue','retry-lineage-open','retry-memory-delete','new-calendar-event','edit-calendar-event','delete-calendar-event','copy-schedule-to-calendar','add-record-to-calendar']) upgradeEditActions.add(action);
upgradeEditActions.delete('toggle-story-memory');
// Development diagnostics never ship: the distribution build folds this away with the action itself.
if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) upgradeEditActions.add("toggle-retrieval-diagnostics");
upgradeEditActions.delete('toggle-story-index');
function isUpgradeEditControl(control: HTMLElement): boolean {
  if (control.matches('form')) return upgradeEditForms.has(control.id) || control.matches('.person-editor, .initial-relationship-editor, .reconciliation-edit');
  if (upgradeEditActions.has(control.dataset.action ?? '')) return true;
  const form = control.closest('form');
  const formId = control.getAttribute('form') ?? form?.id ?? '';
  if (control.dataset.action === 'submit-form') return upgradeEditForms.has(control.dataset.formId ?? form?.id ?? '');
  if (control.matches('input,select,textarea,button[type="submit"]')) {
    if (formId === 'settings-form') return !['chatEnabled','characterEnabled'].includes(control.getAttribute('name') ?? '');
    return upgradeEditForms.has(formId) || Boolean(control.closest('.person-editor, .initial-relationship-editor, .reconciliation-edit'));
  }
  return false;
}

function upgradeEditLocked(control:HTMLElement,chatLocked:(chatId?:string)=>boolean): boolean {
  if (!isUpgradeEditControl(control)) return false;
  const scope = control.closest<HTMLElement>('[data-chat-id],[data-chat-ids]');
  if (scope?.dataset.chatIds) return (JSON.parse(scope.dataset.chatIds) as string[]).some(chatId=>chatLocked(chatId));
  return chatLocked(scope?.dataset.chatId);
}

/** One lock note and one edit policy for all dashboard surfaces. Browsing stays available. */
export function applyUpgradeReadOnly(root: HTMLElement, chatLocked: (chatId?:string)=>boolean): void {
  root.querySelectorAll<HTMLElement>('[data-upgrade-disabled]').forEach(control => {
    if (upgradeEditLocked(control,chatLocked)) return;
    control.removeAttribute('data-upgrade-disabled'); control.removeAttribute('disabled');
    control.removeAttribute('aria-disabled');
    const describedBy = (control.getAttribute('aria-describedby') ?? '').split(' ').filter(id => id !== 'upgrade-lock-note').join(' ');
    if (describedBy) control.setAttribute('aria-describedby',describedBy); else control.removeAttribute('aria-describedby');
  });
  const controls = [...root.querySelectorAll<HTMLElement>('[data-action],input,select,textarea,button[type="submit"]')]
    .filter(control=>upgradeEditLocked(control,chatLocked));
  const locked = chatLocked() || controls.length > 0;
  const note = root.querySelector('#upgrade-lock-note');
  if (!locked) { note?.remove(); return; }
  if (!note) {
    const title = root.querySelector('.reader__title');
    const className = root.querySelector('.home, .lock') ? 'sr-only' : 'lr-lock';
    (title ?? root.querySelector('.page') ?? root).insertAdjacentHTML(title ? 'afterend' : 'afterbegin',
      `<p id="upgrade-lock-note" class="${className}" role="status">${icon('lock')}다시 만드는 중이라 끝나면 고칠 수 있어요.</p>`);
  }
  controls.forEach(control => {
    if (control.hasAttribute('disabled')) return;
    control.setAttribute('data-upgrade-disabled','true'); control.setAttribute('disabled',''); control.setAttribute('aria-disabled','true');
    control.setAttribute('aria-describedby',`${control.getAttribute('aria-describedby') ?? ''} upgrade-lock-note`.trim());
  });
}

export function dateAnniversaryLandmarks(label: string, pair: [string, string], storyTime: string, kind: string = "anniversary_basis"): LandmarkKind[] {
  if (!["first_met", "romantic_relationship_established", "marriage", "anniversary_basis"].includes(kind)) throw new Error("기념일 종류를 골라 주세요.");
  return LandmarkKindSchema.array().parse([{ kind, label, pair, ...(storyTime ? { storyTime } : {}), userDefined: true, alwaysInject: false }]);
}

export function editableLandmarkKinds(text: string, existing: LandmarkKind[], participants: string[], storyTime: string): LandmarkKind[] {
  const names = new Set<string>(LANDMARK_KIND_VALUES);
  const normalizedParticipants = participants.map((name) => String(name).trim()).filter(Boolean);
  const remaining = new Map<string, LandmarkKind[]>();
  for (const item of existing) remaining.set(item.kind, [...(remaining.get(item.kind) ?? []), item]);
  const entries = text.split(",").map((value) => value.trim()).filter(Boolean).map((value): LandmarkKind => {
    if (value.startsWith("other:")) {
      const label = value.slice(6).trim();
      const candidates = remaining.get("other") ?? [];
      const index = candidates.findIndex((item) => item.kind === "other" && item.label === label);
      if (index >= 0) return candidates.splice(index, 1)[0]!;
      return { kind: "other", label };
    }
    if (!names.has(value)) throw new Error(`알 수 없는 랜드마크 종류예요: ${value}`);
    const prior = remaining.get(value)?.shift();
    if (prior) return prior;
    if (relationshipLandmarkKinds.has(value)) {
      if (normalizedParticipants.length !== 2) throw new Error("관계 랜드마크를 새로 지정하려면 이 기억의 관련 인물이 정확히 두 명이어야 해요.");
      return { kind: value as LandmarkKind["kind"], pair: [normalizedParticipants[0]!, normalizedParticipants[1]!], ...(storyTime ? { storyTime } : {}) };
    }
    return { kind: value as LandmarkKind["kind"] };
  });
  const parsed = LandmarkKindSchema.array().max(12).safeParse(entries);
  if (!parsed.success) throw new Error("랜드마크 종류와 관련 인물을 확인해 주세요.");
  return parsed.data;
}

/** Checkboxes commit their choice immediately; they are not text editors. */
export function isDashboardEditingControl(element: HTMLElement): boolean {
  return element.matches('input, select, textarea') && !['now-check','retry-memory-check','canonical-memory-check'].includes(element.dataset.action ?? '');
}

export function restoreDashboardActionFocus(root: ParentNode, previous: HTMLElement): void {
  const identity=previous.dataset;
  Array.from(root.querySelectorAll<HTMLElement>('[data-action]')).find(element=>element.dataset.action === identity.action
    && element.dataset.id === identity.id && element.dataset.key === identity.key)?.focus({preventScroll:true});
}

export function resetTimelineDetailScroll(scope: ParentNode): void {
  scope.querySelector<HTMLElement>('[data-preserve-scroll="timeline-detail"]')?.scrollTo({ left: 0, top: 0 });
  scope.querySelector<HTMLElement>(".split > .readercol")?.scrollTo({ left: 0, top: 0 });
  documentScroller(scope)?.scrollTo({ left: 0, top: 0 });
}
export type StoryViewState = {
  selectedGroupId: string;
  query: string;
  indexOpen: boolean;
  expandedMemoryId: string;
  editingOverview?: boolean;
  overviewDraft?: string;
  overviewExpanded?: boolean;
  /** The season (story part) on screen; empty follows the selected act. */
  selectedPart?: string;
  /** A part or character detail open in the story sheet: `part|<season>` or `flow|<act>|<index>`. */
  detailSheet?: string;
};

type StoryOverviewBackup = RuntimeState["settings"]["storyOverviewBackups"][string];

export function koreanTranslationEnabled(autoTranslate: boolean, display: RuntimeState["settings"]["translationDisplay"], canonicalLanguage: MemoryLanguage): boolean {
  return canonicalLanguage !== "ko" && autoTranslate && display !== "en";
}

type DisplayChoice = Pick<PluginSettings, "translationDisplay" | "autoTranslate">;
const displayWrites = new WeakMap<RuntimeState, { confirmed: DisplayChoice; tail: Promise<void> }>();

export async function applyTranslationDisplay(
  state: RuntimeState,
  display: TranslationDisplay,
  persist: (settings: PluginSettings) => Promise<void>,
  rerender: () => void,
): Promise<void> {
  const queue = displayWrites.get(state) ?? { confirmed: { translationDisplay: state.settings.translationDisplay,
    autoTranslate: state.settings.autoTranslate }, tail: Promise.resolve() };
  const choice = { translationDisplay: display, autoTranslate: display === "ko" };
  Object.assign(state.settings, choice);
  rerender();
  const write = queue.tail.then(async () => {
    await persist({ ...state.settings, ...choice });
    queue.confirmed = choice;
  });
  const tail = queue.tail = write.catch(() => {});
  displayWrites.set(state, queue);
  try { await write; }
  catch (error) {
    if (queue.tail === tail) { Object.assign(state.settings, queue.confirmed); rerender(); }
    throw error;
  } finally { if (queue.tail === tail) displayWrites.delete(state); }
}

export function dashboardThemeFromColor(value: string, prefersDark: boolean): "dark" | "light" {
  const normalized = value.trim().toLowerCase();
  const hex = normalized.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1];
  const channels = hex
    ? (hex.length === 3 ? [...hex].map((part) => parseInt(part + part, 16)) : [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16)))
    : normalized.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/)?.slice(1, 4).map(Number);
  if (!channels || channels.length < 3 || channels.some((channel) => !Number.isFinite(channel))) return prefersDark ? "dark" : "light";
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => {
    const unit = channel / 255;
    return unit <= .03928 ? unit / 12.92 : ((unit + .055) / 1.055) ** 2.4;
  });
  return .2126 * red + .7152 * green + .0722 * blue < .32 ? "dark" : "light";
}

export interface DashboardData {
  storyNow?: import("@rcm/shared").StoryNow;
  translations?:DashboardTranslations;
  dashboardPairs?: import("@rcm/shared").PairSummary[];
  pairSceneCounts?: Record<string,number>;
  peopleSceneCounts?: Record<string,number>;
  screenParameters?: string;
  unchanged?: boolean;
  dashboardCast?: ReturnType<typeof buildCast>;
  storySummary?:any;
  homeView?: ReturnType<typeof import('@rcm/shared').buildDashboardHomeView>['homeView'] & {chapter?:any};
  screenCalendar?: any;
  timelinePage?: {ids:string[];total:number;next:string|null;reader?:{id:string;previous?:string;next?:string}};

  upgrade?: import('./api-client.js').UpgradeStatus;
  serverUrl?: string;
  lineageFresh?: boolean;
  sourceReceipt?: ReturnType<typeof cachedSourceReceipt>;
  gapRecovery?: import('@rcm/shared').GapRecoveryStatus;
  gapRecoveryDismissed?: boolean;
  alwaysInject?: import('@rcm/shared').AlwaysInjectEstimate;
  nowAlwaysInjectCount?: number;
  pairProgress?: import("@rcm/shared").PairProgress[];
  pairProgressUnavailableReason?: import("@rcm/shared").PairProgressUnavailableReason;
  quizStatus?: import("@rcm/shared").QuizStatus;
  chatId?: string;
  dataVersion?: string;
  /** Home projections satisfy home only; full tab datasets are tracked separately. */
  homeProjected?: boolean;
  projectedDatasets?: DashboardChatDataset[];
  datasetValues?: Partial<Record<DashboardChatDataset, any>>;
  loadedDatasets?: DashboardChatDataset[];
  failedDatasets?: DashboardChatDataset[];
  health?: {
    ok: boolean;
    version: string;
    apiRevision: number;
    instanceId: string;
    vectorEnabled: boolean;
    embeddingReady: boolean;
    embedding?: { configured: boolean; ready: boolean; model: string; dimension: number; pendingBlocks: number; failedBlocks: number; lastError?: string };
    serverLlm?: ServerLlmPublicConfig;
    mcpSelector?:McpSelectorPublicConfig;
    translationConnection?:TranslationConnectionPublicConfig;
    serverWorker?: ServerWorkerStatus;
    capabilities?: { canonicalTranslation?: boolean; memoryAlbum?: boolean; memoryLineEditing?: boolean; recallPortfolioV2?: boolean; mcpAtomDelta?: boolean; memoryToolReadiness?: boolean; initialCalibration?: boolean; initialRelationshipProjection?: boolean; relationshipProjectionCursor?: boolean; offscreenPromises?: boolean; extractionAudit?: boolean; atomAccess?: boolean; beliefLifecycle?: boolean; reconciliationReview?: boolean; perspectiveResolution?: boolean; ingestionState?: boolean; qualitativeRelationships?: boolean; memoryDetails?: boolean; intimacyMilestones?: boolean; npcProminence?: boolean; adaptiveExtraction?: boolean; multilingualCanonicalMemory?: boolean; extractionGrouping?: boolean; promptCoverageSuppression?: boolean; durableLedger?: boolean; chatLineage?: boolean; manualLineageTransfer?: boolean; dashboardLineageProbe?: boolean; readOnlyLineageProbe?: boolean; recallCoverage?: boolean; socialKnowledge?: boolean; lineageAcknowledgement?: boolean; packetContractV2?: boolean; physicalIntimacy?: boolean; typedLandmarks?: boolean; resolvedRelationshipBaseline?: boolean; manualLedgerEditing?: boolean; memoryToolControl?: boolean; shortMemoryRefs?: boolean; multiGenerationLineage?: boolean; injectionManifest?: boolean; ledgerHistory?: boolean; typedSexMilestones?: boolean; deepRecall?: boolean; aspectProvenance?: boolean; creativeUnknownStates?: boolean; retrievalPlannerV2?: boolean; extractionBatches?: boolean; episodeRegeneration?: boolean; canonicalSuffixRegeneration?: boolean; storySpine?: boolean; storySpineV2?: boolean; memoryBudgetPresets?: boolean; holderMemoryTraces?: boolean; canonicalSourceNormalization?: boolean; editProtection?: boolean; cognitiveActivation?: boolean; serverServiceTier?: boolean; chatOperationLifecycleV2?: boolean; turnLineageDiscovery?: boolean; ledgerConsistencyBarrier?: boolean; canonicalLedgerIdentity?: boolean; providerJsonMode?: boolean; stateReconciliationV3?: boolean; pipelineRetryStatus?: boolean; repairDiagnosticsV2?: boolean; operationRunAccounting?: boolean; persistentBackfillResult?: boolean; retrievalDiagnostics?: boolean; memoryQuiz?: boolean; quizManagement?: boolean; sceneMerge?: boolean; dialogueHiding?: boolean; memoryLineStoryRewriteOption?: boolean; calendarEvents?: boolean; dashboardViews?: boolean; dashboardProjection?: boolean };
  };
  memories: any[];
  storySpine: any;
  messages: any[];
  relationships: any[];
  relationshipEvents: any[];
  physicalIntimacy: any[];
  entities: any[];
  socialKnowledge: any[];
  socialKnowledgeJobs: Record<string, number>;
  viewPreferences: ChatViewPreferences;
  calendarEvents?: CalendarEvent[];
  personaEntity: string | null;
  seeds?: Array<{id:string;memoryId:string;text:string;noticedBy:string[];status:string;autoClosed?:boolean;userEdited?:boolean;lastMention:{ordinal:number|null;storyTime:string|null};closureOrdinal?:number;deliveryCount:number;turnsSinceLastDelivery:number|null}>;
  assertions: any[];
  beliefs: any[];
  promises: any[];
  endedAssertions: any[];
  endedBeliefs: any[];
  userDeletedBeliefs: any[];
  promiseHistory: any[];
  pendingReviews?: number;
  conflicts: any[];
  reconciliationReviews: any[];
  extractionAudits: any[];
  jobs: any[];
  completedProcessingJobs?: number;
  cancelledMessages: number;
  waitingForAssistant: number;
  bufferedMessages: number;
  excludedMessages?: number;
  backfillMessages: number;
  bufferedTurns: number;
  protectedTurns: number;
  bufferedSourceTokens: number;
  extractionGroupTurns: number;
  recoverableMessages: number;
  historicalBackfillMessages: number;
  ingestionState?: "historical_pending" | "managed" | "cleared";
  recallLogs: any[];
  adminChats: any[];
  currentChat?: any | null;
  currentChatError?: string;
  recentChatCleanup?: { at: number; count: number };
  lineage?: ChatLineageStatus;
  initialCalibration?: any;
  coldStartProgress?: ActivityProgress;
  jobsError?: string;
  adminError?: string;
  contextError?: string;
  error?: string;
  errorReport?: string;
  connectionIssue?: ServerConnectionIssue;
}

const emptyData = (): DashboardData => ({
  loadedDatasets: [], failedDatasets: [], memories: [], storySpine: { overview: null, currentProgress: [], arcs: [] }, messages: [], relationships: [], relationshipEvents: [], physicalIntimacy: [], entities: [], socialKnowledge: [], socialKnowledgeJobs: {}, viewPreferences: { personaEntity: null, hiddenAnniversaries: [] }, calendarEvents: [], personaEntity: null, assertions: [], beliefs: [], promises: [], endedAssertions: [], endedBeliefs: [], userDeletedBeliefs: [], promiseHistory: [], conflicts: [], reconciliationReviews: [], extractionAudits: [], jobs: [], cancelledMessages: 0, waitingForAssistant: 0, bufferedMessages: 0, excludedMessages: 0, backfillMessages: 0, bufferedTurns: 0, protectedTurns: 0, bufferedSourceTokens: 0, extractionGroupTurns: 6, recoverableMessages: 0, historicalBackfillMessages: 0, recallLogs: [], adminChats: [], initialCalibration: { status: "unseeded", entities: [], relationships: [], locked: false, confirmationRequired: false },
});

export function availableNavigationSnapshot(snapshot: ViewSnapshot, data: DashboardData): ViewSnapshot {
  const next: ViewSnapshot = {
    ...snapshot,
    peopleView: snapshot.peopleView && typeof snapshot.peopleView === "object"
      ? { ...(snapshot.peopleView as Record<string, unknown>) }
      : snapshot.peopleView,
  };
  if (next.tab === "initial" && next.peopleView && typeof next.peopleView === "object") {
    const peopleView = next.peopleView as Partial<PeopleViewState>;
    const selectedId = String(peopleView.selectedId ?? "");
    const candidates = [...(data.initialCalibration?.entities ?? []), ...data.entities];
    if (selectedId && selectedId !== "__new__" && !candidates.some((person: any) => String(person?.id) === selectedId)) {
      peopleView.selectedId = "";
      peopleView.editing = false;
      peopleView.mobileDetail = false;
      peopleView.management = "";
    }
  }
  if (next.tab === "relationships" && next.selectedRelationship) {
    const exists = buildPairs(data, data.personaEntity).some((pair) => pair.key === next.selectedRelationship);
    if (!exists) {
      next.selectedRelationship = "";
      next.relationshipMobileDetail = false;
    }
  }
  if (next.tab === "timeline" && next.selectedMemory && !data.memories.some((memory) => String(memory?.id) === next.selectedMemory && !isRecognitionMemory(memory))) {
    next.selectedMemory = "";
    next.timelineMobileDetail = false;
  }
  return next;
}

export const EDITOR_FORM_SELECTOR = "#pair-progress-form, #memory-form, #manual-memory-form, #story-overview-form, #intimacy-form, #social-form, #world-state-form, #relationship-form, #anniversary-form, #anniversary-new-form, #detail-access-form, #memory-line-form, #calendar-event-form, .person-editor, .initial-relationship-editor, .reconciliation-edit";
const EDITABLE_DASHBOARD_TABS: readonly Tab[] = ["initial", "story", "timeline", "relationships", "world", "reviews"];

type DashboardChatDataset = "gapRecovery" | "pairProgress" | "memories" | "messages" | "relationships" | "world" | "conflicts" | "jobs" | "recallLogs" | "entities" | "reviews" | "lineage" | "socialKnowledge" | "physicalIntimacy" | "viewPreferences" | "calendarEvents" | "status" | "audits" | "initialCalibration" | "storySpine";

const ALL_DASHBOARD_DATASETS: DashboardChatDataset[] = [
  "gapRecovery", "memories", "messages", "relationships", "world", "conflicts", "jobs", "recallLogs", "entities",
  "pairProgress", "reviews", "lineage", "socialKnowledge", "physicalIntimacy", "viewPreferences", "calendarEvents", "status", "audits", "initialCalibration", "storySpine",
];

export function dashboardDatasetsForTab(tab: Tab): DashboardChatDataset[] {
  const byTab: Record<Tab, DashboardChatDataset[]> = {
    albums: [],
    overview: ["gapRecovery", "memories", "relationships", "entities", "viewPreferences", "calendarEvents", "world", "conflicts", "jobs", "lineage", "status", "initialCalibration", "storySpine", "socialKnowledge"],
    initial: ["memories", "relationships", "entities", "world", "socialKnowledge", "physicalIntimacy", "viewPreferences", "initialCalibration", "status"],
    story: ["memories", "storySpine", "entities", "relationships", "viewPreferences", "status"],
    timeline: ["memories", "messages", "relationships", "entities", "status"],
    relationships: ["pairProgress", "memories", "relationships", "entities", "world", "socialKnowledge", "physicalIntimacy", "viewPreferences", "initialCalibration", "status"],
    world: ["memories", "world", "entities", "relationships", "viewPreferences", "calendarEvents", "initialCalibration", "conflicts", "reviews", "audits", "status"],
    reviews: ["conflicts", "reviews", "audits", "status"],
    conflicts: ["conflicts", "status"],
    operations: ["jobs", "status"],
    data: ["status"],
    settings: ["status", "entities"],
  };
  return [...byTab[tab]];
}

const escapeHtml = (value: unknown): string => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#039;");

/** `reviewCount` is the pending 상태 확인 count shown on its section tab (0 hides it). */
export const dashboardNavigation = (reviewCount = 0): NavGroup[] => [
  { id: "home", label: "홈", icon: "overview", defaultTab: "overview", items: [] },
  { id: "memory", label: "기억", icon: "timeline", defaultTab: "timeline", items: [
    { tab: "timeline", label: "타임라인" }, { tab: "story", label: "줄거리" },
  ] },
  { id: "people", label: "인물", icon: "relationships", defaultTab: "initial", items: [
    { tab: "initial", label: "인물 목록" }, { tab: "relationships", label: "관계" },
  ] },
  { id: "world", label: "현재", icon: "clock", defaultTab: "world", items: [] },
  { id: "manage", label: "관리", icon: "operations", defaultTab: "reviews", items: [
    { tab: "reviews", label: "확인 필요", count: reviewCount },
    { tab: "operations", label: "작업 기록" },
    { tab: "data", label: "채팅·백업" }, { tab: "settings", label: "설정" },
  ] },
];

export function dashboardNavGroup(tab: Tab): NavGroupId {
  return dashboardNavigation().find((group) => group.defaultTab === tab || group.items.some((item) => item.tab === tab))?.id ?? "home";
}

export function dashboardSecondaryNavigation(group: NavGroup, activeTab: Tab): string {
  if (!group.items.length) return "";
  return `<h1 class="pagetitle">${escapeHtml(group.label)}</h1>${filmTabs(group.items.map((item) => ({ label: item.label, selected: activeTab === item.tab, count: item.count, action: "tab", data: { tab: item.tab } })), group.label)}`;
}

export function dashboardChatContext(current?: Pick<NonNullable<RuntimeState["current"]>, "characterName" | "chatTitle">): { character: string; chat: string } {
  return { character: current?.characterName || "활성 채팅 없음", chat: current?.chatTitle || "" };
}

export function dashboardTopbarWorkState(
  activity: string,
  connectionIssue?: ServerConnectionIssue,
): { kind: "warn" | "error"; text: string } | undefined {
  if (connectionIssue) return {
    kind: ["unconfigured", "incompatible"].includes(connectionIssue.kind) ? "warn" : "error",
    text: connectionIssue.kind === "incompatible" ? connectionIssue.title : connectionIssue.kind === "unconfigured" ? "서버 연결 필요" : "연결 확인 필요",
  };
  return activity ? { kind: "warn", text: activity } : undefined;
}


export type ExtractionReviewChoice = boolean | undefined;

export async function applyChatProfileChange(state: RuntimeState, data: DashboardData, profile: RpProfile, profileClient: ServerClient): Promise<"local" | "server" | false> {
  if (!state.current || !["companion", "simulation"].includes(profile)) return false;
  if (profile === state.current.profile) { data.error = undefined; data.errorReport = undefined; return false; }
  const {chatId,characterId,profile:previousProfile} = state.current;
  const sameChat = (scope: {chatId:string;characterId:string} | undefined) => scope?.chatId === chatId && scope.characterId === characterId;
  const stillActive = async () => sameChat(state.current) && sameChat(await readCurrentChatScope()) && sameChat(state.current);
  const sourceContext = await readCurrentContext(state);
  if (!sameChat(sourceContext) || !sameChat(state.current)) return false;
  const transitioningToSimulation = previousProfile === "companion" && profile === "simulation";
  const backfill = transitioningToSimulation
    ? await chooseSimulationBackfill(sourceContext.estimatedSourceTokens)
    : false;
  if (backfill === undefined || !await stillActive()) return false;
  const serverHasChat = Boolean(dashboardChat(data,chatId));
  if (!data.currentChatError && data.health?.ok && !serverHasChat) {
    if (backfill) {
      await alertDashboard("과거 기록을 다시 추출하려면 먼저 이 채팅의 RCM 서버 연결을 완료해 주세요.");
      return false;
    }
    state.settings.profiles[chatId] = profile;
    state.current.profile = profile;
    clearDeletedChatState(state, chatId, false);
    addLog(state.logs, "info", "Chat mode saved locally; full backfill is required before server state can be updated", "CHAT_MODE_SAVED");
    return "local";
  }
  let extractionReviewOverride: boolean | undefined;
  if (backfill) {
    requireChatMemoryEnabled(state, chatId, characterId);
    const tokens = sourceContext.estimatedSourceTokens;
    extractionReviewOverride = await chooseExtractionReviewOverride(
      "World Simulation 백필을 재검수할까요?",
      `World Simulation에 필요한 과거 원문 약 ${tokens.toLocaleString()} 입력 토큰을 처리해요. 2차 재검수는 정확도를 높일 수 있지만 호출량과 비용이 늘어나요.`,
      state.settings.postExtractionReview,
    );
    if (extractionReviewOverride === undefined || !await stillActive()) return false;
  }
  const scope = backfill ? serverScopeKey(state.settings, chatId) : undefined;
  const profileRequest = backfill ? withExtractionReviewOverride({ profile, backfill }, extractionReviewOverride as boolean) : { profile, backfill: false };
  await profileClient.request(`/v1/chats/${encodeURIComponent(chatId)}`, { method: "PATCH", body: JSON.stringify(profileRequest) });
  if (!await stillActive()) return false;
  state.settings.profiles[chatId] = profile;
  state.current.profile = profile;
  if (scope) state.settings.backfillApproved[scope] = true;
  return "server";
}

/** Choose whether a Companion → Simulation transition also reprocesses past records. */
export async function chooseSimulationBackfill(
  estimatedTokens: number,
): Promise<boolean | undefined> {
  if (typeof document === "undefined" || typeof window === "undefined") return undefined;
  const dialog = document.createElement("dialog");
  dialog.className = "review-choice-dialog";
  dialog.setAttribute("aria-labelledby", "simulation-backfill-title");
  dialog.innerHTML = `<div class="review-choice-dialog__body"><h2 id="simulation-backfill-title">World Simulation으로 변경</h2><p>유형만 바꾸거나, 과거 기록을 다시 추출해 World Simulation 기억까지 준비할 수 있어요.</p><fieldset class="review-choice-options"><legend>과거 기록 처리</legend><label><input type="radio" name="simulation-backfill" value="type-only" checked><span><strong>유형만 변경</strong><small>앞으로의 대화부터 World Simulation 방식으로 처리해요.</small></span></label><label><input type="radio" name="simulation-backfill" value="backfill"><span><strong>과거 기록 다시 추출</strong><small>과거 원문 약 ${escapeHtml(estimatedTokens.toLocaleString())} 입력 토큰을 처리해요. 호출량과 비용이 늘어날 수 있어요.</small></span></label></fieldset><div class="actions"><button class="btn btn--primary" type="button" value="apply">변경</button><button class="btn" type="button" value="cancel">취소</button></div></div>`;
  document.body.append(dialog);
  try {
    return await new Promise<boolean | undefined>((resolve) => {
      let settled = false;
      const settle = (choice: boolean | undefined) => {
        if (settled) return;
        settled = true;
        resolve(choice);
      };
      dialog.addEventListener("click", (event) => {
        const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[value]");
        if (!button) return;
        if (button.value === "apply") {
          const checked = dialog.querySelector<HTMLInputElement>('input[name="simulation-backfill"]:checked');
          dialog.close(checked?.value ?? "type-only");
          return;
        }
        dialog.returnValue = "cancel";
        dialog.close();
      });
      dialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        dialog.returnValue = "cancel";
        dialog.close();
      });
      dialog.addEventListener("close", () => settle(dialog.returnValue === "backfill" ? true : dialog.returnValue === "type-only" ? false : undefined), { once: true });
      dialog.showModal();
    });
  } finally {
    dialog.remove();
  }
}

/** Shared themed messages; native dialog supplies focus trapping and Escape. */
/** Film dialog markup; buttons stack on phones (cancel below). A destructive confirm names its verb and uses danger-solid. */
/** `keep` marks a dialog whose safe default is the cancel choice (e.g. an optional paid action): cancel carries the emphasis. */
export function dialogHtml(opts: { id: string; title: string; body: string; confirm: string; cancel?: string; danger?: boolean; notice?: boolean; keep?: boolean }): string {
  const confirm = `<button type="button" class="btn ${opts.danger ? "btn--danger-solid" : opts.keep ? "btn--secondary" : "btn--primary"}" value="confirm"${opts.notice ? " autofocus" : ""}>${escapeHtml(opts.confirm)}</button>`;
  const cancel = opts.notice ? "" : `<button type="button" class="btn ${opts.keep ? "btn--primary" : "btn--quiet"}" value="cancel" autofocus>${escapeHtml(opts.cancel ?? "취소")}</button>`;
  return `<h3 id="${opts.id}">${escapeHtml(opts.title)}</h3>${opts.body}<div class="dialog__actions">${cancel}${confirm}</div>`;
}

export async function chooseMemoryCreation(): Promise<'manual' | 'source' | undefined> {
  const dialog = document.createElement('dialog');
  dialog.className = 'scene-sheet film create-sheet';
  dialog.setAttribute('aria-labelledby', 'memory-create-title');
  const option = (action: 'manual' | 'source', glyph: string, title: string, hint: string) => `<button type="button" class="create-opt" data-action="${action}"><span class="create-opt__ico">${icon(glyph)}</span><span class="create-opt__txt"><b>${title}</b><small>${hint}</small></span><span class="chev" aria-hidden="true">${icon('chevron')}</span></button>`;
  dialog.innerHTML = `<div class="scene-sheet__body"><h2 class="scene-sheet__title" id="memory-create-title">기억 추가</h2><div class="create-sheet__list">${option('manual', 'pencil', '직접 쓰기', '내용을 직접 입력해요')}${option('source', 'search', '원문에서 만들기', '원문을 골라 빠진 기억을 찾아요')}</div><div class="create-sheet__foot">${btn('닫기', { kind: 'quiet', action: 'close' })}</div></div>`;
  document.body.append(dialog);
  try {
    return await new Promise(resolve => {
      dialog.addEventListener('click', event => {
        const choice = (event.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
        if (choice) dialog.close(choice);
        else if (event.target === dialog) dialog.close();
      });
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'manual' || dialog.returnValue === 'source' ? dialog.returnValue : undefined), { once: true });
      dialog.showModal();
    });
  } finally { dialog.remove(); }
}

export async function confirmDashboard(message: string, notice = false, labels: { confirm?: string; cancel?: string; title?: string; danger?: boolean; keep?: boolean; bodyHtml?: string; className?: string } = {}): Promise<boolean> {
  const dialog = document.createElement("dialog");
  dialog.className = `dialog film${labels.className ? ` ${labels.className}` : ""}`;
  dialog.setAttribute("aria-labelledby", "rcm-message-title");
  dialog.innerHTML = dialogHtml({ id: "rcm-message-title", title: labels.title ?? (notice ? "RCM 안내" : "작업 확인"), body: labels.bodyHtml ?? `<p class="dialog__text">${escapeHtml(message)}</p>`, confirm: labels.confirm ?? "확인", cancel: labels.cancel, danger: labels.danger, keep: labels.keep, notice });
  document.body.append(dialog);
  try {
    return await new Promise<boolean>((resolve) => {
      // PocketRisu's plugin iframe can disallow form submission, including
      // method="dialog". Close explicitly so pointer and keyboard activation work.
      dialog.addEventListener("click", (event) => {
        const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[value]");
        if (button) dialog.close(button.value);
      });
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm"), { once: true });
      dialog.showModal();
    });
  } finally { dialog.remove(); }
}

async function confirmHideLineWithStoryOption(message: string, title = "작업 확인"): Promise<{ confirmed: boolean; rewriteStory: boolean }> {
  const dialog = document.createElement("dialog");
  dialog.className = "dialog film";
  dialog.setAttribute("aria-labelledby", "rcm-message-title");
  const body = `<p class="dialog__text">${escapeHtml(message)}</p><label class="check" style="margin-top:12px"><input type="checkbox" name="rewriteStory"><span>줄거리 요약도 같이 다시 쓰기<small>틀린 내용이라 줄거리에서도 지워야 할 때만 체크해요. 자잘한 정리는 체크 없이 바로 끝나요.</small></span></label>`;
  dialog.innerHTML = dialogHtml({ id: "rcm-message-title", title, body, confirm: "빼기", cancel: "취소" });
  document.body.append(dialog);
  try {
    return await new Promise<{ confirmed: boolean; rewriteStory: boolean }>((resolve) => {
      dialog.addEventListener("click", (event) => {
        const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[value]");
        if (button) dialog.close(button.value);
      });
      dialog.addEventListener("close", () => {
        const checked = dialog.querySelector<HTMLInputElement>('input[name="rewriteStory"]')?.checked === true;
        resolve({ confirmed: dialog.returnValue === "confirm", rewriteStory: checked });
      }, { once: true });
      dialog.showModal();
    });
  } finally { dialog.remove(); }
}

async function alertDashboard(message: string): Promise<void> {
  await confirmDashboard(message, true);
}

export async function applyQueuedExtractionReview(client: ServerClient, enabled: boolean, confirm = confirmDashboard): Promise<void> {
  const { jobIds } = await client.request<{ jobIds: string[] }>("/v1/jobs/extraction-review");
  if (jobIds.length && await confirm(`모든 채팅의 대기 추출 ${jobIds.length}건에도 재검수 ${enabled ? "켜짐" : "꺼짐"}을 적용할까요? 실행 중인 작업은 유지해요.`, false, { title: "추출 재검수", confirm: "적용", cancel: "그대로", keep: true })) {
    await client.request("/v1/jobs/extraction-review", { method: "PUT", body: JSON.stringify({ jobIds, enabled }) });
  }
}

export async function applyTranslationSettingsChange(state: RuntimeState, records: TranslationSource[], queued: boolean, confirm = confirmDashboard): Promise<void> {
  if (!records.length) return;
  // Source text shown as written has no stored translation to redo.
  const cached = await readCachedTranslations(state, records.filter(record => !shownAsWritten(record)), state.settings.translationProvider);
  if (!queued && !cached.length) return;
  if (await confirm("새 설정은 앞으로 번역할 항목에 적용돼요. 이미 저장된 이 채팅의 번역도 지금 새 설정으로 다시 만들까요? 보조 모델을 쓰면 호출이 많이 생길 수 있어요.", false, { title: "참고 번역", cancel: "그대로 두기", confirm: "다시 번역", keep: true })) {
    const { chatId, serverInstanceId } = records[0]!;
    requireChatMemoryEnabled(state, chatId);
    const results = await retranslateChatRecords(state, { chatId, serverInstanceId }, cached);
    const failed = results.find(item => item.error);
    if (failed) throw new Error(failed.error);
  }
}

/** The settings action is scoped to the chat and saved provider that the user confirmed. */
export async function applyGoogleRetranslation(state: RuntimeState, records: TranslationSource[], confirm = confirmDashboard): Promise<boolean> {
  const chatId = state.current?.chatId, provider = state.settings.translationProvider, serverUrl = state.settings.serverUrl;
  if (!chatId || provider === "google" || !isChatMemoryEnabled(state.settings, chatId, state.current?.characterId)) return false;
  const selected = records.filter(record => record.chatId === chatId);
  if (!selected.length || !await confirm(`이 채팅에서 Google로 번역한 ${selected.length}개를 보조 모델로 다시 번역할까요? 보조 호출이 생겨요.`, false,
    { title: "참고 번역", cancel: "취소", confirm: "다시 번역" })) return false;
  if (state.current?.chatId !== chatId || state.settings.serverUrl !== serverUrl || state.settings.translationProvider !== provider) return false;
  requireChatMemoryEnabled(state, chatId);
  await retranslateGoogleRecords(state, selected);
  return true;
}

export type ChatBackupImportChoice = "original" | "current" | undefined;

/** Choose the only meaningful destinations for a single-chat backup. */
export async function chooseChatBackupImport(canTransplant: boolean): Promise<ChatBackupImportChoice> {
  const dialog = document.createElement("dialog");
  dialog.className = "dialog film";
  dialog.setAttribute("aria-labelledby", "rcm-chat-backup-title");
  dialog.innerHTML = `<h3 id="rcm-chat-backup-title">채팅 백업 불러오기</h3><p class="dialog__text">이 백업을 어디에 복원할까요?</p><div class="dialog__actions"><button type="button" class="btn btn--quiet" value="cancel" autofocus>취소</button>${canTransplant ? '<button type="button" class="btn btn--secondary" value="current">현재 채팅으로 기억 이식</button>' : ""}<button type="button" class="btn btn--primary" value="original">원래 채팅에 복원</button></div>`;
  document.body.append(dialog);
  try {
    return await new Promise<ChatBackupImportChoice>((resolve) => {
      dialog.addEventListener("click", (event) => {
        const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[value]");
        if (button) dialog.close(button.value);
      });
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "original" || dialog.returnValue === "current" ? dialog.returnValue : undefined), { once: true });
      dialog.showModal();
    });
  } finally { dialog.remove(); }
}

const RELEASE_NOTES_ACK_KEY = "rcm.product-release-notes.v2";

export function releaseNotesAcknowledged(value: unknown, version: string): boolean {
  return !!value && typeof value === "object" && (value as { version?: unknown }).version === version;
}

export function releaseNotesForVersion(version: string): string | undefined {
  const releases: Record<string, string[]> = {
    "1.0.0": ["Risu Cognitive Memory의 첫 정식 릴리스예요."],
  };
  return releases[version]?.map((line) => `• ${line}`).join("\n");
}

export function formatReleaseNotes(value: string): string {
  return value.replaceAll("\r", "").split("\n").map((line) => line
    .replace(/^#{1,6}\s+/, "")
    .replace(/^\s*[-*]\s+/, "• ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1"))
    .join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Release notes as a quiet, scrollable list: bullets become list items, other lines short paragraphs. */
export function releaseNotesHtml(message: string): string {
  const blocks: string[] = [];
  let items: string[] = [];
  const flush = () => { if (items.length) blocks.push(`<ul>${items.join("")}</ul>`); items = []; };
  for (const raw of message.split("\n")) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (line.startsWith("• ")) items.push(`<li>${escapeHtml(line.slice(2))}</li>`);
    else { flush(); blocks.push(`<p>${escapeHtml(line)}</p>`); }
  }
  flush();
  return `<div class="dialog__notes" tabindex="0">${blocks.join("")}</div>`;
}

export function completedProductReleaseNotice(
  status: RuntimeState["updateStatus"],
  currentPluginVersion = RCM_PLUGIN_VERSION,
): { version: string; message: string } | undefined {
  if (!status?.configured || status.error || status.available || status.restartRequired || pluginUpdateNeeded(status, currentPluginVersion)) return undefined;
  const version = status.latestVersion;
  if (!version || compareNumericVersions(version, currentPluginVersion) < 0) return undefined;
  const notes = formatReleaseNotes(status.latestReleaseNotes ?? "")
    || releaseNotesForVersion(version)
    || `RCM ${version} 업데이트가 완료됐어요.`;
  const message = status.notesUrl ? `${notes}\n\n자세한 내용: ${status.notesUrl}` : notes;
  return { version, message };
}

async function showCompletedProductReleaseNotice(state: RuntimeState): Promise<void> {
  const notice = completedProductReleaseNotice(state.updateStatus);
  if (!notice) return;
  const acknowledgement = await loadStoredJson<{ version?: string }>(RELEASE_NOTES_ACK_KEY);
  if (releaseNotesAcknowledged(acknowledgement, notice.version)) return;
  const acknowledged = await confirmDashboard(notice.message, true, { title: `RCM ${notice.version} 업데이트`, confirm: "확인", bodyHtml: releaseNotesHtml(notice.message), className: "dialog--notes" });
  if (acknowledged) await saveStoredJson(RELEASE_NOTES_ACK_KEY, { version: notice.version });
}

/** Ask once for an expensive bulk operation without changing the saved default. */
export async function chooseExtractionReviewOverride(
  title: string,
  detail: string,
  defaultEnabled: boolean,
): Promise<ExtractionReviewChoice> {
  const defaultText = defaultEnabled ? "켜짐" : "꺼짐";
  if (typeof document === "undefined" || typeof window === "undefined") return undefined;
  const dialog = document.createElement("dialog");
  dialog.className = "dialog film";
  dialog.setAttribute("aria-labelledby", "review-choice-title");
  dialog.innerHTML = `<h3 id="review-choice-title">${escapeHtml(title)}</h3><p class="dialog__text">${escapeHtml(detail)}</p><fieldset class="choices"><legend class="sr-only">추출 방식</legend><label class="check"><input type="radio" name="review-mode" value="basic" ${defaultEnabled ? "" : "checked"}><span>기본 추출<small>한 번의 추출 결과를 바로 상태 대조에 사용해요.</small></span></label><label class="check"><input type="radio" name="review-mode" value="review" ${defaultEnabled ? "checked" : ""}><span>재검수 추가<small>Gemini 3.7 Flash급 이상의 모델에서는 보통 필요하지 않아요. 기억 묶음마다 호출이 1회 추가되며 추가 보완이나 재시도 시 더 늘 수 있어요.</small></span></label></fieldset><p class="sub">이 선택은 이번 작업에만 적용되며 설정의 전역 기본값(${defaultText})은 바뀌지 않아요.</p><div class="dialog__actions"><button class="btn btn--quiet" type="button" value="cancel">취소</button><button class="btn btn--primary" type="button" value="start">시작</button></div>`;
  document.body.append(dialog);
  try {
    return await new Promise<ExtractionReviewChoice>((resolve) => {
      let settled = false;
      const settle = (choice: ExtractionReviewChoice) => {
        if (settled) return;
        settled = true;
        resolve(choice);
      };
      dialog.addEventListener("click", (event) => {
        const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[value]");
        if (!button) return;
        const value = button.value;
        if (value === "start") {
          event.preventDefault();
          const checked = dialog.querySelector<HTMLInputElement>('input[name="review-mode"]:checked');
          dialog.close(checked?.value ?? "basic");
          return;
        }
        dialog.returnValue = value;
        dialog.close();
      });
      dialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        dialog.returnValue = "cancel";
        dialog.close();
      });
      dialog.addEventListener("close", () => {
        settle(dialog.returnValue === "review" ? true : dialog.returnValue === "basic" ? false : undefined);
      });
      dialog.showModal();
    });
  } finally {
    dialog.remove();
  }
}

export function episodeRegenerationComparisonText(preview: any): string {
  const counts = preview?.counts ?? {};
  const describe = (value: any) => (value?.memories ?? []).map((memory: any, index: number) => {
    const details = (memory.details ?? []).map((item: any) => `  · ${item.text}`).join("\n");
    const dialogue = (memory.keyDialogues ?? []).map((item: any) => `  “${item.text}” — ${item.speaker}`).join("\n");
    return `${index + 1}. ${memory.title}\n${memory.content}${details ? `\n${details}` : ""}${dialogue ? `\n${dialogue}` : ""}`;
  }).join("\n\n") || "(에피소드 없음)";
  return `기존: 에피소드 ${counts.before?.memories ?? 0}, 세부 ${counts.before?.details ?? 0}, 대사 ${counts.before?.dialogues ?? 0}\n\n${describe(preview?.before)}\n\n──────── 새 후보 ────────\n새 후보: 에피소드 ${counts.after?.memories ?? 0}, 세부 ${counts.after?.details ?? 0}, 대사 ${counts.after?.dialogues ?? 0}\n\n${describe(preview?.after)}`;
}

export function canonicalRegenerationComparisonText(preview: any): string {
  const before = preview?.counts?.before ?? {}, after = preview?.counts?.after ?? {}, diff = preview?.diff ?? {};
  const delta = (key: string) => `+${diff[key]?.added ?? 0}/-${diff[key]?.removed ?? 0}`;
  const titles = (items: unknown) => Array.isArray(items) && items.length ? items.map((item) => `· ${String(item)}`).join("\n") : "(없음)";
  return `기존 이후 정본: 기억 ${before.memories ?? 0}, 세부 ${before.details ?? 0}, belief ${before.beliefs ?? 0}, 약속 ${before.promises ?? 0}\n새 후보: 기억 ${after.memories ?? 0}, 세부 ${after.details ?? 0}, belief ${after.beliefs ?? 0}, 약속 ${after.promises ?? 0}\n변화: 기억 ${delta("memories")}, 세부 ${delta("details")}, belief ${delta("beliefs")}, 약속 ${delta("promises")} · 변경 묶음 ${preview?.changedBatchCount ?? 0}개\n\n기존 주요 에피소드\n${titles(preview?.highlights?.before)}\n\n새 주요 에피소드\n${titles(preview?.highlights?.after)}`;
}

const parseJson = <T>(value: unknown, fallback: T): T => {
  try { return typeof value === "string" ? JSON.parse(value) as T : fallback; } catch { return fallback; }
};

const formatTime = (value: unknown): string => {
  const time = Number(value);
  return Number.isFinite(time) && time > 0 ? new Date(time).toLocaleString() : "—";
};

const formatRelativeTime = (value: unknown): string => {
  const time = Number(value);
  if (!Number.isFinite(time) || time <= 0) return "아직 없음";
  const seconds = Math.max(0, Math.floor((Date.now() - time) / 1_000));
  if (seconds < 60) return "방금 전";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return days < 30 ? `${days}일 전` : new Date(time).toLocaleDateString();
};

const status = (kind: "ok" | "warn" | "error" | "neutral", text: string): string =>
  `<span class="state state--${kind}">${icon(kind === "ok" ? "check" : kind === "warn" || kind === "neutral" ? "clock" : "error")}<span>${escapeHtml(text)}</span></span>`;

type HomeMessageTone = "neutral" | "success" | "warning" | "danger";

export function homeMessage(options: {
  title: string;
  bodyHtml?: string;
  actionsHtml?: string;
  tone?: HomeMessageTone;
  iconName?: string;
  role?: "status" | "alert";
  className?: string;
  detailsHtml?: string;
  disclosureLabel?: string;
}): string {
  const tone = options.tone ?? "neutral";
  const iconName = options.iconName ?? (tone === "danger" ? "error" : tone === "success" ? "check" : tone === "warning" ? "alert" : "clock");
  const className = options.className ? ` ${options.className}` : "";
  const content = `<span class="msg__icon">${icon(iconName)}</span><div class="msg__body"><b>${escapeHtml(options.title)}</b>${options.bodyHtml ?? ""}</div>`;
  if (options.detailsHtml !== undefined) {
    return `<details class="msg msg--${tone}${className}"${options.role ? ` role="${options.role}"` : ""}><summary>${content}<span class="msg__more">${escapeHtml(options.disclosureLabel ?? "상태 보기")}${icon("chevron")}</span></summary><div class="msg__details">${options.detailsHtml}</div></details>`;
  }
  return `<section class="msg msg--${tone}${className}" role="${options.role ?? (tone === "danger" ? "alert" : "status")}">${content}${options.actionsHtml ? `<div class="msg__acts">${options.actionsHtml}</div>` : ""}</section>`;
}

export function updateNotice(state: RuntimeState): string {
  if (state.updateApplying) return homeMessage({
    title: state.updateApplying.error ? "서버 업데이트를 확인해 주세요" : `RCM ${state.updateApplying.targetVersion} 업데이트 중`,
    bodyHtml: `<p>${escapeHtml(state.updateApplying.error ?? "새 서버를 적용하고 다시 연결하고 있어요. 잠시만 기다려 주세요.")}</p>`,
    tone: state.updateApplying.error ? "warning" : "neutral",
    actionsHtml: state.updateApplying.error ? btn("상태 다시 확인", { action: "check-update", kind: "quiet" }) : undefined,
  });
  const update = state.updateStatus;
  const pluginUpdate = pluginUpdateNeeded(update);
  if (!update?.configured || (!update.available && !update.restartRequired && !pluginUpdate && !update.error)) return "";
  if (update.restartRequired) return homeMessage({
    title: "서버 업데이트가 준비됐어요",
    bodyHtml: `<p>RCM ${escapeHtml(update.stagedVersion ?? update.latestServerVersion ?? "새 버전")} 적용을 마치려면 ${update.canApplyAutomatically ? "아래 버튼을 눌러 주세요" : "이번에는 서버를 다시 시작해 주세요"}. 사용자 설정과 기억 데이터는 유지돼요.${pluginUpdate ? " 서버 설치 후 플러그인도 업데이트하면 다시 연결돼요." : ""}</p>`,
    actionsHtml: update.canApplyAutomatically ? '<button class="btn btn--primary" data-action="stage-server-update">서버 업데이트 설치</button>' : undefined,
    tone: "warning",
  });
  if (update.available) return homeMessage({
    title: `RCM ${update.latestVersion ?? update.latestServerVersion ?? "새 버전"} 업데이트`,
    bodyHtml: pluginUpdate
      ? "<p>서버 설치 후 Risu 플러그인 메뉴의 + 버튼으로 플러그인도 업데이트하면 다시 연결돼요.</p>"
      : "<p>새 서버 버전을 설치할 수 있어요. 이 릴리스에는 플러그인 업데이트가 필요하지 않아요.</p>",
    actionsHtml: update.canStageServer ? `<button class="btn btn--primary" data-action="stage-server-update">${update.canApplyAutomatically ? "서버 업데이트 설치" : "서버 업데이트 준비"}</button>` : '<button class="btn btn--quiet" data-action="tab" data-tab="settings" data-settings-section="server">설치 방법 보기 <span aria-hidden="true">→</span></button>',
    tone: "neutral",
  });
  if (pluginUpdate) return homeMessage({
    title: `RCM ${update.latestPluginVersion} 플러그인 업데이트 필요`,
    bodyHtml: "<p>Risu 플러그인 메뉴의 + 버튼으로 새 플러그인을 설치해 주세요.</p>",
    tone: "warning",
  });
  return homeMessage({ title: "업데이트 확인에 실패했어요", bodyHtml: `<p>${escapeHtml(update.error ?? "업데이트 정보를 읽지 못했어요.")}</p>`, tone: "warning" });
}

/** Page intro under the group title and section tabs: the page title is for screen readers, the description a quiet line. */
function pageHeader(title: string, description: string, actions = ""): string {
  return `<div class="intro"><h2 class="sr-only">${escapeHtml(title)}</h2>${description ? `<p class="sub">${escapeHtml(description)}</p>` : ""}${actions ? `<div class="intro__acts">${actions}</div>` : ""}</div>`;
}

export function estimateBackfillAuxiliaryCalls(state: RuntimeState, data: Pick<DashboardData, "initialCalibration"> & Partial<DashboardData>): {
  initialCalls: number;
  storyCalls: number;
  extractionGroups: number;
  groupTurns: number;
  reviewIncluded: boolean;
} {
  const context = state.current;
  if (!context) return { initialCalls: 0, storyCalls: 0, extractionGroups: 0, groupTurns: 4, reviewIncluded: false };
  const visibleAssistantTurns = context.messageVisibility?.filter((message) => message.visibility === "active" && message.role === "assistant").length;
  const managed = dashboardChat(data,context.chatId)?.ingestionState === 'managed';
  const remaining = managed ? managedBackfillSource(state, data as DashboardData) : undefined;
  const completedTurns = remaining ? remaining.turns : visibleAssistantTurns === undefined
    ? Math.ceil(Math.max(0, context.sourceActiveMessageCount) / 2)
    : visibleAssistantTurns;
  return estimateBackfillCalls({ completedTurns, groupTurns: context.extractionGroupTurns,
    sourceTokens: managed ? 0 : context.estimatedSourceTokens ?? 0,
    initialStatus: data.initialCalibration?.status ?? 'unseeded', reviewIncluded: state.settings.postExtractionReview });
}

export function shouldOfferBackfill(state: RuntimeState, data: DashboardData): boolean {
  const context = state.current;
  if (!context || data.connectionIssue || !isChatMemoryEnabled(state.settings, context.chatId, context.characterId) || context.sourceActiveMessageCount === 0) return false;
  const serverInventoryKnown = Boolean(data.health?.ok) && !data.currentChatError && (data.currentChat !== undefined || !data.adminError);
  const serverChat = dashboardChat(data,context.chatId);
  if ([data.lineage?.status, serverChat?.lineage?.status, state.lineageProbe?.result?.status].some(status => status === "choice_required" || status === "ambiguous")) return false;
  if (serverChat?.ingestionState === "managed") {
    if (!serverInventoryKnown || data.connectionIssue || data.jobsError) return false;
    const groupTurns = context.extractionGroupTurns || 6;
    // One full eligible group exceeds ordinary protected turns / sub-group remainder.
    const readyGroup = data.chatId === context.chatId && data.bufferedTurns >= groupTurns;
    // Count difference is a conservative lower bound; never compare against archived source.
    const unsynced = managedBackfillSource(state, data).unsynced;
    const ordinaryRemainder = 2 * ((context.editProtectionTurns ?? 2) + groupTurns - 1) + 1;
    return readyGroup || unsynced > ordinaryRemainder;
  }
  if (serverChat) return serverChat.ingestionState === "historical_pending" && Number(serverChat.historicalBackfillMessages ?? 0) > 0;
  return serverInventoryKnown && context.sourceActiveMessageCount > 10;
}

function managedBackfillSource(state: RuntimeState, data: DashboardData): { count: number; unsynced: number; turns: number } {
  const chat = dashboardChat(data,state.current?.chatId);
  const unsynced = chat?.activeMessages === undefined ? 0
    : Math.max(0, (state.current?.sourceActiveMessageCount ?? 0) - Number(chat.activeMessages));
  return { count: Number(data.backfillMessages ?? 0) + unsynced, unsynced,
    turns: Number(data.bufferedTurns ?? 0) + Number(data.protectedTurns ?? 0) + Math.ceil(unsynced / 2) };
}


export function syncReviewActivity(state: RuntimeState, data: Pick<DashboardData, "reconciliationReviews"> & Partial<Pick<DashboardData, "conflicts" | "pendingReviews">> & { extractionAudits?: any[] }): void {
  const pendingReconciliations = data.reconciliationReviews.filter((item) => item.status === "pending").length;
  const pendingReviews = pendingAttentionCount(data);
  const current = state.statusSummary;
  if (current?.pendingReconciliations === pendingReconciliations
    && current?.pendingReviews === pendingReviews) return;
  state.statusSummary = {
    ...(current ?? { queuedJobs: 0, failedJobs: 0, pendingEmbeddings: 0, failedEmbeddings: 0 }),
    pendingReconciliations,
    pendingReviews,
  };
  state.publishStatusSummary?.();
}

export function syncPendingReviewCount(state: RuntimeState, pendingReviews?: number): void {
  const count = Number(pendingReviews);
  if (!Number.isFinite(count)) return;
  const normalized = Math.max(0, count);
  if (state.statusSummary?.pendingReviews === normalized) return;
  state.statusSummary = {
    ...(state.statusSummary ?? { queuedJobs: 0, failedJobs: 0, pendingEmbeddings: 0, failedEmbeddings: 0 }),
    pendingReviews: normalized,
  };
  state.publishStatusSummary?.();
}

export function reviewBadgeVisible(state: RuntimeState): boolean {
  return (state.statusSummary?.pendingReviews ?? 0) > 0;
}

export async function pauseWorkerForQueueMutation(
  state: RuntimeState,
  client: ServerClient,
  dependencies: { persist?: typeof saveSettings; updateMenu?: typeof updateWorkerMenuButton } = {},
): Promise<void> {
  if (state.settings.workerPaused) return;
  if (state.settings.extractionEngine === "server") state.serverWorker = await client.pauseServerWorker();
  state.settings.workerPaused = true;
  await (dependencies.persist ?? saveSettings)(state.settings);
  await (dependencies.updateMenu ?? updateWorkerMenuButton)(state);
  state.publishActivity?.();
}

async function requestFailedJobRetry(state: RuntimeState, client: ServerClient, chatId: string): Promise<number> {
  const result = await client.request<{ retried: number }>(`/v1/chats/${encodeURIComponent(chatId)}/jobs/retry-failed`, { method: "POST" });
  addLog(state.logs, "info", `${result.retried} failed extraction job(s) returned to queued state`, "JOBS_REQUEUED");
  if (result.retried > 0) void drainWorker(state, client);
  return result.retried;
}

export async function retryFailedJobs(state: RuntimeState, client: ServerClient, chatId: string): Promise<number> {
  await syncCurrentSourceLedger(client,state,chatId);
  return requestFailedJobRetry(state,client,chatId);
}

export async function retryFailedWork(state: RuntimeState, client: ServerClient, chatId: string, publish: (busy: boolean, feedback?: ActionState) => void): Promise<void> {
  publish(true);
  try {
    await syncCurrentSourceLedger(client,state,chatId);
    const results = await Promise.allSettled([
      requestFailedJobRetry(state, client, chatId),
      state.statusSummary?.failedEmbeddings
        ? client.request<{ retried: number }>(`/v1/chats/${encodeURIComponent(chatId)}/embeddings/retry-failed`, { method: "POST" }).then(result => result.retried)
        : Promise.resolve(0),
    ]);
    const count = results.reduce((sum, result) => sum + (result.status === "fulfilled" ? result.value : 0), 0);
    const failure = results.find(result => result.status === "rejected");
    if (failure?.status === "rejected") {
      const errorReport = formatServerError(failure.reason);
      publish(false, { kind: "error", ...(errorReport ? { errorReport } : {}), message: `${count ? `${count}건을 대기열에 넣었어요. ` : ""}${failure.reason instanceof Error ? failure.reason.message : String(failure.reason)}` });
      return;
    }
    if (!count) throw new Error("다시 시도할 실패 작업이 없어요. 처리 상태를 확인해 주세요.");
    publish(false, { kind: "success", message: `${count}건을 대기열에 넣었어요.${state.settings.workerPaused || state.serverWorker?.state === "paused" ? " 처리 재개를 누르면 시작해요." : state.mainGeneration ? " 메인 응답이 끝나면 시작해요." : ""}` });
  } catch (error) {
    const errorReport = formatServerError(error);
    publish(false, { kind: "error", ...(errorReport ? { errorReport } : {}), message: errorMessage(error) });
  }
}

export async function closeDashboardContainer(
  state: RuntimeState,
  hideContainer: () => Promise<void> = () => risuai.hideContainer(),
): Promise<void> {
  // The floating widget lives in PocketRisu's host document while this code
  // runs inside the plugin iframe. Restore it before the host hides/throttles
  // the iframe, otherwise the follow-up host call may never become visible.
  try {
    await state.setStatusWidgetHidden?.(false);
  } catch (error) {
    addLog(state.logs, "warn", `Status widget restore failed while closing dashboard: [오류 원문 제외]`, "STATUS_WIDGET_RESTORE_FAILED");
  }
  await setToastDashboard(state);
  await hideContainer();
}

export function backfillNotice(state: RuntimeState, data: DashboardData): string {
  const lineageNotice = lineageProbeNotice(state);
  if (lineageNotice) return lineageNotice;
  const context = state.current;
  if (context && !isChatMemoryEnabled(state.settings, context.chatId, context.characterId)) return homeMessage({
    title: CHAT_WORK_HELD_MESSAGE,
    bodyHtml: "<p>기억과 대기 작업은 그대로예요. 다시 켜면 이어서 처리해요.</p>",
  });
  if (!context || !shouldOfferBackfill(state, data)) return "";
  const serverMissing = Boolean(data.health?.ok) && !data.currentChatError && !dashboardChat(data,context.chatId);
  const serverChat = dashboardChat(data,context.chatId);
  const pocketCount = Number(context.sourceMessageCount);
  const syncedCount = Number(serverChat?.messages ?? 0);
  const managed = serverChat?.ingestionState === "managed";
  const remaining = managedBackfillSource(state, data);
  const title = managed ? "남은 대화를 기억으로 정리할까요?" : "과거 대화를 기억으로 정리할까요?";
  const detail = managed
    ? `지금 기억은 그대로 두고, 아직 기억에 없는 원문 ${remaining.unsynced ? "최소 " : ""}${remaining.count.toLocaleString()}개만 처리해요.`
    : serverMissing
    ? "현재 Risu 채팅 전체를 처음 동기화해 기억·관계·세계 사실을 만들어요."
    : "서버에 아직 없는 과거 원문을 가져와 기억·관계·세계 사실을 만들어요.";
  const calls = estimateBackfillAuxiliaryCalls(state, data);
  return homeMessage({
    title,
    bodyHtml: `<p>${detail}</p>${serverChat?.hasImportedMemory ? "<p>가져온 기억과 겹치는 대화는 다시 처리되어 비용이 늘 수 있어요.</p>" : ""}<details class="home-backfill__details" data-preserve-open="home-backfill-calls"><summary><span>Risu 원문 ${pocketCount.toLocaleString()}개 · 서버 ${syncedCount.toLocaleString()}개 · 정리 묶음 약 ${calls.extractionGroups.toLocaleString()}</span><span class="chev" aria-hidden="true">${icon("chevron")}</span></summary><div class="home-backfill__calls"><p>기본은 묶음마다 장면 추출과 상태 추출·대조, 두 번의 호출이에요. 관계·줄거리 정리에도 보조 모델을 호출해요. 전체 호출 수는 추출 결과에 따라 늘어나요.</p><ul><li>${calls.groupTurns}턴씩 기억 정리 · 장면·상태 합계 약 ${(calls.extractionGroups * 2).toLocaleString()}회</li><li>초기 장부 ${calls.initialCalls}회 · 줄거리 정리 약 ${calls.storyCalls.toLocaleString()}회</li><li>관계 상태·마지막 장부 대조: 추출 결과에 따라 추가</li><li>재검수: 선택 시 묶음마다 1회 추가${calls.reviewIncluded ? " · 현재 기본값 켜짐" : ""}</li><li>형식·근거 보완, 이어서 추출, 재시도는 필요할 때 추가돼요.</li></ul>${managed || context.estimatedSourceTokens === undefined ? "" : `<p>원문 약 ${context.estimatedSourceTokens.toLocaleString()}토큰</p>`}<p>원문 토큰은 실제 전송량이나 청구량이 아니에요. 진행 화면에서 후처리를 포함한 실제 호출 수를 확인할 수 있어요.</p></div></details>${setupPendingIn(data, state.lineageProbe) ? `<p class="home-backfill__hint">과거 줄거리를 요약한 로어북이 있다면 <button type="button" class="home-backfill__link" data-action="open-setup-sources">설정 재료</button>에서 빼고 시작해 주세요.</p>` : ""}`,
    actionsHtml: `<button class="btn btn--primary home-backfill__action" data-action="approve-backfill">${managed ? "남은 대화로 기억 생성" : "과거 대화로 기억 생성"}</button>`,
    className: "home-backfill",
  });
}

export function lineageProbeNotice(state: RuntimeState): string {
  const probe = state.lineageProbe;
  if (probe?.status !== "ready" || !probe.result || probe.result.status === "none") return "";
  const candidates = probe.result.candidates;
  const selected = probe.selectedParentId ?? candidates[0]?.chatId ?? "";
  const choice = probe.result.status === "ambiguous"
    ? `<select data-action="select-probe-source">${candidates.map((item) => `<option value="${escapeHtml(item.chatId)}" ${selected === item.chatId ? "selected" : ""}>${escapeHtml(item.title || item.chatId)}</option>`).join("")}</select>`
    : "";
  return homeMessage({
    title: "기존 채팅에서 복사되거나 분기된 기록을 찾았어요",
    bodyHtml: `<p>${candidates.length === 1 ? `${escapeHtml(candidates[0]!.title || candidates[0]!.chatId)} · 공통 원문 ${candidates[0]!.sharedMessages.toLocaleString()}개` : "이어받을 원본을 선택해 주세요."}</p>`,
    actionsHtml: `${choice}<button class="btn btn--primary" data-action="apply-probed-lineage" data-parent-id="${escapeHtml(selected)}">기억 이어받기</button>`,
  });
}

const lineageProbeFlights = new Map<string, Promise<void>>();

function lineageProbePayload(context: NonNullable<Awaited<ReturnType<typeof readOptionalCurrentContext>>["context"]>): LineageProbeRequest {
  const request = makePrepareRequest(context, 0, { deferExtraction: true });
  return {
    chatTitle: request.chatTitle,
    characterId: request.characterId,
    profile: request.profile,
    messageVisibility: request.messageVisibility ?? [],
    lineageHint: request.lineageHint,
    canonicalizationPolicy: request.canonicalizationPolicy,
    includeUserMessages: request.includeUserMessages,
    extractionGroupTurns: request.extractionGroupTurns,
    memoryLanguage: request.memoryLanguage,
  };
}

export async function probeDashboardLineage(state: RuntimeState, client: ServerClient, context: NonNullable<RuntimeState["current"]>): Promise<void> {
  if (!isChatMemoryEnabled(state.settings, context.chatId, context.characterId)) return;
  const serverUrl = state.settings.serverUrl;
  const statusRevision = state.statusSummaryRevision ?? 0;
  const current = () => state.current?.chatId === context.chatId && state.settings.serverUrl === serverUrl && (state.statusSummaryRevision ?? 0) === statusRevision && hasFreshChatStatus(state);
  const scope = `${serverUrl}:${context.chatId}`;
  const existing = lineageProbeFlights.get(scope);
  if (existing) return existing;
  const previous = state.lineageProbe;
  // First reads suppress setup; background rechecks retain the settled view.
  const checking: NonNullable<RuntimeState["lineageProbe"]> = previous?.status === 'ready' && previous.key.startsWith(`${scope}:`)
    ? previous : { key: scope, status: "checking" };
  state.lineageProbe = checking;
  state.publishActivity?.();
  const flight = (async () => {
    let hostReadTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const payload = await Promise.race([
        readDashboardLineageRequest(context as any),
        new Promise<never>((_, reject) => { hostReadTimer = setTimeout(() => reject(new Error("LINEAGE_PROBE_TIMEOUT")), 15_000); }),
      ]);
      if (!current() || state.lineageProbe !== checking) return;
      if (!payload.messageVisibility.length || !isChatMemoryEnabled(state.settings, context.chatId, context.characterId)) {
        state.lineageProbe = undefined;
        return;
      }
      const key = `${scope}:${await sha256(JSON.stringify(payload))}`;
      if (!current() || state.lineageProbe !== checking) return;
      if (previous?.key === key && previous.status === "ready") {
        state.lineageProbe = previous;
        return;
      }
      const result = await client.request<LineageProbeResponse>(`/v1/chats/${encodeURIComponent(context.chatId)}/lineage/probe`, { method: "POST", body: JSON.stringify(payload) }, 15_000);
      if (!current() || state.lineageProbe !== checking) return;
      state.lineageProbe = { key, status: "ready", result, selectedParentId: result.candidates[0]?.chatId };
    } catch (error) {
      if (!current() || state.lineageProbe !== checking) return;
      addLog(state.logs, "error", `Lineage preview failed: ${String(error)}`, "LINEAGE_PREVIEW_FAILED");
      state.lineageProbe = { key: scope, status: "failed", error: lineageFailureMessage(error) };
    } finally {
      clearTimeout(hostReadTimer);
      if (state.lineageProbe === checking && checking.status === 'checking') state.lineageProbe = undefined;
      lineageProbeFlights.delete(scope);
      state.publishActivity?.();
    }
  })();
  lineageProbeFlights.set(scope, flight);
  return flight;
}

export function pendingBufferNotice(data: DashboardData): string {
  if (data.ingestionState !== "managed" || (data.bufferedMessages <= 0 && data.waitingForAssistant <= 0)) return "";
  const tokens = data.bufferedSourceTokens >= 1_000 ? `${(data.bufferedSourceTokens / 1_000).toFixed(1)}k` : data.bufferedSourceTokens.toLocaleString();
  return `<div class="notice" role="status">${icon("clock")}<div><strong>정리 가능한 턴 ${data.bufferedTurns}/${data.extractionGroupTurns} · 약 ${tokens} tokens</strong></div></div>`;
}

export function workerAttentionNotice(state: RuntimeState, linkToQueue = false): string {
  const attention = state.settings.workerAttention;
  if (!attention) return "";
  return homeMessage({
    title: "기억 처리가 오류로 멈췄어요.",
    bodyHtml: `<p>${formatTime(attention.at)} · 처리 상태를 확인한 뒤 직접 재개해 주세요.</p>`,
    detailsHtml: `<code class="worker-error-code">${escapeHtml(attention.message)}</code>${linkToQueue ? '<button class="btn btn--quiet" data-action="tab" data-tab="operations">처리 상태에서 보기 <span aria-hidden="true">→</span></button>' : ""}`,
    disclosureLabel: "오류 내용",
    tone: "danger",
    role: "alert",
    className: "worker-error-notice",
  });
}

export function initialCalibrationNotice(data: Pick<DashboardData, "initialCalibration"> & Partial<Pick<DashboardData, "lineage">>, probe?: RuntimeState["lineageProbe"]): string {
  if (["choice_required", "ambiguous"].includes(data.lineage?.status ?? "")) return "";
  const calibration = data.initialCalibration;
  if (calibration?.status === "queued") return homeMessage({
    title: "초기 장부를 만들고 있어요",
    bodyHtml: "<p>설정 원문에서 인물과 초기 관계를 먼저 정리해요. 완료되면 확인을 요청할게요.</p>",
  });
  if (calibration?.status === "awaiting_confirmation") return homeMessage({
    title: "초기 장부 확인이 필요해요",
    bodyHtml: "<p>분석된 인물과 초기 관계를 확인하면 과거 기억 생성을 이어서 시작해요.</p>",
    actionsHtml: '<button class="btn btn--quiet" data-action="open-initial-calibration">초기 장부 확인 <span aria-hidden="true">→</span></button>',
    tone: "warning",
  });
  if (setupPickerNeeded(calibration?.status, data.lineage, probe)) return notice("설정 재료를 골라 주세요", {
    body: "초기 인물과 관계를 정할 내용이에요",
    action: btn("설정 재료 고르기", { kind: "quiet", iconEnd: "chevron", action: "open-setup-sources", hit: true }),
    tone: "cut",
  });
  if (calibration?.status === "failed") return homeMessage({
    title: "초기 장부를 만들지 못했어요",
    bodyHtml: `<p>${escapeHtml(calibration.lastError ?? "초기 설정 분석을 다시 시도하거나 건너뛸 수 있어요.")}</p>`,
    actionsHtml: '<button class="btn btn--quiet" data-action="open-initial-calibration">초기 장부에서 확인 <span aria-hidden="true">→</span></button>',
    tone: "danger",
  });
  return "";
}

export function dashboardLiveDataSignature(summary: RuntimeState["statusSummary"], context?: RuntimeState["current"]): string {
  return JSON.stringify({ upgrade:summary?.upgrade, progress: summary?.progress, pendingReviews: summary?.pendingReviews, initialCalibration: summary?.initialCalibration?.status,
    storyNow: context?.storyNow, lineage: summary?.lineage, identity: [context?.chatId, context?.identityHints.userPersonaName],
    embeddings: [summary?.pendingEmbeddings, summary?.failedEmbeddings, summary?.embeddingError, summary?.embeddingRetryAt] });
}

function currentInjection(state: RuntimeState, instanceId?: string): RuntimeState["lastInjection"] {
  const injection = state.lastInjection;
  if (!injection) return undefined;
  // Explicit omission is a local delivery fact; it has no prepare response/instance.
  return injection.chatId === state.current?.chatId && (!instanceId || state.lastPrepare?.serverInstanceId === instanceId
    || (injection.omitted && injection.blocked === false && injection.prepareOutcome === "skipped")) ? injection : undefined;
}

function homeInjectionManifest(state: RuntimeState, instanceId?: string): InjectionManifest | undefined {
  const chatId = state.current?.chatId;
  if (!chatId) return undefined;
  const injection = currentInjection(state, instanceId);
  if (injection) return injection.manifest;
  const cached = state.cache[chatId];
  return cached && (!instanceId || cached.serverInstanceId === instanceId) ? cached.lastInjectionManifest : undefined;
}

const memoryPlace = (memory: any): string | null => {
  const place = Array.isArray(memory?.locations) ? memory.locations.filter(Boolean)[0] : memory?.location;
  return place ? String(place) : null;
};

const memoryPlaceHtml = (memory: any, translations: TranslationView, display: TranslationDisplay): string | null => {
  const place = memoryLocationTranslationRecords(memory)[0];
  return place ? displayText(place.text, translations.get(place.itemId), display) : null;
};

/** The slug template owns its grammar; only the place carries escaped display markup. */
const memorySlugHtml = (memory: any, numbers: Map<string, number>, translations: TranslationView, display: TranslationDisplay): string => {
  const number = numbers.get(String(memory.id));
  return number ? slugline(number, memoryPlaceHtml(memory, translations, display)) : escapeHtml(memoryKindLabel(memory));
};

/** The first key dialogue line of a scene, translated when a translation is loaded. */
function sceneSubtitle(memory: any, translations: Map<string, string>, display: TranslationDisplay): { html: string; speaker: string } | undefined {
  const lines: any[] = Array.isArray(memory?.keyDialogues) ? memory.keyDialogues : [];
  const index = lines.findIndex((line) => !line?.hidden && String(line?.text ?? "").trim());
  if (index < 0) return undefined;
  const line = lines[index];
  return { html: displayText(String(line.text), translations.get(`${memory.id}:dialogue:${index}`), display), speaker: String(line.speaker ?? "") };
}

function incompatibleHome(state: RuntimeState, data: DashboardData): string {
  const issue = data.connectionIssue!;
  const action = issue.requiredUpdate === "plugin" ? undefined
    : btn("서버 업데이트 보기", { action: "tab", kind: "primary", data: { tab: "settings", settingsSection: "server" } });
  return `<div class="home"><h1 class="sr-only">홈</h1>${homeMessage({ title: issue.title, bodyHtml: `<p>${escapeHtml(issue.detail)}</p>`, actionsHtml: action, tone: "neutral" })}</div>`;
}

/** The body follows the same connection transition published to the topbar and chip. */
export function subscribeDashboardConnection(
  state: RuntimeState,
  updateData: (issue: ServerConnectionIssue | undefined) => void,
  render: () => void,
  refresh: () => Promise<void>,
): () => void {
  const signature = () => JSON.stringify([state.serverConnectionIssue?.kind, state.serverConnectionIssue?.requiredUpdate,
    state.serverConnectionIssue?.title, state.serverConnectionIssue?.detail]);
  let previous = signature();
  return subscribeActivity(state, () => {
    const next = signature();
    if (next === previous) return;
    previous = next;
    updateData(state.serverConnectionIssue);
    render();
    void refresh();
  });
}

function homeDailyMemory(state: RuntimeState, data: DashboardData, view?: DailyMemoryView, now = new Date()) {
  if(data.homeView) return data.homeView.daily;
  const chatId = data.chatId ?? state.current?.chatId ?? "";
  const times = state.current?.chatId === chatId ? state.current.sourceMessageTimes ?? [] : [];
  return selectDailyMemory(data, times, chatId, now, view);
}

export function overview(state: RuntimeState, data: DashboardData, translations: Map<string, string> = new Map(), loaded = true, sentView?: SentView, dailyMemoryView?: DailyMemoryView): string {
  if (data.connectionIssue?.kind === "incompatible") return incompatibleHome(state, data);
  if (hasFreshChatStatus(state) && state.current && (!data.chatId || data.chatId === state.current.chatId) && state.statusSummary?.lineage) data = { ...data, lineage: state.statusSummary.lineage, lineageFresh: true };
  if (state.current?.hostIdentity && ['choice_required', 'ambiguous'].includes(data.lineage?.status ?? 'none')) data = { ...data, lineage: { status: 'none' } };
  if (data.lineageFresh === false || data.serverUrl && data.serverUrl !== state.settings.serverUrl || data.chatId && data.chatId !== state.current?.chatId) data = { ...data, lineage: { status: 'none' }, initialCalibration: undefined };
  const operation = currentLineageOperation(state);
  const sourceNotice = state.current && cachedSourceReceipt(state.settings, state.current.chatId)?.sourceNotice;
  const openNotice = sourceNotice ? notice(sourceNotice, { tone: 'plain' }) : operation?.kind === 'open' ? notice(operation.status === 'running' ? '채팅 상태 확인 중' : '채팅 상태를 확인하지 못했어요.', { tone: operation.status === 'running' ? 'plain' : 'cut' }) : '';
  const fetchNotice = data.failedDatasets?.length ? notice('데이터를 불러오지 못했어요. 연결 후 다시 확인해 주세요.', { tone: 'cut', action: btn('다시 시도', { kind: 'quiet', action: 'refresh' }) }) : '';
  // Probe-found choices have no server lineage panel until apply completes.
  if (operation && operation.kind !== 'open') return `<div class="home lineage-operation" data-lineage-state="${operation.status}" aria-busy="${operation.status === "running"}">${(operation.kind === "select" ? lineagePanel(data, operation) : "") || lineageOperationNotice(state, operation)}</div>`;
  if (!loaded && !data.memories.length) {
    const failed = data.failedDatasets?.some((dataset) => dashboardDatasetsForTab("overview").includes(dataset));
    const body = lineagePanel(data) || (failed ? notice("데이터를 불러오지 못했어요.", { tone: "cut", action: btn("다시 시도", { kind: "quiet", action: "refresh", hit: true }) }) : loading());
    return `<div class="home"><h1 class="sr-only">홈</h1>${openNotice}<div class="home__poster"><section class="poster is-empty">${body}</section></div></div>`;
  }
  const canonicalLanguage = dashboardCanonicalLanguage(state, state.current?.chatId, data);
  const translationDisplay: TranslationDisplay = canonicalLanguage === "ko" ? "en" : state.settings.translationDisplay;
  const queued = data.jobs.filter((job) => ["queued", "leased"].includes(job.status)).length;
  const blockingFailed = data.jobs.filter((job) => job.status === "failed" && job.type === "extract").length;
  const advisoryFailed = data.jobs.filter((job) => job.status === "failed" && job.type !== "extract").length;
  const failed = blockingFailed + advisoryFailed;
  const retryJobs = data.jobs.filter(job => ["queued", "leased"].includes(job.status) && parseJson<Record<string, unknown>>(job.payload_json, {}).pipelineManualRetry === true);
  const retry = manualRetryState(state, retryJobs.length > 0, retryJobs.some(job => job.id === state.currentJob?.id || job.status === "leased" && state.serverWorker?.activeJob?.chatId === state.current?.chatId && (state.serverWorker?.activeCalls ?? 0) > 0));
  const currentChatId = state.current?.chatId ?? "";
  const currentInstanceId = data.health?.instanceId;
  const liveInjection = currentInjection(state, currentInstanceId);
  const cachedState = state.cache[currentChatId];
  const compatibleCache = cachedState && (!currentInstanceId || cachedState.serverInstanceId === currentInstanceId) ? cachedState : undefined;
  const cachedPacket = compatibleCache?.lastPacket ?? "";
  const packet = liveInjection?.packet ?? cachedPacket;
  const manifest = homeInjectionManifest(state, currentInstanceId);
  const injectionAt = liveInjection?.at ?? compatibleCache?.lastInjectionAt;
  const packetTokens = liveInjection ? liveInjection.injectedTokens : packet ? estimateTokens(packet) : 0;
  const hardTokenCeiling = liveInjection ? Math.floor(liveInjection.requestedBudget * 115 / 100) : 0;
  const chatEnabled = state.current ? isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId) : false;
  const validation = state.lastPromptValidation?.chatId === currentChatId ? state.lastPromptValidation : undefined;
  const validationCopy = !state.current ? "활성 채팅 없음"
    : !chatEnabled ? "현재 채팅에서 RCM 꺼짐"
      : validation?.status === "marker_present" ? "[[RCM]] 표식 확인됨"
        : validation?.status === "existing_context" ? "기존 RCM 패킷 확인됨"
          : validation?.status === "marker_missing" ? "표식 누락 — 전송 중단"
            : "이번 실행에서 아직 모델 요청 없음";
  type Tone = "ok" | "wait" | "bad";
  const statusItems: Array<{ tone: Tone; text: string }> = [
    data.health?.ok ? { tone: "ok", text: `서버 · ${data.health.version}` } : { tone: "bad", text: data.connectionIssue?.title ?? "서버 연결 확인 필요" },
    data.health?.embeddingReady
      ? { tone: "ok", text: `임베딩 · ${data.health.embedding?.model ?? "Context 4"} 준비됨` }
      : { tone: "wait", text: data.health?.embedding?.configured && data.health?.vectorEnabled ? "임베딩 준비 중" : "텍스트 검색 사용 중" },
    ...(state.current ? [{ tone: "ok" as Tone, text: `채팅 · ${state.current.chatTitle || state.current.characterName}` }] : []),
    { tone: validation?.status === "marker_missing" ? "bad" : chatEnabled ? "ok" : "wait", text: validationCopy },
    ...(state.settings.workerPaused ? [{ tone: "wait" as Tone, text: "처리 일시정지" }] : state.workerBusy ? [{ tone: "wait" as Tone, text: "기억 처리 중" }] : []),
    data.jobsError ? { tone: "bad", text: "작업 큐 확인 필요" } : queued ? { tone: "wait", text: `작업 대기 · ${queued}건` } : { tone: "ok", text: "대기 작업 없음" },
    ...(blockingFailed ? [{ tone: "bad" as Tone, text: `추출 실패 ${blockingFailed}건` }] : []),
    ...(advisoryFailed ? [{ tone: "wait" as Tone, text: `부가 정리 실패 ${advisoryFailed}건` }] : []),
  ];
  const needsAttention = Boolean(data.connectionIssue) || !data.health?.ok || failed > 0 || validation?.status === "marker_missing" || state.settings.workerPaused;
  const blockingAlert = blockingFailed > 0 && !data.connectionIssue;
  const blockingTitle = "기억 정리가 멈췄어요";
  const failedJob = data.jobs.find(job => job.status === 'failed' && job.type === 'extract');
  const failedPayload = parseJson<any>(failedJob?.payload_json, {});
  const failedRange = failedPayload.failedRange;
  const refusal = failedPayload.providerFailure?.refusal === true || failedPayload.providerFailure?.code === 'AUXILIARY_PROVIDER_REJECTED'
    || (failedPayload.llmCallDiagnostics ?? []).some((call: any) => call.code === 'AUXILIARY_PROVIDER_REJECTED');
  const splitAvailable = failedRange?.canResplit === true;
  const repairTooLarge = settingsFailureCode(failedJob?.last_error) === 'AUXILIARY_REPAIR_TOO_LARGE';
  const preferSplit = refusal || repairTooLarge;
  const blockingActions = [
    ...(preferSplit && splitAvailable ? [{ label: '잘게 나눠서 다시', kind: 'primary' as const, action: 'resplit-extraction', data: { jobId: String(failedJob.id) } }] : []),
    { label: `실패 ${failed + (state.statusSummary?.failedEmbeddings ?? 0)}건 다시 시도`, kind: preferSplit && splitAvailable ? 'quiet' as const : 'primary' as const, action: 'retry-failed' },
    ...(!preferSplit && splitAvailable ? [{ label: '잘게 나눠서 다시', kind: 'quiet' as const, action: 'resplit-extraction', data: { jobId: String(failedJob.id) } }] : []),
  ];
  const splitParent = data.jobs.find(job => job.status === 'superseded' && parseJson<any>(job.payload_json, {}).resplitJobIds?.length);
  const splitIds: string[] = parseJson<any>(splitParent?.payload_json, {}).resplitJobIds ?? [];
  const splitJobs = data.jobs.filter(job => splitIds.includes(job.id));
  const splitDone = splitJobs.filter(job => job.status === 'done').length;
  const splitting = splitJobs.some(job => ['queued', 'leased'].includes(job.status));
  const splitNotice = splitting ? `<section class="gap-card notice"><div><strong>나눠서 다시 정리하는 중 · ${splitDone}/${splitIds.length}</strong><p>이 구간이 끝나야 다음 기억을 만들 수 있어요.</p>${recoveryProgress(splitDone, splitIds.length)}</div></section>` : '';
  const budgetFailure = data.jobs.find(job => job.status === "failed" && job.type === "extract" && isProviderContextLimitError(job.last_error));
  // Strip only product-owned error markers; keep the cause ahead of the phone card's line clamp.
  const budgetFailureCopy = repairTooLarge ? settingsFailureMessage(failedRange?.turnCount === 1
    ? { code: 'ATOMIC_TURN_TOO_LARGE' } : failedJob.last_error) : budgetFailure ? settingsFailureMessage(budgetFailure.last_error) : undefined;
  const blockingCopy = data.jobs.some(job => job.status === "failed" && isProviderAuthenticationError(job.last_error)) ? RISU_AUXILIARY_AUTH_FAILURE_MESSAGE : budgetFailureCopy || `${failedRange ? `${failedRange.startTurn ?? failedRange.startOrdinal}–${failedRange.endTurn ?? failedRange.endOrdinal}턴 · ` : ""}${refusal ? "보조 모델이 요청을 거절했어요" : failedRange?.reason || "기억 정리를 마치지 못했어요"}. 이 구간이 끝나야 다음 기억을 만들 수 있어요.`;
  const backfillPending = shouldOfferBackfill(state, data);
  const hasDerivedData = data.memories.length + data.relationships.length + data.assertions.length + data.promises.length > 0;
  const processing = queued > 0 || state.workerBusy;
  const jobsUnavailable = Boolean(data.jobsError);
  const healthTitle = data.connectionIssue?.title ?? (!data.health?.ok ? "기억 서버를 확인해 주세요"
    : jobsUnavailable ? "작업 목록을 불러오지 못했어요"
      : blockingFailed ? blockingTitle
      : advisoryFailed ? `완료하지 못한 부가 정리 ${advisoryFailed}건이 있어요`
        : validation?.status === "marker_missing" ? "표식 누락 — 전송 중단"
          : state.settings.workerPaused ? "처리 일시정지"
            : backfillPending && !hasDerivedData ? "아직 만들어진 기억이 없어요"
              : processing ? "기억을 정리하고 있어요"
                : !hasDerivedData ? "첫 기억을 기다리고 있어요"
                  : data.bufferedTurns > 0 ? "다음 기억 묶음을 기다리고 있어요"
                    : "기억 처리가 정상이에요");
  const healthDetail = data.connectionIssue?.detail ?? (jobsUnavailable ? "작업 큐를 불러오지 못해 현재 처리 상태를 확인할 수 없어요."
    : blockingFailed ? "해당 대화 묶음의 1차 추출이 끝나지 않아 이후 기억 추출을 멈췄어요."
    : advisoryFailed ? "기억 추출은 계속 진행됐어요. 관계·줄거리·최종 대조 같은 부가 작업은 처리 상태에서 다시 확인할 수 있어요."
    : queued ? `대기 중 ${queued}건 · 완료된 항목부터 차례로 표시돼요.`
    : backfillPending && !hasDerivedData ? "과거 대화로 기억을 생성하면 이곳에 채워져요."
      : !hasDerivedData ? "완료된 RP 턴이 모이면 자동으로 정리해요."
        : data.bufferedTurns > 0 ? `현재 ${data.bufferedTurns}/${data.extractionGroupTurns || 6}턴이 준비됐어요.`
          : "처리 가능한 기록은 모두 반영됐어요.");
  const setupPending = setupPendingIn(data, state.lineageProbe);
  const alerts = `${openNotice}${fetchNotice}${updateNotice(state)}${lineagePanel(data)}${setupPending || (setupPickerNeeded(data.initialCalibration?.status, data.lineage, state.lineageProbe) && !data.loadedDatasets?.includes("initialCalibration")) ? "" : initialCalibrationNotice(data, state.lineageProbe)}${backfillNotice(state, data)}${data.connectionIssue ? "" : workerAttentionNotice(state, true)}`;
  const numbers = dashboardSceneNumbers(data.memories);
  const today = new Date();
  const dailyMemory = homeDailyMemory(state, data, dailyMemoryView, today);
  const dailyMemoryHtml = renderDailyMemory(dailyMemory, dailyMemory ? numbers.get(String(dailyMemory.memory.id)) ?? 0 : 0,
    (canonical, key) => displayText(canonical, translations.get(key), translationDisplay), today);
  const recent = homeRecentMemories(data.memories);
  const sceneTitle = (memory: any): string => displayText(memory.title ?? "제목 없는 기억", translations.get(`${memory.id}:title`), translationDisplay);

  const latest = recent[0];
  const emptySceneTitle = state.current?.chatTitle?.trim() || state.current?.characterName || "새 이야기";
  const latestSubtitle = latest ? sceneSubtitle(latest, translations, translationDisplay) : undefined;
  const latestDate = sceneDate(storyNowTime(data.storyNow) ?? latest?.story_time ?? latest?.storyTime ?? null);
  const pencil = homePencilCounts(data);
  const homePairs = buildHomePairs(data);
  const targetBudget = liveInjection?.requestedBudget ?? resolveChatSetting(state.settings, "memoryBudgets", currentChatId);
  const hasInjection = Boolean(injectionAt && (packet || liveInjection || (manifest && manifest.source !== "empty")));
  const lower = (name: string) => name.trim().toLocaleLowerCase();
  const pairKey = (a: string, b: string) => [lower(a), lower(b)].sort().join("|");
  const injectedScenes = new Map((compatibleCache?.lastInjectionScenes ?? []).map((scene) => [scene.id, scene]));
  const injectedIds = new Set(manifest?.memoryIds ?? []);
  const toSentScene = (id: string): SentScene | null => {
    const memory: any = (data.memories ?? []).find((item: any) => String(item?.id) === id);
    if (!memory || isRecognitionMemory(memory)) return null;
    const summary = injectedScenes.get(id);
    return { memoryId: id, no: numbers.get(id) ?? 0, titleHtml: sceneTitle(memory), when: sceneDate(memory.story_time ?? memory.storyTime ?? null) ?? "",
      alwaysInject: Boolean(manifest?.alwaysInjectMemoryIds?.includes(id)), clarity: summary?.clarity, details: summary?.details, dialogues: summary?.dialogues };
  };
  const sentPairs = new Map<string, { a: string; b: string }>();
  for (const pair of manifest?.relationshipPairs ?? []) if (!sentPairs.has(pairKey(pair.from, pair.to))) sentPairs.set(pairKey(pair.from, pair.to), { a: pair.from, b: pair.to });
  const sentPeople: SentPerson[] = [...sentPairs.values()].map(({ a, b }) => {
    const match = homePairs.find((pair) => pairKey(pair.a, pair.b) === pairKey(a, b));
    return { key: [a, b].sort().join("|"), namesHtml: `${nameHtml(a)} &amp; ${nameHtml(b)}`, meta: "",
      labelHtml: match?.label ? displayText(match.label, translations.get(relationshipLabelTranslationKey(match)), translationDisplay) : "" };
  });
  const intimacyCount = manifest?.intimacyMilestoneIds?.length ?? 0;
  if (intimacyCount) sentPeople.push({ namesHtml: "스킨십 기록", labelHtml: `${intimacyCount}개`, meta: "" });
  const sentNote = !liveInjection ? "마지막으로 준비한 기억이에요. 이번 답변에 실제로 들어갔는지는 확인하지 못했어요."
    : liveInjection.omitted && liveInjection.blocked === false ? "기억 없이 보냄"
    : liveInjection.evidenceInjected === false && liveInjection.guidanceInjected === true ? "이번에는 기억 없이 안내만 건넸어요."
      : liveInjection.evidenceInjected === false && liveInjection.guidanceInjected === false ? "이번에는 RCM 내용을 건네지 않았어요."
        : "답변을 쓰기 전에 메인 모델에게 건넨 기억이에요.";
  const sentData: SentData = {
    at: injectionAt, tokens: packetTokens, target: targetBudget, estimated: !liveInjection,
    over: hardTokenCeiling > 0 && packetTokens > hardTokenCeiling,
    memoryOnly: state.settings.memoryOnlyInjection?.[currentChatId] === true,
    fallback: manifest?.source === "fallback",
    scenes: (manifest?.memoryIds ?? []).flatMap((id) => toSentScene(id) ?? []).sort((left, right) => right.no - left.no),
    spine: manifest?.storySpineNodeIds?.length ?? 0,
    people: sentPeople, peopleCount: sentPairs.size + intimacyCount,
    now: manifest ? injectedStateRows(manifest, data, translations, translationDisplay,
      (liveInjection ? liveInjection.stateSnapshots : compatibleCache?.lastInjectionStateSnapshots)?.filter(row => packet.includes(row.text))) : [],
    searches: (state.lastTurnSearches?.chatId === currentChatId ? state.lastTurnSearches!.calls : []).map((search) => ({ ...search,
      expandedMemory: search.expandedMemoryId ? toSentScene(search.expandedMemoryId) ?? undefined : undefined,
      scenes: search.memoryIds.flatMap((id) => { const scene = toSentScene(id); return scene ? [{ ...scene, already: injectedIds.has(id) || search.alreadyProvidedIds.includes(id) }] : []; }) })),
    note: sentNote, packet,
  };
  if (sentView?.open && hasInjection) {
    const key = JSON.stringify([currentInstanceId, currentChatId, injectionAt, packet, state.settings.translationProvider]);
    if (sentView.packetTranslation?.key !== key) sentView.packetTranslation = { key, source: packet, google: state.settings.translationProvider === "google" };
    return sentPage(sentData, sentView);
  }
  const injection = hasInjection
    ? sentWidget(sentData)
    : `<h2 class="wg__h">${icon("arrow-right")}이번 턴에 전달한 기억</h2><p class="wg__empty">아직 없어요 · 다음 답변부터 보여요</p>`;

  const bufferTarget = Math.max(1, data.extractionGroupTurns || state.current?.extractionGroupTurns || 6);
  const protectionTarget = Math.min(5, Math.max(1, Math.round(Number(state.current?.editProtectionTurns ?? state.settings.editProtectionTurns ?? 2))));
  const readyTurns = Math.max(0, data.bufferedTurns || 0);
  const protectedTurns = Math.max(0, data.protectedTurns || 0);
  const workflowTarget = bufferTarget + protectionTarget;
  const workflowTurns = Math.min(workflowTarget, readyTurns + protectedTurns);
  const totalPct = Math.round(workflowTurns / workflowTarget * 100);
  const readyPct = Math.min(100, Math.round(readyTurns / workflowTarget * 100));
  const homeSceneCount = data.homeView?.sceneCount ?? storyScenes(data.memories).length;
  const openPromiseCount = data.promises.filter((item) => item.status === "open").length;
  const statusTiles: Array<[string, string]> = [
    ["원문", Number(state.current?.sourceMessageCount ?? 0).toLocaleString()],
    ["장면", homeSceneCount.toLocaleString()],
    ["관계", data.relationships.length.toLocaleString()],
    ["상태·약속", (data.homeView?.stateCount ?? data.assertions.length + openPromiseCount).toLocaleString()],
  ];
  const advisoryAlert = !data.connectionIssue && !blockingAlert && advisoryFailed > 0;
  const homeAttentionAlert = Boolean(data.connectionIssue) || blockingAlert || pencil.attention > 0 || Boolean(state.settings.workerAttention) || advisoryAlert;
  const backfillProgress = data.coldStartProgress;
  const measurableBackfill = backfillProgress && backfillProgress.runComplete === false && !backfillProgress.acknowledged
    && processing && !state.settings.workerPaused && !blockingFailed && backfillProgress.totalGroups > 0;
  const statusTone = blockingFailed ? "bad" : needsAttention || jobsUnavailable || state.settings.workerAttention ? "wait" : processing ? "run" : "ok";
  const statusWord = blockingFailed ? "멈춤" : needsAttention || jobsUnavailable || state.settings.workerAttention ? "확인 필요" : processing ? "정리 중" : "정상";
  const statusCompact = blockingFailed ? `실패 ${blockingFailed}건` : statusWord === "확인 필요" ? healthTitle : measurableBackfill ? `${backfillProgress.processedGroups}/${backfillProgress.totalGroups}묶음` : processing ? `대기 ${queued}건` : `${workflowTurns} / ${workflowTarget}턴`;
  const turnMeta = [
    readyTurns ? `준비 ${readyTurns}턴` : "",
    protectedTurns ? `보호 ${protectedTurns}턴` : "",
    !readyTurns && !protectedTurns ? `다음 정리까지 ${workflowTarget}턴` : "",
    data.excludedMessages ? `제외 ${data.excludedMessages}` : "",
  ].filter(Boolean).join(" · ");
  const processingMeter = measurableBackfill
    ? `<span class="wg__meter" role="img" aria-label="과거 대화 기억 정리 ${backfillProgress.processedGroups}/${backfillProgress.totalGroups}묶음"><i style="--v:${Math.min(100, Math.max(0, Math.round(backfillProgress.processedGroups / backfillProgress.totalGroups * 100)))}%"></i></span>`
    : backfillPending ? "" : `<span class="wg-prog" role="img" aria-label="다음 기억 정리 ${workflowTurns} / ${workflowTarget}턴"><span class="wg-prog__track"><i class="wg-prog__total" style="--v:${totalPct}%"></i><i class="wg-prog__ready" style="--v:${readyPct}%"></i></span><span class="wg-prog__meta"><span>${escapeHtml(turnMeta)}</span><span>${bufferTarget}+${protectionTarget}턴 기준</span></span></span>`;
  const statusChips = `<div class="wg-chips">${statusItems.map((item) => `<span class="wg-chip wg-chip--${item.tone}"><i aria-hidden="true"></i>${escapeHtml(item.text)}</span>`).join("")}</div>`;
  const processingBody = `${needsAttention ? `<p class="sub wg-issue">${escapeHtml(healthDetail)}</p>` : ""}<div class="wg-tiles" role="list" aria-label="기억 현황">${statusTiles.map(([label, value]) => `<div role="listitem"><b>${value}</b><small>${label}</small></div>`).join("")}</div>${statusChips}`;
  const processingFold = data.connectionIssue ? "" : `<h2 class="wg__h">${icon("refresh")}처리 상태</h2><details class="wg__processing" data-preserve-open="home-status"${needsAttention && !homeAttentionAlert ? " open" : ""}><summary><span class="wg__status"><span class="wg-pill wg-pill--${statusTone}"><i aria-hidden="true"></i>${statusWord}</span><span class="wg-turns">${escapeHtml(statusCompact)}</span><span class="chev" aria-hidden="true">${icon("chevron")}</span></span>${processingMeter}</summary><div class="fold__body">${processingBody}</div></details>`;

  const dueRows = data.homeView?.dueRows ?? overduePromiseEntries(buildNowPage(data, data.personaEntity, "promise", "recent")).map(({ row }) => row);
  const firstDue = dueRows[0];
  const running = data.homeView?.chapter ?? storyGroups(data.storySpine).at(-1);
  const runningPlace = data.homeView?.chapter?.place ?? (running ? storyActPlaces(data.storySpine).get(running.key) : undefined);
  return renderLockHome({
    title: emptySceneTitle,
    date: latestDate,
    overdue: pencil.overdue,
    daysTogether: homePairs[0]?.days ?? null,
    scenes: homeSceneCount,
    dailyMemoryHtml,
    calendarHtml: renderHomeCalendarWidget(data, translations, translationDisplay),
    visibleWidgets: state.settings.homeWidgets,
    latest: latest ? { memoryId: String(latest.id), speaker: latestSubtitle?.speaker ?? "", lineHtml: latestSubtitle?.html ?? null, titleHtml: sceneTitle(latest), sceneNo: numbers.get(String(latest.id)) ?? 0 } : null,
    overduePromise: firstDue ? { textHtml: displayText(firstDue.text || "내용 없음", translations.get(`promise:${firstDue.id}`), translationDisplay), who: [firstDue.promisor, firstDue.promisee].filter(Boolean).join(" → "), when: firstDue.scheduledFor ? formatStoryTime(firstDue.scheduledFor, true) : "", more: Math.max(0, (data.homeView?.dueCount ?? dueRows.length) - 1) } : null,
    chapter: running ? {
      label: runningPlace ? lex().partAct(runningPlace.season, runningPlace.act) : lex().act(0),
      titleHtml: displayText(String(running.group?.title ?? "이야기 구간"), translations.get(storyTranslationKey(running.key, "title")), translationDisplay),
      scenes: running.scenes ?? actScenes(running.group, data.memories).length,
    } : null,
    pairs: homePairs.map((pair) => ({ key: pair.key, a: pair.a, b: pair.b, labelHtml: pair.label ? displayText(pair.label, translations.get(relationshipLabelTranslationKey(pair)), translationDisplay) : "", days: pair.days })),
    recent: recent.slice(1, 4).map((memory) => ({ memoryId: String(memory.id), sceneNo: numbers.get(String(memory.id)) ?? 0, titleHtml: sceneTitle(memory), when: sceneDate(memory.story_time ?? memory.storyTime ?? null) })),
    injectionHtml: injection,
    processingHtml: processingFold,
    alerts: [
      ...(setupPending ? [{ tone: "cut" as const, text: "설정 재료를 골라 주세요", body: "초기 인물과 관계를 정할 내용이에요", action: "open-setup-sources" }] : []),
      ...(data.connectionIssue ? [{ tone: "cut" as const, text: healthTitle, action: "tab", data: { tab: "settings", settingsSection: "server" } }] : []),
      ...(blockingAlert ? [{ tone: "cut" as const, text: blockingTitle, body: blockingCopy, actions: blockingActions }] : []),
      ...(retry && !blockingAlert && !data.connectionIssue ? [{ tone: "wait" as const, text: retry.label, body: retry.detail, action: "tab", data: { tab: "operations" } }] : []),
      ...(pencil.overdue ? [{ tone: "wait" as const, text: `기한 지난 약속 ${pencil.overdue}개`, action: "tab", data: { tab: "world" } }] : []),
      ...(pencil.attention ? [{ tone: "wait" as const, text: `확인할 기록 ${pencil.attention}개`, action: "tab", data: { tab: "reviews" } }] : []),
      ...(advisoryAlert ? [{ tone: "wait" as const, text: healthTitle, action: "tab", data: { tab: "operations" } }] : []),
    ],
    noticesHtml: alerts + splitNotice + ((data.upgrade && renderUpgradeCard(data.upgrade)) ?? recoveryCard(data.gapRecovery, data.memories, data.gapRecoveryDismissed)),
    emptyTitle: lex().emptyScenes,
  });
}

/** 「10월 21일」, with the year only when it is not this year. */
function shortActivityDate(ms: number, now = new Date()): string {
  const date = new Date(ms);
  return `${date.getFullYear() === now.getFullYear() ? "" : `${date.getFullYear()}년 `}${date.getMonth() + 1}월 ${date.getDate()}일`;
}

const LINEAGE_PROGRESS ='<div class="lc__bar" role="progressbar" aria-label="기억 가져오는 중"><i></i></div>';

function lineageOperationNotice(state: RuntimeState, operation: NonNullable<RuntimeState["lineageOperation"]>): string {
  const retryAction = operation.kind === "select"
    ? state.lineageProbe?.result?.fingerprint ? "apply-probed-lineage" : "select-lineage"
    : "retry-lineage-open";
  return homeMessage({
    title: operation.status === "running" ? "기억을 이어받고 있어요" : "기억 이어받기를 확인하지 못했어요",
    bodyHtml: operation.status === "running" ? `<p role="status">원본을 확인하고 기억을 가져오고 있어요. 대화가 길면 조금 걸려요.</p>${LINEAGE_PROGRESS}` : `<p role="alert">완료됐는지 확인하지 못했어요. 현재 상태를 다시 확인해 주세요.</p>${operation.error ? `<p class="lc__err">${escapeHtml(operation.error)}</p>` : ""}`,
    actionsHtml: operation.status === "failed" ? btn("다시 확인", { kind: "primary", action: retryAction, data: { parentId: operation.parentChatId ?? state.lineageProbe?.selectedParentId ?? "" } }) : "",
    tone: operation.status === "failed" ? "warning" : "neutral",
    iconName: operation.status === "failed" ? undefined : "branch",
    className: "lc",
  });
}

export function lineagePanel(data: DashboardData, operation?: RuntimeState["lineageOperation"]): string {
  const lineage = data.lineage;
  if (!lineage || ["none", "reverted", "independent"].includes(lineage.status) || lineage.acknowledgedAt) return "";
  if (lineage.status === "ambiguous" || lineage.status === "choice_required") {
    const candidates = lineage.ambiguousCandidates ?? [];
    const fingerprint = candidates[0]?.fingerprint ?? "";
    const running = operation?.kind === "select" && operation.status === "running";
    const failed = operation?.kind === "select" && operation.status === "failed" ? operation : undefined;
    const chosen = candidates.find((item) => item.chatId === operation?.parentChatId);
    if (failed) return homeMessage({
      title: `「${chosen?.title || "원본 채팅"}」의 기억을 가져오지 못했어요`,
      bodyHtml: `<p role="alert">완료 여부와 현재 상태를 다시 확인해 주세요.</p>${failed.error ? `<p class="lc__err">${escapeHtml(failed.error)}</p>` : ""}`,
      actionsHtml: `${chosen ? btn("다시 시도", { kind: "primary", action: "select-lineage", data: { parentId: chosen.chatId, lineageChoice: "true" } }) : ""}${btn(candidates.length > 1 ? "다른 채팅 고르기" : "돌아가기", { action: "lineage-choose-again" })}`,
      tone: "warning",
      className: "lc",
    });
    // Each candidate is one tappable row; the chosen row carries the progress so the card never splits in two.
    const row = (item: (typeof candidates)[number], index: number) => {
      const busy = running && item.chatId === operation?.parentChatId;
      const sub = busy ? "기억을 가져오고 있어요… 대화가 길면 조금 걸려요" : [
        `메시지 ${item.totalActiveMessages === undefined ? "" : `${item.totalActiveMessages.toLocaleString()}개 중 `}${item.sharedMessages.toLocaleString()}개 같음`,
        item.memories === undefined ? "" : `기억 ${item.memories.toLocaleString()}개`,
        item.lastActivityAt === undefined ? "" : `마지막 대화 ${shortActivityDate(item.lastActivityAt)}`,
      ].filter(Boolean).map((part) => `<span>${part}</span>`).join(" · ");
      return `<button type="button" class="lc__row${busy ? " is-busy" : running ? " is-dim" : ""}" data-lineage-choice="true" data-action="select-lineage" data-parent-id="${escapeHtml(item.chatId)}"${running ? " disabled" : ""}${busy ? ' aria-busy="true"' : ""}><span class="lc__av" data-tone="${index % 2}" aria-hidden="true">${escapeHtml(Array.from(item.title || "?")[0] ?? "?")}</span><span class="lc__tx"><b>${escapeHtml(item.title || item.chatId)}</b><small>${sub}</small></span>${busy ? '<span class="lc__spin" aria-hidden="true"></span>' : `<span class="lc__chev" aria-hidden="true">${icon("chevron")}</span>`}</button>`;
    };
    return homeMessage({
      title: candidates.length > 1 ? "어느 채팅의 기억을 이어받을까요?" : "복사된 채팅이에요. 기억을 이어받을까요?",
      bodyHtml: `${candidates.length > 1 ? `<p>메시지가 똑같은 채팅이 ${candidates.length}개 있어요. 이 채팅의 원본을 골라 주세요.</p>` : ""}<div class="lc__list">${candidates.map(row).join("")}</div>${running ? LINEAGE_PROGRESS : `<button type="button" class="lc__fresh" data-action="decline-lineage" data-fingerprint="${escapeHtml(fingerprint)}">이어받지 않고 새로 시작</button>`}`,
      tone: "neutral",
      iconName: "branch",
      className: "lc",
    });
  }
  const counts = lineage.inheritedCounts ?? {};
  const where = lineage.kind === "branch" ? "분기한 지점까지의" : lineage.kind === "pruned_copy" ? "복사본에 남은 부분의" : "복사한 대화의";
  const redo = Number(counts.pendingReextraction ?? 0);
  return homeMessage({
    title: `「${lineage.parentTitle ?? lineage.parentChatId ?? "원본 채팅"}」의 기억을 이어받았어요`,
    bodyHtml: `<p>${where} ${escapeHtml(transferCountSummary(counts))}를 가져왔어요.${redo > 0 ? ` 분기 직전 메시지 ${redo.toLocaleString()}개는 이 채팅에서 다시 정리해요.` : ""}</p>`,
    actionsHtml: '<button class="btn btn--primary" data-action="acknowledge-lineage">확인</button><button class="btn btn--danger" data-action="revert-lineage">상속 취소</button>',
    tone: "success",
  });
}

export function noActiveChat(data: DashboardData, tab: Tab, state: RuntimeState): string {
  if (tab === "overview" && data.connectionIssue?.kind === "incompatible") return incompatibleHome(state, data);
  const headings: Record<Exclude<Tab, "data" | "settings" | "albums">, [string, string]> = {
    overview: ["기억 홈", "현재 채팅의 기억 상태를 확인해요."],
    initial: ["등장인물", "인물을 찾고 확인해요."],
    story: ["줄거리", "이야기의 흐름을 한곳에서 읽어요."],
    timeline: ["타임라인", "기억을 찾고 확인해요."],
    relationships: ["관계", "인물 사이의 관계를 확인해요."],
    world: ["현재", "지금 유효한 기록을 확인해요."],
    reviews: ["상태 확인", "RCM이 자동으로 바꾸지 않은 상태와 충돌을 확인해요."],
    conflicts: ["충돌", "자동으로 덮어쓰지 않은 사실 충돌을 검토해요."],
    operations: ["처리 상태", "현재 채팅의 기억 처리와 실패한 작업을 확인해요."],
  };
  const [title, description] = headings[tab as Exclude<Tab, "data" | "settings" | "albums">] ?? headings.overview;
  const detail = data.contextError
    ? `Risu에서 현재 채팅 정보를 읽지 못했어요: ${data.contextError}`
    : "캐릭터 채팅에 들어가면 이 탭에 해당 채팅의 기억과 작업 상태가 표시돼요. 서버 연결과 전역 설정은 그대로 유지돼요.";
  const items = [
    data.health?.ok ? { tone: "ok" as const, text: `서버 · ${data.health.version}` } : { tone: "bad" as const, text: "서버 연결 확인 필요" },
    data.health?.embeddingReady ? { tone: "ok" as const, text: `임베딩 · ${data.health.embedding?.model ?? "Context 4"} 준비됨` } : { tone: "wait" as const, text: data.health?.embedding?.configured ? "임베딩 확인 필요" : "텍스트 검색 사용 중" },
    { tone: "wait" as const, text: "활성 채팅 없음" },
  ];
  return `<div class="noactive"><h2 class="sr-only">${escapeHtml(title)}</h2><p class="sub">${escapeHtml(description)}</p>${empty("현재 선택된 채팅이 없어요", detail, `<div class="decide">${btn("저장된 채팅 보기", { kind: "secondary", action: "tab", data: { tab: "data" } })}${btn("서버 설정 보기", { kind: "quiet", action: "tab", data: { tab: "settings" } })}</div>`)}${fold("상태 보기", statusList(items), { role: "section", preserveKey: "no-active-status" })}</div>`;
}

/** Deleting a person: what goes with them, counted by the server, before one irreversible button. */
function entityDeletePanel(preview?: any): string {
  const back = `<div class="reader__bar"><button type="button" class="back hit" data-action="close-people-management">${icon("back")}<span>인물</span></button></div>`;
  if (!preview) return `<article class="reader">${back}${empty("불러오는 중", "삭제할 기록을 세고 있어요.")}</article>`;
  const impact = Object.entries(preview.impact ?? {}).filter(([, value]) => Number(value) > 0);
  const counts = impact.length ? `<dl class="kv delete-impact">${impact.map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${Number(value).toLocaleString()}</dd>`).join("")}</dl>` : "";
  return `<article class="reader world-confirm" role="alert">${back}<h2 class="reader__title">인물 삭제</h2><div class="world-confirm__card"><p class="world-confirm__who world-confirm__person">${avatar(String(preview.entity?.name ?? ""), "sm")}${nameHtml(String(preview.entity?.name ?? ""))}</p>${counts}</div>${notice("이 인물과 인물에 대한 관계·인식·상태·약속 기록을 지워요. 장면은 남고, 등장 인물 목록에서만 빠져요. 되돌릴 수 없어요.", { tone: "cut" })}<div class="form__bar">${btn("취소", { kind: "quiet", action: "close-people-management" })}${btn("인물 삭제", { kind: "danger-solid", icon: "delete", action: "confirm-entity-delete", data: { id: String(preview.entity?.id ?? ""), revision: String(preview.revision ?? "") }, disabled: Boolean(preview.busy) })}</div></article>`;
}

function entityMergePanel(data: DashboardData, mergePreview?: any): string {
  const people = data.entities.filter((entity: any) => isPersonEntityType(entity.type));
  const back = `<div class="reader__bar"><button type="button" class="back hit" data-action="close-people-management">${icon("back")}<span>인물</span></button><div class="reader__acts">${iconBtn("close", "닫기", { action: "close-people-management" })}</div></div>`;
  if (people.length < 2) return `<article class="reader">${back}${empty("합칠 수 있는 인물이 없어요", "인물이 두 명 이상일 때 중복을 합칠 수 있어요.")}</article>`;
  const options = (selected?: string, excluded?: string) => `<option value="">인물을 선택해 주세요</option>${people
    .filter((entity: any) => String(entity.id) !== excluded)
    .sort((left: any, right: any) => entityProminence(left) - entityProminence(right) || compareUiText([left.name, right.name]))
    .map((entity: any) => `<option value="${escapeHtml(entity.id)}" ${String(entity.id) === selected ? "selected" : ""}>${escapeHtml(entity.displayName || entity.name)}</option>`).join("")}`;
  const preview = mergePreview ? `<div class="merge-preview"><p><b>${escapeHtml(mergePreview.source.name)}</b>의 연결 기록을 <b>${escapeHtml(mergePreview.target.name)}</b>(으)로 합쳐요. ${escapeHtml(mergePreview.source.name)} 항목은 목록에서 사라져요.</p>${mergePreview.impact ? `<dl class="kv">${Object.entries(mergePreview.impact).slice(0, 4).map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${Number(value)}</dd>`).join("")}</dl>` : ""}<div class="form__bar">${btn("미리보기 닫기", { kind: "quiet", action: "cancel-entity-merge" })}${btn("인물 합치기", { kind: "danger-solid", action: "merge-entities-final", data: { sourceId: String(mergePreview.source.id), targetId: String(mergePreview.target.id), revision: String(mergePreview.revision) }, disabled: Boolean(mergePreview.busy) })}</div></div>` : "";
  return `<article class="reader">${back}<h2 class="reader__title">중복 인물 합치기</h2><form id="entity-merge-form" class="form"><div class="form__row">${field({ id: "merge-source", label: "합칠 인물", control: `<select id="merge-source" class="select" name="sourceId">${options(mergePreview?.source.id, mergePreview?.target.id)}</select>` })}${field({ id: "merge-target", label: "남길 인물", control: `<select id="merge-target" class="select" name="targetId">${options(mergePreview?.target.id, mergePreview?.source.id)}</select>` })}</div><div>${btn("병합 내용 확인", { kind: "secondary", action: "preview-entity-merge" })}</div></form>${preview}</article>`;
}

const autoLockCheckbox = (locked = false): string => `<label class="check"><input name="locked" type="checkbox"${locked ? " checked" : ""}><span>자동 변경 막기</span></label>`;

function socialEditorForm(editor: SocialEditor): string {
  const original = editor.editing ? `data-original-holder="${escapeHtml(editor.holder)}" data-original-subject="${escapeHtml(editor.subject)}"` : "";
  return `<form id="social-form" class="form" ${original}><div class="form__row">${field({ id: "social-holder", label: "알고 있는 사람", control: `<input id="social-holder" class="input" name="holder" value="${escapeHtml(editor.holder)}" required>` })}${field({ id: "social-subject", label: "대상 인물", control: `<input id="social-subject" class="input" name="subject" value="${escapeHtml(editor.subject)}" required>` })}</div>${field({ id: "social-level", label: "상태", control: `<select id="social-level" class="select" name="level"><option value="aware_of" ${editor.level === "aware_of" ? "selected" : ""}>${SOCIAL_KNOWLEDGE_LEVEL_LABELS.aware_of}</option><option value="interacted" ${editor.level === "interacted" ? "selected" : ""}>${SOCIAL_KNOWLEDGE_LEVEL_LABELS.interacted}</option></select>` })}${field({ id: "social-known-as", label: "알고 있는 이름·직함", control: `<input id="social-known-as" class="input" name="knownAs" value="${escapeHtml(editor.knownAs)}" placeholder="쉼표로 구분">` })}${field({ id: "social-address-terms", label: "부르는 이름", control: `<input id="social-address-terms" class="input notranslate" translate="no" name="addressTerms" value="${escapeHtml(editor.addressTerms ?? "")}" placeholder="쉼표로 구분">` })}${field({ id: "social-description", label: "기록", control: `<textarea id="social-description" class="textarea" name="description">${escapeHtml(editor.description ?? "")}</textarea>` })}${autoLockCheckbox(editor.locked)}<div class="form__bar">${btn("저장", { kind: "primary", action: "submit-form" })}${btn("취소", { kind: "quiet", action: "cancel-social" })}</div></form>`;
}

export function initialCalibrationPage(data: DashboardData, view: PeopleViewState, translations: TranslationView = new Map(), display: RuntimeState["settings"]["translationDisplay"] = "en", mergePreview?: any, socialEditor?: SocialEditor, deletePreview?: any, confirming?: "initial-confirm" | "initial-skip", accessEditing?: string, probe?: RuntimeState["lineageProbe"], worldEditor?: WorldEditor): string {
  const calibration = data.initialCalibration ?? { status: "unseeded", entities: [], relationships: [], locked: false };
  const people = dashboardPeople(data);
  const query = view.query.trim().toLocaleLowerCase();
  const visible = people.filter((person: any) => {
    const prominence = PERSON_PROMINENCE_OPTIONS[entityProminence(person)]!.value;
    if (view.prominence !== "all" && prominence !== view.prominence) return false;
    return true;
  }).sort((left: any, right: any) => entityProminence(left) - entityProminence(right) || compareUiText([left.displayName, right.displayName]));
  const normalize = (value: unknown) => String(value ?? "").normalize("NFKC").trim().toLocaleLowerCase();
  // The persona leads as a pinned contact and opens when nothing is chosen.
  const personaKey = normalize(data.personaEntity ?? "");
  const me = personaKey ? people.find((person: any) => [person.displayName, person.internalName, person.name].some((value) => normalize(value) === personaKey)) : undefined;
  const selected = view.selectedId === "__new__" ? { id: "__new__", displayName: "", internalName: "", aliases: [], prominence: "supporting" }
    : view.selectedId ? people.find((person: any) => String(person.id) === view.selectedId) : me;
  const namesFor = (person: any) => new Set([person.displayName, person.internalName, person.name, ...(person.aliases ?? [])].map(normalize).filter(Boolean));
  const personPairs = buildPairs(data, data.personaEntity);
  const relationCount = (person: any) => {
    const names = namesFor(person);
    return personPairs.filter((pair) => names.has(normalize(pair.a)) || names.has(normalize(pair.b))).length;
  };
  const statusControls = calibration.status === "awaiting_confirmation"
    ? `${btn(confirming === "initial-confirm" ? "시작하는 중…" : "기억 생성 시작", { kind: "primary", action: "initial-confirm", disabled: Boolean(confirming), busy: confirming === "initial-confirm" })}${btn("다시 분석", { kind: "quiet", action: "initial-retry", disabled: Boolean(confirming) })}${btn(confirming === "initial-skip" ? "건너뛰는 중…" : "건너뛰기", { kind: "quiet", action: "initial-skip", disabled: Boolean(confirming), busy: confirming === "initial-skip" })}`
    : setupPendingIn(data, probe) ? `${btn("설정 재료 고르기", { kind: "primary", action: "open-setup-sources" })}${btn(confirming === "initial-skip" ? "건너뛰는 중…" : "건너뛰기", { kind: "quiet", action: "initial-skip", disabled: Boolean(confirming), busy: confirming === "initial-skip" })}` : calibration.status === "failed" ? `${btn("다시 분석", { kind: "primary", action: "initial-retry", disabled: Boolean(confirming) })}${btn(confirming === "initial-skip" ? "건너뛰는 중…" : "건너뛰기", { kind: "quiet", action: "initial-skip", disabled: Boolean(confirming), busy: confirming === "initial-skip" })}` : "";
  const setupNotice = setupPendingIn(data, probe) ? notice("설정 재료를 골라 주세요. 가져온 설정이 있으면 기본 선택에 반영해요.", { action: `<span class="notice__acts">${statusControls}</span>` })
    : calibration.status === "queued" ? notice("초기 인물을 정리하고 있어요.")
      : calibration.status === "awaiting_confirmation" ? notice("인물과 초기 관계를 확인해 주세요.", { action: `<span class="notice__acts">${statusControls}</span>` })
        : calibration.status === "failed" ? notice(`초기 인물을 정리하지 못했어요. ${calibration.lastError ?? "잠시 후 다시 시도해 주세요."}`, { tone: "cut", action: `<span class="notice__acts">${statusControls}</span>` }) : "";
  const personRow = (person: any) => {
    const names = namesFor(person);
    const count = relationCount(person);
    const scenes = data.peopleSceneCounts?.[String(person.id)] ?? storyScenes(data.memories ?? []).filter((memory: any) => memory.active !== false && (memory.participants ?? []).some((name: string) => names.has(normalize(name)))).length;
    // The grey line says who they are: their label with the persona, then aliases and 소속. The scene count sits at the end.
    const withMe = me && person !== me ? personPairs.find((pair) => names.has(normalize(pair.a)) !== names.has(normalize(pair.b)) && [pair.a, pair.b].some((name) => normalize(name) === personaKey)) : undefined;
    const label = withMe?.label ? displayText(withMe.label, translations.get(relationshipLabelTranslationKey(withMe)), display) : "";
    const affiliations = (data.assertions ?? []).filter((item: any) => item?.socialRelation?.kind === "affiliation" && names.has(normalize(item?.subject)))
      .map(affiliationLabel).filter(Boolean);
    const about = [label, ...[...(person.aliases ?? []), ...affiliations].map((text: string) => `<span class="notranslate" translate="no">${escapeHtml(text)}</span>`)].filter(Boolean);
    return contactRow({ names: [String(person.displayName ?? "")], titleHtml: nameHtml(String(person.displayName ?? "")) + organizationMark(person.type),
      secondary: `관계 ${count}`, secondaryHtml: about.length ? about.join(" · ") : undefined, count: String(scenes), action: "select-person", kind: "person",
      data: { id: String(person.id), search: [...names].join(" ") }, current: String(person.id) === String(selected?.id ?? "") });
  };
  const myCard = me ? `<section class="contact-group mecard" data-people-group><h3 class="sec">내 카드</h3><div class="list">${personRow(me)}</div></section>` : "";
  const groupHtml = myCard + PERSON_PROMINENCE_OPTIONS.map(({ value: key, label }, order) => {
    const items = visible.filter((person: any) => person !== me && entityProminence(person) === order);
    if (!items.length) return "";
    const rows = items.map(personRow);
    return `<details class="fold fold--section people-group" data-people-group data-preserve-open="people-group:${key}" open>${renderFoldSummary(label, items.length)}<div class="fold__body list">${rows.slice(0, 4).join("")}${rows.length > 4 ? fold("더 보기", rows.slice(4).join(""), { role: "more", count: rows.length - 4, preserveKey: `people-more:${key}`, open: Boolean(query) }) : ""}</div></details>`;
  }).join("");
  const editor = selected && view.editing ? (() => {
    const isNew = selected.id === "__new__";
    const birthday = selected.birthday;
    const birthdaySelect = (part: "month" | "day", count: number, label: string) => `<select id="person-birthday-${part}" class="select" name="birthday${part === "month" ? "Month" : "Day"}" aria-label="생일 ${label}"><option value="">${label} 없음</option>${Array.from({ length: count }, (_, i) => `<option value="${i + 1}"${birthday?.[part] === i + 1 ? " selected" : ""}>${i + 1}${label}</option>`).join("")}</select>`;
    const birthdayField = field({ id: "person-birthday-month", label: "생일", control: `<div class="birthday-fields">${birthdaySelect("month", 12, "월")}${birthdaySelect("day", birthday?.month ? birthdayMonthDays(birthday.month) : 31, "일")}<input class="input" type="number" step="1" name="birthdayYear" aria-label="생일 연도 (선택)" placeholder="연도 (선택)" value="${escapeHtml(birthday?.year ?? "")}"></div>`, hint: "처음 설정에 적혀 있으면 자동으로 채워져요. 주요 인물만 기념일과 오늘의 추억에 표시돼요." });
    const prominenceSeg = `<div class="seg" role="radiogroup" aria-label="중요도">${PERSON_PROMINENCE_OPTIONS.map(({ value, label }, order) => `<label><input type="radio" name="prominence" value="${value}"${entityProminence(selected) === order ? " checked" : ""}><span>${label}</span></label>`).join("")}</div>`;
    return `<article class="reader is-editing"><div class="reader__bar"><button type="button" class="back hit" data-action="close-person-editor">${icon("back")}<span>인물</span></button></div><h2 class="reader__title">${isNew ? "인물 추가" : "프로필 수정"}</h2><form class="form person-editor" data-entity-id="${escapeHtml(selected.id)}">${field({ id: "person-displayName", label: "표시 이름", control: `<input id="person-displayName" class="input" name="displayName" value="${escapeHtml(selected.displayName)}" required>` })}${field({ id: "person-aliases", label: "별칭 (RCM 인식 이름)", control: `<input id="person-aliases" class="input notranslate" translate="no" name="aliases" value="${escapeHtml((selected.aliases ?? []).join(", "))}" placeholder="쉼표로 구분">`, hint: "RCM이 같은 인물로 묶어 인식할 이름이에요. 대화 속 호칭은 관계 화면에서 따로 정해요." })}${birthdayField}<div class="field"><span class="label">중요도</span>${prominenceSeg}</div><div class="form__bar">${isNew || calibration.locked ? "" : btn("목록에서 삭제", { kind: "danger", icon: "delete", action: "delete-initial-entity", data: { id: String(selected.id), name: String(selected.displayName ?? "") } })}<span class="sp"></span>${btn("취소", { kind: "quiet", action: "close-person-editor" })}${btn("저장", { kind: "primary", icon: "save", action: isNew ? "add-initial-entity" : "save-initial-entity", data: { id: String(selected.id) } })}</div></form></article>`;
  })() : "";
  const reader = selected && !view.editing ? renderPersonDetail(
    buildPersonDetail({ ...data, entities: people, socialKnowledge: calibration.status === "awaiting_confirmation" ? [...(calibration.socialKnowledge ?? []), ...(data.socialKnowledge ?? []).filter((item: any) => !(calibration.socialKnowledge ?? []).some((setup: any) => setup.holder === item.holder && setup.subject === item.subject))] : data.socialKnowledge }, String(selected.displayName || selected.internalName || selected.name || ""), data.personaEntity ?? null),
    {
      translations,
      display,
      accessEditing,
      personaOverride: data.viewPreferences?.personaEntity ?? null,
      socialEditor,
      socialBackfillBusy: Number(data.socialKnowledgeJobs?.queued ?? 0) + Number(data.socialKnowledgeJobs?.leased ?? 0),
      socialKnowledgeAvailable: data.health?.capabilities?.socialKnowledge === true,
      sceneAt: sceneLocator(data.memories ?? [], (time) => formatStoryTime(time, true)),
    },
  ) : "";
  const tools = `<div class="tl-tools"><label class="search">${icon("search")}<span class="sr-only">인물 검색</span><input class="input" type="search" data-action="people-search" value="${escapeHtml(view.query)}" placeholder="이름 또는 별칭 검색"></label>${iconBtn("add", "인물 추가", { action: "new-person" })}${menu({ label: "인물 관리 더보기", items: [
    { label: "중복 인물 합치기", icon: "people", action: "go-entity-merge" },
    ...(["ready", "inherited", "skipped"].includes(calibration.status) ? [{ label: "초기 설정 다시 읽기", icon: "refresh", action: "initial-retry" }] : []),
  ] })}</div>`;
  const filterBar = filters([{ value: "all", label: "전체" }, ...PERSON_PROMINENCE_OPTIONS].map(({ value, label }) => ({ label, pressed: view.prominence === value, action: "people-filter", data: { value } })), "중요도 필터");
  const detail = view.management === "merge" ? entityMergePanel(data, mergePreview) : view.management === "delete" ? entityDeletePanel(deletePreview) : worldEditor ? worldEditorPanel(data, worldEditor, "인물") : editor || reader;
  const hasDetail = Boolean(selected || view.management || worldEditor);
  const list = `<div class="listcol">${tools}${filterBar}<div class="tl-rows" data-preserve-scroll="people-list">${groupHtml || empty("조건에 맞는 인물이 없어요", "필터를 바꿔 봐 주세요.")}<div data-people-search-empty hidden>${empty("검색 결과가 없어요", "다른 이름이나 별칭으로 찾아봐 주세요.")}</div></div></div>`;
  return `<div class="people${view.mobileDetail || worldEditor ? " is-detail" : ""}${hasDetail ? " has-detail" : ""}">${setupNotice}<div class="split">${list}<div class="readercol" data-preserve-scroll="reader:people:${escapeHtml(view.selectedId)}:${escapeHtml(view.management ?? "")}">${hasDetail ? detail : empty("인물을 골라 주세요", "목록에서 인물을 고르면 인물 시트가 열려요.")}</div></div></div>`;
}

type TranslationView = Map<string, string>;

type StructuredTranslationRecord = TranslationRecord;

/** Visible screen work is on demand, independent of the background prefetch setting. */
export async function translateVisibleStructuredRecords(
  state: RuntimeState, source: TranslationSource[], translations: ReadonlyMap<string, string>,
  requested: Set<string>, requestKey: (item: TranslationSource) => string,
) {
  if (!state.settings.autoTranslate || state.settings.translationDisplay === "en") return [];
  const records = source.filter(item => item.sourceLanguage !== "ko" && item.text && !translations.has(item.itemId) && !requested.has(requestKey(item))).slice(0, 32);
  records.forEach(item => requested.add(requestKey(item)));
  return records.length ? translateRecords(state, records) : [];
}

export function applyStructuredTranslationCompletion(
  results: Array<{ itemId: string; translated: string; error?: string }>,
  translations: TranslationView,
  context: { dashboardOpen: boolean; activeTab: Tab; formDirty: boolean; hasActiveSelection: boolean; render: () => void },
): void {
  results.forEach((result) => { if (!result.error) translations.set(result.itemId, result.translated); });
  if (!context.dashboardOpen || context.formDirty || context.hasActiveSelection) return;
  if (context.activeTab === "initial") {
    context.render();
    return;
  }
  if (["overview", "story", "world", "relationships", "reviews"].includes(context.activeTab) && !context.hasActiveSelection) context.render();
}

const compareUiText = (...values: Array<[unknown, unknown]>): number => {
  for (const [left, right] of values) {
    const compared = String(left ?? "").localeCompare(String(right ?? ""), ["ko", "en"], { sensitivity: "base", numeric: true });
    if (compared !== 0) return compared;
  }
  return 0;
};
export function sortSocialKnowledge<T extends { holder?: unknown; subject?: unknown; knownAs?: unknown[] }>(items: T[]): T[] {
  return [...items].sort((left, right) => compareUiText(
    [left.holder, right.holder],
    [left.subject, right.subject],
    [(left.knownAs ?? []).join(" "), (right.knownAs ?? []).join(" ")],
  ));
}

export function shouldDeferDashboardRefresh(forceApply: boolean, formDirty: boolean, activeTab: Tab, hasSelection: boolean): boolean {
  return !forceApply && ((formDirty && EDITABLE_DASHBOARD_TABS.includes(activeTab)) || hasSelection);
}
const relationshipFrom = (item: any): string => String(item?.from ?? item?.from_entity ?? "");
const relationshipTo = (item: any): string => String(item?.to ?? item?.to_entity ?? "");
const relationshipAxis = (item: any, axis: string): { level: string; trend: string } => item?.axes?.[axis] ?? { level: "unknown", trend: "unclear" };
const relationshipLevelKo: Record<string, string> = {
  unknown: "미관측", aversion: "혐오·회피", distrust: "불신", avoidant: "친밀 회피", none: "없음", faint: "희미함", fragile: "불안정", tentative: "조심스러움",
  growing: "커지는 중", developing: "발전 중", established: "확립됨", strong: "강함", deep: "깊음", conflicted: "상충됨", low: "낮음", moderate: "중간", high: "높음", extreme: "극심함",
};
const relationshipTrendKo: Record<string, string> = { rising: "상승", stable: "유지", falling: "하락", volatile: "요동", unclear: "불명" };
const relationshipAxisText = (item: any, axis: string): string => {
  const value = relationshipAxis(item, axis);
  return `${relationshipLevelKo[value.level] ?? value.level} · ${relationshipTrendKo[value.trend] ?? value.trend}`;
};

const memoryKindLabel=timelineMemoryKindLabel;

const memoryDetailKindLabels: Record<string, string> = {
  causal_beat: "인과적 전개", concrete_detail: "구체적 세부", spatial_detail: "공간 세부", object_state: "사물 상태",
  character_state: "인물 상태", clue: "단서", attempt_outcome: "시도 결과", open_thread: "열린 흐름", other: "기타",
};
const memoryDetailKindLabel = (value: unknown): string => memoryDetailKindLabels[String(value ?? "").trim()] ?? "기타";
const sourceLifecycleLabels: Record<string, string> = {
  pending: "처리 중", superseded: "수정됨", client_pruned: "삭제됨", branch_truncated: "삭제됨", deleted: "삭제됨", hard_deleted: "삭제됨",
};
const sourceLifecycleLabel = (value: unknown): string => sourceLifecycleLabels[String(value ?? "").trim()] ?? "상태 확인 필요";

/** Slug for a timeline row or reader: scenes get `S#n. 장소 / 낮`, other memories their kind. */
function memorySlug(memory: any, numbers: Map<string, number>): string {
  const number = numbers.get(String(memory.id));
  if (number) return slugline(number, memoryPlace(memory));
  return memoryKindLabel(memory);
}

/** Day group of a memory: the full calendar date is the key (years never merge), MM.DD is the label. */
const memoryDay = (memory: any): { key: string; label: string } => {
  const time = memory.story_time ?? memory.storyTime ?? null;
  const parsed = parseStoryTime(time);
  const key = parsed.normalized?.split(" ")[0]
    ?? (parsed.month !== undefined && parsed.day !== undefined ? `${parsed.calendarKey}:${parsed.year ?? ""}:${parsed.month}:${parsed.day}` : undefined);
  return time ? { key: key ?? `raw:${time}`, label: formatStoryTime(time, true) } : { key: "undated", label: "시간 미상" };
};

function memorySignals(memory: any, delivery = true): string {
  const signal = (on: boolean, name: string, label: string) => on ? `<span class="signal" role="img" aria-label="${label}" title="${label}">${icon(name)}</span>` : "";
  const html = `${signal(Boolean(memory.bookmarked), "bookmark", "북마크")}${signal(Boolean(memory.landmark), "landmark", "랜드마크")}${signal(delivery && Boolean(memory.pinned), "search", "검색 우선 고정")}${signal(delivery && Boolean(memory.alwaysInject), "pin", "항상 전달")}${signal(memory.active === false, "inactive", "비활성")}`;
  return html ? `<span class="row__signals">${html}</span>` : "";
}

const memoryDisplayTitle = (memory: any, translations: TranslationView, display: TranslationDisplay): string =>
  displayText(String(memory.title ?? ""), translations.get(`${memory.id}:title`), display);

const intimacySourceMemoryId = (item: any): string => String(item?.sourceMemoryId ?? item?.source_memory_id ?? "").trim();
const intimacyPair = (item: any): string[] => {
  const pair = Array.isArray(item?.participants) && item.participants.length === 2
    ? item.participants
    : [item?.participantA, item?.participantB];
  return pair.map((name: unknown) => String(name ?? "").trim()).filter(Boolean);
};
const intimacyPairKey = (pair: string[]): string => pair.map((name) => name.normalize("NFKC").toLocaleLowerCase()).sort().join("|");

/** A timeline intimacy landmark is backed by the active ledger rows from the same source scene. */
export function intimacyLandmarkMarks(memoryId: string, landmark: any, physicalIntimacy: any[], copy: (text: string, key: string) => string): string {
  const linked = physicalIntimacy.filter((item) => item?.active !== false && intimacySourceMemoryId(item) === memoryId);
  if (!linked.length) return `<span class="mark is-key mark--intimacy">${icon("heart")}${escapeHtml(landmarkLabel(landmark))}</span>`;
  const groups = new Map<string, { pair: string[]; labels: string[]; id: string }>();
  for (const item of linked) {
    const pair = intimacyPair(item);
    const key = intimacyPairKey(pair) || `row:${String(item?.id ?? groups.size)}`;
    const group = groups.get(key) ?? { pair, labels: [], id: String(item?.id ?? "") };
    const labelKey = intimacyLabelTranslationKey(item);
    const label = labelKey ? copy(milestoneLabel(item), labelKey) : escapeHtml(milestoneLabel(item));
    if (label && !group.labels.includes(label)) group.labels.push(label);
    if (!group.id) group.id = String(item?.id ?? "");
    groups.set(key, group);
  }
  const includePair = groups.size > 1;
  return [...groups.values()].map((group) => {
    const label = group.labels.join(" · ") || escapeHtml(landmarkLabel(landmark));
    const pair = includePair && group.pair.length === 2 ? ` (${group.pair.join(" · ")})` : "";
    return `<button type="button" class="mark is-key mark--intimacy hit" data-action="edit-intimacy" data-id="${escapeHtml(group.id)}" title="스킨십 기록 수정">${icon("heart")}${label}${escapeHtml(pair)}</button>`;
  }).join("");
}

const memorySourceRange = (memory: any, messages?: Map<string, any>): { start: number; end: number; text: string } | null => {
  const num = (value: unknown): number | null => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value)) ? Number(value) : null;
  let start = num(memory?.source_ordinal ?? memory?.sourceOrdinal);
  let end = num(memory?.source_end_ordinal ?? memory?.sourceEndOrdinal);
  if ((start === null || end === null) && messages?.size) {
    const ordinals = memoryEvidence(memory)
      .map((item) => item.messageId ? num(messages.get(item.messageId)?.ordinal) : null)
      .filter((value): value is number => value !== null);
    if (ordinals.length) {
      if (start === null) start = Math.min(...ordinals);
      if (end === null) end = Math.max(...ordinals);
    }
  }
  if (start === null && end === null) return null;
  const lo = Math.min(start ?? end!, end ?? start!) + 1;
  const hi = Math.max(start ?? end!, end ?? start!) + 1;
  return { start: lo, end: hi, text: lo === hi ? `${lo}` : `${lo}–${hi}` };
};

function memoryRow(memory: any, selectedId: string, translations: TranslationView, translationEnabled: boolean, numbers: Map<string, number>, selection?:TimelineViewState["retryDeletion"], language: MemoryLanguage = 'en', canonicalSelection?: Set<string>, names?: readonly string[], canonicalBusy = false): string {
  const display: TranslationDisplay = translationEnabled ? "ko" : "en";
  const title = memoryDisplayTitle(memory, translations, display);
  const content = displayText(String(memory.content ?? ""), translations.get(`${memory.id}:content`), display);
  const tc = memory.story_time ?? memory.storyTime ? `<span class="tc">${escapeHtml(formatStoryTime(memory.story_time ?? memory.storyTime))}</span>` : "";
  const sourceRange = memorySourceRange(memory);
  const srcTag = sourceRange ? `<span class="src-range" aria-label="원문 메시지 ${sourceRange.text}" title="원문 메시지 ${sourceRange.text}">#${sourceRange.text}</span>` : "";
  const slugEnd = tc || srcTag ? `<span class="row__slug-end">${tc}${srcTag}</span>` : "";
  const body = `<button type="button" class="row${memory.active === false ? " is-off" : ""}"${memory.id === selectedId ? ' aria-current="true"' : ""} data-action="select-memory" data-translate-memory="${escapeHtml(memory.id)}" data-id="${escapeHtml(memory.id)}" data-day="${escapeHtml(memoryDay(memory).key)}" data-landmark="${memory.landmark === true}" data-bookmarked="${memory.bookmarked === true}" data-pinned="${memory.pinned === true}" data-active="${memory.active !== false}"><div class="row__slug"><b>${memorySlugHtml(memory, numbers, translations, display)}</b>${memorySignals(memory)}${memory.episode?.resolution==="compression"?`<span class="org-badge org-badge--accent">${icon("layers")}${memory.capsuleChildCount ?? 0}개 압축</span>`:""}${slugEnd}</div><div class="row__title">${title}</div><div class="row__sub">${content}</div></button>`;
  const marked = (memory.canonicalMixed ?? memoryHasCanonicalScriptIssue(memory, language, { names })) ? body.replace('<div class="row__slug">', '<div class="row__slug"><span class="canonical-mixed">언어 섞임</span>') : body;
  if (canonicalSelection) return `<div class="row retry-pick${canonicalSelection.has(memory.id)?' is-on':''}" data-id="${escapeHtml(memory.id)}" data-day="${escapeHtml(memoryDay(memory).key)}"><label class="org-check"><input type="checkbox" data-action="canonical-memory-check" data-key="${escapeHtml(memory.id)}" aria-label="${escapeHtml(String(memory.title ?? memory.id))}" ${canonicalSelection.has(memory.id)?'checked':''} ${memory.active===false||canonicalBusy?'disabled':''}></label>${marked.replace('class="row','class="retry-pick__body')}</div>`;
  if (!selection || memory.userOnlyRetry!==true || !selection.ids.includes(memory.id)) return marked;
  const on=selection.selected.has(memory.id);
  return `<div class="row retry-pick${on?' is-on':''}" data-id="${escapeHtml(memory.id)}" data-day="${escapeHtml(memoryDay(memory).key)}"${memory.id===selectedId?' aria-current="true"':''}><label class="org-check"><input type="checkbox" data-action="retry-memory-check" data-key="${escapeHtml(memory.id)}" aria-label="${escapeHtml(String(memory.title ?? memory.id))}" ${on?'checked':''} ${selection.busy?'disabled':''}></label>${marked.replace('class="row','class="retry-pick__body')}</div>`;
}

function memoryActionMenu(memory: any, count: number, available = false): string {
  const id = { id: String(memory.id) };
  return menu({ label: "기억 더보기", items: [
    { label: memory.bookmarked ? "북마크 해제" : "북마크", icon: "bookmark", action: "toggle-bookmark", data: id },
    { label: memory.pinned ? "검색 우선 해제" : "검색 우선 고정", icon: "search", action: "toggle-pin", data: id },
    { label: memory.alwaysInject ? '항상 전달 해제' : '항상 전달', icon: 'pin', action: 'toggle-always-inject', data: id,
      count: String(count), hint: `매 턴 꼭 넣어요 · 약 ${memoryDeliveryTokens(memory)}토큰` },
    ...(available && memory.active !== false ? [{ label: '정본 언어로 바꾸기', icon: 'world', action: 'translate-canonical', data: id, hint: '같은 묶음의 범위를 확인하고 있어요…' }] : []),
    { label: memory.active === false ? "다시 사용" : "비활성화", icon: "inactive", action: "toggle-memory", data: id },
    { label: "관련 원문 보기", icon: "search", action: "related-source", data: id },
    { label: "기억 삭제", icon: "delete", action: "delete-memory", data: id, danger: true },
  ] });
}

const EPISTEMIC_LABELS: Record<string, string> = { observed: "관찰", stated: "진술", inferred: "추론", unresolved: "미확인" };

function memoryDetail(memory: any, messages: Map<string, any>, translations: TranslationView, view: TimelineViewState, translationEnabled: boolean, sourceLanguage: MemoryLanguage, adjacent: { previous?: any; next?: any }, numbers: Map<string, number>, translationError?: string, personaNames: Set<string> = new Set(), lineEditingAvailable = false, alwaysCount = 0, canonicalAvailable = false, names?: readonly string[], dialogueHidingAvailable = false): string {
  if (!memory) return empty("표시할 기억이 없어요", "검색이나 필터를 바꿔 봐 주세요.");
  const evidence = memoryEvidence(memory);
  const allDialogues = Array.isArray(memory.keyDialogues) ? memory.keyDialogues : [];
  const displayedDialogues = joinDialogueSpans(allDialogues.filter((item: any) => !item.hidden));
  const locations = Array.isArray(memory.locations) ? memory.locations : [];
  const participants: string[] = Array.isArray(memory.participants) ? memory.participants.map(String).filter(Boolean) : [];
  const landmarkKinds = Array.isArray(memory.landmarkKinds) ? memory.landmarkKinds : [];
  const display: TranslationDisplay = translationEnabled ? "ko" : "en";
  const translatedContent = translations.get(`${memory.id}:content`);
  const translationReady = translations.has(`${memory.id}:content`);
  const title = memoryDisplayTitle(memory, translations, display);
  const sections = Array.isArray(memory.sections) ? memory.sections : [];
  const details = Array.isArray(memory.details) ? memory.details : [];
  const relationshipEvents = Array.isArray(memory.relationshipEvents) ? memory.relationshipEvents : [];
  const intimacyMilestones = Array.isArray(memory.intimacyMilestones) ? memory.intimacyMilestones : [];
  const key = String(memory.id);
  const back = `<button type="button" class="back hit" data-action="timeline-back">${icon("back")}<span>목록</span></button>`;
  if (view.editing) {
    const input = (name: string, value: unknown, extra = "") => `<input id="memory-${name}" class="input" name="${name}" value="${escapeHtml(value ?? "")}"${extra}>`;
    const editor = `<form id="memory-form" class="form" data-memory-id="${escapeHtml(memory.id)}">
      ${field({ id: "memory-title", label: "제목", control: input("title", memory.title, ` lang="${sourceLanguage}"`) })}
      ${field({ id: "memory-content", label: "내용", control: `<textarea id="memory-content" class="textarea" name="content" lang="${sourceLanguage}" rows="8">${escapeHtml(memory.content)}</textarea>` })}
      <div class="form__row">${field({ id: "memory-storyTime", label: "작중 시간", control: input("storyTime", memory.story_time, ' placeholder="원문에 명시된 날짜와 시간"') })}${field({ id: "memory-locations", label: "장소", control: input("locations", locations.join(", "), ' placeholder="쉼표로 구분"') })}</div>
      ${field({ id: "memory-participants", label: "등장 인물", control: input("participants", participants.join(", "), ' placeholder="쉼표로 구분"'), hint: "이름이 잘못 들어갔다면 여기서 고쳐요." })}
      ${landmarkKindsField("memory-landmarkKinds", landmarkKinds, Boolean(memory.landmark))}
      <div class="form__bar">${btn("취소", { kind: "quiet", action: "cancel-memory-edit" })}${btn("저장", { kind: "primary", icon: "save", action: "submit-form", data: { formId: "memory-form" } })}</div>
    </form>`;
    return `<article class="reader is-editing"><div class="reader__bar">${back}</div><div class="frame__slug"><b>${memorySlugHtml(memory, numbers, translations, display)}</b></div><h2 class="reader__title">${title}</h2>${editor}</article>`;
  }
  const translationState = translationEnabled && (translationError || !translationReady)
    ? translationError ? notice(translationError, { tone: "cut", action: btn("다시 시도", { kind: "quiet", action: "retry-translation", data: { id: key } }) }) : notice("한국어 번역을 준비하고 있어요.")
    : "";
  const lines = displayedDialogues.length ? `<div class="lines">${displayedDialogues.map((item: any, lineIndex: number) => {
    const translated = item.sourceIndexes.map((index: number) => translations.get(`${memory.id}:dialogue:${index}`)).filter((value: string | undefined): value is string => Boolean(value)).join(" … ") || undefined;
    // The phone skin draws lines as chat bubbles: the persona's on the right.
    const side = personaNames.has(String(item.speaker ?? "").normalize("NFKC").trim().toLocaleLowerCase()) ? "out" : "in";
    // A run of lines from one speaker names them once, like a message thread.
    const continues = lineIndex > 0 && String(displayedDialogues[lineIndex - 1]?.speaker ?? "") === String(item.speaker ?? "");
    const speaker = escapeHtml(item.speaker);
    const editable = Boolean(item.id && item.access);
    const tag = editable ? "button" : "p";
    const action = editable ? ` type="button" data-action="edit-detail-access" data-memory-id="${escapeHtml(memory.id)}" data-detail-id="${escapeHtml(String(item.id))}" title="대사 수정" aria-expanded="${view.accessEditing === item.id}"` : "";
    return `${!continues && side === "in" ? `<small class="lines__speaker">${speaker}</small>` : ""}<div class="lines__row" data-side="${side}"><${tag} class="subtitle" data-side="${side}"${continues ? " data-cont" : ""}${action}><span>${displayText(item.text, translated, display)}</span></${tag}>${editable ? detailAccessLine(memory.id, item, false, "dialogue") : ""}</div>${editable && view.accessEditing === item.id ? detailAccessLine(memory.id, item, true, "dialogue", memory.participants ?? [], dialogueHidingAvailable) : ""}`;
  }).join("")}</div>` : "";
  const hiddenDialogues = allDialogues.filter((item: any) => item.hidden);
  const hiddenDialogueFold = hiddenDialogues.length ? fold("뺀 주요 대사", hiddenDialogues.map((item: any) => `<div class="memory-line-hidden"><p><b>${escapeHtml(String(item.speaker ?? ""))}</b> · ${escapeHtml(String(item.text ?? ""))}</p><div class="memory-line-actions">${btn("되돌리기", { kind: "quiet", action: "restore-dialogue", data: { memoryId: key, dialogueId: String(item.id) }, hit: true, disabled: !dialogueHidingAvailable })}</div></div>`).join(""), { count: hiddenDialogues.length, preserveKey: `hidden-dialogues:${key}`, role: "hidden-lines" }) : "";
  const record = `<div class="rec" lang="${display === "ko" ? "ko" : sourceLanguage}">${displayText(String(memory.content ?? ""), translatedContent, display)}</div>`;
  const labelledBlock = (label: string, count: number, body: string) => `<section class="memory-block"><h3 class="sec">${escapeHtml(label)} <span class="n">${count}</span></h3>${body}</section>`;
  const detailRow = (label: string, textHtml: string, body: string, preserveKey: string, core = false) => `<details class="memory-detail-row" data-preserve-open="${escapeHtml(preserveKey)}"><summary><span class="memory-detail-row__preview">${label ? `<span class="tag${core ? " is-core" : ""}">${escapeHtml(label)}</span>` : ""}${textHtml}</span><span class="chev" aria-hidden="true">${icon("chevron")}</span></summary><div class="memory-detail-row__body">${body}</div></details>`;
  const previewText = (text: unknown, translated?: string) => displayText(String(text ?? "").split(/\r?\n/)[0] ?? "", translated?.split(/\r?\n/)[0], display);
  // On the phone the row header already reads the first line, and opens to its full length; the body carries only the rest.
  const bodyText = (text: unknown, translated?: string): string => {

    const rest = (value: string) => value.split(/\r?\n/).slice(1).join("\n").trim();
    // Split the text the header actually shows: the translation when one is displayed, otherwise the source.
    const shownTranslation = display !== "en" && translated ? translated : "";
    const remainder = rest(shownTranslation || String(text ?? ""));
    if (!remainder) return "";
    return `<p>${shownTranslation ? displayText(remainder, remainder, display) : displayText(remainder, undefined, display)}</p>`;
  };
  const detailQuotes = (item: any) => {
    const sources = Array.isArray(item.evidence) ? item.evidence : [];
    return sources.filter((source: any) => source.quote).map((source: any) => `<blockquote class="quote">${escapeHtml(source.quote)}</blockquote>`).join("");
  };
  const kv = (rows: Array<[string, string, boolean?]>) => `<dl class="kv">${rows.map(([label, value, html]) => `<dt>${escapeHtml(label)}</dt><dd>${html ? value : escapeHtml(value)}</dd>`).join("")}</dl>`;
  const sectionRows = sections.map((section: any) => {
    const title = String(section.title ?? ""), count = section.sourceMessageIds?.length ?? 0;
    const body = `<p class="sub">${escapeHtml(section.summary)}</p>`;
    const preserveKey = `memory-section:${key}:${section.id ?? section.title ?? ""}`;
    return detailRow("", `<b>${escapeHtml(title)}</b> <span class="n">${count}</span>`, body, preserveKey);
  });
  const moreSections = sectionRows.length > 3 ? fold("더 보기", sectionRows.slice(3).join(""), { role: "more", count: sectionRows.length - 3, preserveKey: `memory-sections:${key}` }) : "";
  const structure = !sectionRows.length ? "" : labelledBlock("장면 구성", sectionRows.length, `<div class="memory-card">${sectionRows.slice(0, 3).join("")}${moreSections}</div>`);
  const sourceRange = memorySourceRange(memory, messages);
  const infoFields = kv([
    ["분류", memoryKindLabel(memory)],
    ...(sourceRange ? [["원문 범위", `메시지 ${sourceRange.text}`] as [string, string]] : []),
    ["작중 시간", formatStoryTime(memory.story_time ?? memory.storyTime) || "기록 없음"],
    ["장소", memoryLocationTranslationRecords(memory).map(place => displayText(place.text, translations.get(place.itemId), display)).join(" · ") || "기록 없음", true],
    ["회상 횟수", `${Number(memory.recall_count ?? 0)}회`],
  ]);
  const info = fold("기억 정보", infoFields, { role: "section", preserveKey: `memory-info:${key}` });
  const lineControls = (item:any, kind:"detail"|"event") => {
    const data = {memoryId:String(memory.id), ...(kind === "detail" ? {detailId:String(item.id)} : {eventId:String(item.id)})};
    if (view.textEditing?.id === item.id && view.textEditing?.kind === kind && lineEditingAvailable) return `<form id="memory-line-form" class="form" data-memory-id="${escapeHtml(memory.id)}" data-line-id="${escapeHtml(item.id)}" data-kind="${kind}"><label class="field"><span class="sub">원문 · 한국어로 써도 그대로 저장돼요</span><textarea class="textarea" name="text" rows="3" required>${escapeHtml(kind === "detail" ? item.text : item.reason)}</textarea></label><div class="memory-line-actions">${btn("취소",{kind:"quiet",action:"cancel-memory-line",hit:true})}${btn("저장",{kind:"primary",action:"submit-form",data:{formId:"memory-line-form"},hit:true})}</div></form>`;
    return `<div class="memory-line-actions">${item.hidden ? btn("되돌리기",{kind:"quiet",action:`restore-${kind}`,data,hit:true,disabled:!lineEditingAvailable}) : btn("고치기",{kind:"quiet",icon:"edit",action:kind === "detail" ? "edit-detail-text" : "edit-event-reason",data,hit:true,disabled:!lineEditingAvailable})+btn("빼기",{kind:"quiet",action:`hide-${kind}`,data,hit:true,disabled:!lineEditingAvailable})}</div>`;
  };
  const structuredDetails = details.filter((detail:any) => !detail.hidden).map((detail: any) => {
    // A line the user rewrote is shown as typed: no stale translation and no 원문 mark.
    const translated = detail.userEdited ? String(detail.text ?? "") : translations.get(`${memory.id}:detail:${detail.id}`);
    const knowing = detailAccessLine(memory.id, detail, view.accessEditing === detail.id);
    const kind = memoryDetailKindLabel(detail.kind);
    const originalKind = detail.original_kind ? ` (원래 분류: ${memoryDetailKindLabel(detail.original_kind)})` : "";
    const body = `${bodyText(detail.text, translated)}${knowing}<p class="sub">${escapeHtml(EPISTEMIC_LABELS[detail.epistemic] ?? detail.epistemic)} · 인물 ${(detail.participants ?? []).map(escapeHtml).join(" · ") || "없음"} · 장소 ${memoryLocationTranslationRecords({ ...detail, id: `${memory.id}:detail:${detail.id}` }).map(place => displayText(place.text, translations.get(place.itemId), display)).join(" · ") || "없음"}${originalKind ? ` · ${escapeHtml(originalKind.trim())}` : ""}</p>`;
    const preserveKey = `memory-detail:${key}:${detail.id}`;
    return detailRow(detail.role === "core" ? "핵심 사건" : kind, `${detail.userEdited ? '<span class="tag">직접 고침</span>' : ""}${previewText(detail.text, translated)}`, body + detailQuotes(detail) + lineControls(detail,"detail"), preserveKey, detail.role === "core");
  });
  const relationshipDetails = relationshipEvents.filter((event:any) => !event.hidden).map((event: any) => {
    const translated = event.userEdited ? String(event.reason ?? "") : translations.get(`relationship-event:${event.id}:reason`);
    const body = `${bodyText(event.reason, translated)}${relationshipChangeChips(event)}`;
    const preserveKey = `memory-event:${key}:${event.id}`;
    return detailRow("관계", `${event.userEdited ? '<span class="tag">직접 고침</span>' : ""}${previewText(event.reason, translated)}`, body + detailQuotes(event) + lineControls(event,"event"), preserveKey);
  });
  const intimacyDetails = intimacyMilestones.map((item: any) => {
    const text = item.circumstance || "문맥 미기록";
    const translated = translations.get(`intimacy:${item.id}:circumstance`);
    const labelKey = intimacyLabelTranslationKey(item);
    const label = labelKey ? displayText(milestoneLabel(item), translations.get(labelKey), display) : escapeHtml(milestoneLabel(item));
    const body = `${detailAccessLine(key, item, view.accessEditing === item.id, "physical_milestone")}<p>${displayText(text, translated, display)}</p><p class="sub">${label} · ${escapeHtml(item.participantA)} · ${escapeHtml(item.participantB)} · ${escapeHtml(item.interactionContext)}</p>`;
    const preserveKey = `memory-intimacy:${key}:${item.id}`;
    return detailRow("스킨십", previewText(text, translated), body + detailQuotes(item), preserveKey);
  });
  const hiddenLines = [...details.filter((item:any)=>item.hidden).map((item:any)=>`<div class="memory-line-hidden"><p>${displayText(String(item.text ?? ""),item.userEdited ? String(item.text ?? "") : translations.get(`${memory.id}:detail:${item.id}`),display)}</p>${lineControls(item,"detail")}</div>`),
    ...relationshipEvents.filter((item:any)=>item.hidden).map((item:any)=>`<div class="memory-line-hidden"><p>${displayText(String(item.reason ?? ""),item.userEdited ? String(item.reason ?? "") : translations.get(`relationship-event:${item.id}:reason`),display)}</p>${lineControls(item,"event")}</div>`)];
  const hiddenFold = hiddenLines.length ? fold("뺀 세부 기억",hiddenLines.join(""),{count:hiddenLines.length,preserveKey:`hidden-details:${key}`,role:"hidden-lines"}) : "";
  const detailRows = [...structuredDetails, ...relationshipDetails, ...intimacyDetails];
  const moreDetails = detailRows.length > 3 ? fold("더 보기", detailRows.slice(3).join(""), { role: "more", count: detailRows.length - 3, preserveKey: `memory-details:${key}` }) : "";
  const detailsFold = !detailRows.length ? "" : labelledBlock("세부 기억", detailRows.length, `<div class="memory-card">${detailRows.slice(0, 3).join("")}${moreDetails}</div>`);
  const evidenceRows = groupMemoryEvidence(evidence, messages).map(group => {
    const source = group.messageId ? messages.get(group.messageId) : undefined;
    const preview = String(group.parts[0]?.text ?? '').replace(/\s+/g, " ").trim();
    const titleQuote = preview.length > 60 ? `${preview.slice(0, 60)}…` : preview;
    const speaker = source?.speaker || (source?.role === 'user' ? '사용자' : source?.role === 'assistant' ? '응답' : '원문');
    const title = [speaker, titleQuote, `${group.count}개 부분`].filter(Boolean).join(" · ");
    const lifecycle = String(source?.lifecycle ?? "").trim();
    const lifecycleText = lifecycle && lifecycle !== "committed" ? ` · ${sourceLifecycleLabel(lifecycle)}` : "";
    const body = `<blockquote class="quote">${group.parts.map(part => escapeHtml(part.joinBefore) + displayText(part.text, translations.get(`${memory.id}:evidence:${part.index}`), display)).join('')}</blockquote>`;
    const preserveKey = `memory-evidence-message:${key}:${group.messageId ?? ''}`;
    return detailRow("", escapeHtml(`${title}${lifecycleText}`), body, preserveKey);
  });
  const moreEvidence = evidenceRows.length > 3 ? fold('더 보기', evidenceRows.slice(3).join(''), { role: 'more', count: evidenceRows.length - 3, preserveKey: `memory-evidence-more:${key}` }) : '';
  const evidenceHtml = `<div class="memory-card">${evidenceRows.slice(0, 3).join('')}${moreEvidence}</div>`;
  const evidenceState = memory.dashboardEvidence;
  const evidenceBody = memory.evidenceSummary && evidenceState?.status !== 'ready'
    ? evidenceState?.status === 'error' ? notice(`원문 근거를 불러오지 못했어요. ${evidenceState.error}`, { tone: 'cut', action: btn('다시 시도', { kind: 'quiet', action: 'retry-memory-evidence', data: { id: key } }) }) : loading()
    : evidenceRows.length ? evidenceHtml : '<p class="sub">연결된 원문 근거가 없어요.</p>';
  const evidenceFold = fold("원문 근거", evidenceBody, { role: "section", count: memory.evidenceSummary?.messageCount ?? evidenceRows.length, preserveKey: `memory-evidence:${key}` });
  const participantNames = new Set(participants.map(normalizeName).filter(Boolean));
  const knowers = new Set<string>((memory.access?.holders?.map((holder: {name: string}) => holder.name)
    ?? memory.knownBy ?? parseJson<string[]>(memory.known_by_json, [])).map(normalizeName).filter(Boolean));
  const sameKnowers = participants.length > 0 && !memory.access?.everyone && !memory.knownByEveryone
    && knowers.size === participantNames.size && [...knowers].every(name => participantNames.has(name));
  const knowing = !sameKnowers || view.accessEditing === key ? detailAccessLine(key, memory, view.accessEditing === key, "memory") : "";
  const people = participants.length ? `<div class="participants">${participants.map((name) => `<span class="participant">${avatar(name, "sm")}${nameHtml(name)}</span>`).join('<span class="dot" aria-hidden="true">·</span>')}</div>` : "";
  const landmarkMarks = landmarkKinds.length ? `<div class="marks">${landmarkKinds.map((entry: any) => {
    if (entry?.kind === "intimacy_milestone") return intimacyLandmarkMarks(key, entry, intimacyMilestones, (text, labelKey) => displayText(text, translations.get(labelKey), display));
    const isAnniversary = ANNIVERSARY_KINDS.some((kind) => kind === entry?.kind);
    return `<span class="mark is-key ${isAnniversary ? "mark--anniversary" : "mark--story"}">${icon(isAnniversary ? "calendar" : "landmark")}${escapeHtml(landmarkLabel(entry))}</span>`;
  }).join("")}</div>` : "";
  const pager = `<nav class="pager" aria-label="기억 이동">${btn("이전", { kind: "quiet", icon: "back", action: "timeline-adjacent", data: { id: adjacent.previous?.id ?? "" }, disabled: !adjacent.previous, hit: true })}${btn("다음", { kind: "quiet", iconEnd: "chevron", action: "timeline-adjacent", data: { id: adjacent.next?.id ?? "" }, disabled: !adjacent.next, hit: true })}</nav>`;
  const actions = `<div class="reader__acts">${iconBtn("edit", "기억 수정", { action: "edit-memory" })}${memoryActionMenu(memory, alwaysCount, canonicalAvailable)}</div>`;
  const canonicalBanner = canonicalAvailable && memory.active !== false && memoryHasCanonicalScriptIssue(memory, sourceLanguage, { names })
    ? notice(`${CANONICAL_LANGUAGE_UI_NAMES[sourceLanguage]} 정본인데 다른 언어로 저장된 문장이 있어요.`, { tone: 'cut', action: btn(`${CANONICAL_LANGUAGE_UI_NAMES[sourceLanguage]}로 바꾸기`, { kind: 'primary', action: 'translate-canonical', data: { id: key } }) }) : '';
  const content = `<div data-preserve-scroll="timeline-detail">${record}${lines ? labelledBlock("주요 대사", displayedDialogues.length, lines) : ""}${hiddenDialogueFold}${detailsFold}${hiddenFold}${structure}${evidenceFold}${info}</div>`;
  const compressed = memory.episode?.resolution === "compression";
  const compressedActions = compressed ? `<div class="org-card-head org-card-head--detail"><span class="org-badge org-badge--accent">${icon("layers")}${memory.capsuleChildCount ?? memory.foldedChildren?.length ?? 0}개 장면 압축</span>
    ${btn("압축 풀기",{kind:"quiet",action:"organization-compress-unpack",data:{id:key}})}</div>` : "";
  const originals = compressed ? foldedOriginals(memory.foldedChildren ?? [],translations,display,key) : "";
  const sourceRangeChip = sourceRange ? `<button type="button" class="src-range-btn" data-action="related-source" data-id="${escapeHtml(key)}" title="관련 원문 보기">원문 #${sourceRange.text}</button>` : "";
  return `<article class="reader" data-translate-reader="${escapeHtml(key)}"><div class="reader__bar">${back}${actions}</div><div class="frame__slug"><b>${memorySlugHtml(memory, numbers, translations, display)}</b>${memorySignals(memory, false)}${memory.story_time ?? memory.storyTime ? `<span class="tc">${escapeHtml(formatStoryTime(memory.story_time ?? memory.storyTime))}</span>` : ""}${sourceRangeChip}</div><h2 class="reader__title">${title}</h2>${compressedActions}${canonicalBanner}${knowing}${people}${landmarkMarks}${memory.pinned || memory.alwaysInject ? `<div class="marks">${memory.pinned ? `<span class="mark">${icon("search")}검색 우선</span>` : ""}${memory.alwaysInject ? `<span class="mark">${icon("pin")}항상 전달</span>` : ""}</div>` : ""}${memory.active === false ? notice("현재 검색과 자동 주입에서 제외된 기억이에요.") : ""}${translationState}${content}${originals}${pager}</article>`;
}

/** Labels for picking a landmark kind; 기념일 기준 and 스킨십 기록 live on the pair sheet, so existing entries are kept without cluttering the scene picker. */
const LANDMARK_ANNIVERSARY_LABELS: Record<string, string> = {
  first_met: "첫 만남", confession: "고백", romantic_relationship_established: "연인이 됨", engagement: "약혼", marriage: "결혼",
};
const LANDMARK_STORY_LABELS: Record<string, string> = {
  separation: "별거", romantic_relationship_ended: "이별", reunion: "재결합", divorce: "이혼", relationship_change: "관계 변화",
  betrayal: "배신", death: "죽음", identity_reveal: "정체 공개", status_change: "상태 변화", boundary_change: "경계 변화",
};

/**
 * Landmark chips grouped into 기념일 (synced to pair anniversaries) and 스토리 전환점.
 * Existing custom (기타), 기념일 기준, and 스킨십 이정표 entries remain intact when saving.
 */
function landmarkKindsField(id: string, existing: any[] = [], isLandmark = false): string {
  const picked = new Set(existing.map((entry: any) => String(entry?.kind ?? "")));
  const chip = (name: string, value: string, label: string, checked: boolean, anniversary = false) =>
    `<label class="kindpick__chip${anniversary ? " kindpick__chip--anniversary" : ""}"><input type="checkbox" name="${name}" value="${escapeHtml(value)}"${checked ? " checked" : ""}><span>${anniversary ? icon("calendar") : ""}${escapeHtml(label)}</span></label>`;
  const anniversaryChips = Object.entries(LANDMARK_ANNIVERSARY_LABELS).map(([kind, label]) => chip("landmarkKind", kind, label, picked.has(kind), true)).join("");
  const storyChips = Object.entries(LANDMARK_STORY_LABELS).map(([kind, label]) => chip("landmarkKind", kind, label, picked.has(kind))).join("");
  const custom = existing.map((entry: any, index: number) => entry?.kind === "other" && entry?.label ? chip("landmarkKeep", String(index), String(entry.label), true) : "").join("");
  const plain = isLandmark && !existing.some((entry: any) => entry?.kind !== "anniversary_basis" && entry?.kind !== "intimacy_milestone") ? chip("landmarkPlain", "1", "전환점", true) : "";
  const addOther = chip("landmarkKind", "other", "기타 추가", false);
  const other = `<div class="kindpick__other" data-landmark-other hidden>${field({ id: `${id}-other`, label: "기타 이름", control: `<input id="${id}-other" class="input" name="landmarkOther" maxlength="120" placeholder="예: 첫 여행">` })}</div>`;
  return `<fieldset class="kindpick" id="${id}"><legend class="label">기념일 · 전환점</legend>
    <div class="kindpick__group"><span class="kindpick__sub">${icon("calendar")}기념일 <small>관계 시트 기념일에 올라가요</small></span><div class="kindpick__chips">${anniversaryChips}</div></div>
    <div class="kindpick__group"><span class="kindpick__sub">${icon("landmark")}스토리 전환점 <small>타임라인 핵심 장면으로 표시돼요</small></span><div class="kindpick__chips">${plain}${storyChips}${custom}${addOther}</div></div>
    ${other}</fieldset>`;
}

/**
 * The landmark entries the form now asks for, built from the memory's own entries: kept kinds keep every entry and its metadata,
 * cleared kinds drop theirs, a newly picked kind is made like the text editor made it, and 기념일 기준 / 스킨십 이정표 ride along.
 */
export function landmarksFromForm(form: HTMLFormElement, existing: LandmarkKind[], participants: string[], storyTime: string): { kinds: LandmarkKind[]; landmark: boolean } {
  const checked = (name: string) => new Set(Array.from(form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)).map((input) => input.value));
  const kinds = checked("landmarkKind");
  const keep = checked("landmarkKeep");
  const kept = existing.filter((entry, index) => entry.kind === "anniversary_basis" || entry.kind === "intimacy_milestone" || (entry.kind === "other" ? keep.has(String(index)) : kinds.has(entry.kind)));
  const added = [...kinds].filter((kind) => kind !== "other" && !existing.some((entry) => entry.kind === kind))
    .flatMap((kind) => editableLandmarkKinds(kind, [], participants, storyTime));
  const label = kinds.has("other") ? String((form.elements.namedItem("landmarkOther") as HTMLInputElement | null)?.value ?? "").trim() : "";
  const next = [...kept, ...added, ...(label ? [{ kind: "other" as const, label }] : [])];
  const parsed = LandmarkKindSchema.array().max(12).safeParse(next);
  if (!parsed.success) throw new Error("랜드마크는 12개까지 고를 수 있어요.");
  return { kinds: parsed.data, landmark: checked("landmarkPlain").size > 0 || parsed.data.some((entry) => entry.kind !== "anniversary_basis") };
}

function manualMemoryEditor(): string {
  const back = `<button type="button" class="back hit" data-action="cancel-manual-memory">${icon("back")}<span>목록</span></button>`;
  return `<article class="reader is-editing"><div class="reader__bar">${back}</div><h2 class="reader__title">타임라인 기억 추가</h2><form id="manual-memory-form" class="form">
    ${field({ id: "manual-title", label: "제목 (선택)", control: '<input id="manual-title" class="input" name="title" maxlength="500" placeholder="비워두면 기억 내용에서 만들어요">' })}
    ${field({ id: "manual-content", label: "기억 내용", control: '<textarea id="manual-content" class="textarea" name="content" rows="8" maxlength="20000" required></textarea>' })}
    <div class="form__row">${field({ id: "manual-storyTime", label: "작중 시간", control: '<input id="manual-storyTime" class="input" name="storyTime" maxlength="240" placeholder="YYYY-MM-DD HH:mm 권장">' })}${field({ id: "manual-locations", label: "장소", control: '<input id="manual-locations" class="input" name="locations" placeholder="쉼표로 구분">' })}</div>
    ${field({ id: "manual-participants", label: "등장 인물", control: '<input id="manual-participants" class="input" name="participants" placeholder="쉼표로 구분">' })}
    ${landmarkKindsField("manual-landmarkKinds")}
    <div class="form__bar">${btn("취소", { kind: "quiet", action: "cancel-manual-memory" })}${btn("저장", { kind: "primary", icon: "save", action: "submit-form", data: { formId: "manual-memory-form" } })}</div>
  </form></article>`;
}

/** The persona's name and aliases, normalised, for matching dialogue speakers. Empty when no persona is resolved. */
function personaNameSet(data: DashboardData): Set<string> {
  const normalize = (value: unknown) => String(value ?? "").normalize("NFKC").trim().toLocaleLowerCase();
  const persona = normalize(data.personaEntity);
  if (!persona) return new Set();
  const entity = (data.entities ?? []).find((item: any) => [item?.name, item?.displayName].some((value) => normalize(value) === persona));
  return new Set([persona, ...((entity?.aliases ?? []) as unknown[]).map(normalize)].filter(Boolean));
}

function timelineRetryGroups(memories:any[],view:TimelineViewState):Map<string,any[]> {
  const {matching,topLevel}=timelineMemoryView(memories,view);
  const parentDays=new Map(topLevel.map(memory=>[memory.id,memoryDay(memory).key]));
  const groups=new Map<string,any[]>();
  for (const memory of matching.filter(memory=>memory.userOnlyRetry===true)) {
    const day=parentDays.get(memory.capsule_parent_id) ?? memoryDay(memory).key;
    groups.set(day,[...(groups.get(day) ?? []),memory]);
  }
  return groups;
}

/** Reconcile only translation markup. Input values, disclosure state and scrolling belong to the live reader. */
export function patchTranslationChildren(parent: Element, next: ParentNode): void {
  const sameSlot = (left: Node, right: Node) => left.nodeName === right.nodeName && (!(left instanceof Element)
    || right instanceof Element && left.getAttribute("class") === right.getAttribute("class") && left.getAttribute("data-preserve-open") === right.getAttribute("data-preserve-open"));
  let current = parent.firstChild;
  for (const desired of Array.from(next.childNodes)) {
    if (!current || !sameSlot(current, desired)) {
      // Notices, original marks and multiline paragraphs can appear or disappear between stable siblings.
      let later = current?.nextSibling;
      while (later && !sameSlot(later, desired)) later = later.nextSibling;
      if (!later) { parent.insertBefore(desired.cloneNode(true), current); continue; }
      while (current && current !== later) { const removed = current; current = current.nextSibling; removed.remove(); }
    }
    if (current instanceof Element && desired instanceof Element) {
      if (desired.hasAttribute("lang") && current.getAttribute("lang") !== desired.getAttribute("lang")) current.setAttribute("lang", desired.getAttribute("lang")!);
      if (!current.matches("form, [data-menu], svg") && !current.isEqualNode(desired)) patchTranslationChildren(current, desired);
    } else if (current && current.nodeValue !== desired.nodeValue) current.nodeValue = desired.nodeValue;
    current = current?.nextSibling ?? null;
  }
  while (current) { const removed = current; current = current.nextSibling; removed.remove(); }
}

function timelineReader(data: DashboardData, selectedBase: any, topLevel: any[], translations: TranslationView, view: TimelineViewState,
  translationEnabled: boolean, sourceLanguage: MemoryLanguage, numbers: Map<string, number>, names: string[], translationError?: string): string {
  if(data.timelinePage && !data.timelinePage.reader)return "";
  const messages = new Map(data.messages.map((message) => [message.message_id, message]));
  const selectedDetailIds = new Set((selectedBase?.details ?? []).map((detail: any) => detail.id));
  const selected = selectedBase ? { ...selectedBase,
    foldedChildren:selectedBase.foldedChildren ?? data.memories.filter(m => m.capsule_parent_id===selectedBase.id && m.active!==false).map(m => ({...m,storyTime:m.story_time})),
    relationshipEvents: data.relationshipEvents.filter((event) => event.sourceMemoryId === selectedBase.id || selectedDetailIds.has(event.sourceDetailId)),
    intimacyMilestones: data.physicalIntimacy.filter((item) => item.sourceMemoryId === selectedBase.id),
  } : undefined;
  const storyOrdered = orderStoryMemories(topLevel, data.memories.filter(isScene));
  const selectedIndex = storyOrdered.findIndex((memory) => memory.id === selectedBase?.id);
  const adjacent = data.timelinePage?.reader ? {previous:data.timelinePage.reader.previous ? {id:data.timelinePage.reader.previous} : undefined,next:data.timelinePage.reader.next ? {id:data.timelinePage.reader.next} : undefined} : { previous: selectedIndex > 0 ? storyOrdered[selectedIndex - 1] : undefined, next: selectedIndex >= 0 ? storyOrdered[selectedIndex + 1] : undefined };
  const filteredListEmpty = data.memories.length > 0 && topLevel.length === 0 && !data.timelinePage?.reader;
  return view.creating
    ? manualMemoryEditor()
    : filteredListEmpty
      ? empty("선택된 기억이 없어요", "목록에서 기억을 고르거나 필터를 바꿔 봐 주세요.")
    : selected
      ? memoryDetail(selected, messages, translations, view, translationEnabled, sourceLanguage, adjacent, numbers, translationError, personaNameSet(data), data.health?.capabilities?.memoryLineEditing === true, (data.alwaysInject as any)?.totalCount ?? data.alwaysInject?.items.length ?? data.memories.filter(item => item.alwaysInject).length, data.health?.capabilities?.canonicalTranslation === true, names, data.health?.capabilities?.dialogueHiding === true)
      : empty("아직 기억이 없어요", "대화가 쌓이면 장면이 여기에 정리돼요.");
}

export function timeline(data: DashboardData, selectedId: string, translations: TranslationView, view: TimelineViewState, translationEnabled: boolean, sourceLanguage: MemoryLanguage, translationError?: string): string {
  if(data.health?.capabilities?.dashboardViews && data.screenParameters && JSON.parse(data.screenParameters)[0]!=='timeline')return loading();
  const names: string[] = (data.entities ?? []).flatMap(entity => [entity.name, entity.displayName, ...(entity.aliases ?? [])])
    .filter((name): name is string => typeof name === 'string' && !!name);
  const numbers = dashboardSceneNumbers(data.memories);
  const local=timelineMemoryView(data.memories,view);
  const matching=data.timelinePage ? data.memories : local.matching;
  const topLevel=data.timelinePage ? data.timelinePage.ids.flatMap(id=>data.memories.find(memory=>memory.id===id) ?? []) : local.topLevel;
  const selected = [...matching, ...topLevel].find(memory => memory.id === (selectedId || data.timelinePage?.reader?.id)) ?? topLevel[0];
  let lastDay = "";
  const birthdayList = birthdayPeople(data);
  const retryGroups=timelineRetryGroups(data.memories,view);
  const selection=view.retryDeletion;
  const rows = topLevel.map((memory) => {
    const day = memoryDay(memory);
    const date = parseStoryTime(memory.story_time_normalized ?? memory.story_time ?? memory.storyTime);
    const holiday = holidayForStoryDate(date);
    const birthdays = birthdaysForStoryDate(date, birthdayList);
    const label = `<b>${escapeHtml(day.label)}</b>${holidayMark(holiday)}${birthdayMark(birthdays)}`;
    const header = day.key === lastDay || memory.matchesSearch===false ? "" : `<div class="day" data-day-header="${escapeHtml(day.key)}">${retryGroups.has(day.key) ? `<span class="day__retry-label">${label}</span>` : label}${retryGroups.has(day.key) ? `${selection ? "" : `<button type="button" class="day__retry-act" data-action="retry-memory-select" data-day="${escapeHtml(day.key)}">삭제</button>`}<span class="day__retry-note" data-user-only-retry-note>예전 버전 오류로 유저 메시지만 따로 정리된 기억이 섞여 있어요. 다른 기억과 겹치면 지워도 돼요.</span>` : ""}</div>`;
    if(memory.matchesSearch!==false)lastDay = day.key;
    const children = matching.filter((candidate) => candidate.capsule_parent_id === memory.id && candidate.timelineListRow!==false);
    const childCount = memory.capsuleChildCount ?? children.length;
    const capsule = childCount && memory.episode?.resolution === "group" ? `<details class="capsule-children fold" data-capsule-id="${escapeHtml(memory.id)}" data-preserve-open="capsule:${escapeHtml(memory.id)}"${children.some((child) => child.id === selected?.id) ? " open" : ""}><summary><span>원래 기억</span><span class="n">${childCount}</span></summary><div class="fold__body">${children.map((child) => memoryRow(child, selected?.id ?? "", translations, translationEnabled, numbers,selection,sourceLanguage,view.canonicalSelection,names,view.mergingScenes === true)).join("")}</div></details>` : "";
    const body=memoryRow(memory, selected?.id ?? "", translations, translationEnabled, numbers,selection,sourceLanguage,view.canonicalSelection,names,view.mergingScenes === true);
    return `${header}${memory.matchesSearch===false ? body.replace('class="row','hidden class="row') : body}${capsule}`;
  }).join("");
  const filterItems = [
    { label: "북마크", icon: "bookmark", pressed: view.bookmarkedOnly, action: "timeline-filter", data: { filter: "bookmark" } },
    { label: "랜드마크", icon: "landmark", pressed: view.landmarkOnly, action: "timeline-filter", data: { filter: "landmark" } },
    { label: "검색 우선", icon: "search", pressed: view.pinnedOnly, action: "timeline-filter", data: { filter: "pinned" } },
    { label: "항상 전달", icon: "pin", pressed: view.alwaysInjectOnly, action: "timeline-filter", data: { filter: "always-inject" } },
    { label: "비활성 포함", icon: "inactive", pressed: view.includeInactive, action: "timeline-filter", data: { filter: "inactive" } },
  ];
  const filterBar = filters(filterItems.map(({ icon: _icon, ...item }) => item), "기억 필터");
  // The phone skin keeps the header to search, add and one menu; the filters live in that menu (a check marks the active ones).
  const menuFilters = [...filterItems.map((item) => ({ label: item.label, icon: item.pressed ? "check" : item.icon, action: item.action, data: item.data })), "sep" as const];
  const canSelectTimeline = Boolean(data.health?.capabilities?.canonicalTranslation || data.health?.capabilities?.sceneMerge);
  const tools = `<div class="tl-tools"><label class="search">${icon("search")}<span class="sr-only">기억 검색</span><input id="memory-search" class="input" type="search" value="${escapeHtml(view.query)}" placeholder="기억 검색"></label>${canSelectTimeline ? btn(view.canonicalSelection ? "선택 취소" : "선택", { kind: "quiet", action: "canonical-memory-select", disabled: view.mergingScenes === true }) : ""}${iconBtn("add", "기억 추가", { action: "new-manual-memory" })}${menu({ label: "타임라인 더보기", items: [
    ...menuFilters,
    { label: view.sortOrder !== "ascending" ? "오래된 순으로 보기" : "최근 순으로 보기", icon: view.sortOrder !== "ascending" ? "up" : "down", action: "timeline-order" },
    { label: "기억 정리·압축", icon: "sliders", action: "organization-open" },
  ] })}</div>`;
  const selectedCount=selection ? [...selection.selected].filter(id=>data.memories.some(memory=>memory.id===id && memory.userOnlyRetry===true)).length : 0;
  const selectionBar=view.canonicalSelection ? canonicalSelectionBar(view.canonicalSelection, {
    mergeEnabled: data.health?.capabilities?.sceneMerge === true,
    mergeValidation: data.health?.capabilities?.sceneMerge === true ? validateContiguousSceneMerge(mergeableSceneCandidates(data.memories), view.canonicalSelection) : undefined,
    mergeBusy: view.mergingScenes === true,
    translateEnabled: data.health?.capabilities?.canonicalTranslation === true,
  }) : selection ? `<div class="org-sel retry-sel" data-retry-selection-bar><div class="org-sel__sum"><b>${selectedCount}개 선택</b><span>남길 기억은 체크를 풀어 주세요</span></div><div class="org-sel__acts">${btn("취소",{kind:"quiet",action:"retry-memory-cancel",disabled:selection.busy})}${btn(`기억 ${selectedCount}개 삭제`,{kind:"danger",action:"retry-memory-delete",disabled:selection.busy || !selectedCount})}</div>${selection.failures.length?`<ul class="retry-sel__errors" role="alert">${selection.failures.map(item=>`<li>${escapeHtml(item.title)}: ${escapeHtml(item.error)}</li>`).join("")}</ul>`:""}</div>` : "";
  const list = `<div class="listcol${selection || view.canonicalSelection?" has-retry-selection":""}">${tools}${filterBar}${(data.upgrade && renderUpgradeLine(data.upgrade)) ?? `<p class="sub" data-timeline-count>기억 ${data.timelinePage?.total ?? topLevel.length}개 · ${view.sortOrder !== "ascending" ? "최근 순" : "오래된 순"}</p>`}<div class="list tl-rows" id="memory-rows" data-preserve-scroll="timeline-list">${rows || empty("조건에 맞는 기억이 없어요", "검색어나 필터를 바꿔 봐 주세요.")}${data.timelinePage?.next ? '<div data-timeline-sentinel aria-hidden="true"></div>' : ""}<div data-timeline-search-empty hidden>${empty("검색 결과가 없어요", "다른 단어로 찾아봐 주세요.")}</div></div>${selectionBar}</div>`;
  const reader = timelineReader(data, selected, topLevel, translations, view, translationEnabled, sourceLanguage, numbers, names, translationError);
  return `<div class="timeline${view.mobileDetail ? " is-detail" : ""}"><div class="split">${list}<div class="readercol" data-preserve-scroll="reader:timeline:${escapeHtml(view.creating ? "new" : selected?.id ?? "")}"><div data-timeline-reader-empty style="display:none">${empty("선택된 기억이 없어요", "목록에서 기억을 고르거나 필터를 바꿔 봐 주세요.")}</div>${reader}</div></div></div>`;
}

function mergeableSceneCandidates(memories: readonly any[]) {
  const capsuleParents = new Set(memories.map((memory) => memory?.capsule_parent_id).filter(Boolean));
  return memories.map((memory) => (capsuleParents.has(memory?.id) ? { ...memory, hasCapsuleChildren: true } : memory));
}

const storyTranslationKey = (groupKey: string, field: string, index?: number): string => `story:${groupKey}:${field}${index == null ? "" : `:${index}`}`;


/** Live size of the owner's overview against this chat's Story limit. Over the limit the server drops
 * whole middle paragraphs, so the warning says what is lost rather than blocking the save. */
function storyOverviewCount(text: string, limit: number): { text: string; over: boolean } {
  const tokens = estimateTokens(text);
  if (!limit) return { text: `약 ${tokens.toLocaleString()}토큰`, over: false };
  return tokens > limit
    ? { text: `약 ${tokens.toLocaleString()}토큰 · 이 채팅의 줄거리 한도(약 ${limit.toLocaleString()}토큰)를 넘어 중간 문단부터 빠지고 전달돼요.`, over: true }
    : { text: `약 ${tokens.toLocaleString()} / ${limit.toLocaleString()}토큰`, over: false };
}

const STRIP_FRAMES = 3;

export function storySpinePage(
  data: DashboardData,
  translations: TranslationView = new Map(),
  view: StoryViewState = { selectedGroupId: "", query: "", indexOpen: false, expandedMemoryId: "" },
  translationEnabled = false,
  sourceLanguage: MemoryLanguage = "en",
  overviewBackup?: StoryOverviewBackup,
  loaded = true,
): string {
  if (!loaded) {
    const failed = data.failedDatasets?.some((dataset) => dashboardDatasetsForTab("story").includes(dataset));
    return `<div class="story">${failed ? notice("데이터를 불러오지 못했어요.", { tone: "cut", action: btn("다시 시도", { kind: "quiet", action: "refresh", hit: true }) }) : loading()}</div>`;
  }
  const spine = data.storySpine ?? { overview: null, currentProgress: [], arcs: [] };
  const groups = storyGroups(spine);
  const parts: any[] = [...(spine.arcs ?? [])].sort(storyStartOrder);
  const pendingRange = data.storySpine?.pendingSourceRange;
  const pendingNotice = Number(pendingRange?.batchCount ?? 0) > 0
    ? notice(`아직 줄거리로 묶이지 않은 대화 · ${Number(pendingRange.batchCount)}묶음`) : "";
  const overview = spine.overview;
  const pageMenu = menu({ label: "줄거리 더보기", items: [
    ...(overview ? [{ label: "지금까지의 이야기 수정", icon: "edit", action: "edit-story-overview" }] : []),
    ...(overviewBackup && overviewBackup.summary !== String(overview?.summary ?? "") ? [{ label: "이전 요약 불러오기", icon: "refresh", action: "load-story-overview-backup" }] : []),
    { label: "줄거리 다시 만들기", icon: "refresh", action: "rebuild-story-spine" },
  ] });
  if (!overview && groups.length === 0 && parts.length === 0) return `<div class="story"><div class="story__bar">${pageMenu}</div>${empty("아직 정리된 줄거리가 없어요", `이야기가 쌓이면 ${lex().actNoun}과 장면이 이곳에 이어져요.`)}${pendingNotice}</div>`;
  const display: TranslationDisplay = translationEnabled ? "ko" : "en";
  const copy = (key: string, field: string, text: string, index?: number) => displayText(text, translations.get(storyTranslationKey(key, field, index)), display);
  const title = (group: any, key: string) => displayText(String(group?.title ?? "이야기 구간"), translations.get(storyTranslationKey(key, "title")), display);
  const overviewKey = storyGroupKey(overview, "overview");
  const numbers = dashboardSceneNumbers(data.memories);
  const cast = Array.isArray(data.relationships) && Array.isArray(data.entities) ? buildCast(data, data.personaEntity) : { persona: null, leads: [] };
  const castNames = [cast.persona?.name, ...cast.leads.map((lead) => lead.name)].filter((name): name is string => Boolean(name));
  const presents = castNames.length
    ? `<div class="presents">${castNames.slice(0, 3).map((name) => nameHtml(name)).join('<span class="amp" aria-label="그리고">&amp;</span>')}${castNames.length > 3 ? `<span class="more">외 ${castNames.length - 3}명</span>` : ""}</div>` : "";
  const sceneCount = data.storySummary?.sceneCount ?? storyScenes(data.memories).length;
  const lastIndex = groups.length - 1;
  const actLabel = (index: number) => lex().act(index);
  // A stretch of story reads as scene numbers and story dates, never raw source numbers.
  const sceneSpan = (scenes:any[]) => storySceneSpan(scenes,numbers);

  const transitionList = (key: string, texts: string[]) => `<ul class="threadlist">${texts.map((text, index) => `<li>${icon("arrow-right")}<span>${copy(key, "transition", text, index)}</span></li>`).join("")}</ul>`;
  // An act's beats read as numbered stations.
  const rail = (key: string, texts: string[], offset = 0) => `<ol class="rail"${offset ? ` start="${offset + 1}"` : ""}>${texts.map((text, index) => `<li><span class="rail__no" aria-hidden="true">${offset + index + 1}</span><p>${copy(key, "beat", text, offset + index)}</p></li>`).join("")}</ol>`;
  const railCard = (key: string, texts: string[]) => {
    const preview = 5;
    if (texts.length <= preview) return `<div class="story-card story-card--rail">${rail(key, texts)}</div>`;
    return `<div class="story-card story-card--rail">${rail(key, texts.slice(0, preview), 0)}${fold("전개 더 보기", rail(key, texts.slice(preview), preview), { role: "more", count: texts.length - preview, preserveKey: `story-beats:${key}`, className: "story-beats-more" })}</div>`;
  };
  // The story-level threads and the running act's threads say the same thing; the running act shows them once.
  const openThreads: { key: string; texts: string[] } = overview?.activeTransitions?.length
    ? { key: overviewKey, texts: overview.activeTransitions }
    : { key: groups[lastIndex]?.key ?? "", texts: groups[lastIndex]?.group.activeTransitions ?? [] };

  // A scene frame opens the scene sheet; the frame itself never grows, so its row in the grid keeps its height.
  const firstLine = (memory: any) => {
    const lines: any[] = Array.isArray(memory.keyDialogues) ? memory.keyDialogues : [];
    const index = lines.findIndex((line) => String(line?.text ?? "").trim());
    return index < 0 ? undefined : { html: displayText(String(lines[index].text), translations.get(`${memory.id}:dialogue:${index}`), display), speaker: String(lines[index].speaker ?? "") };
  };
  const sceneFrame = (memory: any) => {
    const date = sceneDate(memory.story_time ?? memory.storyTime ?? null);
    return frame({
      slug: memorySlug(memory, numbers), slugHtml: memorySlugHtml(memory, numbers, translations, display),
      tag: memory.landmark ? lex().landmark : undefined, date: memory.landmark ? undefined : date ?? undefined,
      title: "", titleHtml: displayText(String(memory.title ?? ""), translations.get(`${memory.id}:title`), display),
      subtitle: firstLine(memory), mark: Boolean(memory.landmark), action: "toggle-story-memory", data: { memoryId: String(memory.id) },
    });
  };

  // Only one season and one act are on screen at a time, so the page never grows with the story.
  const { seasons, seasonIndex: selectedSeasonIndex, season, act: selectedAct } = storySelection(spine, view);
  const placeOf = storyActPlaces(spine);
  const runningSeason = seasons.length - 1;
  const fullLabel = (key: string) => { const place = placeOf.get(key); return place ? lex().partAct(place.season, place.act) : ""; };

  // The poster of an act is its strongest line of dialogue; an act with no dialogue shows its first scene's title.
  const poster = (scenes: any[]) => {
    const spoken = pickFrames(scenes, STRIP_FRAMES).find((memory) => Array.isArray(memory.keyDialogues) && memory.keyDialogues.some((line: any) => String(line?.text ?? "").trim()));
    if (spoken) {
      const index = spoken.keyDialogues.findIndex((line: any) => String(line?.text ?? "").trim());
      return { quote: true, html: displayText(String(spoken.keyDialogues[index].text), translations.get(`${spoken.id}:dialogue:${index}`), display), speaker: String(spoken.keyDialogues[index].speaker ?? "") };
    }
    const first = scenes[0];
    return { quote: false, html: first ? displayText(String(first.title ?? ""), translations.get(`${first.id}:title`), display) : "", speaker: "" };
  };

  const episode = (item: ReturnType<typeof storyGroups>[number]) => {
    const group = item.group;
    const scenes = actScenes(group, data.memories);
    const place = placeOf.get(item.key)!;
    const shot = poster(scenes);
    const now = item.number - 1 === lastIndex;
    const date = scenes.map((memory) => sceneDate(memory.story_time ?? memory.storyTime ?? null)).find(Boolean);
    const meta = [`${data.storySummary?.acts[item.key]?.count ?? scenes.length}씬`, data.storySummary?.acts[item.key]?.date ?? date ?? ""].filter(Boolean).join(" · ");
    return `<button type="button" class="ep${now ? " is-now" : ""}" data-action="select-story-group" data-group-id="${escapeHtml(item.key)}" data-season="${escapeHtml(seasons[place.season]!.key)}" data-cover="${(item.number - 1) % 6}" aria-current="${item.key === selectedAct?.key}">`
      + `<span class="ep__still"><span class="ep__top"><span class="ep__no">${lex().act(place.act)}</span>${now ? `<span class="ep__now">${lex().nowShort}</span>` : ""}</span><span class="ep__line${shot.quote ? " is-quote" : ""}">${shot.html}</span>${shot.speaker ? `<span class="ep__who">${escapeHtml(shot.speaker)}</span>` : ""}</span>`
      + `<span class="ep__title">${title(group, item.key)}</span><span class="ep__syn">${copy(item.key, "summary", String(group.summary ?? ""))}</span><span class="ep__meta">${escapeHtml(meta)}</span></button>`;
  };

  // One act on screen: its synopsis, horizontal scene rail, people & threads in glass cards, and compact beats.
  const actView = (item: ReturnType<typeof storyGroups>[number]) => {
    const group = item.group;
    const scenes = actScenes(group, data.memories);
    const current = item.number - 1 === lastIndex;
    const meta = [fullLabel(item.key), sceneSpan(scenes), current ? lex().nowShowing : "", group.pinned ? "검색 우선" : "", group.hidden ? "숨김" : ""].filter(Boolean).join(" · ");
    const actMenu = group.level !== "arc" ? "" : menu({ label: `${fullLabel(item.key)} 더보기`, items: [
      { label: group.hidden ? "숨김 해제" : `이 ${lex().actNoun} 숨기기`, icon: "inactive", action: "toggle-story-hidden", data: { groupId: String(group.groupId ?? ""), value: String(!group.hidden) } },
    ] });
    const section = (label: string, count: number, body: string, opts: { end?: string; className?: string } = {}) => {
      if (!body) return "";
      const heading = `<h3 class="sec">${label}${count ? ` <span class="n">${count}</span>` : ""}</h3>`;
      const head = opts.end ? `<div class="actsec__head">${heading}${opts.end}</div>` : heading;
      return `<section class="actsec${opts.className ? ` ${opts.className}` : ""}">${head}${body}</section>`;
    };
    const reelNav = scenes.length > 2
      ? `<div class="reel__nav" aria-label="장면 이동"><button type="button" class="reel__btn" data-action="scroll-story-reel" data-dir="-1" aria-label="이전 장면으로 이동">${icon("back")}</button><button type="button" class="reel__btn" data-action="scroll-story-reel" data-dir="1" aria-label="다음 장면으로 이동">${icon("chevron")}</button></div>`
      : "";
    const reel = scenes.length ? `<div class="reel" data-drag-scroll data-preserve-scroll="reel:${escapeHtml(item.key)}">${scenes.map(sceneFrame).join("")}</div>` : "";
    const people = (group.flows ?? []).map((flow: any, flowIndex: number) => {
      const key = storyGroupKey(flow, `${item.key}:flow-${flowIndex}`);
      const personName = String(flow.holder || flow.title || "관점");
      return `<article class="flowcard"><h4><button type="button" class="flowcard__open" data-action="open-story-sheet" data-sheet="${escapeHtml(`flow|${item.key}|${flowIndex}`)}">${avatar(personName, "sm")}${nameHtml(personName)}${icon("chevron")}</button></h4><p class="flowcard__text">${copy(key, "summary", String(flow.summary ?? ""))}</p>${flow.activeTransitions?.length ? transitionList(key, flow.activeTransitions) : ""}</article>`;
    }).join("");
    const handed = current ? openThreads : { key: item.key, texts: group.activeTransitions ?? [] };
    return `<article class="actview${current ? " is-now" : ""}" data-act="${escapeHtml(item.key)}" data-cover="${(item.number - 1) % 6}">`
      + `<div class="actview__lead"><header class="actview__head"><h2><span class="act__no">${lex().act(placeOf.get(item.key)?.act ?? 0)}</span>${title(group, item.key)}</h2>${actMenu}</header>`
      + `<span class="tc">${escapeHtml(meta)}</span><p class="actview__syn">${copy(item.key, "summary", String(group.summary ?? ""))}</p></div>`
      + section("장면", scenes.length, reel, { end: reelNav, className: "actsec--reel" })
      + section("인물", group.flows?.length ?? 0, people ? `<div class="flowcards">${people}</div>` : "")
      + section(current ? "이어지는 것" : `다음 ${lex().actNoun}으로 넘어간 것`, handed.texts.length, handed.texts.length ? `<div class="story-card story-card--threads">${transitionList(handed.key, handed.texts)}</div>` : "")
      + section("전개", group.beats?.length ?? 0, group.beats?.length ? railCard(item.key, group.beats) : "")
      + `</article>`;
  };

  const seasonTabs = seasons.length > 1 ? `<div class="seasons" role="group" aria-label="부 선택">${seasons.map((item, index) => `<button type="button" class="season-tab" data-action="select-story-season" data-season="${escapeHtml(item.key)}" data-group-id="${escapeHtml(item.acts.at(-1)?.key ?? "")}" aria-current="${index === selectedSeasonIndex}"><span class="season-tab__no">${lex().part(index)}</span>${index === runningSeason && !item.part ? `<span class="season-tab__now">${lex().nowShort}</span>` : ""}</button>`).join("")}</div>` : "";
  // A season introduces its acts with a synopsis; its own beats, people and threads wait behind one link, in the sheet.
  const seasonHead = (() => {
    if (!season) return "";
    const part = season.part;
    const scenes = season.acts.flatMap((item) => actScenes(item.group, data.memories));
    const span = data.storySummary?.seasons[season.key] ?? sceneSpan(scenes).split(" · ")[0] ?? "";
    const meta = [lex().part(selectedSeasonIndex), `${season.acts.length}${lex().actNoun}`, span, part ? "" : lex().nowShowing, part?.pinned ? "검색 우선" : "", part?.hidden ? "숨김" : ""].filter(Boolean).join(" · ");
    if (!part) return `<header class="season__head"><h2 class="season__title">${lex().part(selectedSeasonIndex)}</h2><span class="tc">${escapeHtml(meta)}</span></header>`;
    const actions = menu({ label: `${lex().part(selectedSeasonIndex)} 더보기`, items: [
      { label: part.pinned ? "검색 고정 해제" : "검색 우선 고정", icon: "search", action: "toggle-story-pin", data: { groupId: String(part.groupId ?? ""), value: String(!part.pinned) } },
      { label: part.hidden ? "숨김 해제" : "이 부 숨기기", icon: "inactive", action: "toggle-story-hidden", data: { groupId: String(part.groupId ?? ""), value: String(!part.hidden) } },
    ] });
    return `<header class="season__head"><div class="season__titlebar"><h2 class="season__title">${title(part, season.key)}</h2>${actions}</div><span class="tc">${escapeHtml(meta)}</span><p class="syn">${copy(season.key, "summary", String(part.summary ?? ""))}</p>${part.beats?.length || part.flows?.length || part.activeTransitions?.length ? `<button type="button" class="season__more" data-action="open-story-sheet" data-sheet="${escapeHtml(`part|${season.key}`)}">이 부의 흐름${icon("chevron")}</button>` : ""}</header>`;
  })();
  const episodes = season ? `<div class="episodes" data-drag-scroll data-preserve-scroll="episodes:${escapeHtml(season.key)}">${season.acts.map(episode).join("")}</div>` : "";

  const actIndex = `<details class="menu actmenu" data-menu><summary class="btn btn--quiet hit">전체 ${lex().actNoun} ${groups.length}${icon("down")}</summary><div class="menu__pop menu__list" role="menu" aria-label="전체 ${lex().actNoun}"><div class="menu__title">전체 ${lex().actNoun} ${groups.length}</div><label class="search actmenu__search">${icon("search")}<input class="input" type="search" data-action="story-search" value="${escapeHtml(view.query)}" placeholder="${lex().actNoun} 제목과 요약 검색" aria-label="${lex().actNoun} 검색"></label>${groups.map((item) => `<button type="button" class="menu__item" role="menuitem" data-action="select-story-group" data-story-row data-group-id="${escapeHtml(item.key)}" data-season="${escapeHtml(seasons[placeOf.get(item.key)?.season ?? 0]?.key ?? "")}" aria-current="${item.key === selectedAct?.key}"><span class="no">${fullLabel(item.key)}</span><span class="t">${title(item.group, item.key)}</span><span class="k">${data.storySummary?.acts[item.key]?.count ?? actScenes(item.group, data.memories).length}씬${item.number - 1 === lastIndex ? ` · ${lex().nowShort}` : ""}</span><span class="sr-only">${copy(item.key, "summary", String(item.group.summary ?? ""))}</span></button>`).join("")}<p class="sub" data-story-search-empty hidden>검색 결과가 없어요.</p></div></details>`;
  const reelnav = `<div class="reelnav">${actIndex}${pageMenu}</div>`;
  const storyLimit = Number(spine?.storyLimitTokens) || 0;
  const draftCount = storyOverviewCount(view.overviewDraft ?? String(overview?.summary ?? ""), storyLimit);
  const overviewCount = `<p class="hint story__count${draftCount.over ? " is-over" : ""}" data-story-overview-count data-limit="${storyLimit}" aria-live="polite">${escapeHtml(draftCount.text)}</p>`;
  const overviewEditor = overview ? `<form id="story-overview-form" class="form story__edit" data-group-id="${escapeHtml(overview.groupId ?? "")}">${field({ id: "story-overview-summary", label: "지금까지의 이야기", control: `<textarea id="story-overview-summary" class="textarea" name="summary" rows="12" maxlength="120000" required>${escapeHtml(view.overviewDraft ?? String(overview.summary ?? ""))}</textarea>${overviewCount}`, hint: `대화 ${Number(overview.startOrdinal ?? 0) + 1}–${Number(overview.endOrdinal ?? 0) + 1} 범위는 그대로 유지돼요.` })}<div class="form__bar">${btn("취소", { kind: "quiet", action: "cancel-story-overview" })}${btn("저장", { kind: "primary", icon: "save", action: "submit-form" })}</div></form>` : "";
  const loglineRaw = String(overview?.summary ?? "").trim();
  const loglineText = overview ? copy(overviewKey, "summary", String(overview.summary ?? "")) : "전체 요약을 준비하고 있어요.";
  const loglineCollapsible = Boolean(overview && (loglineRaw.length > 220 || loglineRaw.includes("\n")));
  const logline = view.editingOverview
    ? overviewEditor
    : loglineCollapsible
      ? `<div class="logline logline--collapsible${view.overviewExpanded ? " is-expanded" : ""}"><p class="logline__text">${loglineText}</p><button type="button" class="logline__toggle" data-action="toggle-story-overview" aria-expanded="${Boolean(view.overviewExpanded)}"><span>${view.overviewExpanded ? "접기" : "전체 보기"}</span>${icon("down")}</button></div>`
      : `<div class="logline">${overview ? `<p>${loglineText}</p>` : loglineText}</div>`;
  const runtime = [`${sceneCount}씬`, seasons.some((item) => item.part) ? `${seasons.filter((item) => item.part).length}부` : "", `${groups.length}${lex().actNoun}`].filter(Boolean).map((text) => `<span>${text}</span>`).join("");
  const titlecard = `<section class="titlecard">${presents}<h1>${overview?.title ? title(overview, overviewKey) : "지금까지의 이야기"}</h1><div class="runtime">${runtime}</div>${logline}</section>`;
  // Everything deeper than the page opens in one sheet: a scene, a part's flow, or a character's flow in an act.
  const sheetShell = (id: string, slugHtml: string, body: string, foot = "") => `<dialog class="scene-sheet" data-scene="${escapeHtml(id)}" aria-labelledby="scene-sheet-title"><div class="scene-sheet__grip" aria-hidden="true"></div>`
    + `<header class="scene-sheet__bar"><span class="scene-sheet__slug">${slugHtml}</span>${iconBtn("close", "닫기", { action: "close-scene-sheet" })}</header>`
    + `<div class="scene-sheet__body">${body}</div>${foot ? `<footer class="scene-sheet__foot">${foot}</footer>` : ""}</dialog>`;
  const sheetSection = (label: string, count: number, body: string) => body ? `<section class="sheet-sec"><h3 class="sec">${label}${count ? ` <span class="n">${count}</span>` : ""}</h3>${body}</section>` : "";
  const holderName = (flow: any) => String(flow?.holder || flow?.title || "관점");
  const sceneSheet = (() => {
    const memory = view.expandedMemoryId ? data.memories.find((item) => String(item.id) === view.expandedMemoryId) : undefined;
    if (!memory) return "";
    const owner = groups.find((item) => actScenes(item.group, data.memories).some((scene: any) => String(scene.id) === String(memory.id)));
    const scenes: any[] = owner ? actScenes(owner.group, data.memories) : [memory];
    const index = scenes.findIndex((scene) => String(scene.id) === String(memory.id));
    const step = (scene: any, label: string, name: string, end = false) => scene
      ? btn(label, { kind: "quiet", ...(end ? { iconEnd: name } : { icon: name }), action: "toggle-story-memory", data: { memoryId: String(scene.id) } })
      : "<span></span>";
    const line = firstLine(memory);
    const date = sceneDate(memory.story_time ?? memory.storyTime ?? null);
    const slug = [memorySlugHtml(memory, numbers, translations, display), ...[memory.landmark ? lex().landmark : "", date ?? "", owner ? fullLabel(owner.key) : ""].filter(Boolean).map(escapeHtml)].filter(Boolean).join(" · ");
    return sheetShell(`scene|${memory.id}`, slug,
      `<h2 class="scene-sheet__title" id="scene-sheet-title">${displayText(String(memory.title ?? ""), translations.get(`${memory.id}:title`), display)}</h2>`
      + (line ? `<blockquote class="scene-sheet__line"><p>${line.html}</p>${line.speaker ? `<cite>${escapeHtml(line.speaker)}</cite>` : ""}</blockquote>` : "")
      + `<div class="scene-sheet__record">${displayText(String(memory.content ?? ""), translations.get(`${memory.id}:content`), display)}</div>`,
      `${step(scenes[index - 1], "이전 장면", "back")}${btn("타임라인에서 열기", { kind: "quiet", iconEnd: "arrow-right", action: "open-timeline-memory", data: { memoryId: String(memory.id) } })}${step(scenes[index + 1], "다음 장면", "chevron", true)}`);
  })();
  const detailSheet = (() => {
    const [kind, first = "", second = ""] = (view.detailSheet ?? "").split("|");
    if (kind === "part") {
      const target = seasons.find((item) => item.key === first && item.part);
      if (!target) return "";
      const part = target.part;
      const people = (part.flows ?? []).map((flow: any, flowIndex: number) => {
        const key = storyGroupKey(flow, `${target.key}:flow-${flowIndex}`);
        return `<article class="sheet-person"><h4>${nameHtml(holderName(flow))}</h4><p class="flowcard__text">${copy(key, "summary", String(flow.summary ?? ""))}</p>${flow.beats?.length ? rail(key, flow.beats) : ""}${flow.activeTransitions?.length ? transitionList(key, flow.activeTransitions) : ""}</article>`;
      }).join("");
      return sheetShell(`part|${target.key}`, escapeHtml([lex().part(seasons.indexOf(target)), `${target.acts.length}${lex().actNoun}`].join(" · ")),
        `<h2 class="scene-sheet__title" id="scene-sheet-title">${title(part, target.key)}</h2>`
        + sheetSection("인물", part.flows?.length ?? 0, people ? `<div class="sheet-people">${people}</div>` : "")
        + sheetSection("전개", part.beats?.length ?? 0, part.beats?.length ? rail(target.key, part.beats) : "")
        + sheetSection("이어지는 흐름", part.activeTransitions?.length ?? 0, part.activeTransitions?.length ? transitionList(target.key, part.activeTransitions) : ""));
    }
    if (kind === "flow") {
      const owner = groups.find((item) => item.key === first);
      const flows: any[] = owner?.group.flows ?? [];
      const index = Number(second);
      const flow = flows[index];
      if (!owner || !flow) return "";
      const key = storyGroupKey(flow, `${owner.key}:flow-${index}`);
      const step = (at: number, end: boolean) => flows[at]
        ? btn(holderName(flows[at]), { kind: "quiet", ...(end ? { iconEnd: "chevron" } : { icon: "back" }), action: "open-story-sheet", data: { sheet: `flow|${owner.key}|${at}` } })
        : "<span></span>";
      return sheetShell(`flow|${owner.key}|${index}`, escapeHtml(`${fullLabel(owner.key)} · 인물`),
        `<h2 class="scene-sheet__title" id="scene-sheet-title">${nameHtml(holderName(flow))}</h2><p class="scene-sheet__lede">${copy(key, "summary", String(flow.summary ?? ""))}</p>`
        + sheetSection("전개", flow.beats?.length ?? 0, flow.beats?.length ? rail(key, flow.beats) : "")
        + sheetSection("이어지는 것", flow.activeTransitions?.length ?? 0, flow.activeTransitions?.length ? transitionList(key, flow.activeTransitions) : ""),
        `${step(index - 1, false)}<span></span>${step(index + 1, true)}`);
    }
    return "";
  })();
  const body = `${seasonTabs}<section class="season" data-story-part="${escapeHtml(season?.key ?? "")}">${seasonHead}${episodes}</section>${selectedAct ? actView(selectedAct) : ""}${sceneSheet || detailSheet}`;
  const topControls = groups.length ? reelnav : `<div class="story__bar">${pageMenu}</div>`;
  return `<div class="story series" data-cover="${selectedAct ? (selectedAct.number - 1) % 6 : 0}"><div class="story__top">${pendingNotice}${topControls}</div><div class="screening">${titlecard}${body}</div></div>`;
}

const relationshipLevels: Record<string, string[]> = {
  affection: ["unknown", "aversion", "none", "faint", "growing", "established", "strong", "deep", "conflicted"],
  trust: ["unknown", "distrust", "none", "fragile", "developing", "established", "strong", "deep", "conflicted"],
  intimacy: ["unknown", "avoidant", "none", "tentative", "developing", "established", "strong", "deep", "conflicted"],
  fear: ["unknown", "none", "low", "moderate", "high", "extreme"],
  jealousy: ["unknown", "none", "low", "moderate", "high", "extreme"],
  hostility: ["unknown", "none", "low", "moderate", "high", "extreme"],
};
const relationshipTrends = ["rising", "stable", "falling", "volatile", "unclear"];

type RelationshipEditorPatch = {
  from: string;
  to: string;
  summary?: string | null;
  activeTensions?: string[];
  axis?: string;
  level?: string;
  trend?: string;
};

export function relationshipEditorPatches(values: Record<string, unknown>, current?: {
  summary?: string | null;
  activeTensions?: string[];
  axes?: Record<string, { level: string; trend: string }>;
}): RelationshipEditorPatch[] {
  const from = String(values.from ?? ""), to = String(values.to ?? "");
  const patches: RelationshipEditorPatch[] = [];
  const prose: Pick<RelationshipEditorPatch, "summary" | "activeTensions"> = {};
  const summary = String(values.summary ?? "").trim();
  const tensions = String(values.activeTensions ?? "").split(",").map((value) => value.trim()).filter(Boolean);
  if (summary !== String(current?.summary ?? "")) prose.summary = summary || null;
  if (JSON.stringify(tensions) !== JSON.stringify(current?.activeTensions ?? [])) prose.activeTensions = tensions;
  if (Object.keys(prose).length) patches.push({ from, to, ...prose });
  for (const axis of Object.keys(relationshipLevels)) {
    const level = String(values[`${axis}Level`] ?? "unknown");
    const trend = String(values[`${axis}Trend`] ?? "unclear");
    const prior = relationshipAxis(current, axis);
    if (level !== prior.level || trend !== prior.trend) patches.push({ from, to, axis, level, trend });
  }
  return patches;
}

async function invalidateDashboardTranslations(state: RuntimeState, translations: Map<string, string>,
  match: Parameters<typeof invalidateTranslationCache>[1]): Promise<void> {
  for (const key of translations.keys()) {
    if (key === match.itemId || (match.itemIdPrefix !== undefined && key.startsWith(match.itemIdPrefix))) translations.delete(key);
  }
  await invalidateTranslationCache(state, match);
}

export async function saveRelationshipEdits(client: Pick<ServerClient, "request">, state: RuntimeState,
  data: Pick<DashboardData, "health" | "relationships">, translations: Map<string, string>,
  values: Record<string, unknown>, locked: boolean): Promise<number> {
  const chatId = state.current!.chatId;
  const from = String(values.from ?? ""), to = String(values.to ?? "");
  const current = data.relationships.find(item => relationshipFrom(item) === from && relationshipTo(item) === to);
  const patches = relationshipEditorPatches(values, current);
  if (!patches.length && locked !== Boolean(current?.locked)) patches.push({ from, to });
  for (const [index, patch] of patches.entries()) {
    const result = await client.request<{ ok: boolean }>(`/v1/chats/${encodeURIComponent(chatId)}/relationships`, {
      method: "PATCH", body: JSON.stringify({ ...patch, locked }),
    });
    if (!result.ok) throw new Error(patch.axis
      ? `${relationshipAxisLabels[patch.axis] ?? patch.axis} 상태를 저장하지 못했어요.`
      : "관계 요약을 저장하지 못했어요.");
    // Clear once after the first success, including prose saved before a later axis fails.
    if (index === 0) await invalidateDashboardTranslations(state, translations, { serverInstanceId: data.health?.instanceId,
      chatId, itemIdPrefix: `relationship:${from}|${to}:` });
  }
  return patches.length;
}
const relationshipAxisLabels: Record<string, string> = { affection: "애정", trust: "신뢰", intimacy: "친밀감", fear: "두려움", jealousy: "질투", hostility: "적대감" };
const RELATIONSHIP_EFFECT_LABELS: Record<string, string> = { reveal: "드러남", complicate: "복잡해짐", resolve: "풀림" };
const RELATIONSHIP_IMPACT_LABELS: Record<string, string> = { minor: "조금", major: "크게", turning: "전환점" };
/** One relationship event's axis changes as chips (↑ 신뢰 · ↓ 두려움 조금), with the people involved. */
function relationshipChangeChips(event: any): string {
  const chips = (event.changes ?? []).map((change: any) => {
    const axis = relationshipAxisLabels[String(change.axis)] ?? String(change.axis ?? "");
    const effect = String(change.effect ?? "");
    const lead = effect === "increase" ? icon("rise") : effect === "decrease" ? icon("fall") : "";
    const verb = RELATIONSHIP_EFFECT_LABELS[effect] ? ` ${RELATIONSHIP_EFFECT_LABELS[effect]}` : "";
    const impact = RELATIONSHIP_IMPACT_LABELS[String(change.impact)];
    const big = change.impact === "major" || change.impact === "turning";
    return `<span class="rel-chip${big ? " is-big" : ""}">${lead}${escapeHtml(axis + verb)}${impact ? `<small>${impact}</small>` : ""}</span>`;
  }).join("");
  const who = `<p class="rel-change__who"><b>${escapeHtml(event.from)}</b>${icon("arrow-right")}<b>${escapeHtml(event.to)}</b></p>`;
  return `<div class="rel-change">${who}${chips ? `<div class="rel-change__chips">${chips}</div>` : ""}</div>`;
}
const relationshipAxisOrder = Object.keys(RelationshipProjectionItemSchema.shape.axes.shape);
const relationshipLevelWeight: Record<string, number> = { unknown: 0, none: 1, faint: 2, low: 2, tentative: 3, fragile: 3, growing: 4, developing: 4, moderate: 4, established: 5, strong: 6, high: 6, deep: 7, extreme: 7, conflicted: 6, distrust: 6, avoidant: 6, aversion: 7 };

export function relationshipAxisPresentation(axis: string, level: string): { tone: "neutral" | "positive" | "negative" | "mixed"; percent: number } {
  const negativeLevels = new Set(["aversion", "distrust", "avoidant"]);
  const intensityAxes = new Set(["fear", "jealousy", "hostility"]);
  const weight = Math.max(0, relationshipLevelWeight[level] ?? 0);
  const percent = ["unknown", "none"].includes(level) ? 0 : Math.max(14, Math.min(100, Math.round((weight / 7) * 100)));
  const tone = level === "conflicted" ? "mixed"
    : negativeLevels.has(level) || (intensityAxes.has(axis) && percent > 0) ? "negative"
      : percent > 0 ? "positive" : "neutral";
  return { tone, percent };
}

function personProminence(data: DashboardData, name: string): number {
  const normalized = name.normalize("NFKC").toLocaleLowerCase();
  const entity = data.entities.find((item) => [item.name, item.displayName, ...(item.aliases ?? [])]
    .some((value) => String(value ?? "").normalize("NFKC").toLocaleLowerCase() === normalized));
  return entityProminence(entity);
}

function comparePeople(data: DashboardData, left: string, right: string): number {
  return personProminence(data, left) - personProminence(data, right) || compareUiText([left, right]);
}

export function relationshipsV2(state: RuntimeState, data: DashboardData, selectedKey: string, translations: TranslationView, display: RuntimeState["settings"]["translationDisplay"], _mergePreview?: any, intimacyEditor?: IntimacyEditor, section = "state", editing = false, relationshipTier = "all", mobileDetail = false, queryText = "", socialEditor?: SocialEditor, basicEditor?: WorldEditor, editingDirection = "", diaryFilter: PairDiaryFilter = "all", diarySort: PairDiarySort = "newest", anniversaryEditorEntryId = "", flowView: RelationshipFlowView = {}, accessEditing?: string): string {
  const allRelationships = [...data.relationships].sort((left, right) => comparePeople(data, relationshipFrom(left), relationshipFrom(right)) || comparePeople(data, relationshipTo(left), relationshipTo(right)));
  const allPairs = buildPairs(data, data.personaEntity);
  const selectedPair = allPairs.find((pair) => pair.key === selectedKey);
  const selectedDirections = selectedPair ? allRelationships.filter((item) => pairKey(relationshipFrom(item), relationshipTo(item)) === selectedPair.key) : [];
  const selectedDirection = selectedPair ? [[selectedPair.a, selectedPair.b], [selectedPair.b, selectedPair.a]]
    .find(([from, to]) => `${from}|${to}` === editingDirection) : undefined;
  const selected = selectedDirection
    ? selectedDirections.find((item) => relationshipFrom(item) === selectedDirection[0] && relationshipTo(item) === selectedDirection[1])
    : selectedDirections[0];
  const selectedFrom = selectedDirection?.[0] ?? (relationshipFrom(selected) || selectedPair?.a || "");
  const selectedTo = selectedDirection?.[1] ?? (relationshipTo(selected) || selectedPair?.b || "");
  const persona = String(data.personaEntity ?? "").normalize("NFKC").trim().toLocaleLowerCase();
  const isMine = (pair: ReturnType<typeof buildPairs>[number]) => [pair.a, pair.b].some((name) => name.normalize("NFKC").trim().toLocaleLowerCase() === persona);
  const isMajor = (pair: ReturnType<typeof buildPairs>[number]) => isMine(pair) || [pair.a, pair.b].some((name) => entityProminence(entityForName(data, name)) === 0);
  const visiblePairs = allPairs.filter((pair) => relationshipTier === "all" || (relationshipTier === "primary" ? isMajor(pair) : !isMajor(pair)));
  const pairRow = (pair: ReturnType<typeof buildPairs>[number]) => {
    const names = [pair.a, pair.b].flatMap((name) => [name, ...(entityForName(data, name)?.aliases ?? [])]);
    return renderRelationshipRow(pair, pairSceneCount(data, pair), selectedKey, [...names, pair.label].filter(Boolean).join(" "), { translations, display });
  };
  const pairGroup = (label: string, pairs: ReturnType<typeof buildPairs>, key: string, counted: boolean) => {
    if (!pairs.length) return "";
    const rows = pairs.map(pairRow);
    return `<section class="contact-group relgroup" data-relationship-group><h3 class="sec">${label}${counted ? ` <span class="n">${pairs.length}</span>` : ""}</h3><div class="list">${rows.slice(0, 4).join("")}${rows.length > 4 ? fold("더 보기", rows.slice(4).join(""), { role: "more", count: rows.length - 4, preserveKey: `pairs-more:${key}`, open: Boolean(queryText) }) : ""}</div></section>`;
  };
  const relationGroups = pairGroup("내 관계", visiblePairs.filter(isMine), "mine", false)
    + pairGroup("다른 관계", visiblePairs.filter((pair) => !isMine(pair)), "others", true);

  const initial = (data.initialCalibration?.relationships ?? []).find((item: any) => item.from === selectedFrom && item.to === selectedTo);
  const editingInitialBaseline = data.initialCalibration?.status === "awaiting_confirmation" && Boolean(initial);
  const axisEditors = selectedPair ? relationshipAxisOrder.map((axis) => {
    const value = editingInitialBaseline ? { level: initial?.axes?.[axis] ?? "unknown", trend: "unclear" } : relationshipAxis(selected, axis);
    const trendEditor = editingInitialBaseline ? "" : field({ id: `axis-${axis}-trend`, label: "변화", control: `<select id="axis-${axis}-trend" class="select" name="${axis}Trend">${relationshipTrends.map((trend) => `<option value="${trend}" ${value.trend === trend ? "selected" : ""}>${escapeHtml(relationshipTrendKo[trend] ?? trend)}</option>`).join("")}</select>` });
    return `<fieldset class="axisedit" data-relationship-axis="${axis}"><legend>${relationshipAxisLabels[axis]}</legend><div class="form__row">${field({ id: `axis-${axis}-level`, label: "상태", control: `<select id="axis-${axis}-level" class="select" name="${axis}Level">${relationshipLevels[axis]!.map((level) => `<option value="${level}" ${value.level === level ? "selected" : ""}>${escapeHtml(relationshipLevelKo[level] ?? level)}</option>`).join("")}</select>` })}${trendEditor}</div></fieldset>`;
  }).join("") : "";
  const editorSummary = editingInitialBaseline ? initial?.summary ?? "" : selected?.summary ?? "";
  const relationshipEditor = selectedPair && editing ? `<form id="relationship-form" class="form"${editingInitialBaseline ? ` data-initial-baseline-id="${escapeHtml(initial.id)}"` : ""}><h3 class="subhead">${editingInitialBaseline ? "초기 관계 수정" : "관계 수정"} · ${escapeHtml(selectedFrom)} → ${escapeHtml(selectedTo)}</h3><input type="hidden" name="from" value="${escapeHtml(selectedFrom)}"><input type="hidden" name="to" value="${escapeHtml(selectedTo)}">${field({ id: "relationship-summary", label: "관계 요약", control: `<textarea id="relationship-summary" class="textarea" name="summary" rows="4">${escapeHtml(editorSummary)}</textarea>` })}${editingInitialBaseline ? '<p class="sub">확인 전 수정은 앞으로 변화가 쌓일 초기 관계로 저장돼요.</p>' : field({ id: "relationship-tensions", label: "남은 갈등", control: `<input id="relationship-tensions" class="input" name="activeTensions" value="${escapeHtml((selected?.activeTensions ?? []).join(", "))}" placeholder="여러 항목은 쉼표로 구분">` })}<div class="axisedits">${axisEditors}</div>${editingInitialBaseline ? "" : autoLockCheckbox(selected?.locked)}<div class="form__bar">${btn("취소", { kind: "quiet", action: "close-relationship-editor" })}${btn("저장", { kind: "primary", icon: "save", action: "submit-form" })}</div></form>` : "";

  const intimacyLabels: Record<string, string> = { hand_holding: "손잡기", embrace: "포옹", cuddling: "껴안고 있기", forehead_kiss: "이마 키스", cheek_kiss: "볼 키스", hand_kiss: "손등 키스", lip_kiss: "입술 키스", deep_kiss: "깊은 키스", sexual_touch: "성적 스킨십", manual_sex: "손을 이용한 성행위", oral_sex: "구강 성교", vaginal_sex: "질 성교", anal_sex: "항문 성교" };
  const contextLabels: Record<string, string> = { mutual: "상호적", initiated: "한쪽이 시작", coerced: "강요된 상황", nonconsensual: "비합의", ambiguous: "불명확" };
  const editingIntimacy = intimacyEditor ? (data.physicalIntimacy ?? []).find((item: any) => item.id === intimacyEditor.id) : undefined;
  const intimacyPersonOptions = (value?: string) => `<option value="">인물을 선택해 주세요</option>${data.entities.filter((entity) => isPersonEntityType(entity.type)).sort((a, b) => entityProminence(a) - entityProminence(b) || compareUiText([a.name, b.name])).map((entity) => `<option value="${escapeHtml(entity.name)}" ${entity.name === value ? "selected" : ""}>${escapeHtml(entity.name)}</option>`).join("")}`;
  const actOptions = [...Object.keys(intimacyLabels), "other"].map((act) => `<option value="${act}" ${editingIntimacy?.act === act ? "selected" : ""}>${escapeHtml(act === "other" ? "기타" : intimacyLabels[act])}</option>`).join("");
  const select = (id: string, name: string, label: string, options: string, required = false) => field({ id, label, control: `<select id="${id}" class="select" name="${name}"${required ? " required" : ""}>${options}</select>` });
  const intimacyForm = intimacyEditor ? `<form id="intimacy-form" class="form" data-id="${escapeHtml(intimacyEditor.id ?? "")}"><h3 class="subhead">${intimacyEditor.id ? "스킨십 기록 수정" : "스킨십 기록 추가"}</h3><div class="form__row">${select("intimacy-a", "participantA", "참여자 1", intimacyPersonOptions(editingIntimacy?.participantA ?? intimacyEditor.participantA), true)}${select("intimacy-b", "participantB", "참여자 2", intimacyPersonOptions(editingIntimacy?.participantB ?? intimacyEditor.participantB), true)}</div><div class="form__row">${select("intimacy-act", "act", "행위", actOptions)}${field({ id: "intimacy-custom", label: "기타 행위명", control: `<input id="intimacy-custom" class="input" name="customLabel" value="${escapeHtml(editingIntimacy?.customLabel ?? "")}">` })}</div><div class="form__row">${select("intimacy-initiator", "initiator", "행위자", `<option value="">명시되지 않음</option><option value="mutual" ${editingIntimacy?.initiator === "mutual" ? "selected" : ""}>상호</option>${intimacyPersonOptions(editingIntimacy?.initiator).replace('<option value="">인물을 선택해 주세요</option>', "")}`)}${select("intimacy-context", "interactionContext", "상황", Object.entries(contextLabels).map(([key, label]) => `<option value="${key}" ${editingIntimacy?.interactionContext === key ? "selected" : ""}>${label}</option>`).join(""))}</div>${field({ id: "intimacy-circumstance", label: "당시 상황과 의도", control: `<textarea id="intimacy-circumstance" class="textarea" name="circumstance">${escapeHtml(editingIntimacy?.circumstance ?? "")}</textarea>` })}<label class="check"><input name="autoInject" type="checkbox"${editingIntimacy?.autoInject === false ? "" : " checked"}><span>자동 주입에 포함<small>끄면 기록은 남고, 기억 도구로 찾을 수 있어요.</small></span></label><div class="form__bar">${btn("취소", { kind: "quiet", action: "cancel-intimacy" })}${btn("저장", { kind: "primary", icon: "save", action: "submit-form" })}</div></form>` : "";
  const detail = selectedPair ? renderPairDetail(data, selectedPair, {
    copy: (canonical, translationKey) => displayText(relationshipSummaryLabel(canonical), translations.get(translationKey), display),
    accessEditing,
    diaryFilter,
    diarySort,
    flowView,
    anniversaryEditorEntryId,
    editingContent: intimacyEditor ? intimacyForm : socialEditor?.focus === "address" ? addressEditorForm(socialEditor) : editing ? relationshipEditor : undefined,
    canEditCalls: data.health?.capabilities?.socialKnowledge === true,
    axisLabels: relationshipAxisLabels,
    levelLabels: relationshipLevelKo,
    trendLabels: relationshipTrendKo,
    axisValue: relationshipAxis,
  }) : "";
  const tools = `<div class="tl-tools"><label class="search">${icon("search")}<span class="sr-only">관계 검색</span><input class="input" type="search" data-action="relationship-search" value="${escapeHtml(queryText)}" placeholder="인물 또는 관계 검색"></label></div>`;
  const tierFilter = filters([["all", "전체"], ["primary", "주요"], ["supporting", "조연"]].map(([value, label]) => ({ label: label!, pressed: relationshipTier === value, action: "relationship-filter", data: { value: value! } })), "중요도 필터");
  const list = `<div class="listcol">${tools}${tierFilter}<div class="tl-rows" data-preserve-scroll="relationship-list">${relationGroups || empty("조건에 맞는 관계가 없어요", "검색어나 필터를 바꿔 봐 주세요.")}<div data-relationship-search-empty hidden>${empty("검색 결과가 없어요", "다른 이름으로 찾아봐 주세요.")}</div></div></div>`;
  const hasDetail = Boolean(basicEditor || selectedPair);
  const reader = basicEditor ? `<div class="relations-detail" data-preserve-scroll="relationship-detail">${worldEditorPanel(data, basicEditor)}</div>` : selectedPair ? `<div class="relations-detail" data-preserve-scroll="relationship-detail">${detail}</div>` : empty("관계를 골라 주세요", "목록에서 관계를 고르면 두 사람의 기록이 열려요.");
  const stateContent = `<div class="relations${hasDetail && (mobileDetail || basicEditor) ? " is-detail" : ""}"><div class="split">${list}<div class="readercol" data-preserve-scroll="reader:relationship:${escapeHtml(selectedPair?.key ?? "")}:${escapeHtml(basicEditor ? "edit" : "")}">${reader}</div></div></div>`;

  const socialJobs = data.socialKnowledgeJobs ?? {}, socialBusy = Number(socialJobs.queued ?? 0) + Number(socialJobs.leased ?? 0);
  const chatEnabled = state.current ? isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId) : false;
  const social = [...(data.socialKnowledge ?? [])].sort((left: any, right: any) => comparePeople(data, String(left.holder), String(right.holder))
    || comparePeople(data, String(left.subject), String(right.subject))
    || compareUiText([(left.knownAs ?? []).join(" "), (right.knownAs ?? []).join(" ")]));
  const socialGroups = new Map<string, any[]>(); social.forEach((item: any) => socialGroups.set(String(item.holder), [...(socialGroups.get(String(item.holder)) ?? []), item]));
  const openSocialGroups = socialGroups.size < 4;
  const socialRows = [...socialGroups.entries()].map(([holder, items]) => `<details class="fold" data-social-group data-preserve-open="social-group:${escapeHtml(holder)}"${openSocialGroups ? " open" : ""}><summary><span>${nameHtml(holder)}</span><span class="n">${items.length}</span></summary><div class="fold__body">${items.map((item) => `<article class="entry acquaintance" data-social-row><div class="entry__v"><b>${escapeHtml(holder)} → ${escapeHtml(item.subject)}</b> <small>${item.level === "interacted" ? SOCIAL_KNOWLEDGE_LEVEL_LABELS.interacted : SOCIAL_KNOWLEDGE_LEVEL_LABELS.aware_of}</small><p class="calls">${escapeHtml((item.knownAs ?? []).join(" · ") || "알고 있는 이름 없음")}</p>${(item.cognition ?? []).map((detail: any) => `<p>${displayText(detail.text, detail.userEdited ? undefined : translations.get(`social-cognition:${detail.id}`), display)}</p>`).join("")}</div><div class="entry__src">${menu({ label: "지인 관계 더보기", items: [
    { label: "지인 관계 수정", icon: "edit", action: "edit-social", data: { holder: String(item.holder), subject: String(item.subject), level: String(item.level), knownAs: (item.knownAs ?? []).join(", ") } },
    { label: "지인 관계 삭제", icon: "delete", action: "delete-social", data: { holder: String(item.holder), subject: String(item.subject) }, danger: true },
  ] })}</div></article>`).join("")}</div></details>`).join("");
  const socialMenu = menu({ label: "지인 관계 더보기", items: socialBusy || !chatEnabled ? [] : [{ label: "지인 관계 다시 찾기", icon: "refresh", action: "backfill-social" }] });
  const socialNote = socialBusy ? `<p class="sub">다시 찾는 중 · ${socialBusy}</p>` : !chatEnabled ? '<p class="sub">지인 관계 다시 찾기는 RCM을 켜야 사용할 수 있어요.</p>' : "";
  const socialContent = !data.health?.capabilities?.socialKnowledge
    ? `<div class="relations"><div class="listcol">${empty("이 기능을 사용하려면 서버를 업데이트해 주세요", "지인 관계는 최신 서버에서 제공돼요.")}</div></div>`
    : `<div class="relations${socialEditor && !socialEditor.focus ? " is-detail" : ""}"><div class="split"><div class="listcol"><div class="tl-tools"><label class="search">${icon("search")}<span class="sr-only">지인 관계 검색</span><input class="input" type="search" data-action="social-search" placeholder="인물 또는 지인 관계 검색"></label>${iconBtn("add", "지인 관계 추가", { action: "new-social" })}${socialBusy || !chatEnabled ? "" : socialMenu}</div>${socialNote}<p class="sub"><span data-social-count>${social.length}개</span>의 지인 관계</p><div class="tl-rows" data-preserve-scroll="social-list">${socialRows || empty("아직 지인 관계가 없어요", "인물이 서로를 알게 되면 여기에 쌓여요.")}<div data-social-search-empty hidden>${empty("검색 결과가 없어요", "다른 이름으로 찾아봐 주세요.")}</div></div></div><div class="readercol">${socialEditor ? `<article class="reader"><div class="reader__bar"><button type="button" class="back hit" data-action="cancel-social">${icon("back")}<span>아는 사이</span></button></div>${socialEditorForm(socialEditor)}</article>` : empty("지인 관계를 골라 주세요", "수정하려면 항목의 더보기를 눌러 주세요.")}</div></div></div>`;
  return section === "acquaintances" ? socialContent : stateContent;
}

function renderEvidenceIssues(item: any): string {
  const draft = item.draft ?? {};
  const review = item.evidenceReview;
  const issues = review?.issues ?? [];
  const sources = new Map<string, any>((review?.sourceMessages ?? []).map((source: any) => [source.id, source]));
  return issues.map((issue: any, index: number) => {
    const source = sources.get(issue.messageId);
    const parts = String(issue.path).replace(/\[(\d+)\]/g, ".$1").split(".");
    let candidate: any = draft;
    let owner: any = draft;
    for (const part of parts) { if (candidate?.speaker || candidate?.access) owner = candidate; candidate = candidate?.[part]; }
    if (candidate?.speaker || candidate?.access) owner = candidate;
    const access = (owner?.access ?? []).map((grant: any) => grant.holder).join(", ") || "확인 필요";
    const affected = owner?.holder ?? owner?.speaker ?? owner?.subject ?? "확인 필요";
    const reason = issue.reason === "access_unverified" ? "접근 범위 확인 필요" : issue.reason === "source_unavailable" ? "원문 참조 확인 필요" : issue.reason === "source_range_unverified" ? "원문 위치 확인 필요" : "원문과 발췌 불일치";
    return fold(`근거 ${index + 1} · ${issue.blocking ? "누적 상태 확인 필요" : "발췌 제외"} · ${reason}`, `<dl class="kv"><dt>영향 인물</dt><dd>${escapeHtml(affected)}</dd><dt>발언자</dt><dd>${escapeHtml(owner?.speaker ?? "서술 / 미지정")}</dd><dt>접근 범위</dt><dd>${escapeHtml(access)}</dd><dt>대응 원문</dt><dd>${source ? `${escapeHtml(source.role)} · ${Number(source.ordinal) + 1}번째 메시지` : "현재 참조로 원문을 확인할 수 없음"}</dd></dl><h4 class="subhead">후보 발췌</h4><blockquote class="quote">${escapeHtml(issue.quote ?? "발췌 없음")}</blockquote>${source ? `<pre class="packet">${escapeHtml(source.content)}</pre>` : ""}`, { preserveKey: `evidence-issue:${item.id}:${index}` });
  }).join("");
}



/** What a ledger record is called on screen: its state kind, its relation kind, or 인식·약속 — never the ledger's own name. */
export function worldRecordLabel(kind: "assertion" | "belief" | "promise", item: any, social = false): string {
  if (kind === "belief") return "인식";
  if (kind === "promise") return "약속";
  const relation = item?.socialRelation;
  if (relation) return relation.kind === "affiliation" ? "소속" : "기본 관계";
  if (social) return "기본 관계·소속";
  return STATE_KIND_LABELS[String(item?.stateKind ?? item?.state_kind ?? "condition")] ?? "상태";
}

/** A 기본 관계 reads as one sentence: 인물 → 상대 · 관계. The ledger key is derived from it, never typed. */
export function relationPreview(subject: string, target: string, label: string, kind: string, mutual: boolean): string {
  if (!subject || !target || !label) return "";
  return `${subject} ${kind === "interpersonal" && mutual ? "↔" : "→"} ${target} · ${label}`;
}

function relationFields(item: any, editor: WorldEditor): string {
  const relation = item.socialRelation;
  const kind = String(relation?.kind ?? editor.relationKind ?? "interpersonal");
  const subject = String(item.subject ?? editor.subject ?? "");
  const target = String(relation?.target ?? editor.target ?? "");
  const label = String(relation?.label ?? "");
  const mutual = relation?.direction === "mutual";
  const affiliation = kind === "affiliation";
  const text = (name: string, fieldLabel: string, value: string, extra = "", data = "") => field({ id: `world-${name}`, label: fieldLabel, control: `<input id="world-${name}" class="input" name="${name}" value="${escapeHtml(value)}"${extra}${data}>` });
  const kindSeg = `<div class="field"><span class="label">종류</span><div class="seg" role="radiogroup" aria-label="관계 종류">${[["interpersonal", "인물 간 관계"], ["affiliation", "소속·직책"]].map(([value, name]) => `<label><input type="radio" name="relationKind" value="${value}"${kind === value ? " checked" : ""}><span>${name}</span></label>`).join("")}</div></div>`;
  // The labels of 상대 and 관계 follow the kind: an affiliation names an organisation and a role.
  const targetLabel = affiliation ? "조직" : "상대";
  const relationLabel = affiliation ? "직책·역할" : "관계";
  const people = `<div class="relation-people">${text("subject", "인물", subject, ` required${editor.lockSubject ? " readonly" : ""}`)}<button type="button" class="relation-swap hit" data-action="swap-relation" aria-label="인물과 상대 바꾸기"${affiliation || editor.lockSubject ? " hidden" : ""}>${icon("swap")}</button>${field({ id: "world-relationTarget", label: targetLabel, control: `<input id="world-relationTarget" class="input" name="relationTarget" value="${escapeHtml(target)}" required>` })}</div>`;
  const mutualCheck = `<label class="check" data-for-kind="interpersonal"${affiliation ? " hidden" : ""}><input type="checkbox" name="relationMutual"${mutual ? " checked" : ""}><span>양방향 관계<small>상대에게도 같은 관계예요.</small></span></label>`;
  const knownBy = field({ id: "world-relationKnownBy", label: "아는 인물", control: `<input id="world-relationKnownBy" class="input" name="relationKnownBy" value="${escapeHtml((relation?.knownBy ?? []).join(", "))}" placeholder="쉼표로 구분">`, hint: "비우면 작가만 아는 기록이 돼요." });
  const description = field({ id: "world-value", label: "설명 (선택)", control: `<textarea id="world-value" class="textarea" name="value" rows="2">${escapeHtml(item.value ?? "")}</textarea>` });
  return `${kindSeg}${people}${field({ id: "world-relationLabel", label: relationLabel, control: `<input id="world-relationLabel" class="input" name="relationLabel" value="${escapeHtml(label)}" required placeholder="${affiliation ? "예: 단장" : "예: 연인"}">` })}${mutualCheck}${description}${knownBy}${everyoneCheck("relationKnownByEveryone", relation?.knownByEveryone === true, "모두 아는 관계")}`;
}

/** Fill in what follows from the relation form's other fields: kind-dependent labels. */
function syncRelationForm(form: HTMLFormElement): void {
  const kind = form.querySelector<HTMLInputElement>('input[name="relationKind"]:checked')?.value ?? "interpersonal";
  const affiliation = kind === "affiliation";
  form.querySelectorAll<HTMLElement>("[data-for-kind]").forEach((node) => { node.hidden = node.dataset.forKind !== kind; });
  const targetLabel = form.querySelector<HTMLElement>('label[for="world-relationTarget"]');
  if (targetLabel) targetLabel.textContent = affiliation ? "조직" : "상대";
  const nameLabel = form.querySelector<HTMLElement>('label[for="world-relationLabel"]');
  if (nameLabel) nameLabel.textContent = affiliation ? "직책·역할" : "관계";
  const title = form.closest(".reader")?.querySelector<HTMLElement>(".reader__title[data-title-verb]");
  if (title) title.textContent = `${affiliation ? "소속" : "기본 관계"} ${title.dataset.titleVerb}`;
  const swap = form.querySelector<HTMLElement>(".relation-swap");
  if (swap) swap.hidden = kind !== "interpersonal" || Boolean(form.querySelector<HTMLInputElement>('input[name="subject"][readonly]'));
  const label = form.querySelector<HTMLInputElement>('input[name="relationLabel"]');
  if (label) label.placeholder = kind === "affiliation" ? "예: 단장" : "예: 연인";
}

const normalizeRelationText = (value: unknown): string => String(value ?? "").normalize("NFKC").trim().toLocaleLowerCase();

/** Another active 기본 관계 between the same two people under the same name, if any, and how it overlaps. */
export function findRelationOverlap(assertions: any[], draft: { id?: string; subject: string; target: string; label: string; kind: string; mutual: boolean }): { item: any; overlap: "same" | "covered" | "reverse" } | undefined {
  const subject = normalizeRelationText(draft.subject), target = normalizeRelationText(draft.target), label = normalizeRelationText(draft.label);
  for (const item of assertions) {
    const relation = item?.socialRelation;
    if (!relation || String(item.id) === String(draft.id ?? "") || relation.kind !== draft.kind || normalizeRelationText(relation.label) !== label) continue;
    const from = normalizeRelationText(item.subject), to = normalizeRelationText(relation.target);
    if (from === subject && to === target) return { item, overlap: "same" };
    if (draft.kind === "interpersonal" && from === target && to === subject) {
      return { item, overlap: draft.mutual || relation.direction === "mutual" ? "covered" : "reverse" };
    }
  }
  return undefined;
}

function worldEditorPanel(data: DashboardData, editor?: WorldEditor, backLabel = "목록"): string {
  if (!editor) return "";
  const collection = editor.kind === "assertion" ? data.assertions : editor.kind === "belief" ? data.beliefs : data.promises;
  // Ended and removed records can still be deleted from the ledger's history.
  const history: any[] = editor.kind === "assertion" ? data.endedAssertions ?? [] : editor.kind === "belief" ? [...(data.endedBeliefs ?? []), ...(data.userDeletedBeliefs ?? [])] : (data.promiseHistory ?? []).map((event: any) => ({ ...event, id: String(event.promise_id ?? event.id) }));
  const item = editor.mode === "create" ? { stateKind: editor.stateKind ?? "condition", subject: editor.subject ?? "" } : [...collection, ...history].find((value) => String(value.id) === editor.id);
  if (!item) return "";
  const label = editor.kind === "assertion" && editor.social && !item.socialRelation
    ? (editor.relationKind === "affiliation" ? "소속" : "기본 관계")
    : worldRecordLabel(editor.kind, item, editor.social);
  const canonical = editor.kind === "promise" ? item.content : item.value;
  const back = `<div class="reader__bar"><button type="button" class="back hit" data-action="cancel-world-edit">${icon("back")}<span>${escapeHtml(backLabel)}</span></button></div>`;
  if (editor.mode === "end" || editor.mode === "delete") {
    // 종료 keeps the record as history; 삭제 removes a record that should never have been there.
    const ending = editor.mode === "end";
    const who = editor.kind === "belief" ? `${item.holder ?? ""} → ${item.subject ?? ""}`
      : editor.kind === "promise" ? `${item.promisor ?? ""} → ${item.promisee ?? ""}`
        : [item.subject, item.socialRelation ? item.socialRelation.label : predicateLabel(item.predicate)].filter(Boolean).join(" · ");
    const note = ending
      ? notice("이야기에서 더 이상 사실이 아닌 것으로 표시해요. 이전 기록에 남고, 자동 전달에서는 빠져요.")
      : notice("잘못 기록된 항목을 지워요. 이전 기록에도 남지 않으며 되돌릴 수 없어요.", { tone: "cut" });
    const confirm = ending
      ? btn("종료", { kind: "primary", action: "confirm-end-world", data: { kind: editor.kind, id: String(editor.id ?? "") } })
      : btn("삭제", { kind: "danger-solid", icon: "delete", action: "confirm-delete-world", data: { kind: editor.kind, id: String(editor.id ?? "") } });
    return `<article class="reader world-confirm"${ending ? "" : ' role="alert"'}>${back}<h2 class="reader__title">${escapeHtml(label)} ${ending ? "종료" : "삭제"}</h2><div class="world-confirm__card">${who ? `<p class="world-confirm__who">${escapeHtml(who)}</p>` : ""}<p class="rec">${escapeHtml(canonical || "선택한 기록")}</p></div>${note}<div class="form__bar">${btn("취소", { kind: "quiet", action: "cancel-world-edit" })}${confirm}</div></article>`;
  }
  const input = (name: string, fieldLabel: string, value: unknown, extra = "") => field({ id: `world-${name}`, label: fieldLabel, control: `<input id="world-${name}" class="input" name="${name}" value="${escapeHtml(value ?? "")}"${extra}>` });
  const textarea = (name: string, fieldLabel: string, value: unknown, extra = "") => field({ id: `world-${name}`, label: fieldLabel, control: `<textarea id="world-${name}" class="textarea" name="${name}"${extra}>${escapeHtml(value ?? "")}</textarea>` });
  const select = (name: string, fieldLabel: string, options: string) => field({ id: `world-${name}`, label: fieldLabel, control: `<select id="world-${name}" class="select" name="${name}">${options}</select>` });
  const stateKind = String(item.stateKind ?? item.state_kind ?? "condition");
  const knownBy = Array.isArray(item.knownBy) ? item.knownBy.map(String).join(", ") : "";
  const kindPick = select("stateKind", "종류", Object.entries(STATE_KIND_LABELS).map(([value, text]) => `<option value="${value}" ${stateKind === value ? "selected" : ""}>${text}</option>`).join(""));
  const knownByField = `<div data-state-only="goal secret"${["goal", "secret"].includes(stateKind) ? "" : " hidden"}>${field({ id: "world-knownBy", label: "아는 인물", control: `<input id="world-knownBy" class="input" name="knownBy" value="${escapeHtml(knownBy)}" placeholder="쉼표로 구분">`, hint: "이 목표나 비밀을 알고 있는 인물이에요." })}</div>`;
  const plainState = editor.kind === "assertion" && !(editor.social || item.socialRelation);
  const fields = editor.kind === "assertion" && !plainState
    ? relationFields(item, editor)
    : editor.kind === "assertion"
    ? `${kindPick}<div class="form__row">${input("subject", "대상", item.subject, " required")}${input("predicate", "항목", item.predicate, " required")}</div>${textarea("value", "내용", item.value, " required")}${knownByField}`
    : editor.kind === "belief"
      ? `<div class="form__row">${input("holder", "관점 인물", item.holder, " required")}${input("subject", "대상", item.subject, " required")}</div><div class="form__row">${input("predicate", "속성", item.predicate, " required")}${select("polarity", "인식", ["believes", "suspects", "denies", "knows", "heard"].map((value) => `<option value="${value}" ${item.polarity === value ? "selected" : ""}>${POLARITY_LABELS[value]}</option>`).join(""))}</div>${textarea("value", "내용", item.value, " required")}`
      : `<div class="form__row">${input("promisor", "약속한 인물", item.promisor, " required")}${input("promisee", "상대", item.promisee, " required")}</div><div class="form__row">${select("status", "상태", Object.entries(PROMISE_STATUS_LABELS).map(([value, text]) => `<option value="${value}" ${(editor.promiseStatus ?? item.status) === value ? "selected" : ""}>${text}</option>`).join(""))}${input("scheduledFor", "예정 시점", item.scheduled_for, ' placeholder="예: 화요일 점심"')}</div>${textarea("content", "약속 내용", item.content, " required")}${input("statusReason", "상태 메모", item.status_reason, ' placeholder="현재 상태의 근거"')}<fieldset class="promise-when"><legend>상태를 바꾼 일이 언제 일어났나요?</legend><label class="check"><input type="radio" name="recency" value="already_past" checked><span>이미 지난 일<small>메인 모델에는 따로 알리지 않아요.</small></span></label><label class="check"><input type="radio" name="recency" value="recent"><span>최근 일어난 일<small>한동안 메인 모델에 최근 끝난 약속으로 알려요.</small></span></label></fieldset><label class="check"><input name="pinned" type="checkbox"${item.pinned ? " checked" : ""}><span>항상 전달<small>끝난 약속이어도 메인 모델에 계속 알려요.</small></span></label>`;
  const scope = editor.kind === "promise" && editor.mode === "create" ? select("scope", "반복 여부", '<option value="future">한 번의 약속</option><option value="recurring">반복 약속</option>') : "";
  const verb = editor.mode === "create" ? "추가" : "수정";
  // The title follows the 종류 picker as it changes.
  const titleData = editor.kind === "assertion" ? ` data-title-verb="${verb}"` : "";
  return `<article class="reader is-editing">${back}<h2 class="reader__title"${titleData}>${escapeHtml(label)} ${verb}</h2><form id="world-state-form" class="form" data-kind="${editor.kind}" data-id="${escapeHtml(editor.id ?? "")}" data-mode="${editor.mode}"${plainState || editor.kind !== "assertion" ? "" : ` data-social="true" data-original-predicate="${escapeHtml(item.predicate ?? "")}" data-original-label="${escapeHtml(item.socialRelation?.label ?? "")}" data-original-target="${escapeHtml(item.socialRelation?.target ?? "")}"`}>${fields}${scope}${autoLockCheckbox(item.locked)}<div class="form__bar">${btn("취소", { kind: "quiet", action: "cancel-world-edit" })}${btn("저장", { kind: "primary", icon: "save", action: "submit-form", data: { formId: "world-state-form" } })}</div></form></article>`;
}


interface ConflictPresentation {
  title: string;
  explanation: string;
  changes: string[];
  allowKeepExisting: boolean;
}

export function conflictCategory(kind: unknown): string {
  switch (kind) {
    case "assertion": return "세계 사실";
    case "unattributed_claim": return "인물 주장";
    case "recognition_auto_protected": return "이름·호칭 인식";
    case "belief_action_target":
    case "belief_user_override": return "인물 인식";
    case "temporal_boundary_review": return "약속";
    case "source_revision": return "원문 근거";
    case "static_projection_changed": return "캐릭터 설정";
    default: return "기타 충돌";
  }
}

const objectValue = (value: unknown): Record<string, any> => {
  const parsed = parseJson<Record<string, any> | null>(value, null);
  return parsed && typeof parsed === "object" ? parsed : {};
};

export function describeConflict(item: any): ConflictPresentation {
  const existing = objectValue(item.existing_json);
  const incoming = objectValue(item.incoming_json);
  if (item.kind === "recognition_auto_protected") {
    const {current = existing.current ?? {}, additions = {}, higherLevel} = item.recognition ?? {};
    const fieldChanges = (field: string, values: string[] = [], added: string[] = []) => added.length ? [
      `${field} · 지금: ${values.join(", ") || "없음"}`,
      `${field} · 새로 찾음: ${added.map(value => `+${value}`).join(", ")}`,
    ] : [];
    return {
      title: "새 이름·호칭을 찾았어요",
      explanation: `${incoming.holder ?? ""} → ${incoming.subject ?? ""} · 직접 고친 인식이라 자동으로 넣지 않았어요.`,
      changes: [
        ...fieldChanges("부르는 이름", current.addressTerms, additions.addressTerms),
        ...fieldChanges("알고 있는 이름·직함", current.knownAs, additions.knownAs),
        ...(higherLevel ? [`상태: ${SOCIAL_KNOWLEDGE_LEVEL_LABELS[current.level as keyof typeof SOCIAL_KNOWLEDGE_LEVEL_LABELS]} → ${SOCIAL_KNOWLEDGE_LEVEL_LABELS[higherLevel as keyof typeof SOCIAL_KNOWLEDGE_LEVEL_LABELS]}`] : []),
      ],
      allowKeepExisting: true,
    };
  }
  if (item.kind === "static_projection_changed") {
    const structured = existing.schema === "static_projection_summary.v1" && incoming.schema === "static_projection_summary.v1";
    if (!structured) return {
      title: "캐릭터 카드·로어북 구성이 변경됨",
      explanation: "변경 기록의 구조를 읽을 수 없어요. 현재 설정을 다시 동기화한 뒤 확인해 주세요.",
      changes: [],
      allowKeepExisting: false,
    };
    const changes: string[] = [];
    if (existing.characterName !== incoming.characterName) changes.push(`캐릭터명: ${existing.characterName || "없음"} → ${incoming.characterName || "없음"}`);
    if (existing.description?.hash !== incoming.description?.hash) {
      changes.push(`캐릭터 설명 변경: ${Number(existing.description?.characters ?? 0).toLocaleString()}자 → ${Number(incoming.description?.characters ?? 0).toLocaleString()}자`);
    }
    const oldLore = new Map<string, { hash?: string }>((existing.lore?.entries ?? []).map((entry: any) => [String(entry.title), entry]));
    const newLore = new Map<string, { hash?: string }>((incoming.lore?.entries ?? []).map((entry: any) => [String(entry.title), entry]));
    const added = [...newLore.keys()].filter((title) => !oldLore.has(title));
    const removed = [...oldLore.keys()].filter((title) => !newLore.has(title));
    const changed = [...newLore.keys()].filter((title) => oldLore.has(title) && oldLore.get(title)?.hash !== newLore.get(title)?.hash);
    if (added.length) changes.push(`로어북 추가 ${added.length}개: ${added.slice(0, 5).join(", ")}${added.length > 5 ? " 외" : ""}`);
    if (removed.length) changes.push(`로어북 제거 ${removed.length}개: ${removed.slice(0, 5).join(", ")}${removed.length > 5 ? " 외" : ""}`);
    if (changed.length) changes.push(`로어북 내용 변경 ${changed.length}개: ${changed.slice(0, 5).join(", ")}${changed.length > 5 ? " 외" : ""}`);
    return {
      title: "캐릭터 카드·로어북 구성이 변경됨",
      explanation: "이미 생성된 기억의 해석 기준이 달라질 수 있어 자동으로 덮어쓰지 않고 검토 대상으로 남겼어요. Risu 원문은 변경하지 않아요.",
      changes: changes.length ? changes : ["구성 식별값이 변경됐지만 요약 가능한 항목 차이는 없어요."],
      allowKeepExisting: false,
    };
  }
  if (item.kind === "assertion" || item.kind === "unattributed_claim") {
    return {
      title: item.kind === "assertion" ? "세계 상태 후보가 기존 사실과 충돌함" : "정본으로 확정되지 않은 새 주장이 들어옴",
      explanation: item.kind === "unattributed_claim"
        ? "보조 모델이 이를 등장인물의 주장으로 분류해 사실로 자동 확정하지 않았어요. 근거를 확인한 뒤 채택하거나 폐기해 주세요."
        : "새 후보는 아직 세계 상태 장부에 저장되지 않았어요. 근거를 확인한 뒤 채택하거나 폐기해 주세요.",
      changes: [
        `기존 값: ${existing.value ?? "기록 없음"}`,
        `새 후보: ${incoming.subject && incoming.predicate ? `${incoming.subject}.${incoming.predicate} = ` : ""}${incoming.value ?? "알 수 없음"}`,
      ],
      allowKeepExisting: true,
    };
  }
  if (item.kind === "belief_action_target") return {
    title: "인물 인식의 변경 대상을 찾지 못함",
    explanation: "새 인식이 어떤 기존 인식 기록을 강화하거나 대체해야 하는지 확정할 수 없어 자동 반영하지 않았어요.",
    changes: [
      `관점 인물: ${incoming.holder ?? "알 수 없음"}`,
      `대상: ${incoming.subject ?? "알 수 없음"}`,
      `새 후보: ${incoming.value ?? "알 수 없음"}`,
    ],
    allowKeepExisting: true,
  };
  if (item.kind === "belief_user_override") return {
    title: "사용자가 수정한 인물 인식과 새 후보가 충돌함",
    explanation: "사용자가 직접 고친 인식을 보조 모델의 새 후보로 덮어쓰지 않고 확인 대상으로 남겼어요.",
    changes: [
      `현재 인식: ${existing.value ?? "기록 없음"}`,
      `새 후보: ${incoming.value ?? "알 수 없음"}`,
    ],
    allowKeepExisting: true,
  };
  if (item.kind === "temporal_boundary_review") return {
    title: "분기 시점의 약속 상태를 확인해야 함",
    explanation: "채팅 분기 시점에 이 약속이 이미 만들어졌는지 확정할 근거가 부족해 자동으로 상속하지 않았어요.",
    changes: [
      `약속: ${incoming.promisor ?? "미상"} → ${incoming.promisee ?? "미상"}`,
      `내용: ${incoming.content ?? "알 수 없음"}`,
      `기존 상태: ${incoming.status ?? "알 수 없음"}`,
    ],
    allowKeepExisting: false,
  };
  if (item.kind === "source_revision") return {
    title: "근거 원문이 수정되거나 삭제됨",
    explanation: "같은 메시지 ID에서 RCM이 읽은 본문이 달라져, 이전 본문을 근거로 만든 기억을 비활성화했어요. 직접 편집뿐 아니라 번역 플러그인이 화면 본문과 모델용 본문을 교체할 때도 발생할 수 있어요.",
    changes: [`영향받은 기억 ${Array.isArray(existing.memoryIds) ? existing.memoryIds.length : 0}개`, `처리 이유: ${incoming.reason ?? "원문 변경"}`],
    allowKeepExisting: false,
  };
  return {
    title: "분류되지 않은 기록 충돌",
    explanation: "기존 데이터와 새 후보가 일치하지 않아 자동 반영하지 않았어요.",
    changes: [],
    allowKeepExisting: true,
  };
}

export function conflicts(data: DashboardData): string {
  const rows = data.conflicts.map((item) => {
    const view = describeConflict(item);
    const category = conflictCategory(item.kind);
    const assertionConflict = item.kind === "assertion" || item.kind === "unattributed_claim";
    const resolutionLabel = item.resolution === "accept_incoming" || (assertionConflict && item.resolution === "acknowledged")
      ? item.kind === "recognition_auto_protected" ? "새 내용 추가됨" : "새 사실로 채택됨"
      : item.resolution === "keep_existing" ? "후보 폐기됨" : "확인됨";
    const id = String(item.id);
    const actions = item.status === "pending"
      ? item.kind === "recognition_auto_protected" ? protectedRecognitionActions(id) : assertionConflict
        ? `${btn("후보 폐기", { kind: "quiet", action: "resolve-conflict", data: { id, resolution: "keep_existing" } })}${btn("새 사실로 채택", { kind: "primary", action: "resolve-conflict", data: { id, resolution: "accept_incoming" } })}`
        : `${view.allowKeepExisting ? btn("기존 값 유지", { kind: "secondary", action: "resolve-conflict", data: { id, resolution: "keep_existing" } }) : ""}${btn(item.kind === "static_projection_changed" ? "변경 확인" : "확인 완료", { kind: "primary", action: "resolve-conflict", data: { id, resolution: "acknowledged" } })}`
      : btn("충돌 기록 삭제", { kind: "danger", icon: "delete", action: "delete-conflict", data: { id } });
    return `<article class="conflict"><div class="row__slug"><b>${escapeHtml(category)}</b><span>${item.status === "pending" ? "검토 필요" : escapeHtml(resolutionLabel)} · revision ${item.created_revision} · ${escapeHtml(formatTime(item.created_at))}</span></div><h3 class="conflict__title">${escapeHtml(view.title)}</h3><p class="sub">${escapeHtml(view.explanation)}</p>${view.changes.length ? `<ul class="beats">${view.changes.map((change) => `<li>${escapeHtml(change)}</li>`).join("")}</ul>` : ""}${fold("기술 세부정보", `<pre class="packet">existing: ${escapeHtml(item.existing_json)}\nincoming: ${escapeHtml(item.incoming_json)}</pre>`, { role: "section", preserveKey: `conflict-technical:${id}` })}<div class="decide">${actions}</div></article>`;
  }).join("");
  return `${pageHeader("충돌", "원인 없는 덮어쓰기를 막고 사용자 검토 결과를 기록해요.")}<div class="conflicts">${rows || empty("검토할 충돌이 없어요", "새 기록이 기존 기록과 어긋나면 여기에 모여요.")}</div>`;
}

type AttentionItem = { id: string; type: Exclude<AttentionFilter, "all">; title: string; summary: string; time: unknown; value: any; category?: string };

function protectedRecognitionActions(id: string): string {
  return `${btn("그대로 두기", {kind:"secondary",action:"resolve-conflict",data:{id,resolution:"keep_existing"}})}${btn("새 내용 추가", {kind:"primary",action:"resolve-conflict",data:{id,resolution:"accept_incoming"}})}`;
}

function recognitionNameSummary(item: any): string {
  const names = [...new Set<string>([...(item.knownAs ?? []), ...(item.addressTerms ?? [])])];
  return names.length ? names.slice(0, 3).join(" · ") + (names.length > 3 ? ` 외 ${names.length - 3}개` : "")
    : item.memoryTitle ? `「${item.memoryTitle}」` : "";
}

export function attentionPage(data: DashboardData, translations: TranslationView, display: RuntimeState["settings"]["translationDisplay"], view: AttentionViewState): string {
  const audits: AttentionItem[] = data.extractionAudits
    .filter((item) => (item.status === "pending_review" || item.status === "failed") && item.evidenceReview?.blocking !== false)
    .map((item) => ({
      id: `audit:${item.id}`, type: "audit", title: item.evidenceReview?.blocking === false ? "일부 발췌 보류 · 기억 처리 계속" : "상태 확인 필요 · 후속 기억 처리 보류",
      summary: `저장된 기억 ${Number(item.evidenceReview?.appliedMemories ?? 0)}개 · 확인할 근거 ${item.evidenceReview?.issueCount ?? item.evidenceReview?.issues?.length ?? 0}개`,
      time: item.updatedAt, value: item,
    }));
  const duplicates: AttentionItem[] = data.reconciliationReviews.filter((item) => item.status === "pending").map((item) => ({
    id: `duplicate:${item.id}`, type: "duplicate", title: String(item.incoming?.content ?? item.incoming?.value ?? item.itemRef ?? "상태 후보"),
    summary: String(item.decision?.reason || item.error || "사용자가 관리한 기존 상태와 새 관측을 함께 확인해야 해요."), time: item.createdAt, value: item,
    category: item.itemKind === "world_fact" ? "세계 사실" : item.itemKind === "character_belief" ? "인물의 인식" : item.itemKind === "promise_event" ? "약속" : "상태",
  }));
  const conflictsPending: AttentionItem[] = data.conflicts.filter((item) => item.status === "pending").map((item) => {
    const presentation = describeConflict(item);
    return { id: `conflict:${item.id}`, type: "conflict", title: presentation.title, summary: presentation.explanation, time: item.created_at, value: item, category: conflictCategory(item.kind) };
  });
  const small: AttentionItem[] = data.extractionAudits.flatMap(audit => (audit.smallReviews ?? []).filter((item: any) => item.status === "pending").map((item: any) => ({
    id: `small:${audit.id}:${item.id}`, type: "small" as const, title: item.kind === "recognition" ? `${item.holder} → ${item.subject}` : item.text,
    summary: item.kind === "recognition" ? recognitionNameSummary(item) : (item.sourceChoiceCount ?? item.sourceChoices?.length) > 1 ? "같은 대사의 원문이 여러 곳에 있어요" : item.canKeep ? "확인된 원문이 있어요" : "원문과 글자가 조금 달라요", time: audit.updatedAt,
    category: item.kind === "recognition" ? "이름·호칭" : item.kind === "dialogue" ? "대사" : "발췌", value: {...item, auditId: audit.id},
  })));
  const all = [...audits, ...duplicates, ...conflictsPending, ...small].sort((left, right) => Number(right.time ?? 0) - Number(left.time ?? 0));
  if (!all.length) return `<div class="attention">${pageHeader("확인 필요", "")}${empty("확인할 기록이 없어요", "새로 확인이 필요한 기록이 생기면 여기에 모여요.")}</div>`;
  const visible = view.filter === "all" ? all : all.filter((item) => item.type === view.filter);
  const selected = visible.find((item) => item.id === view.selectedId) ?? visible[0];
  const labels: Record<AttentionItem["type"], string> = { audit: "재검수", duplicate: "상태 확인", conflict: "충돌", small: "작은 확인" };
  const count = (type: AttentionFilter) => type === "all" ? all.length : all.filter((item) => item.type === type).length;
  const filterBar = filters(([["all", "전체"], ["duplicate", "상태 확인"], ["conflict", "충돌"], ["audit", "재검수"], ["small", "작은 확인"]] as Array<[AttentionFilter, string]>)
    .map(([key, label]) => ({ label, pressed: view.filter === key, count: count(key), action: "attention-filter", data: { filter: key } })), "확인 항목 필터");
  const renderAttentionRows = (items: AttentionItem[]) => items.map((item) => `<button type="button" class="row${item.type === "small" ? " row--small" : ""}" data-action="select-attention" data-id="${escapeHtml(item.id)}" data-attention-row${item.id === selected?.id ? ' aria-current="true"' : ""}>${item.type === "small" ? smallReviewMark(item.value) : ""}<div class="row__slug"><b>${escapeHtml(item.category ?? labels[item.type])}</b><span>${escapeHtml(formatRelativeTime(item.time))}</span></div><div class="row__title">${escapeHtml(item.title)}</div><div class="row__sub">${escapeHtml(item.summary)}</div></button>`).join("");
  const urgent = visible.filter(item => item.type !== "small"), optional = visible.filter(item => item.type === "small");
  const rows = `${urgent.length ? `<section aria-label="먼저 봐 주세요"><h3 class="sec">먼저 봐 주세요</h3>${renderAttentionRows(urgent)}</section>` : ""}
    ${optional.length ? `<section class="review-small__list" aria-label="작은 확인"><h3 class="sec">작은 확인 · 기억은 이미 저장됐어요</h3>${renderAttentionRows(optional)}
    <div class="review-small__bulk">${optional.some(item => item.value.kind !== "recognition" && item.value.canKeepAsWritten) ? btn("모두 그대로 남기기", {kind: "primary", action: "resolve-small-review-bulk", data: {resolution: "keep_as_written"}}) : ""}${btn("모두 빼기", {kind: "quiet", action: "resolve-small-review-bulk", data: {resolution: "discard"}})}</div><p class="review-small__calm">작은 확인은 그대로 두어도 괜찮아요. 고르기 전까지는 기억 검색과 메인 모델 전달에서 빠져 있어요.</p></section>` : ""}`;
  const back = `<div class="reader__bar"><button type="button" class="back hit" data-action="attention-back">${icon("back")}<span>목록</span></button></div>`;
  const technical = (key: string, body: string) => fold("기술 세부정보", `<pre class="packet">${body}</pre>`, { role: "section", preserveKey: `attention-technical:${key}` });
  let detail = empty("확인이 필요한 항목이 없어요", "RCM이 스스로 판단하지 못한 기록이 생기면 여기에 모여요.");
  const detailOwner = selected?.type === 'small' ? data.extractionAudits.find(audit => audit.id === selected.value.auditId) : selected?.value;
  if (detailOwner?.detailsLoaded === false) {
    detail = detailOwner.detailError ? notice(detailOwner.detailError,{tone:'cut'}) + btn('다시 시도',{action:'retry-attention-detail',data:{id:selected!.id}}) : empty('불러오는 중이에요','');
  } else if (selected?.type === "small") {
    detail = smallReviewDetail(selected.value, back);
  } else if (selected?.type === "audit") {
    const item = selected.value, draft = item.draft ?? {};
    const counts = `기억 ${(draft.memories ?? []).length}개 · 상태 후보 ${(draft.stateObservations ?? []).length}개`;
    const ordinals = (item.evidenceReview?.sourceMessages ?? []).map((source: any) => Number(source.ordinal) + 1);
    const minOrd = ordinals.length ? Math.min(...ordinals) : 0;
    const maxOrd = ordinals.length ? Math.max(...ordinals) : 0;
    const sourceRange = ordinals.length ? (minOrd === maxOrd ? `${minOrd}번째 메시지` : `${minOrd}–${maxOrd}번째 메시지`) : `${(item.sourceMessageIds ?? []).length}개 메시지`;
    detail = `<article class="reader">${back}<div class="frame__slug"><b>재검수</b></div><h2 class="reader__title">${escapeHtml(selected.title)}</h2><p class="sub">${item.evidenceReview?.blocking === false ? "확인되지 않은 발췌만 제외했어요. 기억과 후속 처리는 계속 사용할 수 있어요." : "미해결 후보는 보존되어 있어요. 마지막 확정 기억으로 대화를 계속할 수 있어요."}</p>${!item.evidenceReview?.issues?.length && item.error ? notice(`재검수 요청 실패 · ${item.error}`, { tone: "cut" }) : ""}<dl class="kv"><dt>원문 범위</dt><dd>${escapeHtml(sourceRange)}</dd><dt>적용된 기억</dt><dd>${Number(item.evidenceReview?.appliedMemories ?? 0)}개</dd><dt>보존된 초안</dt><dd>${escapeHtml(counts)}</dd><dt>시도</dt><dd>${Number(item.attempts ?? 1)}회</dd></dl>${renderEvidenceIssues(item)}${technical(String(item.id), escapeHtml(JSON.stringify(draft, null, 2)))}<div class="decide">${btn("다시 확인 · 보조 모델 호출", { kind: "primary", icon: "refresh", action: "retry-extraction-audit", data: { id: String(item.id) } })}</div></article>`;
  } else if (selected?.type === "duplicate") {
    const item = selected.value, incoming = item.incoming ?? {};
    const stateKind = item.itemKind === "world_fact" ? "세계 사실" : item.itemKind === "character_belief" ? "인물의 인식" : item.itemKind === "promise_event" ? "약속" : "상태";
    const target = reconciliationTarget(item);
    const canonical = incoming.content ?? incoming.value ?? incoming.title ?? JSON.stringify(incoming);
    const candidateCopy = target?.value?.content ?? target?.value?.value ?? target?.value?.title ?? "비교할 기존 기록을 특정하지 못했어요.";
    const incomingTranslation = translations.get(`reconciliation:${item.id}:incoming`), candidateTranslation = translations.get(`reconciliation:${item.id}:candidate`);
    const editFields = item.itemKind === "memory"
      ? `${field({ id: `recon-title-${escapeHtml(item.id)}`, label: "제목", control: `<input id="recon-title-${escapeHtml(item.id)}" class="input" name="canonicalTitle" value="${escapeHtml(incoming.title ?? "")}">` })}${field({ id: `recon-content-${escapeHtml(item.id)}`, label: "내용", control: `<textarea id="recon-content-${escapeHtml(item.id)}" class="textarea" name="canonicalContent">${escapeHtml(incoming.content ?? "")}</textarea>` })}`
      : field({ id: `recon-value-${escapeHtml(item.id)}`, label: "내용", control: `<textarea id="recon-value-${escapeHtml(item.id)}" class="textarea" name="canonicalValue">${escapeHtml(incoming.value ?? incoming.content ?? "")}</textarea>` });
    const id = String(item.id), targetId = String(target?.id ?? "");
    const mergeLabel = item.itemKind === "promise_event" ? "기존 약속에 반영" : "기존 상태에 근거 추가";
    const distinctLabel = item.itemKind === "promise_event" ? "별도 약속으로 보존" : "둘 다 유지";
    detail = `<article class="reader">${back}<div class="frame__slug"><b>${stateKind}</b></div><h2 class="reader__title">${escapeHtml(selected.title)}</h2><p class="sub">${escapeHtml(selected.summary)}</p><div class="cmp"><div><div class="lab">지금 기록</div><p>${displayText(String(candidateCopy), candidateTranslation, display)}</p></div><div class="new"><div class="lab">새로 들어온 기록</div><p>${displayText(String(canonical), incomingTranslation, display)}</p></div></div>${fold("새 기록 내용 편집", `<form class="form reconciliation-edit" data-review-id="${escapeHtml(item.id)}">${editFields}<p class="sub">편집한 내용은 아래에서 고른 처리에만 적용돼요.</p></form>`, { preserveKey: `recon-edit:${id}`, className: "fold--reconciliation-edit" })}<div class="decide">${btn("새 기록 버리기", { kind: "danger", action: "resolve-reconciliation", data: { resolution: "discard", id } })}${btn("새 기록으로 바꾸기", { kind: "secondary", action: "resolve-reconciliation", data: { resolution: "update", id, targetId }, disabled: !target })}${btn(distinctLabel, { kind: "secondary", action: "resolve-reconciliation", data: { resolution: "distinct", id } })}${btn(mergeLabel, { kind: "primary", action: "resolve-reconciliation", data: { resolution: "merge", id, targetId }, disabled: !target })}</div></article>`;
  } else if (selected?.type === "conflict") {
    const item = selected.value, presentation = describeConflict(item);
    const assertionConflict = item.kind === "assertion" || item.kind === "unattributed_claim";
    const id = String(item.id);
    const actions = item.kind === "recognition_auto_protected" ? protectedRecognitionActions(id) : assertionConflict
      ? `${btn("새 사실로 채택", { kind: "primary", action: "resolve-conflict", data: { id, resolution: "accept_incoming" } })}${btn("새 사실 버리기", { kind: "danger", action: "resolve-conflict", data: { id, resolution: "keep_existing" } })}`
      : `${presentation.allowKeepExisting ? btn("기존 값 유지", { kind: "secondary", action: "resolve-conflict", data: { id, resolution: "keep_existing" } }) : ""}${btn(item.kind === "static_projection_changed" ? "변경 확인" : "확인 완료", { kind: "primary", action: "resolve-conflict", data: { id, resolution: "acknowledged" } })}`;
    detail = `<article class="reader">${back}<div class="frame__slug"><b>${escapeHtml(conflictCategory(item.kind))}</b></div><h2 class="reader__title">${escapeHtml(presentation.title)}</h2><p class="sub">${escapeHtml(presentation.explanation)}</p>${presentation.changes.length ? `<h3 class="sec">달라진 내용</h3><ul class="beats">${presentation.changes.map((change) => `<li>${escapeHtml(change)}</li>`).join("")}</ul>` : ""}${technical(id, `existing: ${escapeHtml(item.existing_json)}\nincoming: ${escapeHtml(item.incoming_json)}`)}<div class="decide">${actions}</div></article>`;
  }
  const list = `<div class="listcol"><div class="tl-tools"><label class="search">${icon("search")}<span class="sr-only">확인 항목 검색</span><input class="input" type="search" data-action="attention-search" value="${escapeHtml(view.query)}" placeholder="제목과 내용 검색"></label></div>${filterBar}<div class="tl-rows" data-preserve-scroll="attention-list">${rows || (view.filter === "all" ? empty("확인할 기록이 없어요", "새로 확인이 필요한 기록이 생기면 여기에 모여요.") : empty("이 필터에는 확인할 항목이 없어요", "다른 필터를 골라 봐 주세요."))}<div data-attention-search-empty hidden>${empty("검색 결과가 없어요", "다른 단어로 찾아봐 주세요.")}</div></div></div>`;
  return `<div class="attention${view.mobileDetail && selected ? " is-detail" : ""}">${pageHeader("확인 필요", "")}<div class="split">${list}<div class="readercol" data-attention-detail="${escapeHtml(selected?.id ?? '')}" data-preserve-scroll="reader:attention:${escapeHtml(selected?.id ?? "")}">${detail}</div></div></div>`;
}

const memoryToolRegistrationLabels = {
  unavailable: "플러그인 통신 API 없음", pending: "등록 확인 중", registered: "등록 확인됨",
  retrying: "등록 미확인 · 대기 중 자동 재시도", paused: "요청 처리 중 · 자동 재등록 대기", disabled: "사용 안 함",
};

export function pluginDiagnosticSummary(state: RuntimeState, data: DashboardData): string {
  // Export only typed metadata and product-owned event codes, never log prose.
  const version = (value: unknown) => typeof value === "string" && /^\d+\.\d+\.\d+$/.test(value) ? value : "unknown";
  const registration = state.memoryToolRegistration;
  const count = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
  return JSON.stringify({
    diagnosticVersion: 2, capturedAt: new Date().toISOString(),
    pluginVersion: RCM_PLUGIN_VERSION, serverVersion: version(data.health?.version), apiRevision: RCM_API_REVISION,
    serverApiRevision: Number.isSafeInteger(data.health?.apiRevision) ? data.health?.apiRevision : undefined,
    prepareFailures: (state.prepareFailures ?? []).flatMap(row => safePrepareFailure(row) ?? []),
    failureHistoryStored: state.prepareFailuresStorageError !== true,
    serverConnected: data.health?.ok === true, memoryToolsEnabled: state.settings.memoryToolsEnabled,
    providerManager: {
      status: !state.settings.memoryToolsEnabled ? "disabled" : ["registered", "retrying", "unavailable", "disabled", "pending", "paused"].includes(registration?.status ?? "") ? registration!.status : "unknown",
      consecutiveFailures: Number.isSafeInteger(registration?.failures) && registration!.failures >= 0 ? registration!.failures : 0,
    },
    recentLogs: Object.fromEntries(["info", "warn", "error"].map(level => [level, state.logs.filter(log => log.level === level).length])),
    processingEngine: ["risu", "server"].includes(state.settings.extractionEngine) ? state.settings.extractionEngine : "unknown",
    workerPaused: state.settings.workerPaused === true,
    activitySnapshot: {
      activeChatAvailable: Boolean(state.current?.chatId), dashboardOpen: state.dashboardOpen === true,
      mainGenerationTracked: Boolean(state.mainGeneration), preparingMemory: Boolean(state.pendingPrepare),
      statusReady: state.activityReady === true, statusStale: state.statusStale === true,
      connectionIssue: Boolean(state.serverConnectionIssue), statusError: Boolean(state.activityStatusError),
      workerBusy: state.workerBusy === true, currentJob: Boolean(state.currentJob),
      workerAttention: Boolean(state.settings.workerAttention), lineageOperation: Boolean(currentLineageOperation(state)),
      episodeTracked: Boolean(state.episodeActivity), upgradeBlocked: Boolean(state.upgradeBlocked || state.statusSummary?.upgrade?.lock),
      activeCalls: count(state.serverWorker?.activeCalls), queuedJobs: count(state.statusSummary?.queuedJobs),
      pendingEmbeddings: count(state.statusSummary?.pendingEmbeddings),
    },
    recentErrors: state.logs.flatMap(log => {
      if (log.level !== "warn" && log.level !== "error") return [];
      const diagnostic = shareDiagnostic(log.diagnostic);
      const safe = shareLog(log);
      return [{ at: supportTime(log.at), level: safe.level, ...(diagnostic ?? { event: safe.event, reason: safe.reason }) }];
    }).slice(0, 30),
    failedJobs: supportJobs(data.jobs),
    logs: state.logs.slice(0, 50).map(shareLog),
  }, null, 2);
}

export function operations(state: RuntimeState, data: DashboardData, processingView: ProcessingView = createProcessingView()): string {
  // These jobs only anchor inherited review records; they never ran a call.
  data = { ...data, jobs: data.jobs.filter(job => parseJson<Record<string, unknown>>(job.payload_json, {}).inheritedReview !== true) };
  const serverMode = state.settings.extractionEngine === "server";
  const chatEnabled = state.current ? isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId) : false;
  const serverWorker = state.serverWorker ?? data.health?.serverWorker;
  const failedCount = data.jobs.filter((job) => job.status === "failed").length;
  const failedEmbeddings = state.statusSummary?.failedEmbeddings ?? 0;
  const blockingFailed = data.jobs.filter((job) => job.status === "failed" && job.type === "extract").length;
  const queued = data.jobs.filter((job) => ["queued", "leased"].includes(job.status)).length;
  const removableCount = data.jobs.filter((job) => ["queued", "failed"].includes(job.status) || (job.status === "leased" && Number(job.leased_until) < Date.now())).length;
  const isUnresolvedJob = (job: any): boolean => ['queued','leased','failed'].includes(job.status);
  const byKind = (jobs: any[]): Map<string, any[]> => {
    const groups = new Map<string, any[]>();
    for (const job of jobs) {
      const label = operationLabel(job.type);
      groups.set(label,[...(groups.get(label) ?? []),job]);
    }
    return groups;
  };
  const failureRows = (state.prepareFailures ?? []).flatMap(row => safePrepareFailure(row) ?? []).map(failure =>
    `<li class="entry"><span class="entry__k">기억 준비 실패</span><div class="entry__v">${escapeHtml(prepareFailureLabel(failure))}<small>${escapeHtml(formatTime(failure.at))}</small></div></li>`).join("");
  const logs = state.logs.map((log) => `<li class="entry"><span class="entry__k">${escapeHtml(log.level)}</span><div class="entry__v">${escapeHtml(log.message)}${log.level !== "info" && (log.diagnostic || log.detail) ? `<small class="diagnostic-reason">${escapeHtml([diagnosticReason(log.diagnostic), log.detail].filter(Boolean).join(" · "))}</small>` : ""}<small>${escapeHtml(formatTime(log.at))}</small></div></li>`).join("");
  const workerAction = state.settings.workerPaused
    ? btn("처리 재개", { kind: failedCount + failedEmbeddings ? "secondary" : "primary", action: "resume-worker" })
    : btn(serverMode ? "즉시 일시정지" : "현재 호출 후 일시정지", { kind: "secondary", action: "pause-worker" });
  const drainAction = !serverMode && !state.settings.workerPaused && !state.workerBusy && data.jobs.some((job) => job.status === "queued")
    ? btn("지금 처리", { kind: failedCount + failedEmbeddings ? "secondary" : "primary", action: "drain-worker" })
    : "";
  const workerState = serverMode
    ? serverWorker?.state === "running"
      ? `기억을 정리하고 있어요 · 호출 ${serverWorker.activeCalls}개 진행 중`
      : serverWorker?.state === "faulted" ? `서버 오류로 중단 · ${serverWorker.lastError ?? "원인 미상"}`
        : state.settings.workerPaused ? "일시정지했어요. 진행 중이던 호출을 멈추고 새 정리는 시작하지 않아요."
          : "Risu가 열려 있는 동안 새 대화를 정리해요."
    : state.currentJob
    ? `메시지 ${state.currentJob.sourceMessageCount}개를 정리하고 있어요 · 시도 ${state.currentJob.attempt}/3`
    : state.settings.workerPaused ? "일시정지했어요. 다시 시작할 때까지 새 정리를 하지 않아요." : state.workerBusy ? "다음 정리를 확인하고 있어요." : "새 대화가 모이면 정리해요.";
  const menuItems: MenuItem[] = [
    ...(data.cancelledMessages ? [{ label: `취소 원문 ${data.cancelledMessages}건 복구`, icon: "refresh", action: "restore-cancelled", disabled: !chatEnabled }] : []),
  ];
  const completedCount = Math.max(data.completedProcessingJobs ?? 0,data.jobs.filter((job) => ["done", "completed", "cancelled", "superseded"].includes(job.status)).length);
  const activeJobCount = data.jobs.filter(isUnresolvedJob).length;
  if (completedCount) menuItems.push({ label: `완료 기록 ${completedCount}건 정리`, icon: "check", action: "clear-completed-jobs" });
  if (removableCount) menuItems.push({ label: `대기열 ${removableCount}건 삭제`, icon: "delete", action: "delete-queue", danger: true });
  const serverUnavailable = !data.health?.ok;
  const modelMissing = !serverUnavailable && auxiliaryModelMissing({ ...state, serverWorker });
  const embeddingMissing = !serverUnavailable && data.health?.embedding?.configured === false;
  const workerFaulted = serverMode && serverWorker?.state === "faulted";
  const stalled = blockingFailed > 0 && !state.settings.workerPaused && !serverUnavailable && !workerFaulted;
  const otherChatJob = serverMode && otherChatMemoryWork(state, serverWorker);
  const processingCurrent = serverMode ? serverWorker?.state === "running" && !otherChatJob : state.workerBusy;
  const operationTone = !chatEnabled || serverWorker?.chatHeld ? "is-paused" : serverUnavailable ? "is-error" : modelMissing ? "is-paused" : state.settings.workerPaused ? "is-paused" : workerFaulted || stalled || failedEmbeddings ? "is-error" : processingCurrent ? "is-running" : "is-idle";
  const operationTitle = !chatEnabled || serverWorker?.chatHeld ? "일시정지됨" : serverUnavailable ? "서버 연결 확인 필요" : modelMissing ? "설정 필요" : state.settings.workerPaused ? "일시정지됨" : workerFaulted ? "처리 오류" : stalled ? "멈춤" : failedEmbeddings ? "검색 색인 실패" : otherChatJob ? "다른 채팅 기억 처리 중" : processingCurrent ? "기억 처리 중" : "정상 작동";
  const failedKinds = [...byKind(data.jobs.filter(job => job.status === "failed"))].map(([kind, jobs]) => `${kind} ${jobs.length}건`);
  if (failedEmbeddings) failedKinds.push(`검색 색인 ${failedEmbeddings}건`);
  const failureCopy = queued && stalled ? `실패한 작업 ${failedCount}건 때문에 뒤의 ${queued}건이 기다리고 있어요.` : `${failedKinds.join("과 ")}이 실패했어요.`;
  const operationCopy = !chatEnabled || serverWorker?.chatHeld ? CHAT_WORK_HELD_MESSAGE : serverUnavailable ? (data.error || "RCM 서버 상태를 확인할 수 없어요.") : modelMissing ? MODEL_SETUP_DETAIL : failedCount + failedEmbeddings > 0 ? failureCopy : workerState;
  const progress = data.coldStartProgress;
  const retryAction = failedCount + failedEmbeddings ? btn(`실패 ${failedCount + failedEmbeddings}건 다시 시도`, { kind: "primary", action: "retry-failed", disabled: !chatEnabled }) : "";
  const organizeAction = btn("기억 정리·압축", { kind: "secondary", action: "organization-open", disabled: !chatEnabled });
  const pageActions = `${workerAction}${drainAction}${retryAction}${organizeAction}${menuItems.length ? menu({ label: "처리 작업", items: menuItems }) : ""}`;
  const progressNotice = progress?.backfillRunId && !progress.acknowledged ? fold('과거 대화 처리 상태',
    `<dl class="kv"><dt>기억 / 세부</dt><dd>${progress.memories} / ${progress.details}</dd><dt>대화 정리</dt><dd>${progress.processedGroups}/${progress.totalGroups}</dd><dt>마지막 장부 대조</dt><dd>${progress.ledgerProcessed ?? 0}/${progress.ledgerTotal ?? 0}</dd><dt>관계 상태</dt><dd>${progress.relationshipProcessed ?? 0}/${progress.relationshipTotal ?? 0}</dd><dt>줄거리</dt><dd>${progress.storyProcessed ?? 0}/${progress.storyTotal ?? 0}</dd></dl>${progress.runComplete ? `<div class="decide">${btn('확인',{kind:'primary',action:'acknowledge-backfill',data:{runId:progress.backfillRunId}})}</div>` : ''}`,
    {role:'section',preserveKey:'processing-run-status'}) : '';
  const stateTone = operationTone === "is-error" ? "bad" : operationTone === "is-idle" ? "ok" : operationTone === "is-running" ? "run" : "wait";
  return `<div class="operations" data-preserve-scroll="operations-page">${pageHeader("작업 기록", "")}
    ${state.episodeActivity?.status === "holding" ? homeMessage({ title: "이전 수동 보류가 남아 있어요", bodyHtml: '<p>기억 정리에서 보류를 해제할 수 있어요. 이미 처리된 기억은 그대로 유지돼요.</p>', actionsHtml: btn("기억 정리·압축 열기", { kind: "secondary", action: "organization-open" }), tone: "warning" }) : ""}
    ${workerAttentionNotice(state)}
    ${`<div class="opstate"><div class="opstate__head"><span class="wg-pill wg-pill--${stateTone}"><i class="${stateTone === "run" ? "wait" : stateTone}" aria-hidden="true"></i>${escapeHtml(operationTitle)}</span><span class="n">${activeJobCount ? `진행 ${activeJobCount}개` : completedCount ? `완료 기록 ${completedCount}개` : "대기열 비어 있음"}</span></div><p class="sub">${escapeHtml(operationCopy)}</p>${modelMissing ? btn("모델 설정 열기", { kind: "quiet", action: "tab", data: { tab: "settings", settingsSection: "model" } }) : ""}<div class="opstate__acts">${pageActions}</div></div>`}
    ${embeddingMissing ? `<p class="sub">${EMBEDDING_SETUP_DETAIL}</p>${btn("검색 임베딩 설정 열기", { kind: "quiet", action: "embedding-settings" })}` : ""}
    ${renderProcessingHistory(processingView)}
    ${progressNotice}
    ${fold("고급 진단 · 이 기기의 플러그인 기록", `<section><h3 class="sec">현재 상태</h3><ul class="entries"><li class="entry"><span class="entry__k">도구 연결</span><div class="entry__v">Provider Manager · ${!state.settings.memoryToolsEnabled ? memoryToolRegistrationLabels.disabled : state.memoryToolRegistration ? memoryToolRegistrationLabels[state.memoryToolRegistration.status] : "등록 상태 확인 전"}</div></li></ul></section><section><div class="diagnostic-heading"><h3 class="sec">플러그인 기록</h3><div class="diagnostic-actions"><button type="button" class="iconbtn hit" data-action="copy-plugin-diagnostics" aria-label="진단 정보 복사" title="버전·실패 단계·오류 코드를 복사해요. 채팅과 기억 내용은 포함하지 않아요.">${icon("copy")}</button><button type="button" class="iconbtn hit" data-action="clear-plugin-logs" aria-label="기록 비우기">${icon("delete")}</button></div></div><p class="sub">최근 기억 준비 실패 20건은 새로고침 후에도 확인할 수 있어요. 진단 정보 복사를 눌러 제보해 주세요.</p>${state.prepareFailuresStorageError ? '<p class="sub">실패 기록을 기기에 보관하지 못했어요. 새로고침 전에 진단 정보를 복사해 주세요.</p>' : ""}<ul class="entries">${failureRows}</ul><ul class="entries">${logs || '<li class="entry"><div class="entry__v">런타임 로그가 없어요.</div></li>'}</ul></section>`, { role: "section", preserveKey: "operations-diagnostics" })}</div>`;
}

export function acknowledgeBackfillLocally(data: DashboardData, runId: string): boolean {
  if (!data.coldStartProgress || data.coldStartProgress.backfillRunId !== runId) return false;
  data.coldStartProgress.acknowledged = true;
  return true;
}

const normalizeBotName = (value: unknown): string => String(value ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();

function unusedChatCopyIds(data: DashboardData, currentChatId?: string): string[] {
  return data.adminChats.filter(chat => chat.engagedAt === null && chat.id !== currentChatId).map(chat => String(chat.id));
}

function confirmationPanel(chat: any, confirmation?: DataConfirmation): string {
  if (!confirmation || confirmation.chatId !== chat.id) return "";
  const action = confirmation.action;
  const chatId = String(chat.id);
  const title = action === "rebuild" ? "원문 장부에서 다시 만들까요?" : "RCM 기록을 완전히 삭제할까요?";
  const detail = action === "rebuild"
      ? `초기 설정과 기억을 모두 비우고, 설정 재료를 다시 골라 처음부터 만들어요. 직접 수정·보호한 기록과 삭제 이력도 초기화돼요. 원문은 유지하며 서버에 보존된 /del 이전 원문 ${Number(chat.clientPrunedMessages ?? 0).toLocaleString()}개도 포함해요.${chat.pendingMemoryLanguage ? ` 기억 정본 언어도 ${String(chat.pendingMemoryLanguage).toUpperCase()}로 적용돼요.` : ""}`
      : `원문 ${Number(chat.messages ?? 0).toLocaleString()}개, 기억 ${Number(chat.memories ?? 0).toLocaleString()}개와 계보 대응표를 제거해요. RCM ZIP 백업 외에는 복구할 수 없어요.`;
  const check = action === "delete" ? `<label class="check"><input type="checkbox" data-action="ack-delete" data-chat-id="${escapeHtml(chatId)}"${confirmation.acknowledged ? " checked" : ""}><span>RCM 원문 장부도 삭제됨을 이해했어요</span></label>` : "";
  const buttons = `${btn("취소", { kind: "quiet", action: "cancel-data-operation" })}${action === "delete" ? btn("먼저 ZIP 백업", { kind: "secondary", icon: "download", action: "export-chat-backup", data: { chatId } }) : ""}${btn(action === "rebuild" ? "다시 만들기 시작" : "RCM 기록 삭제", { kind: action === "delete" ? "danger-solid" : "primary", action: "confirm-data-operation", data: { operation: action, chatId }, disabled: action === "delete" && !confirmation.acknowledged })}`;
  return `<div class="confirm${action === "delete" ? " is-danger" : ""}" role="alert"><b>${title}</b><p class="sub">${escapeHtml(detail)}</p>${check}<div class="decide">${buttons}</div></div>`;
}

export function dataManagement(state: RuntimeState, data: DashboardData, view: DataViewState, translations: TranslationView): string {
  const operation = currentLineageOperation(state);
  if (state.current?.chatId === data.chatId && state.statusSummary?.lineage) data = {...data,lineage:state.statusSummary.lineage};
  const lineageNotice = lineagePanel(data, operation);
  const operationNotice = operation && (operation.kind !== 'select' || !lineageNotice)
    ? `<section class="lineage-operation" data-lineage-state="${operation.status}" aria-busy="${operation.status === 'running'}">${lineageOperationNotice(state, operation)}</section>` : '';
  const localByChat = new Map(view.inventory.map((item) => [item.chatId, item]));
  const deletedChats = deletedHostChats(state, data, view);
  const deletedIds = new Set(deletedChats.map(chat => chat.id));
  const currentChatId = state.current?.chatId;
  const currentCharacterId = state.current?.characterId;
  const serverHasCurrent = Boolean(state.current && data.adminChats.some((chat) => chat.id === state.current!.chatId));
  const visibleChats = serverHasCurrent || !state.current ? data.adminChats : [...data.adminChats, {
    id: state.current.chatId,
    characterId: state.current.characterId,
    characterName: state.current.characterName,
    chatTitle: state.current.chatTitle,
    updatedAt: 0,
    messages: 0,
    memories: 0,
    relationships: 0,
    assertions: 0,
    beliefs: 0,
    promises: 0,
    pendingReviews: 0,
    pendingConflicts: 0,
    approximateBytes: 0,
    serverRegistered: false,
  }];
  const classify = (chat: any): "current" | "other" => chat.characterId === currentCharacterId ? "current" : "other";
  const query = view.query.trim().toLocaleLowerCase();
  const listedChats = visibleChats.filter(chat => chat.id === currentChatId || chat.engagedAt !== null);
  const filtered = listedChats.filter((chat) => (view.filter === "all" || classify(chat) === view.filter)
    && (!query || `${chat.characterName} ${chat.chatTitle} ${chat.id}`.toLocaleLowerCase().includes(query)))
    .sort((left, right) => Number(right.characterId === currentCharacterId) - Number(left.characterId === currentCharacterId)
      || normalizeBotName(left.characterName).localeCompare(normalizeBotName(right.characterName), ["ko", "en"], { numeric: true })
      || Number(right.id === state.current?.chatId) - Number(left.id === state.current?.chatId)
      || String(left.chatTitle ?? "").localeCompare(String(right.chatTitle ?? ""), ["ko", "en"], { numeric: true })
      || Number(right.updatedAt ?? 0) - Number(left.updatedAt ?? 0));
  const titleOf = (chat: any): string => localByChat.get(chat.id)?.chatTitle || state.current?.chatTitles?.[chat.id] || (state.current?.chatId === chat.id ? state.current?.chatTitle : "") || chat.chatTitle || "제목 없음";
  const botOf = (chat: any): string => String(localByChat.get(chat.id)?.characterName || chat.characterName || chat.characterId || "봇 이름 없음");
  // One row; `family` adds where a child came from and the 지금/새로 시작 tags.
  const chatRow = (chat: any, family?: { parent?: any; rootTitle: string; kid: boolean }) => {
    const registered = chat.serverRegistered !== false;
    const local = localByChat.get(chat.id);
    const chatId = String(chat.id);
    const titleText = titleOf(chat);
    const botName = botOf(chat);
    const sourceCount = local?.messageCount ?? (state.current?.chatId === chat.id ? state.current?.sourceMessageCount : undefined);
    const parentTitle = family?.parent ? titleOf(family.parent) : chat.lineage?.parentTitle ?? chat.lineage?.parentChatId ?? "원본";
    const copied = chat.lineage?.kind === "copy" || chat.lineage?.kind === "pruned_copy";
    const fork = chat.lineage?.forkOrdinal;
    const from = !family ? parentTitle : family.parent && titleOf(family.parent) === family.rootTitle ? "원본" : familyShortTitle(parentTitle, family.rootTitle);
    const fromText = chat.lineage?.status !== "inherited" ? "" : copied ? `${from} 복사` : `${from}에서${fork === undefined ? "" : ` · ${(fork + 1).toLocaleString()}번째`}`;
    // Inside a family the origin leads the meta line; elsewhere (search hits, a deleted parent) it gets its own line.
    const inherited = fromText && !family?.kid ? `<small class="chatrow__from">${escapeHtml(fromText)}</small>` : "";
    const tags = `${state.current?.chatId === chat.id ? '<span class="chatrow__tag chatrow__tag--now">지금 채팅</span>' : ""}${["independent", "reverted"].includes(chat.lineage?.status) ? '<span class="chatrow__tag">새로 시작</span>' : ""}${deletedIds.has(chat.id) ? '<span class="chatrow__tag chatrow__tag--gone">Risu에서 삭제됨</span>' : ""}`;
    const glyph = family?.kid ? `<span class="chatrow__glyph" aria-hidden="true">${icon(copied ? "copy" : "branch")}</span>` : "";
    const diagnostics = (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) && data.health?.capabilities?.retrievalDiagnostics === true
      ? [{ label: chat.retrievalDiagnosticsEnabled === true ? "진단 기록 끄기" : "진단 기록 켜기", icon: "settings", action: "toggle-retrieval-diagnostics", data: { chatId, enabled: String(chat.retrievalDiagnosticsEnabled === true) } }]
      : [];
    const actions = registered ? menu({ label: `${botName} · ${titleText} 더보기`, title: `${botName} · ${titleText}`, items: [
      { label: "이 채팅 백업", icon: "download", action: "export-chat-backup", data: { chatId }, disabled: Boolean(view.backupExportPhase) },
      ...diagnostics,
      ...(state.current && chat.id !== state.current.chatId ? [{ label: "현재 채팅으로 기억 가져오기", icon: "arrow-right", action: "inherit-from-chat", data: { chatId }, disabled: operation?.status === 'running' }] : []),
      { label: "다시 만들기", icon: "refresh", action: "open-data-operation", data: { operation: "rebuild", chatId } },
      { label: "RCM 기록 삭제", icon: "delete", action: "open-data-operation", data: { operation: "delete", chatId }, danger: true },
    ] }) : '<span class="sub">RCM 서버 미등록</span>';
    // Keep the row focused on the records and actions people manage.
    const unsynced = sourceCount === undefined ? 0 : Math.max(0, Number(sourceCount) - Number(chat.messages ?? 0));
    const attention = Number(chat.pendingReviews ?? 0) + Number(chat.pendingConflicts ?? 0);
    const memoryCount = Number(chat.memories ?? 0);
    const meta = [
      family?.kid ? fromText : "",
      `${chat.id === currentChatId && !memoryCount ? "기억 없음" : `기억 ${memoryCount.toLocaleString()}`} · 관계 ${Number(chat.relationships ?? 0)}`,
      registered ? `갱신 ${formatRelativeTime(chat.updatedAt)}` : "",
    ].filter(Boolean).map(escapeHtml).join(" · ");
    const flags = [
      unsynced ? `<span class="chatrow__flag">원문 ${unsynced.toLocaleString()}개 미동기화</span>` : "",
      attention ? `<span class="chatrow__flag">확인 필요 ${attention}</span>` : "",
    ].join("");
    return `<div class="chat${family?.kid ? " chat--kid" : ""}${state.current?.chatId === chat.id ? " is-current" : ""}" data-data-row><div class="chatrow">${glyph}<div class="chatrow__main"><b>${escapeHtml(titleText)}${tags}</b>${inherited}<span class="chatrow__meta">${meta}</span>${flags}</div><div class="chatrow__acts">${actions}</div></div>${confirmationPanel(chat, view.confirmation)}</div>`;
  };
  // Bots keep their order; inside a bot, each original chat leads its branches and copies, folded one level deep.
  // A search shows plain matching rows so a hit is never hidden inside a closed family.
  const bots = new Map<string, { name: string; chats: any[] }>();
  for (const chat of filtered) {
    const id = String(chat.characterId ?? "").trim();
    const key = id ? `character:${id}` : `chat:${chat.id}`;
    const group = bots.get(key) ?? { name: botOf(chat), chats: [] };
    group.chats.push(chat);
    bots.set(key, group);
  }
  const rows = [...bots.values()].map(({ name: bot, chats }) => `<h2 class="sec chats__bot">${escapeHtml(bot)} <span class="n">채팅 ${chats.length}개 · ${escapeHtml(String(chats[0].characterId || chats[0].id).slice(-6))}</span></h2>${query ? chats.map((chat) => chatRow(chat)).join("") : chatFamilies(chats, state.current?.chatId).map(({ root, members }) => {
    const rootTitle = titleOf(root);
    if (!members.length) return `<div class="fam">${chatRow(root)}</div>`;
    const open = root.id === state.current?.chatId || members.some(({ chat }) => chat.id === state.current?.chatId);
    return `<div class="fam">${chatRow(root)}<details class="fam__fold" data-preserve-open="data-family:${escapeHtml(String(root.id))}"${open ? " open" : ""}><summary><span>분기·복사 ${members.length}개</span><span class="chev" aria-hidden="true">${icon("chevron")}</span></summary>${members.map(({ chat, parent }) => chatRow(chat, { parent, rootTitle, kid: true })).join("")}</details></div>`;
  }).join("")}`).join("");
  const unusedChatIds = unusedChatCopyIds(data, currentChatId);
  const cleanupFormId = "cleanup-opened-chats-form";
  const unusedChatScope = JSON.stringify(unusedChatIds);
  const inventoryLabel = view.inventoryStatus === "loading" ? "Risu에서 지워진 채팅 찾는 중…" : "Risu에서 지워진 채팅 찾기";
  const scanNotice = view.inventoryStatus === "ready"
    ? notice(deletedChats.length ? `Risu에 없는 채팅 ${deletedChats.length}개 · RCM 기록만 남아 있어요`
      : view.inventoryPartial ? "읽은 목록에서는 지워진 채팅을 찾지 못했어요" : "Risu에서 지워진 채팅이 없어요", {
      action: deletedChats.length ? btn("모두 정리", { kind: "secondary", action: "open-deleted-chat-cleanup", disabled: view.cleanupRunning }) : "",
    }) : view.inventoryStatus === "unavailable" ? notice("Risu 목록을 읽지 못했어요. 다시 찾아 주세요.") : "";
  const scanPartial = view.inventoryStatus === "ready" && view.inventoryPartial ? notice("일부 Risu 목록을 끝까지 읽지 못했어요. 해당 목록은 삭제 판정에서 제외했어요.") : "";
  const cleanupChats = deletedChats.filter(chat => view.cleanupConfirmation?.includes(chat.id));
  const cleanupConfirmation = view.cleanupConfirmation && cleanupChats.length ? `<div class="confirm is-danger" role="alert"><b>채팅 ${cleanupChats.length}개의 RCM 기록을 삭제할까요?</b><p class="sub">${cleanupChats.map(chat => escapeHtml(titleOf(chat))).join(" · ")}</p><p class="sub">RCM 원문 장부와 기억을 삭제해요. RCM ZIP 백업 외에는 복구할 수 없어요.</p><div class="decide">${btn("취소", { kind: "quiet", action: "cancel-deleted-chat-cleanup" })}${btn("RCM 기록 삭제", { kind: "danger-solid", action: "confirm-deleted-chat-cleanup" })}</div></div>` : "";
  const cleanupStatus = view.cleanupRunning ? notice("RCM 기록을 정리하고 있어요…") : view.cleanupResult ? notice(view.cleanupResult, { errorReport: view.cleanupErrorReport }) : "";
  // Search and the bot filter earn their space only once the list is long; a typed query keeps them visible.
  const controls = listedChats.length > 5 || query || view.filter !== "all"
    ? `<div class="tl-tools datatools"><label class="search">${icon("search")}<span class="sr-only">채팅 검색</span><input class="input" data-action="data-search" value="${escapeHtml(view.query)}" placeholder="채팅 검색"></label><label class="relperson"><span class="sr-only">봇 필터</span><select class="select" data-action="data-filter"><option value="all" ${view.filter === "all" ? "selected" : ""}>모든 봇</option><option value="current" ${view.filter === "current" ? "selected" : ""}>현재 봇</option><option value="other" ${view.filter === "other" ? "selected" : ""}>다른 봇</option></select></label></div>`
    : "";
  const backupBusy = Boolean(view.backupExportPhase);
  const pageMenu = menu({ label: "데이터 더보기", items: [
    { label: inventoryLabel, icon: "refresh", action: "load-data-inventory", disabled: view.inventoryStatus === "loading" || view.cleanupRunning },
    ...(unusedChatIds.length ? [{ label: "미사용 서버 사본 정리", icon: "delete", action: "submit-form", data: { formId: cleanupFormId, chatIds: unusedChatScope }, danger: true, disabled: view.cleanupRunning }] : []),
  ] });
  const importAction = `${btn("전체 백업", { kind: "secondary", action: "export-complete-backup", disabled: backupBusy })}<label class="btn btn--secondary" for="backup-file" title="백업 불러오기">백업 불러오기</label><input class="sr-only" id="backup-file" type="file" accept=".zip,application/zip"${backupBusy ? " disabled" : ""}>${pageMenu}`;
  const backupProgress = backupBusy ? notice(`${view.backupExportPhase === "creating" ? "백업 생성" : "다운로드"} · ${view.backupExportChatId ? "선택한 채팅의 RCM 데이터와 채팅별 설정" : "모든 RCM 데이터·설정·키"}을 저장하고 있어요.`) : "";
  const backupError = view.backupExportError ? notice(`백업을 만들지 못했어요. ${view.backupExportError}`, { tone: "cut", errorReport: view.backupExportErrorReport }) : "";
  return `<div class="datapage">${pageHeader("채팅·백업", "", importAction)}
    ${operationNotice}${lineageNotice}
    ${lineageProbeNotice(state)}
    ${backupProgress}${backupError}${controls}
    ${scanNotice}${scanPartial}${view.inventoryError ? notice(view.inventoryError, { tone: "cut", errorReport: view.inventoryErrorReport }) : ""}${cleanupConfirmation}${cleanupStatus}
    <section class="chats" aria-label="채팅별 RCM 데이터">${rows || (query || view.filter !== "all" ? empty("조건에 맞는 RCM 데이터가 없어요", "검색어나 봇 필터를 바꿔 봐 주세요.") : empty("아직 RCM을 사용한 채팅이 없어요", "기억을 만드는 채팅이 생기면 여기에 표시돼요."))}</section>
    ${unusedChatIds.length ? `<form hidden id="${cleanupFormId}" data-chat-ids="${escapeHtml(unusedChatScope)}"></form>` : ""}
    ${data.recentChatCleanup?.count ? `<p class="sub">최근 자동 정리 ${Number(data.recentChatCleanup.count).toLocaleString()}개</p>` : ""}
    <p class="sub">전체 백업에는 서버 토큰과 API 키가 들어 있어요. 개인 파일로만 보관해 주세요.</p></div>`;
}

const SETTINGS_SECTIONS = [ "memory", "display", "model", "server"] as const;
type SettingsSection = typeof SETTINGS_SECTIONS[number];

type ComparableServerLlmConfig = Pick<ServerLlmPublicConfig, "engine" | "provider" | "endpoint" | "model" | "temperature" | "thinking" | "serviceTier"> & Partial<Pick<ServerLlmPublicConfig, "maxInputTokens" | "maxOutputTokens" | "embeddingTimeoutMs" | "rerankTimeoutMs" | "llmTimeoutMs" | "relaxAuxiliaryCensorship" | "sourcePdf">>;

export function serverLlmUpdateRequired(
  current: ServerLlmPublicConfig | undefined,
  next: ComparableServerLlmConfig,
  apiKey = "",
): boolean {
  if (apiKey.trim()) return true;
  if (!current) return false;
  const endpoint = (value: string) => value.trim().replace(/\/+$/, "");
  return (current.sourcePdf?.enabled === true) !== (next.sourcePdf?.enabled === true)
    || (current.sourcePdf?.fontPt ?? 6) !== (next.sourcePdf?.fontPt ?? 6)
    || current.engine !== next.engine
    || current.provider !== next.provider
    || endpoint(current.endpoint) !== endpoint(next.endpoint)
    || current.model.trim() !== next.model.trim()
    || Number(current.temperature) !== Number(next.temperature)
    || (current.relaxAuxiliaryCensorship === true) !== (next.relaxAuxiliaryCensorship === true)
    || current.thinking !== next.thinking
    || (current.serviceTier ?? "standard") !== next.serviceTier
    || ["maxInputTokens", "maxOutputTokens", "embeddingTimeoutMs", "rerankTimeoutMs", "llmTimeoutMs"].some(key => {
      const field = key as "maxInputTokens" | "maxOutputTokens" | "embeddingTimeoutMs" | "rerankTimeoutMs" | "llmTimeoutMs";
      return next[field] !== undefined && current[field] !== next[field];
    });
}

/** A newly discovered server owns its connection; explicitly edited prompt/transport options survive. */
export function serverLlmSettingsForSave(bootstrapping:boolean,current:ServerLlmPublicConfig|undefined,submitted:ComparableServerLlmConfig,
  apiKey='',pdfEdits:Partial<NonNullable<ComparableServerLlmConfig["sourcePdf"]>>={}):ComparableServerLlmConfig {
  if (!bootstrapping || !current) return submitted;
  const sourcePdf = {...(current.sourcePdf ?? {enabled:false,fontPt:6}), ...pdfEdits};
  return apiKey.trim() ? {...submitted,sourcePdf} : {...current,relaxAuxiliaryCensorship:submitted.relaxAuxiliaryCensorship,sourcePdf};
}

function translationSettings(values: Record<string, FormDataEntryValue>): Pick<PluginSettings, "translationProvider" | "translationSlot" | "translationModel" | "translationServerModel" | "translationMaxOutput" | "translationServerMaxOutput" | "translationTemperature" | "translationThinking" | "translationBackground"> {
  return { translationProvider: values.translationProvider === "server" ? "server" : values.translationProvider === "risu" ? "risu" : "google",
    translationSlot: String(values.translationSlot ?? "translate") as PluginSettings["translationSlot"], translationModel: String(values.translationModel ?? ""), translationServerModel: String(values.translationServerModel ?? ""),
    translationMaxOutput: Number(values.translationMaxOutput ?? defaults.translationMaxOutput), translationServerMaxOutput: Number(values.translationServerMaxOutput ?? defaults.translationServerMaxOutput), translationTemperature: Number(values.translationServerTemperature ?? .3), translationThinking: String(values.translationServerThinking ?? "default") as PluginSettings["translationThinking"], translationBackground: values.translationBackground === "on" };
}

export function settingsConnectionNeedsHealthProbe(
  current: Pick<PluginSettings, "serverUrl" | "serverToken">,
  next: Pick<PluginSettings, "serverUrl" | "serverToken">,
  health?: { ok?: boolean },
): boolean {
  return isServerConfigured(next) && (
    !health?.ok
    || current.serverUrl.replace(/\/+$/, "") !== next.serverUrl.replace(/\/+$/, "")
    || current.serverToken !== next.serverToken
  );
}

export function resetQuizSupportForConnectionChange(
  state: Pick<RuntimeState, "quizSupported">,
  current: Pick<PluginSettings, "serverUrl" | "serverToken">,
  next: Pick<PluginSettings, "serverUrl" | "serverToken">,
): void {
  if (current.serverUrl.replace(/\/+$/, "") !== next.serverUrl.replace(/\/+$/, "") || current.serverToken !== next.serverToken) {
    state.quizSupported = undefined;
  }
}

export const SERVER_SETUP_REQUIRED = "먼저 서버 주소와 토큰을 설정하고 연결을 확인해 주세요.";

export function settingsSaveFailureMessage(
  error: unknown,
  attempted: Pick<PluginSettings, "serverUrl" | "serverToken">,
): string {
  const message = (errorMessage(error)).replace(/^Error:\s*/, "");
  if (/\b(?:401|403)\b|unauthori[sz]ed|forbidden/i.test(message)) {
    return describeServerConnectionIssue(attempted, error)?.detail ?? "서버 토큰을 확인해 주세요.";
  }
  if (/failed to fetch|network|timed out|econn|enotfound|certificate|load failed/i.test(message)) {
    return describeServerConnectionIssue(attempted, error)?.detail ?? "서버 주소와 실행 상태를 확인해 주세요.";
  }
  return message || "설정을 저장하지 못했어요.";
}

function regexRuleSummary(total: number, active: number): string {
  return total ? `<strong>${total}개 규칙</strong><small>· ${active}개 사용 중</small>` : "<strong>규칙 없음</strong>";
}

function regexRuleEditor(rule: CanonicalRemovalRule): string {
  return `<article class="settings-regex-rule" data-regex-rule><label class="settings-regex-enabled" title="규칙 사용"><input name="customRuleEnabled" type="checkbox" aria-label="규칙 사용" ${rule.enabled ? "checked" : ""}><span>규칙 사용</span></label><label class="field settings-regex-name"><span>규칙 이름</span><input name="customRuleName" value="${escapeHtml(rule.name)}" placeholder="예: 상태 패널"></label><label class="field settings-regex-flags"><span>Flags</span><input name="customRuleFlags" value="${escapeHtml(rule.flags || "gis")}" aria-describedby="regex-flags-help"></label><label class="field settings-regex-pattern"><span>정규식 패턴</span><input name="customRulePattern" value="${escapeHtml(rule.pattern)}" placeholder="제거할 문자열 패턴"></label><button class="iconbtn hit settings-regex-remove" type="button" data-action="remove-regex-rule" aria-label="규칙 삭제" title="규칙 삭제">${icon("delete")}</button></article>`;
}

function quizManagementBusy(state: RuntimeState, data: DashboardData): boolean {
  return Boolean(data.quizStatus?.generating || state.current && (state.currentJob?.kind === "quiz" && state.currentJob.chatId === state.current.chatId
    || state.serverWorker?.quizGenerating?.chatId === state.current.chatId));
}

const formatTranslationCacheStats = (stats: TranslationCacheStats) => `${stats.items.toLocaleString()}개 · ${(stats.bytes / 1024 / 1024).toFixed(1)} MiB`;

export function settingsV2(
  state: RuntimeState,
  data: DashboardData,
  section: SettingsSection,
  voyageState?: ActionState,
  voyageBusy = false,
  cacheStats: TranslationCacheStats = { items: 0, bytes: 0, maxItems: 50_000, maxBytes: 128 * 1024 * 1024 },
  sectionOpen = false,
  googleTranslationCount = 0,
): string {
  const settings = state.settings;
  const hasCurrentChat = Boolean(state.current);
  const showGoogleTranslations = section === "model" && googleTranslationCount > 0 && settings.translationProvider !== "google"
    && state.current && isChatMemoryEnabled(settings, state.current.chatId, state.current.characterId);
  const quizGenerating = quizManagementBusy(state, data);
  const currentCharacterEnabled = state.current ? settings.characterEnabled[state.current.characterId] !== false : true;
  const chatId = state.current?.chatId ?? "";
  const currentServerChat = dashboardChat(data, state.current?.chatId);
  const serverLanguage = currentServerChat?.memoryLanguage ?? state.activeMemoryLanguages?.[chatId]
    ?? (state.lastPrepare && state.current?.chatId === data.chatId ? state.lastPrepare.memoryLanguage : undefined);
  const chatLanguage = settings.memoryLanguages[chatId]
    ?? (serverLanguage && serverLanguage !== settings.defaultMemoryLanguage ? serverLanguage : undefined);
  const pendingMemoryLanguage = currentServerChat?.pendingMemoryLanguage ?? state.lastPrepare?.pendingMemoryLanguage;
  const embedding = data.health?.embedding;
  const embeddingState = !data.health ? "서버 상태를 확인할 수 없음" : embedding?.ready ? `${embedding.model} · ${embedding.dimension}d · 사용 가능` : embedding?.configured ? `${embedding.model} · FTS로 대체 중` : "Voyage 키 없음 · FTS 사용 중";
  const connectionKind = data.connectionIssue?.kind === "incompatible" ? "is-pending" : data.health?.ok ? "is-ok" : data.connectionIssue?.kind === "unconfigured" ? "is-pending" : "is-error";
  const connectionTitle = data.connectionIssue?.title ?? (data.health?.ok ? "RCM 서버 연결됨" : "RCM 서버 연결 안 됨");
  const voyageLabel = !data.health ? data.connectionIssue?.detail ?? "Voyage 상태 확인 불가" : embedding?.ready ? "Voyage 사용 가능" : embedding?.configured ? "Voyage 연결 확인 필요" : "Voyage 키 없음, FTS 사용 중";
  const serverLlm = data.health?.serverLlm ?? { maxInputTokens: 80000, maxOutputTokens: 24000, embeddingTimeoutMs: 15000, rerankTimeoutMs: 45000, llmTimeoutMs: 300000, engine: settings.extractionEngine, ...defaultAuxiliaryModelConfig, serviceTier: "standard", keyConfigured: false, configuredProviders: [] };
  const serverConnectionReady = data.health?.ok === true;
  const configuredProviders = new Set(serverLlm.configuredProviders ?? []);
  const serverLlmStatus = serverLlm.keyConfigured ? "인증정보 저장됨" : "인증정보 없음";
  const pluginUpdateAvailable = pluginUpdateNeeded(state.updateStatus);
  const nav: Array<[SettingsSection, string, string]> = [["memory", "기억", "사용 · 만들기 · 보내기 · 보호"], ["display", "화면", "테마 · 상태 칩 · 번역"], ["model", "모델", "추출 · 검색 · 임베딩 · 번역"], ["server", "서버", "연결 · 업데이트"]];
  // A pane is its groups only: the section's name is already on the tab or the row that opened it.
  const pane = (key: SettingsSection, title: string, content: string) => `<section data-settings-pane="${key}" ${section === key ? "" : "hidden"}><h2 class="settings-pane__title">${title}</h2>${content}</section>`;
  const group = (title: string, body: string, extra = "") => `<div class="setting-group"${extra}>${title ? `<h3>${title}</h3>` : ""}${body}</div>`;
  const hint = (text: string) => text ? `<small class="sub">${text}</small>` : "";
  const check = (name: string, label: string, checked: boolean, note = "", disabled = false) => `<label class="field field--check"><span><input name="${name}" type="checkbox" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""}> ${label}</span>${hint(note)}</label>`;
  const chatOff = hasCurrentChat ? "" : "disabled";
  const viewpointNames = [...new Set((data.entities ?? []).filter(isMainCharacterEntity).map(entity => entity.name))];
  const clock = settings.statusClock[chatId];
  const clockOptions = (clock?.candidates ?? []).map(source => `<option value="${escapeHtml(source.fingerprint)}"${clock?.mode !== "memory" && clock?.source?.fingerprint === source.fingerprint ? " selected" : ""}>${escapeHtml(`상태창 「${source.comment || source.origin}」`)}</option>`).join("");
  const clockHint = statusClockHint(state.current?.storyNow, clock?.source);
  const savedViewpoint = settings.narrationViewpoint[chatId];
  if (savedViewpoint && !viewpointNames.includes(savedViewpoint)) viewpointNames.push(savedViewpoint);
  const options = (items: ReadonlyArray<readonly [string, string]>, value: unknown) => items.map(([v, label]) => `<option value="${escapeHtml(v)}"${String(value) === v ? " selected" : ""}>${escapeHtml(label)}</option>`).join("");
  const languages = [["en", "English"], ["ko", "한국어"], ["ja", "日本語"], ["zh", "中文"]] as const;
  const profiles = [["companion", "Companion"], ["simulation", "World Simulation"]] as const;
  const scopedSelect = (name: string, label: string, value: unknown, items: ReadonlyArray<readonly [string, string]>, chat = false) => `<div class="scope-control${chat ? value === undefined ? " is-following" : " is-own" : ""}"><select name="${name}" aria-label="${label} · ${chat ? "이 채팅" : "공통"}"${chat ? ` data-scoped-setting${chatOff ? " disabled" : ""}` : ""}>${options(chat ? [["inherit", "공통 따름"], ...items] : items, value ?? "inherit")}</select></div>`;
  const numberControl = (name: string, label: string, value: number | undefined, min: number, max: number, chat = false) => `<div class="scope-control scope-control--number${chat ? value === undefined ? " is-following" : " is-own" : ""}"><input name="${name}" aria-label="${label} · ${chat ? "이 채팅" : "공통"}" type="number" min="${min}" max="${max}" step="1" value="${value ?? ""}"${chat ? ` data-scoped-setting placeholder="공통 따름" ${chatOff}` : " required"}>${chat ? btn("×", { kind: "quiet", action: "clear-scoped-setting", data: { name }, disabled: !hasCurrentChat }).replace('type="button"', `type="button" aria-label="${label} · 공통 따름"`) : ""}</div>`;
  const switchControl = (name: string, label: string, value: boolean, chat = false) => `<label class="field--check scope-switch"><span class="sr-only">${label} · ${chat ? "이 채팅" : "공통"}</span><input name="${name}" type="checkbox" aria-label="${label} · ${chat ? "이 채팅" : "공통"}"${value ? " checked" : ""}${chat && !hasCurrentChat ? " disabled" : ""}></label>`;
  const row = (label: string, chat: string, common: string, note = "") => `<div class="field scope-row"><div class="scope-row__text"><span>${label}</span>${hint(note)}</div><div class="scope-slot">${chat}</div><div class="scope-slot">${common}</div></div>`;
  const booleanRow = (key: "chatEnabled" | "includeUserMessages" | "memoryOnlyInjection" | "pairProgress" | "upcomingOccasions", common: "defaultChatEnabled" | "defaultIncludeUserMessages" | "defaultMemoryOnlyInjection" | "defaultPairProgress" | "defaultUpcomingOccasions", label: string, note = "") => row(label, scopedSelect(key, label, settings[key][chatId], [["true", "켬"], ["false", "끔"]], true), switchControl(common, label, settings[common]), note);
  const budgetControl = (name: string, value: number | undefined, chat = false) => {
    const presets = [4_000, 6_000, 8_000, 12_000];
    const custom = value !== undefined && !presets.includes(value);
    return `<div class="scope-budget" data-memory-budget>${scopedSelect(name, "기억 주입량", custom ? "custom" : value, [...presets.map(preset => [String(preset), `${preset.toLocaleString()}`] as const), ["custom", "직접 입력"]], chat)}<input aria-label="기억 주입량 · ${chat ? "이 채팅" : "공통"} 직접 입력" name="${name}Custom" type="number" min="1" max="${MAX_MEMORY_BUDGET}" step="1" required value="${value ?? settings.defaultMemoryBudget}"${custom ? "" : " hidden"}${chat && !hasCurrentChat || !custom ? " disabled" : ""}><small class="sub"${(value ?? settings.defaultMemoryBudget) > 12_000 ? "" : " hidden"}>큰 값은 메인 모델의 문맥을 더 많이 사용해요.</small></div>`;
  };
  const ownCount = [settings.chatEnabled[chatId], settings.profiles[chatId], chatLanguage, settings.extractionGroupTurns[chatId], settings.includeUserMessages[chatId], settings.memoryBudgets[chatId], settings.memoryOnlyInjection[chatId], settings.pairProgress[chatId], settings.upcomingOccasions[chatId]].filter(value => value !== undefined).length;
  const memory = pane("memory", "기억", `
    <div class="settings-context">${hasCurrentChat ? `<span class="settings-context__avatar" aria-hidden="true">${escapeHtml((state.current!.characterName ?? "?").slice(0, 1))}</span><span>${escapeHtml(state.current!.chatTitle)} · ${escapeHtml(state.current!.characterName)}</span>` : ""}</div>
    <input type="hidden" name="clearPendingMemoryLanguage" value=""><input type="hidden" name="narrationViewpointChanged" value="">
    ${group("이 채팅 · 캐릭터", `<div class="form__row">
      ${check("characterEnabled", `<span class="field-label">이 캐릭터에서 RCM 사용 <span class="scope-badge">이 캐릭터</span></span>`, currentCharacterEnabled, "끄면 이 캐릭터의 모든 채팅에서 동기화와 기억 작업이 멈춰요.", !hasCurrentChat)}
      <label class="field"><span>서술 시점 <span class="scope-badge">이 채팅</span></span><select id="narration-viewpoint" name="narrationViewpoint" aria-label="서술 시점 · 이 채팅" ${chatOff}><option value="">전지적 (기본)</option>${viewpointNames.map(name => `<option value="${escapeHtml(name)}"${settings.narrationViewpoint[chatId] === name ? " selected" : ""}>${escapeHtml(entityForName(data, name)?.displayName || name)}의 시점</option>`).join("")}</select>${hint("누가 아는지 표시만 바뀌어요. 메인 모델이 받는 기억은 같아요.")}</label>
      <label class="field"><span>이야기 날짜 <span class="scope-badge">이 채팅</span></span><select name="statusClock" aria-label="이야기 날짜 · 이 채팅" ${chatOff}>${clockOptions}${!clock?.candidates.length ? `<option value="auto"${clock?.mode !== "memory" ? " selected" : ""}>자동</option>` : ""}<option value="memory"${clock?.mode === "memory" ? " selected" : ""}>기억 기준만</option></select>${hint(escapeHtml(clockHint))}</label>
    </div>`)}
    <div class="scope-dual">
      <div class="scope-header"><span class="scope-header__label"></span><div>이 채팅<small>${hasCurrentChat ? escapeHtml(state.current!.chatTitle) : "채팅을 열면 바꿀 수 있어요"}</small></div><div>공통<small>모든 채팅 · 새 채팅</small></div></div>
      ${group("사용", `
        ${booleanRow("chatEnabled", "defaultChatEnabled", "RCM 사용", `끄면 동기화와 기억 작업이 멈춰요.<small data-character-disabled${currentCharacterEnabled ? " hidden" : ""}>캐릭터에서 꺼져 있어서 이 채팅도 멈춰 있어요.</small>`)}`)}
      ${group("기억 만들기", `
        ${row("채팅 유형", scopedSelect("profile", "채팅 유형", settings.profiles[chatId], profiles, true), scopedSelect("defaultProfile", "채팅 유형", settings.defaultProfile, profiles), "무엇을 더 챙겨 기억할지와 검색 가중치가 달라져요.")}
        ${row("기억 정본 언어", scopedSelect("memoryLanguage", "기억 정본 언어", chatLanguage, languages, true) + (settings.memoryLanguages[chatId] === undefined && chatLanguage !== undefined ? `<input type="hidden" name="memoryLanguageServerValue" value="${escapeHtml(chatLanguage)}">` : ""), scopedSelect("defaultMemoryLanguage", "기억 정본 언어", settings.defaultMemoryLanguage, languages), `공통값은 새 채팅부터 적용돼요.${pendingMemoryLanguage ? ` 다음 재생성부터 ${escapeHtml(pendingMemoryLanguage.toUpperCase())}` : ""}`)}
        ${row("한 번에 정리할 턴", numberControl("extractionGroupTurns", "한 번에 정리할 턴", settings.extractionGroupTurns[chatId], 1, 50, true), numberControl("defaultExtractionGroupTurns", "한 번에 정리할 턴", settings.defaultExtractionGroupTurns, 1, 50), "보호가 끝난 턴을 몇 개씩 모아 기억으로 만들어요.")}
        ${booleanRow("includeUserMessages", "defaultIncludeUserMessages", "유저 메시지도 기억에 포함")}`)}
      ${group("기억 보내기", `
        ${row("기억 주입량", budgetControl("chatMemoryBudget", settings.memoryBudgets[chatId], true), budgetControl("defaultMemoryBudget", settings.defaultMemoryBudget))}
        ${booleanRow("memoryOnlyInjection", "defaultMemoryOnlyInjection", "기억만 보내기", "인물·현재 탭은 계속 기록하지만 상태 장부는 보내지 않아요.")}
        ${booleanRow("pairProgress", "defaultPairProgress", "진도 알리기", "아직 기록되지 않은 두 사람의 경험을 메인 모델에게 알려 줘요.")}
        ${booleanRow("upcomingOccasions", "defaultUpcomingOccasions", "다가오는 일정 알리기", "생일·기념일·달력 일정이 7일 안으로 다가오면 한 줄로 알려 줘요.")}`)}
      <div class="scope-tail"><div class="scope-legend"><span><i></i>공통 따름</span><span><i class="is-own"></i>이 채팅만 따로</span></div>${btn("이 채팅 설정을 모두 공통으로", {kind:"quiet", action:"reset-scoped-settings", disabled: !hasCurrentChat || ownCount === 0})}</div>
    </div>
    <h3 class="model-section-title scope-section-title">모든 채팅 공통</h3>
    ${group("추출 · 기억 도구", `<div class="form__row">
      ${check("postExtractionReview", "보조 모델로 한 번 더 재검수", settings.postExtractionReview, "정확도가 오르는 대신 호출이 늘어나요.")}
      ${check("memoryToolsEnabled", "메인 모델에 기억 도구 제공", settings.memoryToolsEnabled, "끄면 자동 주입만 사용해요.")}
      <label class="field"><span>도구 호출당 최대 반환량</span><input name="mcpCap" aria-label="도구 호출당 최대 반환량 · 공통" type="number" min="1500" max="4000" step="1" value="${settings.mcpCap}" required></label>
    </div>`)}
    ${group("최근 대화 보호", `<div class="form__row">
      <label class="field"><span>원문 보호 · 턴</span><input name="sourceProtectionTurns" aria-label="원문 보호 · 턴 · 공통" type="number" min="1" max="20" step="1" value="${settings.sourceProtectionTurns}" required>${hint("최근 N턴과 겹치는 기억은 덜 넣어요.")}</label>
      <label class="field"><span>수정 보호 · 턴</span><input name="editProtectionTurns" aria-label="수정 보호 · 턴 · 공통" type="number" min="1" max="5" step="1" value="${settings.editProtectionTurns}" required>${hint("최근 N턴은 수정이 끝날 때까지 기다려요.")}</label>
    </div>`)}
    ${group("원문 정리", `<div class="form__row">
      ${check("useLightboard", "Lightboard 데이터 제외", settings.canonicalizationPolicy.useLightboard, "LBDATA와 lb-lazy 태그를 기억 입력에서 빼요.")}
    </div><div class="settings-regex-toolbar"><div><strong>추가 제외 규칙</strong></div><button class="btn btn--secondary" type="button" data-action="add-regex-rule">규칙 추가</button></div><details class="settings-regex-disclosure" data-regex-disclosure><summary><span class="settings-regex-summary">${regexRuleSummary(settings.canonicalizationPolicy.customRules.length, settings.canonicalizationPolicy.customRules.filter((rule) => rule.enabled).length)}</span></summary><div class="settings-regex-body"><div class="settings-regex-list" data-regex-rules>${settings.canonicalizationPolicy.customRules.map(regexRuleEditor).join("")}<div class="settings-regex-empty" data-regex-empty ${settings.canonicalizationPolicy.customRules.length ? "hidden" : ""}>추가한 제외 규칙이 없어요.</div></div><p class="settings-regex-note" id="regex-flags-help">위에서부터 순서대로 적용해요. Flags 기본값은 <code>gis</code>이고, 이미 만든 기억에는 다시 만들 때 적용돼요.</p></div></details>`)}`);

  const homeWallpapers: ReadonlyArray<readonly [string, string]> = [["bloom", "블룸"], ["ocean", "바다"], ["sage", "세이지"], ["sunset", "노을"], ["cinema", "시네마"], ["mono", "모노"]];
  const currentWallpaper = state.settings.homeWallpaper ?? "bloom";
  const display = pane("display", "화면", `
    ${group("대시보드", `<div class="form__row">
      <div class="field"><span class="label">화면 테마</span><div class="seg" role="radiogroup" aria-label="화면 테마"><label><input type="radio" name="dashboardTheme" value="dark"${state.settings.dashboardTheme === "light" ? "" : " checked"}><span>${lex().themeDark}</span></label><label><input type="radio" name="dashboardTheme" value="light"${state.settings.dashboardTheme === "light" ? " checked" : ""}><span>${lex().themeLight}</span></label></div></div>
      <div class="field field--wallpaper"><span class="label">홈 배경 색감</span><div class="wp-picker" role="radiogroup" aria-label="홈 배경 색감">${homeWallpapers.map(([value, label]) => `<label class="wp-opt"><input type="radio" name="homeWallpaper" value="${value}"${currentWallpaper === value ? " checked" : ""}><span class="wp-swatch wp-swatch--${value}" aria-hidden="true"></span><span class="wp-name">${label}</span></label>`).join("")}</div></div>
    </div>${/* The snow is a December surprise: the switch only appears in December; other months keep the saved value. */ ""}${new Date().getMonth() === 11 ? check("christmasSnow", "크리스마스 눈", settings.christmasSnow !== false) : settings.christmasSnow !== false ? '<input type="hidden" name="christmasSnow" value="on">' : ""}`)}
    ${group("채팅 화면", `<div class="form__row">
      ${check("majorAlerts", "주요 알림 띄우기", settings.majorAlerts !== false)}
      ${check("statusWidgetVisible", "상태 칩 보이기", settings.statusWidgetVisible !== false)}
      ${check("quizEnabled", "퀴즈 사용", settings.quizEnabled === true, "답변을 기다리는 동안 칩에서 풀어요. 보조 모델 호출이 조금 늘어나요.")}
      ${hasCurrentChat && data.health?.capabilities?.quizManagement ? `<div class="field"><span>이 채팅 퀴즈</span><div class="decide" data-quiz-controls>${btn("남은 퀴즈 새로 만들기", { kind: "quiet", action: "quiz-regenerate", hit: true, disabled: quizGenerating })}${btn("점수 초기화", { kind: "quiet", action: "quiz-reset-stats", hit: true, disabled: quizGenerating })}</div></div>` : ""}
    </div>`)}
    ${group("참고 번역", `<label class="field"><span>표시</span><select name="translationDisplay"><option value="ko" ${settings.translationDisplay === "ko" ? "selected" : ""}>한국어 참고</option><option value="en" ${settings.translationDisplay === "en" ? "selected" : ""}>원문</option></select></label>`)}`);


  const capability = providerCapability(serverLlm.provider);
  const modelJump = `<nav class="model-jump" aria-label="모델 설정 바로가기">${([["extraction", "기억 추출"], ["mcp", "기억 검색"], ["embedding", "검색 임베딩"], ["translation", "참고 번역"]] as const).map(([target, label]) => `<button type="button" data-action="settings-model-jump" data-target="${target}">${label}</button>`).join("")}</nav>`;
  const model = pane("model", "모델", `
    ${!isServerConfigured(settings) || !serverConnectionReady ? notice(SERVER_SETUP_REQUIRED, { action: btn("서버 설정으로 이동", { kind: "quiet", action: "settings-section", data: { section: "server" } }) }) : ""}
    ${modelJump}
    <h3 class="model-section-title" data-model-anchor="extraction">기억 추출</h3>
    ${group("", `<div class="form__row connection-card">
      <label class="field"><span>처리 위치</span><select name="extractionEngine"><option value="risu" ${settings.extractionEngine === "risu" ? "selected" : ""}>Risu 보조 모델</option><option value="server" ${settings.extractionEngine === "server" ? "selected" : ""}>RCM 서버</option></select></label>
      <label class="field" data-engine-fields="risu" ${settings.extractionEngine === "risu" ? "" : "hidden"}><span>Risu 모델 슬롯</span><select name="auxiliaryMode">${[["main", "Main"], ["memory", "Memory"], ["otherAx", "Other AX"], ["static", "고정 모델 ID"]].map(([value, label]) => `<option value="${value}" ${settings.auxiliaryMode === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
      <label class="field" data-engine-fields="risu" data-static-model ${settings.extractionEngine === "risu" && settings.auxiliaryMode === "static" ? "" : "hidden"}><span>고정 모델 ID</span><input name="staticModel" value="${escapeHtml(settings.staticModel)}"></label>
    <div class="settings-action-wrap" data-engine-fields="risu" ${settings.extractionEngine === "risu" ? "" : "hidden"}>${connectionCheck("risu")}</div></div>`)}
    ${group(`서버 모델 연결 <span class="sub" data-provider-key-status>· ${serverLlmStatus}</span>`, `<div class="form__row connection-card">
      <label class="field"><span>프로바이더</span><select name="serverLlmProvider" data-previous-provider="${serverLlm.provider}" data-configured-providers="${escapeHtml([...configuredProviders].join(","))}">${SERVER_LLM_PROVIDER_OPTIONS.map(([value, label]) => `<option value="${value}" ${serverLlm.provider === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
      <label class="field"><span>엔드포인트</span><input name="serverLlmEndpoint" value="${escapeHtml(serverLlm.endpoint)}"></label>
      <label class="field"><span>${capability.credentialLabel}</span>${secretInput("serverLlmApiKey", capability.credentialLabel, { placeholder: capability.credentialPlaceholder })}</label>
      <label class="field"><span>모델 ID</span><input name="serverLlmModel" placeholder="${capability.defaultModel}" value="${escapeHtml(serverLlm.model)}"></label>
      <label class="field" ${capability.temperature ? "" : "hidden"}><span>Temperature</span><input name="serverLlmTemperature" type="number" min="0" max="2" step="0.05" value="${serverLlm.temperature}"></label>
      <label class="field" ${capability.thinking ? "" : "hidden"}><span>Thinking</span><select name="serverLlmThinking">${[["default", "기본값"], ["off", "Off"], ["low", "Low"], ["medium", "Medium"], ["high", "High"]].map(([value, label]) => `<option value="${value}" ${serverLlm.thinking === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
      <label class="field" ${capability.serviceTier ? "" : "hidden"}><span>처리 등급</span><select name="serverLlmServiceTier"><option value="standard" ${serverLlm.serviceTier === "standard" ? "selected" : ""}>Standard</option><option value="flex" ${serverLlm.serviceTier === "flex" ? "selected" : ""}>Flex · 저렴하지만 느림</option><option value="priority" ${serverLlm.serviceTier === "priority" ? "selected" : ""}>Priority · 비싸지만 우선 처리</option></select></label>
    ${connectionCheck("server", serverConnectionReady && configuredProviders.size ? `<span class="settings-action__end" data-remove-server-row ${serverLlm.keyConfigured ? "" : "hidden"}><button class="btn btn--danger" type="button" data-action="remove-server-llm-key">현재 인증정보 제거</button></span>` : "")}</div>`, ` data-engine-fields="server" ${settings.extractionEngine === "server" ? "" : "hidden"}`)}
    ${sourcePdfSettings(serverLlm,settings.extractionEngine)}
    ${group("처리량", `<div class="form__row">
      <label class="field"><span>호출당 최대 입력 토큰</span><input name="maxInputTokens" type="number" min="1024" step="1" value="${serverLlm.maxInputTokens ?? 80000}">${hint("넘치는 입력은 원문을 보존하며 나누어 처리해요.")}</label>
      <label class="field" data-engine-fields="server" ${settings.extractionEngine === "server" ? "" : "hidden"}><span>호출당 최대 출력 토큰</span><input name="maxOutputTokens" type="number" min="256" step="1" value="${serverLlm.maxOutputTokens ?? 24000}"></label>
      <div class="field" data-engine-fields="risu" ${settings.extractionEngine === "risu" ? "" : "hidden"}><span>최대 출력 토큰</span><p class="sub">Risu 보조 모델 설정을 따라요.</p></div>
    </div><details class="settings-advanced"><summary>대기 시간</summary><div class="form__row">
      <label class="field"><span>임베딩 · 초</span><input name="embeddingTimeoutSeconds" type="number" min="0.25" max="60" step="0.25" value="${(serverLlm.embeddingTimeoutMs ?? 15000) / 1000}"></label>
      <label class="field"><span>재정렬 · 초</span><input name="rerankTimeoutSeconds" type="number" min="1" max="90" step="1" value="${(serverLlm.rerankTimeoutMs ?? 45000) / 1000}"></label>
      <label class="field"><span>기억 추출·정리 · 초</span><input name="llmTimeoutSeconds" type="number" min="30" max="900" step="1" value="${(serverLlm.llmTimeoutMs ?? 300000) / 1000}"></label>
    </div></details>`)}
    ${group("고급 옵션", `<div class="form__row">${check("relaxAuxiliaryCensorship", "추가 검열 완화 (실험적)", serverLlm.relaxAuxiliaryCensorship === true, "모델이 기억 정리를 거절할 때 켜 봐 주세요.")}</div>
      <details class="settings-advanced"><summary>추가되는 문구</summary><p class="sub" style="white-space:pre-wrap;overflow-wrap:anywhere">${escapeHtml(AUXILIARY_CENSORSHIP_RELAXATION)}</p></details>`)}
    ${mcpSelectorSettings(data.health?.mcpSelector, [...configuredProviders])}`);

  const updateStatus = state.updateStatus;
  const installedServerVersion = data.health?.ok
    ? data.health.version || updateStatus?.currentServerVersion
    : undefined;
  const installedVersions = `<p class="sub">RCM ${escapeHtml(RCM_PRODUCT_VERSION)} · 플러그인 ${escapeHtml(RCM_PLUGIN_VERSION)}${installedServerVersion ? ` · 서버 ${escapeHtml(installedServerVersion)}` : ""}</p>`;
  const updateNeedsAction = Boolean(updateStatus?.available || updateStatus?.restartRequired || pluginUpdateAvailable);
  const revisionMismatch = data.connectionIssue?.kind === "incompatible";
  const serverOlder = revisionMismatch && data.connectionIssue?.requiredUpdate !== "plugin";
  const managedUpdate = updateStatus?.configured && updateStatus.canApplyAutomatically;
  const manualServerUpdate = serverOlder && !managedUpdate
    ? `<p class="sub">${!updateStatus ? "자동 업데이트 정보를 확인하지 못했어요." : !updateStatus.configured ? "이 서버에는 자동 업데이트가 설정되어 있지 않아요." : "이 설치는 자동 재시작을 지원하지 않아요."} 서버 설치 패키지를 내려받아 수동으로 업데이트해 주세요. 사용자 설정과 기억 데이터는 유지돼요.</p><a class="btn btn--primary" href="https://github.com/Pulproom/rcm/releases/latest" target="_blank" rel="noopener noreferrer">서버 패키지 받기</a>` : "";
  const update = updateStatus?.configured && (!revisionMismatch || serverOlder && managedUpdate) ? group("업데이트", `${serverOlder ? '<p class="sub">서버를 먼저 업데이트해 주세요. 설치 후 다시 연결돼요.</p>' : ""}<div class="settings-connection ${updateStatus.error ? "is-error" : updateNeedsAction || serverOlder ? "is-pending" : "is-ok"}" role="status"><span class="settings-connection__mark">${icon(updateStatus.error ? "error" : updateNeedsAction || serverOlder ? "clock" : "check")}</span><div><strong>${updateStatus.error ? "업데이트 확인 필요" : updateStatus.restartRequired ? updateStatus.canApplyAutomatically ? "서버 업데이트 설치 가능" : "서버 재시작 필요" : updateStatus.available ? `${escapeHtml(updateStatus.latestVersion ?? "새 버전")} 설치 가능` : serverOlder ? "서버 업데이트 필요" : pluginUpdateAvailable ? "플러그인 업데이트 필요" : "최신 버전 사용 중"}</strong><small>서버 ${escapeHtml(updateStatus.currentServerVersion)}${pluginUpdateAvailable ? ` · 플러그인 ${escapeHtml(updateStatus.latestPluginVersion ?? "새 버전")}` : ""}</small></div></div>${updateStatus.error ? `<p class="sub">${escapeHtml(updateStatus.error)}</p>` : ""}<div class="actions">${updateStatus.restartRequired && updateStatus.canApplyAutomatically || updateStatus.available && updateStatus.canStageServer ? `<button class="btn btn--primary" type="button" data-action="stage-server-update">${updateStatus.canApplyAutomatically ? "서버 업데이트 설치" : "서버 업데이트 준비"}</button>` : ""}<button class="btn btn--secondary" type="button" data-action="check-update">다시 확인</button></div>${pluginUpdateAvailable ? `<p class="sub">Risu 플러그인 메뉴의 + 버튼으로 새 플러그인을 설치해 주세요.</p>` : ""}`) : "";
  const server = pane("server", "서버", `
    <div class="settings-connection ${connectionKind}" role="status"><span class="settings-connection__mark">${icon(data.connectionIssue?.kind === "incompatible" ? "clock" : data.health?.ok ? "check" : data.connectionIssue?.kind === "unconfigured" ? "clock" : "error")}</span><div><strong>${connectionTitle}</strong><small>${data.health?.version ? `버전 ${escapeHtml(data.health.version)} · ` : ""}${embeddingState}</small></div></div>
    ${group("연결", `<div class="form__row">
      <label class="field"><span>서버 주소</span><input name="serverUrl" value="${escapeHtml(settings.serverUrl)}"></label>
      <label class="field"><span>서버 토큰</span>${secretInput("serverToken", "서버 토큰", { value: settings.serverToken })}</label>
    </div>`)}
    ${installedVersions}${data.connectionIssue?.kind === "incompatible" ? `<p class="sub">${escapeHtml(data.connectionIssue.detail)}</p>` : ""}${manualServerUpdate}${update}`);
  const voyage = `<div class="setting-group" data-settings-model-extra data-model-anchor="embedding" ${section === "model" ? "" : "hidden"}><h3 class="model-section-title">검색 임베딩</h3><form id="voyage-form" class="connection-card"><label class="field"><span>Voyage API 키</span>${secretInput("voyageApiKey", "Voyage API 키", { placeholder: embedding?.configured ? "저장된 키 유지" : "키 입력", disabled: voyageBusy })}</label>${connectionCheck("voyage", embedding?.configured ? '<span class="settings-action__end"><button class="btn btn--danger" type="button" data-action="remove-voyage-key">저장된 키 제거</button></span>' : "")}${voyageState ? `<div class="notice" role="${voyageState.kind === "success" ? "status" : "alert"}">${icon(voyageState.kind === "success" ? "check" : "error")}<div>${escapeHtml(voyageState.message)}${errorDetails(voyageState.errorReport)}</div></div>` : ""}</form></div>`;
  const translation = `<section class="setting-group" data-settings-model-extra data-model-anchor="translation" ${section === "model" ? "" : "hidden"}><h3 class="model-section-title">참고 번역</h3><div class="form__row connection-card" data-translation-card>
    <label class="field"><span>번역 방식</span><select form="settings-form" name="translationProvider">${[["google", "Google 번역 (무료)"], ["risu", "Risu 보조 모델"], ["server", "RCM 서버 모델"]].map(([v, label]) => `<option value="${v}" ${settings.translationProvider === v ? "selected" : ""}>${label}</option>`).join("")}</select></label>
    <label class="field" data-translation-mode="risu" ${settings.translationProvider === "risu" ? "" : "hidden"}><span>모델 슬롯</span><select form="settings-form" name="translationSlot">${[["translate", "Risu 번역 슬롯"], ["main", "Main"], ["memory", "Memory"], ["otherAx", "Other AX"], ["static", "고정 모델 ID"]].map(([v, label]) => `<option value="${v}" ${settings.translationSlot === v ? "selected" : ""}>${label}</option>`).join("")}</select></label>
    <label class="field" data-translation-static ${settings.translationProvider === "risu" && settings.translationSlot === "static" ? "" : "hidden"}><span>고정 모델 ID</span><input form="settings-form" name="translationModel" value="${escapeHtml(settings.translationModel)}"></label>
    ${translationConnectionSettings(settings,serverLlm,data.health?.translationConnection)}
    <label class="field" data-translation-mode="risu" ${settings.translationProvider === "risu" ? "" : "hidden"}><span>호출당 최대 출력</span><input form="settings-form" name="translationMaxOutput" type="number" min="256" max="128000" step="1" value="${settings.translationMaxOutput}"></label>
    <label class="field field--check"><span><input form="settings-form" name="translationBackground" type="checkbox" ${settings.translationBackground ? "checked" : ""}> 백그라운드 자동 번역</span><small class="sub">꺼두면 보고 있는 항목만 번역해요.</small></label>
    <div class="settings-action-wrap" data-translation-llm ${settings.translationProvider === "google" ? "hidden" : ""}>${connectionCheck("translation", `<span class="settings-action__end" data-remove-translation-row ${settings.translationProvider === "server" && data.health?.translationConnection?.credentialSource === "dedicated" && data.health.translationConnection.dedicatedKeyConfigured ? "" : "hidden"}><button class="btn btn--danger" type="button" data-action="remove-translation-key">저장된 키 제거</button></span>`)}</div>
    <div class="field"><span>번역 캐시</span><div class="settings-cache-row"><span class="sub">${formatTranslationCacheStats(cacheStats)}</span></div></div><div class="settings-action-wrap"><div class="settings-action">${btn("이 채팅 비우기", { kind: "quiet", action: "clear-chat-translation-cache", disabled: !hasCurrentChat })}${btn("전체 비우기", { kind: "quiet", action: "clear-translation-cache" })}</div></div>
    <div class="field" data-google-retranslation-row ${showGoogleTranslations ? "" : "hidden"}><span>Google 번역</span><div class="settings-cache-row"><span class="sub" data-google-retranslation-count>현재 채팅 ${googleTranslationCount}개 남음</span></div></div><div class="settings-action-wrap" data-google-retranslation-row ${showGoogleTranslations ? "" : "hidden"}><div class="settings-action">${btn("보조 모델로 다시 번역", { kind: "quiet", action: "retranslate-google" })}</div></div>
  </div></section>`;
  const saveAction = btn(voyageBusy ? "저장 중…" : "설정 저장", { kind: "primary", icon: "save", action: "submit-form", data: { formId: "settings-form" }, disabled: voyageBusy });
  // The phone skin lists the sections like the Settings app; on a phone a section opens as its own screen.
  const sectionIcons: Record<SettingsSection, [string, string]> = { memory: ["bookmark", "indigo"], display: ["eye", "teal"], model: ["sliders", "orange"], server: ["settings", "gray"] };
  const sectionNav = `<nav class="settings-nav" aria-label="설정 구간">${nav.map(([key, title, hint]) => `<button type="button" class="settings-nav__row" data-action="settings-section" data-section="${key}"${section === key ? ' aria-current="true"' : ""}><span class="settings-nav__ic settings-nav__ic--${sectionIcons[key][1]}">${icon(sectionIcons[key][0])}</span><span class="settings-nav__t">${title}<small>${hint}</small></span>${icon("chevron")}</button>`).join("")}</nav>`;
  const back = `<button type="button" class="back hit settings-back" data-action="settings-back">${icon("back")}<span>설정</span></button>`;
  return `<div class="settingspage${sectionOpen ? " is-open" : ""}">${pageHeader("설정", "")}${sectionNav}<div class="settings-panel">${back}<form id="settings-form" class="form">${memory}${display}${model}${server}</form>${voyage}${translation}<div class="form__bar settings-bar"><span class="sub" data-scope-count${section === "memory" ? "" : " hidden"}>이 채팅만 따로 정한 항목 ${hasCurrentChat ? ownCount : 0}개</span>${saveAction}</div></div></div>`;
}

export function structuredTranslationRecords(state: RuntimeState, data: DashboardData, activeTab: Tab,
  storyView: { selectedGroupId?: string; selectedPart?: string; expandedMemoryId?: string } = {},
  selectedRelationship = "", sentOpen = false, dailyMemoryView?: DailyMemoryView, calendarView?: CalendarViewState,
  nowMode: NowView["mode"] = calendarView ? "calendar" : "now", selectedRecord = ""): StructuredTranslationRecord[] {
    return dashboardStructuredTranslationRecords(data,activeTab,{storyView,selectedRelationship,sentOpen,dailyMemory:activeTab === "overview" ? homeDailyMemory(state,data,dailyMemoryView)?.memory : undefined,manifest:homeInjectionManifest(state,data.health?.instanceId),calendarView,nowMode,selectedRecord});
}

/** Same builders as the readers; background work only warms their ordinary cache keys. */
export function backgroundTranslationRecords(state: RuntimeState, data: DashboardData): StructuredTranslationRecord[] {
  const records = [
    ...data.memories.slice().sort((a, b) => Number(a.source_ordinal ?? Infinity) - Number(b.source_ordinal ?? Infinity)).flatMap(memory => memoryTranslationRecords(memory, data)),
    ...structuredTranslationRecords(state, data, "overview"),
    ...structuredTranslationRecords(state, data, "initial"),
    ...structuredTranslationRecords(state, data, "relationships"),
    ...buildPairs(data, data.personaEntity).flatMap(pair => relationshipSceneTranslationRecords(data, pair.key)),
    ...storyScreenTranslationRecords(data),
    ...structuredTranslationRecords(state, data, "world"),
    ...structuredTranslationRecords(state, data, "world", {}, "", false, undefined, undefined, "past"),
  ].filter(record => record.text);
  return [...new Map(records.map(record => [JSON.stringify([record.kind, record.itemId, record.text]), record])).values()];
}

function dashboardChat(data: Partial<DashboardData>, chatId: string | undefined): any | undefined {
  return data.chatId === chatId && data.currentChat !== undefined ? data.currentChat : data.adminChats?.find(chat => chat.id === chatId);
}

function dashboardCanonicalLanguage(state: RuntimeState, chatId: string | undefined, data: DashboardData): MemoryLanguage {
  if (!chatId) return "en";
  return (dashboardChat(data,chatId)?.memoryLanguage as MemoryLanguage | undefined)
    ?? state.activeMemoryLanguages?.[chatId]
    ?? resolveChatSetting(state.settings, "memoryLanguages", chatId);
}

function resolveDashboardPersonaEntity(context: RuntimeState["current"], entities: any[], viewPreferences: any): string | null {
  return matchPersonaEntity(context?.identityHints.userPersonaName, entities.map(entity => ({
    name: String(entity?.name ?? entity?.displayName ?? ""), aliases: Array.isArray(entity?.aliases) ? entity.aliases.map(String) : [],
  })), typeof viewPreferences?.personaEntity === "string" ? viewPreferences.personaEntity : null);
}

export async function loadCurrentChatTranslationSources(state: RuntimeState, client: ServerClient, chatId: string,
  scope: { serverInstanceId: string; memoryLanguage: MemoryLanguage }, isCurrent: () => boolean): Promise<TranslationSource[]> {
  if (!isCurrent() || scope.memoryLanguage === "ko") return [];
  const chat = encodeURIComponent(chatId);
  // These seven datasets supply the shared reader builders. Pair identity is
  // already canonical; entities/preferences only change ordering and tier.
  const [memories, relationships, world, storySpine, social, physical, initial] = await Promise.all([
    client.request<any>(`/v1/chats/${chat}/memories`), client.request<any>(`/v1/chats/${chat}/relationships`),
    client.request<any>(`/v1/chats/${chat}/world-state?includeHistory=true`), client.request<any>(`/v1/chats/${chat}/story-spine`),
    client.request<any>(`/v1/chats/${chat}/social-knowledge`), client.request<any>(`/v1/chats/${chat}/physical-intimacy`),
    client.request<any>(`/v1/chats/${chat}/initial-calibration`),
  ]);
  if (!isCurrent()) return [];
  const data: DashboardData = { ...emptyData(), health: { instanceId: scope.serverInstanceId }, memories: memories.items, relationships: relationships.items,
    relationshipEvents: relationships.events ?? [], ...world, storySpine, socialKnowledge: social.items, physicalIntimacy: physical.items, initialCalibration: initial };
  if (data.memories.some(memory => !memory.evidenceSummary && memoryEvidence(memory).some(item => !item.quote))) {
    data.messages = (await client.request<any>(`/v1/chats/${chat}/messages`)).items;
  }
  if (!isCurrent()) return [];
  return backgroundTranslationRecords(state, data).map(record => ({ ...record,
    serverInstanceId: scope.serverInstanceId, chatId, sourceLanguage: scope.memoryLanguage }));
}

export async function prefetchCurrentChatTranslations(state: RuntimeState, client: ServerClient, chatId: string,
  scope: { serverInstanceId: string; memoryLanguage: MemoryLanguage }, isCurrent: () => boolean): Promise<TranslationSource[]> {
  if (!backgroundTranslationEnabled(state)) return [];
  return prefetchTranslationRecords(state, await loadCurrentChatTranslationSources(state, client, chatId, scope, isCurrent), isCurrent);
}

// Keep the host/server write acknowledgement independent of later source or dashboard read failures.
export function finishSettingsSave(saved: () => void, followUp: () => Promise<void>, report: (error: unknown) => void): Promise<void> {
  saved();
  return Promise.resolve().then(followUp).catch(report);
}

function extractionSettingsSignature(settings: PluginSettings, chatId: string, characterId: string): string {
  return JSON.stringify([settings.serverUrl, settings.serverInstances[settings.serverUrl], chatId, characterId,
    settings.defaultChatEnabled, settings.characterEnabled[characterId], settings.chatEnabled[chatId],
    resolveChatSetting(settings, "profiles", chatId), resolveChatSetting(settings, "includeUserMessages", chatId),
    resolveChatSetting(settings, "extractionGroupTurns", chatId), resolveChatSetting(settings, "memoryLanguages", chatId),
    Object.hasOwn(settings.memoryLanguages, chatId), settings.sourceProtectionTurns, settings.editProtectionTurns,
    settings.canonicalizationPolicy, settings.extractionEngine, settings.postExtractionReview,
    settings.backfillApproved[serverScopeKey(settings, chatId) ?? ""]]);
}

export function homeSourceUnchanged(home: DashboardData, chatId: string, receipt: ReturnType<typeof cachedSourceReceipt>): boolean {
  const seen = home.sourceReceipt;
  return home.chatId === chatId && Boolean(home.currentChat && !home.error && !home.failedDatasets?.length
    && seen?.serverInstanceId && seen.serverInstanceId === home.health?.instanceId && seen.serverInstanceId === receipt?.serverInstanceId
    && !seen.sourceChangeHeld && !receipt.sourceChangeHeld && seen.sourceInventory && seen.sourceInventory === receipt.sourceInventory
    && Number.isSafeInteger(seen.sourceRevision) && seen.sourceRevision === receipt.sourceRevision);
}

const dashboardLoads = new WeakMap<RuntimeState, number>();
type DashboardLoadOptions = {tab?:Tab;previous?:DashboardData;reuseContext?:boolean;parameters?:Record<string,string>;onCached?:(data:DashboardData)=>void};
const sessionScreenOwners = new WeakMap<RuntimeState,Map<string,DashboardData>>();
function screensFor(state:RuntimeState) {let screens=sessionScreenOwners.get(state);if(!screens)sessionScreenOwners.set(state,screens=new Map());return screens;}
function screenCacheKey(state:RuntimeState,chatId:string,tab:Tab,instanceId?:string) {
  const url=state.settings.serverUrl.replace(/\/$/,'');
  return JSON.stringify([url,state.settings.serverToken,instanceId ?? state.settings.serverInstances[url],chatId,tab]);
}
export async function loadDashboardData(state:RuntimeState,client:ServerClient,options:DashboardLoadOptions={}):Promise<DashboardData> {
  const result=await loadDashboardDataRequest(state,client,options);
  const sessionScreens=screensFor(state);
  if(result.chatId && !result.connectionIssue && !result.error) {
    const key=screenCacheKey(state,result.chatId,options.tab ?? 'overview',result.health?.instanceId);
    sessionScreens.delete(key);sessionScreens.set(key,result);
    while(sessionScreens.size>20)sessionScreens.delete(sessionScreens.keys().next().value!);
  }
  return result;
}
async function loadDashboardDataRequest(state:RuntimeState,client:ServerClient,options:DashboardLoadOptions):Promise<DashboardData> {
  const serverUrl=state.settings.serverUrl;
  const loadRevision=(dashboardLoads.get(state) ?? 0)+1;dashboardLoads.set(state,loadRevision);
  let supportsViews=false, screenBatch:any;
  const viewParameters=()=>{
    const keys:Partial<Record<Tab,string[]>>={overview:['date','tz','offset','memoryIds','stateIds','translationMemoryIds','sentOpen'],timeline:['reader','display','selected','query','sortOrder','bookmarkedOnly','landmarkOnly','pinnedOnly','alwaysInjectOnly','includeInactive'],story:['selectedGroupId','selectedPart'],initial:['selectedPerson'],relationships:['selectedPair'],world:options.parameters?.calendar==='true'?['calendar','year','month','selectedDate']:['calendar','nowMode','selectedRecord']};
    return {...(state.current?.storyNow ? {storyNow:JSON.stringify(state.current.storyNow)} : {}),translationTarget:state.settings.translationDisplay==='ko'?'ko':'',...Object.fromEntries((keys[options.tab ?? 'overview'] ?? []).flatMap(key=>options.parameters?.[key]===undefined ? [] : [[key,options.parameters[key]]])),persona:state.current?.identityHints?.userPersonaName ?? '',...(options.tab==='timeline' && options.parameters?.reader==='false'?{selected:''}:{})};
  };
  const parameterKey=()=>JSON.stringify([options.tab ?? 'overview',viewParameters()]);
  let screenParameters=parameterKey();
  const parameters=()=>new URLSearchParams({screen:options.tab ?? 'overview',...viewParameters(),
    ...(!previous?.error && !previous?.contextError && !previous?.failedDatasets?.length && previous?.screenParameters === screenParameters && previous.dataVersion && previous.chatId === state.current?.chatId ? {version:previous.dataVersion,instance:previous.health?.instanceId ?? ''} : {})});
  const readHome=(chatId:string)=>client.request<any>(`/v1/chats/${encodeURIComponent(chatId)}/${supportsViews ? (['overview','timeline'].includes(options.tab ?? 'overview')?'dashboard-view?':'dashboard-screen?')+parameters() : 'dashboard-home?'+new URLSearchParams({projection:'home-v1',...(state.current?.storyNow ? {storyNow:JSON.stringify(state.current.storyNow)} : {})})}`);
  const hostStartedAt = typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__ ? performance.now() : 0;
  let confirmedChatId:string|undefined;
  const contextPromise=options.reuseContext && state.current ? Promise.resolve({context:state.current,error:undefined}) : readOptionalDashboardContext(state,id=>{confirmedChatId=id;});
  const requested = new Set(options.tab ? dashboardDatasetsForTab(options.tab) : ALL_DASHBOARD_DATASETS);
  if (!isServerConfigured(state.settings)) {
    const contextCall = await Promise.resolve(contextPromise).then(
      (value) => ({ status: "fulfilled", value }) as PromiseFulfilledResult<any>,
      (reason) => ({ status: "rejected", reason }) as PromiseRejectedResult,
    );
    return {
      ...emptyData(),
      loadedDatasets: [...requested],
      contextError: contextCall.status === "rejected" ? String(contextCall.reason) : contextCall.value.error,
      connectionIssue: describeServerConnectionIssue(state.settings),
    };
  }
  const healthResult = Promise.allSettled([client.readDashboardHealth?.() ?? client.request<any>("/v1/health", {}, SERVER_STATUS_TIMEOUT_MS)]);
  const [contextCall] = await Promise.allSettled([contextPromise]);
  if ((typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) && !options.reuseContext) recordDashboardHost(state, performance.now() - hostStartedAt);
  const optionalContext = contextCall.status === "fulfilled" ? contextCall.value : { error: String(contextCall.reason) };
  screenParameters=parameterKey();
  if(optionalContext.error && confirmedChatId!==state.current?.chatId){state.current=undefined;state.statusSummary=undefined;state.lastPrepare=undefined;state.chatOpen=undefined;state.lineageOperation=undefined;state.activityReady=false;state.episodeActivity=null;state.refreshStatusWidget?.();}
  const context = optionalContext.context ?? (optionalContext.error && confirmedChatId===state.current?.chatId ? state.current : undefined);
  const assertCurrent = () => {
    if (state.settings.serverUrl !== serverUrl || state.current?.chatId !== context?.chatId || dashboardLoads.get(state) !== loadRevision) throw new Error('Dashboard request superseded');
  };
  assertCurrent();
  const cached=context?.chatId ? screensFor(state).get(screenCacheKey(state,context.chatId,options.tab ?? 'overview')) : undefined;
  if(cached) options.onCached?.(cached);
  screenParameters=parameterKey();
  let previous = cached && options.previous?.screenParameters && JSON.parse(options.previous.screenParameters)[0] !== (options.tab ?? 'overview') ? cached : options.previous && (!options.previous.serverUrl || options.previous.serverUrl === serverUrl) && options.previous.chatId === context?.chatId ? options.previous : cached ?? emptyData();
  const knownCompatible = previous.health?.apiRevision === RCM_API_REVISION || client.hasCompatibleDashboardApi?.();
  const readStatus = () => client.request<any>(`/v1/chats/${encodeURIComponent(context!.chatId)}/status`);
  const earlyStatus = options.tab === "settings" && context && !optionalContext.error && knownCompatible
    ? Promise.allSettled([readStatus()]) : undefined;
  const earlyQuiz = earlyStatus && previous.currentChat && previous.health?.capabilities?.quizManagement
    ? client.quizStatus(context!.chatId).catch(() => undefined) : undefined;
  const [healthCall] = await healthResult;
  supportsViews=healthCall.status === "fulfilled" && healthCall.value?.capabilities?.dashboardViews === true;
  if(!supportsViews && options.previous && options.previous.chatId===context?.chatId && (!options.previous?.serverUrl || options.previous.serverUrl===serverUrl))previous=options.previous;
  assertCurrent();
  if (healthCall.status === "fulfilled" && Number(healthCall.value?.apiRevision) !== RCM_API_REVISION) {
    const health = healthCall.value;
    // Update discovery must not delay the already-known compatibility state.
    void refreshUpdateStatus(state, client, { remote: true });
    return {
      ...emptyData(), chatId: context?.chatId, health, loadedDatasets: [...requested],
      connectionIssue: describeServerConnectionIssue(state.settings, new ServerCompatibilityError(Number(health?.apiRevision))),
    };
  }
  const adminPromise = !options.tab || options.tab === 'data'
    ? Promise.allSettled([client.request<any>('/v1/admin/chats')]).then(([result]) => result)
    : Promise.resolve(undefined);
  const endpoint = (dataset: DashboardChatDataset): string => {
    const chat = encodeURIComponent(context!.chatId);
    const paths: Record<DashboardChatDataset, string> = {
      gapRecovery: "gap-recovery", memories: "memories", messages: "messages", relationships: "relationships", world: "world-state?includeHistory=true",
      conflicts: "conflicts", jobs: "jobs", recallLogs: "recall-logs", entities: "entities", reviews: "reconciliation-reviews?status=pending&view=list",
      lineage: "lineage", socialKnowledge: "social-knowledge", physicalIntimacy: "physical-intimacy", status: "status",
      pairProgress: "pair-progress", viewPreferences: "view-preferences", calendarEvents: "calendar-events", audits: "extraction-audits?view=list", initialCalibration: "initial-calibration", storySpine: "story-spine",
    };
    const personaHint = context?.identityHints.userPersonaName?.trim();
    const query = dataset === "pairProgress" && personaHint ? `?userPersonaName=${encodeURIComponent(personaHint)}` : "";
    if(supportsViews && (options.tab==='initial' && ['world','socialKnowledge'].includes(dataset))) {
      const scoped=new URLSearchParams({view:'person',selectedPerson:options.parameters?.selectedPerson ?? '',persona:context?.identityHints.userPersonaName ?? '',...(dataset==='world' ? {includeHistory:'true'} : {})});
      return `/v1/chats/${chat}/${paths[dataset].split('?')[0]}?${scoped}`;
    }
    if(supportsViews && dataset==='relationships' && (options.tab==='initial' || options.tab==='relationships' && !options.parameters?.selectedPair))return `/v1/chats/${chat}/relationships?view=list`;
    return `/v1/chats/${chat}/${paths[dataset]}${query}`;
  };
  const chatCalls = new Map<DashboardChatDataset, PromiseSettledResult<any>>();
  let dataVersion: string | undefined;
  let fetchedDataset = false;
  let homeProjected = previous.homeProjected;
  if (context && !optionalContext.error && healthCall.status === "fulfilled") {
    const calendarSupported = healthCall.value?.capabilities?.calendarEvents === true;
    if (options.tab === "overview" || supportsViews && options.tab !== "albums") {
      try {
        const [result] = await Promise.allSettled([readHome(context.chatId)]);
        if (result.status === "rejected") throw result.reason;
        const batch = screenBatch = result.value;
        assertCurrent();
        if(batch.translations)seedDashboardTranslations(state,{serverInstanceId:batch.instanceId ?? healthCall.value.instanceId,chatId:context.chatId},batch.translations);
        if(batch.notModified && previous.dataVersion === batch.version) return {...previous,health:healthCall.value,unchanged:true};
        dataVersion = batch.version;
        homeProjected = batch.projection === "home-v1";
        // Retain full tab snapshots only when the server confirms the same version.
        if (!batch.version || previous.dataVersion !== batch.version || previous.health?.instanceId !== healthCall.value.instanceId) {
          previous = { ...previous, loadedDatasets: [], datasetValues: undefined };
        }
        for (const dataset of requested) {
          if (dataset === "calendarEvents" && (!calendarSupported || !batch.datasets?.[dataset])) {
            chatCalls.set(dataset, { status: "fulfilled", value: { items: [] } });
            continue;
          }
          const result = batch.datasets?.[dataset];
          chatCalls.set(dataset, result?.ok
            ? { status: "fulfilled", value: result.value }
            : { status: "rejected", reason: new Error(result?.error ?? `Missing dashboard dataset: ${dataset}`) });
        }
      } catch (reason) {
        for (const dataset of requested) chatCalls.set(dataset, { status: "rejected", reason });
      }
    } else {
      await Promise.all([...requested].map(async (dataset) => {
      if (dataVersion && previous.loadedDatasets?.includes(dataset) && !previous.projectedDatasets?.includes(dataset) && previous.datasetValues?.[dataset] !== undefined) {
        chatCalls.set(dataset, { status: "fulfilled", value: previous.datasetValues[dataset] });
        return;
      }
      if (dataset === "calendarEvents" && !calendarSupported) {
        chatCalls.set(dataset, { status: "fulfilled", value: { items: [] } });
        return;
      }
      if(supportsViews && (options.tab==='initial' && dataset==='physicalIntimacy' || options.tab==='relationships' && !options.parameters?.selectedPair && ['world','socialKnowledge','physicalIntimacy','pairProgress'].includes(dataset))) {
        chatCalls.set(dataset,{status:'fulfilled',value:dataset==='world' ? {assertions:[],beliefs:[],promises:[],endedAssertions:[],endedBeliefs:[],promiseHistory:[]} : {items:[],jobs:{}}});return;
      }
      fetchedDataset = true;
      const path=supportsViews && dataset === 'memories' ? endpoint(dataset)+'?'+new URLSearchParams({storyNow:context.storyNow ? JSON.stringify(context.storyNow) : '',view:(['story','initial','world','relationships'].includes(options.tab ?? '') ? options.tab! : 'rows'),persona:context.identityHints.userPersonaName ?? '',selectedPerson:options.parameters?.selectedPerson ?? '',selectedPair:options.parameters?.selectedPair ?? '',calendar:options.parameters?.calendar ?? 'false'}) : endpoint(dataset);
      const result = dataset === "status" && earlyStatus ? (await earlyStatus)[0] : await client.request<any>(path).then(
        (value) => ({ status: "fulfilled", value }) as PromiseFulfilledResult<any>,
        (reason) => ({ status: "rejected", reason }) as PromiseRejectedResult,
      );
      chatCalls.set(dataset, result);
      }));

    }
  }
  const adminCall = await adminPromise;
  let adminChats = adminCall?.status === 'fulfilled' ? adminCall.value.items ?? [] : previous.adminChats;
  const statusCall = chatCalls.get('status');
  const currentChat = statusCall?.status === 'fulfilled' && statusCall.value.chat !== undefined ? statusCall.value.chat : previous.currentChat;
  const serverHasCurrent = Boolean(context && currentChat !== null && (currentChat || adminChats.some((chat:any) => chat.id === context.chatId)));
  // Only a successful current-chat response confirms deletion; failures retain the cache.
  if (statusCall?.status === 'fulfilled' && statusCall.value.chat === null) {
    previous = emptyData();
    adminChats = adminChats.filter((chat:any) => chat.id !== context?.chatId);
    chatCalls.clear();
    chatCalls.set('status',statusCall);
  }
  let quizStatus = previous.quizStatus;
  if (options.tab === "settings" && context && serverHasCurrent && healthCall.status === "fulfilled" && healthCall.value?.capabilities?.quizManagement) {
    try { quizStatus = await (earlyQuiz ?? client.quizStatus(context.chatId)); } catch { quizStatus = undefined; }
  }
  const failedDatasets = [...chatCalls]
    .filter(([, result]) => result.status === "rejected")
    .map(([dataset]) => dataset);
  const datasetLabels: Record<DashboardChatDataset, string> = {
    gapRecovery: "빠진 원문", pairProgress: "두 사람의 진도", memories: "기억", messages: "원문", relationships: "관계",
    world: "현재 상태", conflicts: "충돌", jobs: "처리 상태", recallLogs: "회상 기록", entities: "인물", reviews: "검토 항목",
    lineage: "채팅 연결", socialKnowledge: "인식", physicalIntimacy: "스킨십", viewPreferences: "화면 설정", calendarEvents: "달력 일정",
    status: "채팅 상태", audits: "재검수", initialCalibration: "초기 설정", storySpine: "줄거리",
  };
  const failedDataset = [...chatCalls].find((entry): entry is [DashboardChatDataset, PromiseRejectedResult] => entry[1].status === "rejected");
  const failure = healthCall.status === "rejected" ? { label: "서버 상태", reason: healthCall.reason }
    : adminCall?.status === "rejected" ? { label: "채팅 목록", reason: adminCall.reason }
    : failedDataset ? { label: datasetLabels[failedDataset[0]], reason: failedDataset[1].reason } : undefined;
  if((failure || optionalContext.error) && (supportsViews || previous.health?.capabilities?.dashboardViews) && previous.chatId===context?.chatId
    && previous.screenParameters && JSON.parse(previous.screenParameters)[0]===(options.tab ?? 'overview')
    && (healthCall.status!=='fulfilled' || previous.health?.instanceId===healthCall.value.instanceId)){
    return {...previous,health:healthCall.status==='fulfilled'?healthCall.value:previous.health,unchanged:false,failedDatasets,
      loadedDatasets:previous.loadedDatasets?.filter(key=>!failedDatasets.includes(key)),
      contextError:optionalContext.error,error:failure?`${failure.label}를 불러오지 못했어요. ${errorMessage(failure.reason)}`:undefined,errorReport:failure?formatServerError(failure.reason):undefined,
      adminError:adminCall?.status==='rejected'?String(adminCall.reason):undefined};
  }
  const loadedDatasets = new Set(previous.loadedDatasets ?? []);
  failedDatasets.forEach((dataset) => loadedDatasets.delete(dataset));
  if (context && statusCall?.status === 'fulfilled' && currentChat === null) requested.forEach((dataset) => loadedDatasets.add(dataset));
  for (const [dataset, result] of chatCalls) if (result.status === "fulfilled") loadedDatasets.add(dataset);
  const value = (dataset: DashboardChatDataset, fallback: any) => chatCalls.get(dataset)?.status === "fulfilled"
    ? (chatCalls.get(dataset) as PromiseFulfilledResult<any>).value
    : fallback;
  const worldState = value("world", {
    alwaysInjectCount: previous.nowAlwaysInjectCount, seeds: previous.seeds, assertions: previous.assertions, beliefs: previous.beliefs, promises: previous.promises,
    endedAssertions: previous.endedAssertions, endedBeliefs: previous.endedBeliefs,
    userDeletedBeliefs: previous.userDeletedBeliefs, promiseHistory: previous.promiseHistory,
  });
  const relationshipState = value("relationships", { items: previous.relationships, events: previous.relationshipEvents });
  const progressState = value("pairProgress", { items: previous.pairProgress, unavailableReason: previous.pairProgressUnavailableReason });
  const viewPreferences = value("viewPreferences", previous.viewPreferences);
  const entities = value("entities", { items: previous.entities }).items;
  // Identity can arrive after the datasets (or during their requests). Resolve
  // from this chat's loaded cache too, and retain the last result on failure.
  const identityContext = state.current?.chatId === context?.chatId ? state.current : context;
  const personaResolutionReady = Boolean(identityContext?.identityHints.userPersonaName || viewPreferences?.personaEntity)
    && loadedDatasets.has("viewPreferences") && loadedDatasets.has("entities");
  const personaEntity = personaResolutionReady
    ? resolveDashboardPersonaEntity(identityContext, entities, viewPreferences)
    : previous.personaEntity;
  const jobsState = value("jobs", {
    items: previous.jobs, cancelledMessages: previous.cancelledMessages, waitingForAssistant: previous.waitingForAssistant,
    bufferedMessages: previous.bufferedMessages, excludedMessages: previous.excludedMessages, backfillMessages: previous.backfillMessages, bufferedTurns: previous.bufferedTurns, protectedTurns: previous.protectedTurns, bufferedSourceTokens: previous.bufferedSourceTokens,
    extractionGroupTurns: previous.extractionGroupTurns, recoverableMessages: previous.recoverableMessages,
    historicalBackfillMessages: previous.historicalBackfillMessages, ingestionState: previous.ingestionState,
  });
  const clockValue = screenBatch?.memoryClock ?? latestStoryTime({ memories: value("memories", { items: previous.memories }).items });
  if (context) {
    observeMemoryClock(state, context.chatId, clockValue);
    context.storyNow = currentStatusClock(state, context.chatId);
  }
  const statusState = value("status", { pendingReviews: previous.pendingReviews, progress: previous.coldStartProgress });
  const lineageFresh = !optionalContext.error && (chatCalls.get('lineage')?.status === 'fulfilled' || chatCalls.get('status')?.status === 'fulfilled' && Boolean(statusState.lineage));
  const lineage = (lineageFresh ? value("lineage", statusState.lineage) : { status: 'none' }) as ChatLineageStatus;
  const calibration = chatCalls.get('initialCalibration')?.status === 'fulfilled' ? value('initialCalibration', undefined)
    : chatCalls.get('status')?.status === 'fulfilled' ? statusState.initialCalibration : undefined;
  const gapRecoveryDismissed = value("gapRecovery", previous.gapRecovery)?.results?.some((row: any) => row.status === "done") && await loadStoredJson<boolean>(`rcm:gap-dismissed:${serverScopeKey(state.settings, context?.chatId ?? "")}`) === true;
  assertCurrent();
  if (!lineageFresh && requested.has('lineage')) state.statusStale = true;
  if ((!options.tab || options.tab === "overview" || options.tab === "initial")
    && context && healthCall.status === "fulfilled" && isChatMemoryEnabled(state.settings, context.chatId, context.characterId)
    && lineageFresh && chatCalls.get('initialCalibration')?.status === 'fulfilled'
    && needsOpenedChatResolution(state, calibration, lineage)) {
    void resolveOpenedChat(state, client).catch(() => undefined); // operation owns visible errors
  }
  if (context && lineageFresh) syncLineageActivity(state, context.chatId, lineage, calibration);
  const currentAdmin = currentChat !== undefined ? currentChat : context ? adminChats.find((chat:any) => chat.id === context.chatId) : undefined;
  const currentHasDerived = currentAdmin?.hasDerived ?? (currentAdmin && ["memories", "relationships", "assertions", "beliefs", "promises"].some((key) => Number(currentAdmin[key] ?? 0) > 0));
  if (lineageFresh && requested.has("lineage") && context && healthCall.status === "fulfilled" && healthCall.value?.capabilities?.readOnlyLineageProbe && lineage.status === "none" && !context.hostIdentity && !currentHasDerived) {
    void probeDashboardLineage(state, client, context);
  } else if (requested.has("lineage") && (!lineageFresh || !context || context.hostIdentity || lineage.status !== "none" || currentHasDerived)) {
    state.lineageProbe = undefined;
  }
  return {
    chatId: context?.chatId,
    dashboardPairs:value('memories',{}).dashboardPairs, pairSceneCounts:value('memories',{}).pairSceneCounts, peopleSceneCounts:value('memories',{}).peopleSceneCounts,
    screenParameters:screenBatch?.timelinePage?.reader && options.parameters ? JSON.stringify([options.tab,{...JSON.parse(screenParameters)[1],selected:screenBatch.timelinePage.reader.id}]) : screenParameters, unchanged:false,
    dashboardCast:value('memories',{}).dashboardCast, storySummary:value('memories',{}).storyView, homeView:screenBatch?.homeView, screenCalendar:screenBatch?.screenCalendar ?? value('memories',{}).screenCalendar, timelinePage:screenBatch?.timelinePage,
    dataVersion, homeProjected, translations:screenBatch?.translations,
    datasetValues: { ...previous.datasetValues, ...Object.fromEntries([...chatCalls].filter(([, result]) => result.status === "fulfilled")
      .map(([key, result]) => [key, options.tab === "overview" && homeProjected && ["memories", "world", "storySpine", "jobs"].includes(key)
        && previous.datasetValues?.[key] !== undefined && !previous.projectedDatasets?.includes(key) ? previous.datasetValues[key] : (result as PromiseFulfilledResult<any>).value])) },
    projectedDatasets: options.tab === "overview" && homeProjected ? (["memories", "world", "storySpine", "jobs"] as DashboardChatDataset[])
      .filter(key => previous.datasetValues?.[key] === undefined || previous.projectedDatasets?.includes(key))
      : (previous.projectedDatasets ?? []).filter(dataset => chatCalls.get(dataset)?.status !== "fulfilled"),
    upgrade:statusState.upgrade ?? previous.upgrade,
    storyNow: context?.storyNow,
    serverUrl, lineageFresh,
    sourceReceipt: statusCall?.status === "fulfilled" ? { sourceRevision: statusState.sourceRevision,
      sourceInventory: statusState.sourceInventory, serverInstanceId: statusState.serverInstanceId, sourceChangeHeld: statusState.sourceChangeHeld } : undefined,
    quizStatus,
    loadedDatasets: [...loadedDatasets],
    failedDatasets,
    health: healthCall.status === "fulfilled" ? {...healthCall.value,...(screenBatch?.instanceId ? {instanceId:screenBatch.instanceId} : {})} : previous.health,
    gapRecovery: value("gapRecovery", previous.gapRecovery),
    gapRecoveryDismissed,
    alwaysInject: value("memories", { alwaysInject: previous.alwaysInject }).alwaysInject,
    memories: value("memories", { items: previous.memories }).items,
    storySpine: value("storySpine", previous.storySpine),
    messages: value("messages", { items: previous.messages }).items,
    relationships: relationshipState.items,
    relationshipEvents: relationshipState.events ?? [],
    coldStartProgress: statusState.progress,
    pendingReviews: Number.isFinite(Number(statusState.pendingReviews)) ? Math.max(0, Number(statusState.pendingReviews)) : previous.pendingReviews,
    physicalIntimacy: screenBatch?.physicalIntimacy ?? value("physicalIntimacy", { items: previous.physicalIntimacy }).items,
    entities,
    socialKnowledge: value("socialKnowledge", { items: previous.socialKnowledge }).items,
    socialKnowledgeJobs: value("socialKnowledge", { jobs: previous.socialKnowledgeJobs }).jobs ?? {},
    pairProgress: progressState.items ?? [],
    pairProgressUnavailableReason: progressState.unavailableReason,
    viewPreferences: {
      personaEntity: typeof viewPreferences?.personaEntity === "string" ? viewPreferences.personaEntity : null,
      hiddenAnniversaries: Array.isArray(viewPreferences?.hiddenAnniversaries) ? viewPreferences.hiddenAnniversaries.map(String) : [],
    },
    calendarEvents: value("calendarEvents", { items: previous.calendarEvents ?? [] }).items ?? [],
    personaEntity,
    nowAlwaysInjectCount: worldState.alwaysInjectCount ?? 0,
    seeds: worldState.seeds ?? [],
    assertions: worldState.assertions ?? [],
    beliefs: worldState.beliefs ?? [],
    promises: worldState.promises ?? [],
    endedAssertions: worldState.endedAssertions ?? [],
    endedBeliefs: worldState.endedBeliefs ?? [],
    userDeletedBeliefs: worldState.userDeletedBeliefs ?? [],
    promiseHistory: worldState.promiseHistory ?? [],
    conflicts: value("conflicts", { items: previous.conflicts }).items,
    reconciliationReviews: value("reviews", { items: previous.reconciliationReviews }).items,
    extractionAudits: value("audits", { items: previous.extractionAudits }).items,
    initialCalibration: lineageFresh && currentLineageOperation(state)?.kind !== 'open' ? calibration : undefined,
    jobs: jobsState.items,
    completedProcessingJobs:jobsState.completedProcessingJobs,
    cancelledMessages: Number(jobsState.cancelledMessages ?? 0),
    waitingForAssistant: Number(jobsState.waitingForAssistant ?? 0),
    bufferedMessages: Number(jobsState.bufferedMessages ?? 0),
    excludedMessages: Number(jobsState.excludedMessages ?? 0),
    backfillMessages: Number(jobsState.backfillMessages ?? 0),
    bufferedTurns: Number(jobsState.bufferedTurns ?? 0),
    protectedTurns: Number(jobsState.protectedTurns ?? 0),
    bufferedSourceTokens: Number(jobsState.bufferedSourceTokens ?? 0),
    extractionGroupTurns: Number(jobsState.extractionGroupTurns ?? 6),
    recoverableMessages: Number(jobsState.recoverableMessages ?? 0),
    historicalBackfillMessages: Number(jobsState.historicalBackfillMessages ?? 0),
    ingestionState: jobsState.ingestionState,
    recallLogs: value("recallLogs", { items: previous.recallLogs }).items,
    adminChats,
    currentChat,
    currentChatError: statusCall?.status === 'rejected' ? String(statusCall.reason) : undefined,
    recentChatCleanup: adminCall?.status === "fulfilled" ? adminCall.value.recentCleanup : previous.recentChatCleanup,
    lineage,
    jobsError: requested.has("jobs")
      ? chatCalls.get("jobs")?.status === "rejected" ? String((chatCalls.get("jobs") as PromiseRejectedResult).reason) : undefined
      : previous.jobsError,
    adminError: adminCall?.status === "rejected" ? String(adminCall.reason) : undefined,
    contextError: optionalContext.error,
    error: failure ? `${failure.label}를 불러오지 못했어요. ${errorMessage(failure.reason)}` : undefined,
    errorReport: formatServerError(failure?.reason),
    connectionIssue: healthCall.status === "rejected" ? describeServerConnectionIssue(state.settings, healthCall.reason) : undefined,
  };
}

/** Scope the dashboard stylesheet so album document themes keep their own styling. */
export const DASHBOARD_FONT_LINKS = ALBUM_FONT_LINKS + '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@112..125,400..600&family=Cormorant+Garamond:ital,wght@1,500&display=swap">';

// The album is an embedded document: dashboard components and resets stop at its root.
// The view's TOC/menu/lightbox are siblings of the book and remain in this scope.
// Scoped selectors are implicitly descendants of the scope root, so `:root` token rules must be written as `:scope`.
export const dashboardStylesheet = (): string => `${ALBUM_FONT_CSS}
@scope (:root) to (.alb-album) {
${(PHONE_CSS + HOLIDAY_CSS + SNOW_CSS + ALBUM_CONTROLS_CSS + ALBUM_SHELF_CSS + ALBUM_WIZARD_CSS + ALBUM_VIEW_CSS + ALBUM_VERSIONS_CSS + ALBUM_EDIT_CSS + ALBUM_PHOTO_SHEET_CSS + ALBUM_SCREEN_CSS).replace(/:root\b/g, ":scope")}
}`;

export const filmTheme = (preferredTheme?: RuntimeState["settings"]["dashboardTheme"]): "night" | "day" => preferredTheme === "light" ? "day" : "night";

export function scheduleDashboardRetry(
  key: string,
  isCurrent: (key: string) => boolean,
  retry: () => void | Promise<void>,
  delayMs = 3_000,
): () => void {
  let cancelled = false;
  const timer = setTimeout(() => {
    if (!cancelled && isCurrent(key)) void retry();
  }, delayMs);
  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}

async function applyDashboardTheme(preferredTheme?: RuntimeState["settings"]["dashboardTheme"]): Promise<void> {
  document.documentElement.dataset.theme = filmTheme(preferredTheme);
}

/** An explicit Enter submission may replace its result pane while its input
 * remains focused. Passive refreshes still protect all focused editors. */
export function renderSourceNavigationCompletion(root: HTMLElement, render: (completeSourceNavigation: boolean) => void): void {
  const input = root.ownerDocument.activeElement as HTMLInputElement | null;
  const form = input && root.contains(input) ? input.closest<HTMLFormElement>('#organization-search-form, #organization-jump-form') : null;
  const saved = form && input?.matches('input') ? { formId: form.id, value: input.value,
    start: input.selectionStart, end: input.selectionEnd, direction: input.selectionDirection } : undefined;
  render(Boolean(saved));
  if (!saved) return;
  const replacement = root.querySelector<HTMLInputElement>(`#${saved.formId} input`);
  if (!replacement) return;
  replacement.value = saved.value;
  replacement.focus({ preventScroll: true });
  if (saved.start !== null && saved.end !== null) replacement.setSelectionRange(saved.start, saved.end, saved.direction ?? undefined);
}

export async function openDashboard(state: RuntimeState, client: ServerClient, previewSnow = false): Promise<void> {
  let screenTap = typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__ ? performance.now() : undefined;
  let screenTiming: DashboardLoadTiming | undefined;
  document.documentElement.lang = "ko";
  document.documentElement.dataset.theme = filmTheme(state.settings.dashboardTheme);
  document.documentElement.dataset.skin = "phone";
  document.documentElement.dataset.wallpaper = state.settings.homeWallpaper ?? "bloom";
  document.title = "Risu Cognitive Memory";
  if (!document.getElementById("rcm-style")) {
    document.head.innerHTML = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${DASHBOARD_FONT_LINKS}<style id="rcm-style">${dashboardStylesheet()}</style>`;
  }
  document.body.className = "film";
  document.body.innerHTML = '<div id="app" class="app" aria-busy="true"></div>';
  const root = document.getElementById("app")!;
  client.onDashboardHealthChanged=()=>{if(state.dashboardOpen)void refresh({forceApply:true});};
  installMenuController(root);
  const snow = createHomeSnow(document, () => state.settings.christmasSnow !== false, previewSnow);
  let focusSettings = state.dashboardFocusSettings;
  state.dashboardFocusSettings = undefined;
  const setupView = createSetupView();
  const processing = new ProcessingController(client,()=>({chatId:state.current?.chatId,server:state.settings.serverUrl}));
  const setupActions = createSetupController(setupView, root, state, client, {
    syncSources: async chatId => { await syncCurrentSourceLedger(client,state,chatId); },
    getData: () => data, getActiveTab: () => activeTab, setActiveTab: tab => { activeTab = tab; },
    clearEditor: () => { formDirty = false; },
    render: invalidate => render(invalidate), refresh: () => refresh({ forceApply: true }),
    confirm: confirmDashboard, drainWorker: () => { void drainWorker(state, client); },
  });
  await setToastDashboard(state, document);
  let activeTab: Tab = focusSettings ? "settings" : "overview";
  const albumShelf = createAlbumShelfController(root, client, {
    render: () => render(),
    confirm: message => confirmDashboard(message, false, { title: "앨범 지우기", confirm: "앨범 지우기", danger: true }),
  });
  const albumView = createAlbumViewController(root, albumClient(client), {
    toast: message => showActionSaveState({ kind: "success", message }),
    host: risuai,
    render: () => render(),
    closed: () => { activeTab = "albums"; void refresh(); },
    confirm: message => confirmDashboard(message, false, { title: "앨범 지우기", confirm: "앨범 지우기", danger: true }),
  });
  const albumWizard = createAlbumWizardController(root, client, {
    host: risuai,
    currentChatId: () => state.current?.chatId, openAlbumView: id => albumView.openAlbumView(id),
    render: () => render(), closed: () => { activeTab = "albums"; void refresh(); },
  });
  let nowFilter: NowFilter = "all";
  let nowSort: NowSort = "recent";
  const nowView: NowView = { mode: "now", selected: "", mobileDetail: false, listOnly: false };
  const sentView: SentView = { open: false, more: new Set() };
  const promiseStatusInFlight = new Set<string>();
  const landmarkPatchQueue = new MemoryLandmarkPatchQueue<LandmarkKind>();
  const currentMemoryLandmarks = (memoryId: string): LandmarkKind[] => {
    const memory = data.memories.find((item) => item.id === memoryId);
    if (!memory) return [];
    if (!Array.isArray(memory.landmarkKinds)) memory.landmarkKinds = [];
    return memory.landmarkKinds;
  };
  let worldEditor: WorldEditor | undefined;
  // An editor opened from 현재 replaces the page until it is saved or cancelled.
  let worldEditorOnNow = false;
  let selectedMemory = "";
  const organizationView = createOrganizationView();
  const organizationActions = createOrganizationController(organizationView, root, state, client, {
    syncSources: async chatId => { await syncCurrentSourceLedger(client,state,chatId); },
    render: invalidate => render(invalidate), refresh: () => refresh({ forceApply: true }),
    openTimeline: () => { activeTab = "timeline"; },
    discardReadyOrganizationCandidate: () => discardReadyOrganizationCandidate(),
    drainWorker: () => { void drainWorker(state, client); },
    chooseExtractionReviewOverride,
    renderSourceNavigationCompletion: () => renderSourceNavigationCompletion(root, complete => render(true, complete)),
    isDashboardOpen: () => dashboardOpen,
    regenerationFailed: () => { addLog(state.logs, "error", "Regeneration preparation failed: [오류 원문 제외]", "REGENERATION_PREPARATION_FAILED"); },
    confirmUnpack: () => confirmDashboard("압축을 풀면 접혀 있던 원본 기억이 타임라인에 다시 나타나고, 현재 압축 요약 카드는 삭제돼요. 계속할까요?", false, { title: "압축 풀기", confirm: "압축 풀기", cancel: "취소" }),
  });

  const timelineView = createTimelineView();
  const timelineActions = createTimelineController(timelineView, root);
  // The chip's quiz opens the dashboard on the scene a question came from.
  const focusMemoryId = state.dashboardFocusMemoryId;
  state.dashboardFocusMemoryId = undefined;
  if (focusMemoryId) { activeTab = "timeline"; selectedMemory = focusMemoryId; timelineView.mobileDetail = true; }
  const storyView: StoryViewState = { selectedGroupId: "", query: "", indexOpen: false, expandedMemoryId: "", editingOverview: false };
  const peopleView = createPeopleView();
  const peopleManagement: PeopleManagementState = {};
  const peopleActions = createPeopleController(peopleView, peopleManagement, root, client, {
    getData: () => data, getChatId: () => state.current?.chatId, render: invalidate => render(invalidate),
    prepareEditor: action => {
      if (action === "select-person") navigation.supersede();
      formDirty = false;
    },
  });
  const navigationStack = new NavigationStack();
  let selectedRelationship = "";
  let relationshipSection = "state";
  let relationshipEditing = false;
  let relationshipEditingDirection = "";
  let relationshipTier = "all";
  let relationshipPerson = "";
  let relationshipMobileDetail = false;
  let relationshipQuery = "";
  const pairFlowViews = new Map<string, RelationshipFlowView>();
  let pairEmotionMode: "now" | "flow" = "now";
  const pairView = createPairView();
  const pairActions = createPairController(pairView, root, client, {
    render: () => render(),
    openEditor: kind => {
      if (kind === "new") { intimacyEditor = undefined; relationshipEditing = false; socialEditor = undefined; }
      formDirty = false;
    },
  });
  let intimacyEditor: IntimacyEditor | undefined;
  let socialEditor: SocialEditor | undefined;
  let voyageSaveState: ActionState | undefined;
  let actionSaveState: ActionState | undefined;
  let actionError: ScopedActionError | undefined;
  let dismissedDataError: string | undefined;
  let retryBusy = false;
  let retryFeedback: (ActionState & { chatId: string }) | undefined;
  let retryOffer: { chatId: string; count: number } | undefined;
  let actionSaveTimer: ReturnType<typeof setTimeout> | undefined;
  let settingsSaving = false;
  let quizActionBusy = false;
  let connectionCheckBusy = false;
  let voyageSaveBusy = false;
  const attentionView = createAttentionView();
  const attention = createAttentionController(attentionView, root, () => render(false), client,
    async chatId => { if(chatId===state.current?.chatId)await syncCurrentSourceLedger(client,state,chatId); });
  let settingsSection: SettingsSection = focusSettings ? "model" : "memory";
  /** On narrow screens, a settings section opens over the section list. */
  let settingsSectionOpen = Boolean(focusSettings);
  let data: DashboardData = { ...emptyData(), connectionIssue: state.serverConnectionIssue };
  let contextRead=false;
  let processingReview:{chatId:string;title:string;server:string;fromChat?:string;data:DashboardData}|undefined;
  const scopedProcessingReview=()=>processingReview?.server===state.settings.serverUrl&&processingReview.fromChat===state.current?.chatId?processingReview:undefined;
  const loadProcessingReview=async(chatId:string,title:string)=>{
    const server=state.settings.serverUrl,fromChat=state.current?.chatId,chat=encodeURIComponent(chatId);
    const [audits,reviews,conflicts]=await Promise.all([
      client.request<{items:any[]}>(`/v1/chats/${chat}/extraction-audits?view=list`),
      client.request<{items:any[]}>(`/v1/chats/${chat}/reconciliation-reviews?status=pending&view=list`),
      client.request<{items:any[]}>(`/v1/chats/${chat}/conflicts`),
    ]);
    if(server!==state.settings.serverUrl||fromChat!==state.current?.chatId)return;
    processingReview={chatId,title,server,fromChat,data:{...emptyData(),chatId,extractionAudits:audits.items,reconciliationReviews:reviews.items,conflicts:conflicts.items}};
  };
  const mutateProcessingReview=async(action:Parameters<typeof attention.mutate>[0],target:HTMLElement)=>{
    const scope=scopedProcessingReview();if(!scope)return;
    const result=await attention.mutate(action,target,encodeURIComponent(scope.chatId),scope.data,
      message=>showActionSaveState({kind:'success',message}),
      (message,options)=>confirmDashboard(message,false,options));
    if(result){
      if (result.kind === "reconciliation") await invalidateReconciliationTranslations(scope.chatId, scope.data, result);
      formDirty=false;await loadProcessingReview(scope.chatId,scope.title);render();
    }
  };
  let readerGeneration=0, pageLoading=false;
  let timelineObserver:IntersectionObserver|undefined;
  let timelineSearchTimer:ReturnType<typeof setTimeout>|undefined;
  const scheduleTimelineSearch=()=>{if(timelineSearchTimer)clearTimeout(timelineSearchTimer);timelineSearchTimer=setTimeout(()=>{timelineSearchTimer=undefined;if(dashboardOpen && activeTab==='timeline')void refresh({forceApply:true});},180);};
  const applyReader=(reader:any)=>{
    const previous=data.memories.find(item=>item.id===reader.memory.id);
    const memories=data.memories.filter(item=>item.id!==reader.memory.id);
    data={...data,memories:[...memories,{...previous,...reader.memory,timelineListRow:previous?.timelineListRow ?? false}]};
    data.messages=reader.messages;data.relationshipEvents=reader.relationshipEvents;data.physicalIntimacy=reader.physicalIntimacy;
    data.translations=mergeDashboardTranslations(state,data.translations,reader.translations);
    data.alwaysInject=reader.alwaysInject;
    if(data.screenParameters) {
      const [tab,parameters]=JSON.parse(data.screenParameters);
      if(tab==='timeline'){parameters.selected=parameters.reader==='false'?'':reader.memory.id;data.screenParameters=JSON.stringify([tab,parameters]);}
    }
    if(data.timelinePage)data.timelinePage.reader={id:reader.memory.id,previous:reader.previous,next:reader.next};
  };
  const readMemory=async(id:string)=>{
    if(!data.health?.capabilities?.dashboardViews || !data.chatId || !id)return;
    const generation=++readerGeneration, scope=JSON.stringify([state.settings.serverUrl,data.health?.instanceId,data.chatId]);
    const reader=await client.request<any>(`/v1/chats/${encodeURIComponent(data.chatId)}/dashboard-memory/${encodeURIComponent(id)}?${timelineParameters()}`);
    if(!dashboardOpen || generation!==readerGeneration || scope!==JSON.stringify([state.settings.serverUrl,data.health?.instanceId,data.chatId]))return;
    applyReader(reader);
  };
  const timelineParameters=()=>new URLSearchParams({translationTarget:state.settings.translationDisplay==='ko'?'ko':'',screen:'timeline',reader:String(!window.matchMedia("(max-width:899px)").matches || timelineView.mobileDetail),display:activeDisplay(),selected:selectedMemory,query:timelineView.query,sortOrder:timelineView.sortOrder ?? 'descending',
    bookmarkedOnly:String(timelineView.bookmarkedOnly),landmarkOnly:String(timelineView.landmarkOnly),pinnedOnly:String(timelineView.pinnedOnly),alwaysInjectOnly:String(timelineView.alwaysInjectOnly),includeInactive:String(timelineView.includeInactive)});
  const observeTimelinePage=()=>{
    timelineObserver?.disconnect();
    const sentinel=root.querySelector('[data-timeline-sentinel]');
    if(activeTab!=='timeline' || !sentinel || !data.timelinePage?.next)return;
    timelineObserver=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting)||pageLoading||!data.timelinePage?.next||!data.chatId)return;
      pageLoading=true;
      const page=data.timelinePage, chatId=data.chatId, server=state.settings.serverUrl;
      const query=timelineParameters();query.set('cursor',page.next!);
      void client.request<any>(`/v1/chats/${encodeURIComponent(chatId)}/dashboard-view?${query}`).then(async result=>{
        if(!dashboardOpen||activeTab!=='timeline'||data.timelinePage!==page||state.settings.serverUrl!==server||data.chatId!==chatId)return;
        const items=result.datasets.memories.value.items;
        const loaded=new Set(data.memories.map(item=>item.id));
        data={...data,translations:mergeDashboardTranslations(state,data.translations,result.translations),memories:[...data.memories,...items.filter((item:any)=>!loaded.has(item.id))],
          timelinePage:{...page,ids:[...page.ids,...result.timelinePage.ids],next:result.timelinePage.next}};
        render(false);hydrateVisibleTranslations();
      }).catch(error=>{
        if(data.timelinePage===page && String(error).includes('DASHBOARD_CURSOR_EXPIRED'))void refresh({forceApply:true});
      }).finally(()=>{pageLoading=false;});
    },{root:window.matchMedia('(min-width:900px)').matches ? sentinel.closest('[data-preserve-scroll="timeline-list"]') : null,rootMargin:'240px'});
    timelineObserver.observe(sentinel);
  };
  const evidenceScope = () => JSON.stringify([state.settings.serverUrl, data.health?.instanceId, data.chatId, state.current?.chatId]);
  const evidenceLoader = createMemoryEvidenceLoader(client, () => { if (dashboardOpen) render(); });
  const loadEvidence = async (id: string, retry = false) => {
    const memory = data.memories.find(item => item.id === id);
    const chatId = data.chatId, scope = evidenceScope();
    if (!memory?.evidenceSummary || !chatId || !data.health?.instanceId || chatId !== state.current?.chatId || data.serverUrl && data.serverUrl !== state.settings.serverUrl) return;
    await evidenceLoader.load(memory, scope, chatId, retry);
    const current = data.memories.find(item => item.id === id);
    if (!dashboardOpen || scope !== evidenceScope() || !current || evidenceLoader.read(current, scope)?.status !== 'ready') return;
    current.dashboardEvidence = evidenceLoader.read(current, scope);
    // Read existing per-index translations even when automatic translation is off.
    if (state.settings.translationDisplay !== 'en' && data.health?.instanceId) {
      const messages = new Map(data.messages.map(message => [message.message_id, message]));
      const records = memoryEvidence(current).map((item,index) => {
        const message = messages.get(item.messageId ?? "");
        return { kind: "evidence", itemId: `${current.id}:evidence:${index}`, text: String(item.quote ?? message?.canonical_content ?? message?.content ?? ""),
          serverInstanceId: data.health!.instanceId, chatId, sourceLanguage: activeCanonicalLanguage() };
      }).filter(record => record.text);
      const cached = await readCachedTranslations(state, records, state.settings.translationProvider).catch(() => []);
      if (!dashboardOpen || scope !== evidenceScope() || data.memories.find(item => item.id === id) !== current) return;
      for (const item of cached) translations.set(item.itemId, item.translated);
      patchTranslatedMemory(id);
    }
  };
  const currentUpgradeLock = () => state.statusSummary?.upgrade ? state.statusSummary.upgrade.lock : data.chatId === state.current?.chatId ? data.upgrade?.lock : undefined;
  const controlChatLocked = (chatId?:string) => !chatId || chatId === state.current?.chatId
    ? Boolean(currentUpgradeLock()) : data.adminChats.some(chat=>chat.id === chatId && chat.upgradeLocked);
  const confirmUpgradeOff = () => confirmDashboard('진행 중인 다시 만들기를 취소하고 기억을 끌까요?',false,{title:'기억 끄기',confirm:'취소하고 끄기',cancel:'계속 만들기'});
  const dailyMemoryView: DailyMemoryView = { key: "", offset: 0 };
  let renderedDailyMemoryKey = "";
  let dashboardOpen = true;
  let refreshGeneration = 0;
  let dashboardRetryCancel: (() => void) | undefined;
  let dashboardRetryAttemptKey = "";
  let refreshing = true;
  let activityWasBusy = false;
  let lastServerActivitySignature = "";
  let lastLiveDataSignature = "";
  let activityRefreshPending = false;
  let formDirty = false;
  let newDataAvailable = false;
  let pendingData: DashboardData | undefined;
  let renderedPageTab: Tab | undefined;
  // The screen data the visible page was drawn from. A tab switch first draws with the previous
  // screen's data, so an unchanged revalidation may skip rendering only when this already matches.
  let renderedScreen: Pick<DashboardData, "screenParameters" | "dataVersion"> | undefined;
  const pageShowsScreen = (next: DashboardData) => renderedPageTab === activeTab
    && renderedScreen?.screenParameters === next.screenParameters && renderedScreen?.dataVersion === next.dataVersion;
  /** Screen-view tabs wait for their own screen instead of drawing another screen's data. */
  const foreignScreenData = () => data.health?.capabilities?.dashboardViews === true && Boolean(data.screenParameters)
    && (["overview", "story", "initial", "relationships", "world", "reviews", "operations"] as Tab[]).includes(activeTab)
    && JSON.parse(data.screenParameters!)[0] !== activeTab;
  let renderedPageContent = "";
  let deferredPageRender = false;
  const dataView = createDataView();
  const dataActions = createDataController(state, dataView, root, () => render(), client);
  let cacheStats: TranslationCacheStats = { items: 0, bytes: 0, maxItems: 50_000, maxBytes: 128 * 1024 * 1024 };
  let googleSettingsRecords: TranslationSource[] = [];
  let googleSettingsScope = "", googleSettingsLoadingScope = "";
  let googleSettingsLoad = 0, googleSettingsBusy = false;
  const googleSettingsContext = () => {
    const chat = state.current;
    if (!dashboardOpen || activeTab !== "settings" || settingsSection !== "model" || !chat || !data.health?.instanceId
      || state.settings.translationProvider === "google" || !isChatMemoryEnabled(state.settings, chat.chatId, chat.characterId)
      || root.querySelector<HTMLSelectElement>('[name="translationProvider"]')?.value !== state.settings.translationProvider) return "";
    return JSON.stringify([state.settings.serverUrl, data.health.instanceId, chat.chatId, state.settings.translationProvider]);
  };
  const patchGoogleSettingsRow = () => {
    const count = googleSettingsScope && googleSettingsScope === googleSettingsContext() ? googleSettingsRecords.length : 0;
    root.querySelectorAll<HTMLElement>("[data-google-retranslation-row]").forEach(row => { row.hidden = !count; });
    const label = root.querySelector<HTMLElement>("[data-google-retranslation-count]");
    if (label) label.textContent = `현재 채팅 ${count}개 남음`;
    const button = root.querySelector<HTMLButtonElement>('[data-action="retranslate-google"]');
    if (button) button.disabled = googleSettingsBusy;
  };
  let cacheStatsRead = 0;
  const readVisibleCacheStats = async () => {
    if (activeTab !== "settings" || settingsSection !== "model" || !isServerConfigured(state.settings)) return;
    const server = state.settings.serverUrl;
    const read = ++cacheStatsRead;
    const stats = await translationCacheStats(state).catch(() => undefined);
    if (!stats || read !== cacheStatsRead || !dashboardOpen || server !== state.settings.serverUrl) return;
    cacheStats = stats;
    const field = root.querySelector(".settings-cache-row .sub");
    if (field) field.textContent = formatTranslationCacheStats(stats);
  };
  const loadGoogleSettingsRecords = async () => {
    const scope = googleSettingsContext();
    patchGoogleSettingsRow();
    if (!scope || scope === googleSettingsLoadingScope || googleSettingsBusy) return;
    const load = ++googleSettingsLoad;
    googleSettingsLoadingScope = scope;
    const current = () => load === googleSettingsLoad && scope === googleSettingsContext();
    const chatId = state.current!.chatId;
    try {
      const sources = await loadCurrentChatTranslationSources(state, client, chatId, {
        serverInstanceId: data.health!.instanceId, memoryLanguage: dashboardCanonicalLanguage(state, chatId, data),
      }, current);
      const records = current() ? await googleTranslationRecords(state, sources) : [];
      if (current()) { googleSettingsRecords = records; googleSettingsScope = scope; }
    } catch {
      if (current()) { googleSettingsRecords = []; googleSettingsScope = scope; }
    } finally {
      if (load === googleSettingsLoad) googleSettingsLoadingScope = "";
      patchGoogleSettingsRow();
    }
  };

  const translations: TranslationView = new Map();
  const invalidateTranslations = (match: { itemId: string } | { itemIdPrefix: string }, chatId = state.current!.chatId) => {
    structuredRecordsCache = undefined;
    hydratedViews.delete(data);
    const scope = { serverInstanceId: data.health?.instanceId, chatId, ...match };
    return chatId === state.current?.chatId ? invalidateDashboardTranslations(state, translations, scope) : invalidateTranslationCache(state, scope);
  };
  const invalidateWorldTranslations = async (kind: string, id: string, chatId = state.current!.chatId) => {
    if (!id) return;
    const keys = [`${kind}:${id}`, `history:${kind === "belief" ? "beliefs" : kind === "promise" ? "promises" : "assertions"}:${id}`,
      ...(kind === "promise" ? [`promise-reason:${id}`] : [`${kind}-predicate:${id}`]),
      ...(kind === "assertion" ? [`relation-label:${id}`] : [])];
    for (const itemId of keys) {
      await invalidateTranslations({ itemId }, chatId);
    }
    if (kind === "assertion") await invalidateTranslations({ itemIdPrefix: "relationship-label:" }, chatId);
  };
  const invalidateReconciliationTranslations = async (chatId: string, reviewData: Pick<DashboardData, "reconciliationReviews">,
    result: { reviewId: string; resolution: string }) => {
    await invalidateTranslations({ itemIdPrefix: `reconciliation:${result.reviewId}:` }, chatId);
    if (result.resolution !== "merge" && result.resolution !== "update") return;
    const review = reviewData.reconciliationReviews.find(item => item.id === result.reviewId);
    const id = review && reconciliationTarget(review)?.id;
    if (!id) return;
    if (review.itemKind === "memory") {
      await invalidateTranslations({ itemIdPrefix: `${id}:` }, chatId);
      await invalidateTranslations({ itemIdPrefix: `landmark:${id}#` }, chatId);
    } else {
      const kind = review.itemKind === "world_fact" ? "assertion" : review.itemKind === "character_belief" ? "belief" : "promise";
      await invalidateWorldTranslations(kind, id, chatId);
    }
  };
  const memoryTranslationErrors = new Map<string, string>();
  const translationRequested = new Set<string>();
  let translationRetryTimer: ReturnType<typeof setTimeout> | undefined;
  const pendingTranslationPatches = new Set<string>();
  let translationObserver: IntersectionObserver | undefined;
  let unsubscribeActivity: (() => void) | undefined;
  const activeCanonicalLanguage = (chatId = state.current?.chatId): MemoryLanguage => dashboardCanonicalLanguage(state, chatId, data);


  const applyStorySearch = () => {
    const query = storyView.query.trim().toLocaleLowerCase();
    let visible = 0;
    root.querySelectorAll<HTMLElement>("[data-story-row]").forEach((row) => {
      const match = !query || Boolean(row.textContent?.toLocaleLowerCase().includes(query));
      row.hidden = !match;
      if (match) visible += 1;
    });
    const empty = root.querySelector<HTMLElement>("[data-story-search-empty]");
    if (empty) empty.hidden = !query || visible > 0;
  };

  const applyRelationshipSearch = () => {
    const query = relationshipQuery.trim().toLocaleLowerCase();
    let visible = 0;
    root.querySelectorAll<HTMLElement>("[data-relationship-group]").forEach((group) => {
      let groupVisible = 0;
      group.querySelectorAll<HTMLElement>("[data-relationship-row]").forEach((row) => {
        const match = !query || Boolean((row.dataset.search ?? row.textContent)?.toLocaleLowerCase().includes(query));
        row.hidden = !match;
        if (match) groupVisible += 1;
      });
      group.hidden = groupVisible === 0;
      if (query && groupVisible) {
        if (group instanceof HTMLDetailsElement) group.open = true;
        group.querySelectorAll<HTMLDetailsElement>("details.fold--more").forEach((more) => { more.open = true; });
      }
      visible += groupVisible;
    });
    root.querySelectorAll<HTMLElement>("[data-basic-relation]").forEach(row => {
      row.hidden = Boolean(query) && !row.textContent?.toLocaleLowerCase().includes(query);
      if (!row.hidden) visible += 1;
    });
    const count = root.querySelector<HTMLElement>("[data-relationship-count]");
    if (count) count.textContent = `${visible}개`;
    const empty = root.querySelector<HTMLElement>("[data-relationship-search-empty]");
    if (empty) empty.hidden = visible > 0;
  };

  const hasActiveSelection = (): boolean => {
    const selection = document.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return false;
    const node = selection.getRangeAt(0).commonAncestorContainer;
    return root.contains(node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement);
  };

  const editorSignature = (form: HTMLFormElement): string => JSON.stringify(Array.from(form.elements).flatMap((element) => {
    const control = element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
    if (!control.name) return [];
    return [[control.name, control instanceof HTMLInputElement && (control.type === "checkbox" || control.type === "radio") ? control.checked : control.value]];
  }));

  const setEditorBaselines = (scope: ParentNode = root) => {
    scope.querySelectorAll<HTMLFormElement>(EDITOR_FORM_SELECTOR).forEach((form) => {
      form.dataset.initialSignature = editorSignature(form);
    });
    scope.querySelectorAll<HTMLElement>("[data-dirty-only]").forEach((control) => { control.hidden = true; });
  };

  const saveMemoryLine = async (memoryId:string,id:string,kind:"detail"|"event"|"dialogue",patch:{text?:string;hidden?:boolean;rewriteStory?:boolean}) => {
    const allowed = kind === "dialogue" ? data.health?.capabilities?.dialogueHiding : data.health?.capabilities?.memoryLineEditing;
    if (!state.current || !allowed) throw new Error("서버 업데이트가 필요해요.");
    const chatId=state.current.chatId;
    const segment = kind === "detail" ? "details" : kind === "dialogue" ? "dialogues" : "events";
    const supportsRewriteOption = kind === "dialogue"
      ? data.health?.capabilities?.dialogueHiding === true
      : data.health?.capabilities?.memoryLineStoryRewriteOption === true;
    const requestPatch: { text?: string; hidden?: boolean; rewriteStory?: boolean } = {
      ...(patch.text !== undefined ? { text: patch.text } : {}),
      ...(patch.hidden !== undefined ? { hidden: patch.hidden } : {}),
      ...(patch.rewriteStory !== undefined && supportsRewriteOption ? { rewriteStory: patch.rewriteStory } : {}),
    };
    const result=await client.request<{id:string;text:string;userEdited:boolean;hidden:boolean}>(`/v1/chats/${encodeURIComponent(chatId)}/memories/${encodeURIComponent(memoryId)}/${segment}/${encodeURIComponent(id)}`,{method:"PATCH",body:JSON.stringify(requestPatch)});
    invalidateAutomaticTurnPacket(state,chatId);
    const memory=data.memories.find(m=>m.id===memoryId);
    const item=kind === "detail"
      ? memory?.details?.find((d:any)=>d.id===id)
      : kind === "dialogue"
        ? memory?.keyDialogues?.find((d:any)=>d.id===id)
        : data.relationshipEvents.find(e=>e.id===id);
    if (item) Object.assign(item,{[kind === "event" ? "reason" : "text"]:result.text,userEdited:result.userEdited,hidden:result.hidden});
    if (kind === "detail" && memory) {
      memory.detailCount=(memory.details ?? []).filter((detail:any)=>!detail.hidden).length;
    }
    // Server patchMemoryLine already clears translation_cache rows; drop only local entries to avoid redundant HTTP round-trips.
    if (kind === "dialogue") {
      const prefix = `${memoryId}:dialogue:`;
      for (const key of [...translations.keys()]) if (key.startsWith(prefix)) translations.delete(key);
      for (const key of [...translationRequested]) if (key.startsWith(prefix)) translationRequested.delete(key);
    } else if (kind === "detail") {
      translations.delete(`${memoryId}:detail:${id}`);
      translations.delete(`social-cognition:${id}`);
    } else {
      translations.delete(`relationship-event:${id}:reason`);
    }
  };

  const editorHasChanges = (): boolean => {
    return Array.from(root.querySelectorAll<HTMLFormElement>(EDITOR_FORM_SELECTOR))
      .some((form) => form.dataset.initialSignature !== undefined && editorSignature(form) !== form.dataset.initialSignature);
  };

  const prepareRelationshipSheetSwitch = async (): Promise<boolean> => {
    formDirty = editorHasChanges();
    const reset = relationshipSheetEditorsAfterSwitch(formDirty,
      !formDirty || await confirmDashboard("저장하지 않은 관계 변경을 버릴까요?"));
    if (!reset) return false;
    ({ intimacyEditor, relationshipEditing, relationshipEditingDirection, anniversaryEditorEntryId: pairView.anniversaryEditorEntryId, socialEditor, worldEditor, worldEditorOnNow } = reset);
    formDirty = false;
    return true;
  };

  const syncEditorDirtyState = () => {
    formDirty = editorHasChanges();
    root.querySelectorAll<HTMLElement>("[data-dirty-only]").forEach((control) => { control.hidden = !formDirty; });
  };

  let settingsSourceWork = Promise.resolve();
  let syncedSettingsSource: { signature: string; inputs: ReturnType<typeof readMessageSourceInputs>; receipt: ReturnType<typeof cachedSourceReceipt> } | undefined;
  const rememberSettingsSource = (context: Awaited<ReturnType<typeof readCurrentContext>>) => {
    syncedSettingsSource = { signature: extractionSettingsSignature(state.settings, context.chatId, context.characterId),
      inputs: readMessageSourceInputs(context.chat), receipt: cachedSourceReceipt(state.settings, context.chatId) };
  };

  const persistSettingsForm = async (form: HTMLFormElement) => {
    const chatId = state.current?.chatId, characterId = state.current?.characterId;
    if (currentUpgradeLock()) {
      const change = readChatSettingsChange(state,form,new FormData(form));
      await applyChatWorkSettings(state,change,state.settings,() => { translations.clear(); memoryTranslationErrors.clear(); translationRequested.clear(); },confirmUpgradeOff);
      state.settings.characterEnabled = change.settings.characterEnabled;
      state.settings.chatEnabled = change.settings.chatEnabled;
      state.settings.chatCatchUpPending = change.settings.chatCatchUpPending;
      await saveChatEnableSettings(state, chatId, change.effectiveEnabled, change.chatWasEnabled);
      if (!change.effectiveEnabled && state.current) {
        await discardSetupCapture(state,state.current.chatId);
        state.activeModelRequest = undefined;
        state.lastPromptValidation = {chatId:state.current.chatId,status:'disabled',at:Date.now()};
      }
      state.automaticTurnPacket = undefined; state.upgradeBlocked = undefined;
      return;
    }
    if (connectionCheckBusy) throw new Error("연결 확인이 끝난 뒤 저장해 주세요.");
    maskSecretInputs(root);
    const formData = new FormData(form);
    const values = Object.fromEntries(formData);
    const pdfSwitch = form.querySelector<HTMLInputElement>('[name="sourcePdfEnabled"]');
    const pdfFont = form.querySelector<HTMLInputElement>('[name="sourcePdfFontPt"]');
    const pdfEdits = {
      ...(pdfSwitch && !pdfSwitch.disabled && pdfSwitch.checked !== pdfSwitch.defaultChecked ? {enabled:pdfSwitch.checked} : {}),
      ...(pdfFont && !pdfFont.disabled && pdfFont.value !== pdfFont.defaultValue ? {fontPt:Number(pdfFont.value)} : {}),
    };
    rememberDiagnosticSecrets(["serverToken", "serverLlmApiKey", "mcpApiKey", "translationServerApiKey"].map(name => String(formData.get(name) ?? "")));
    if (!isServerConfigured({ serverUrl: String(values.serverUrl ?? ""), serverToken: String(values.serverToken ?? "") })) {
      throw Object.assign(new Error(SERVER_SETUP_REQUIRED), { code: "SERVER_SETUP_REQUIRED" });
    }
    const nextTranslation=formData.has("translationServerProvider")?readTranslationConnectionSettings(formData):undefined;
    const nextMcp=formData.has("mcpModel")?readMcpSelectorSettings(formData):undefined;
    const chatSettings = readChatSettingsChange(state, form, formData);
    const { chatWasEnabled } = chatSettings;
    const turnLimits = readChatTurnLimits(values);
    const { extractionGroupTurns, sourceProtectionTurns, editProtectionTurns } = turnLimits;
    const customRules: CanonicalRemovalRule[] = Array.from(form.querySelectorAll<HTMLElement>("[data-regex-rule]")).map((row) => ({
      name: row.querySelector<HTMLInputElement>('input[name="customRuleName"]')?.value.trim() ?? "",
      enabled: row.querySelector<HTMLInputElement>('input[name="customRuleEnabled"]')?.checked === true,
      pattern: row.querySelector<HTMLInputElement>('input[name="customRulePattern"]')?.value ?? "",
      flags: row.querySelector<HTMLInputElement>('input[name="customRuleFlags"]')?.value.trim() || "gis",
    }));
    for (const [index, rule] of customRules.entries()) {
      if (!rule.name) throw new Error(`추가 제외 규칙 ${index + 1}의 이름을 입력해 주세요.`);
      const error = validateCanonicalRemovalRule(rule);
      if (error) throw new Error(`추가 제외 규칙 ${index + 1}: ${error}`);
    }
    const { narrationViewpoint, perChatGroupTurns, memoryLanguage, clearPendingMemoryLanguage, memoryLanguages, defaultMemoryBudget, memoryBudgets, defaultMemoryLanguage, defaultExtractionGroupTurns, defaultProfile, profiles } = readChatMemorySettings(state, values, extractionGroupTurns);
    const nextServerConnection = {
      serverUrl: String(values.serverUrl).trim().replace(/\/$/, ""),
      serverToken: String(values.serverToken).trim(),
    };
    resetQuizSupportForConnectionChange(state, state.settings, nextServerConnection);
    let verifiedHealth = data.health;
    const bootstrappingServerConnection = settingsConnectionNeedsHealthProbe(state.settings, nextServerConnection, verifiedHealth);
    if (bootstrappingServerConnection) {
      const previousSettings = state.settings;
      state.settings = { ...state.settings, ...nextServerConnection };
      try {
        verifiedHealth = await client.request<any>("/v1/health");
      } finally {
        state.settings = previousSettings;
      }
    }
    if (verifiedHealth?.ok && Number(verifiedHealth.apiRevision ?? 0) !== RCM_API_REVISION) {
      throw new Error(`RCM API revision mismatch: expected ${RCM_API_REVISION}, received ${String(verifiedHealth.apiRevision ?? "unknown")}`);
    }
    assertChatMemoryLanguageSupported(state, memoryLanguage, verifiedHealth);
    const extractionEngine: ServerLlmPublicConfig["engine"] = values.extractionEngine === "server" ? "server" : "risu";
    if (extractionEngine === "server" && (Number(verifiedHealth?.apiRevision ?? 0) !== RCM_API_REVISION || !verifiedHealth?.serverLlm || !verifiedHealth?.capabilities?.serverServiceTier)) {
      throw new Error("RCM 서버 계약이 맞지 않아요. 현재 빌드로 업데이트하고 재시작한 뒤 다시 저장해 주세요.");
    }
    if (state.settings.extractionEngine === "risu" && extractionEngine === "server" && state.workerBusy) {
      throw new Error("현재 Risu 보조모델 호출이 끝난 뒤 처리 방식을 변경해 주세요. 실행 중인 Risu 호출은 API로 취소할 수 없어요.");
    }
    const nextTranslationSettings = translationSettings(values);
    const previousTranslation = { settings: state.settings, extraction: data.health?.serverLlm, connection: data.health?.translationConnection };
    const reviewChanged = state.settings.postExtractionReview !== formData.has("postExtractionReview");
    if (state.current?.chatId !== chatId || state.current?.characterId !== characterId) throw new Error("채팅이 바뀌어 설정 저장을 취소했어요.");
    const memoryToolsWereEnabled = state.settings.memoryToolsEnabled;
    const quizWasEnabled = state.settings.quizEnabled === true;
    if (state.current) {
      const profile = profiles[state.current.chatId] ?? defaultProfile;
      if (profile !== state.current.profile && !await changeChatProfile(profile, true, new ServerClient(() => ({ ...state.settings, ...nextServerConnection })))) throw new Error("채팅 유형 변경을 취소했어요.");
    }
    await applyChatWorkSettings(state, chatSettings, nextServerConnection, () => { translations.clear(); memoryTranslationErrors.clear(); translationRequested.clear(); }, confirmUpgradeOff);
    if (reviewChanged) await applyQueuedExtractionReview(new ServerClient(() => ({ ...state.settings, ...nextServerConnection })), formData.has("postExtractionReview"));
    if (state.current && typeof values.statusClock === "string") selectStatusClock(state, state.current.chatId, values.statusClock);
    state.settings = { ...state.settings, ...nextServerConnection, extractionEngine, postExtractionReview: formData.has("postExtractionReview"), auxiliaryMode: String(values.auxiliaryMode) as any, staticModel: String(values.staticModel), ...nextTranslationSettings, translationDisplay: values.translationDisplay === "en" ? "en" : "ko", autoTranslate: values.translationDisplay !== "en", majorAlerts: formData.has("majorAlerts"), statusWidgetVisible: formData.has("statusWidgetVisible"), quizEnabled: formData.has("quizEnabled"), dashboardTheme: values.dashboardTheme === "light" ? "light" : "dark", homeWallpaper: (["bloom", "ocean", "sage", "sunset", "cinema", "mono"] as const).includes(values.homeWallpaper as any) ? (values.homeWallpaper as any) : (state.settings.homeWallpaper ?? "bloom"), christmasSnow: formData.has("christmasSnow"), narrationViewpoint, defaultMemoryBudget, memoryBudgets, defaultMemoryLanguage, defaultExtractionGroupTurns, defaultProfile, profiles, mcpCap: Number(values.mcpCap), memoryToolsEnabled: formData.has("memoryToolsEnabled"), ...chatSettings.settings, sourceProtectionTurns, editProtectionTurns, canonicalizationPolicy: { useLightboard: formData.has("useLightboard"), useGigaTrans: true, customRules }, extractionGroupTurns: perChatGroupTurns, memoryLanguages };
    document.documentElement.dataset.theme = filmTheme(state.settings.dashboardTheme);
    document.documentElement.dataset.wallpaper = state.settings.homeWallpaper ?? "bloom";
    const disabledChatId = applyCurrentChatSettings(state, chatSettings, turnLimits, memoryLanguage);
    if (disabledChatId !== undefined) {
      await discardSetupCapture(state, disabledChatId);
      state.automaticTurnPacket = undefined;
      state.activeModelRequest = undefined;
    }
    await saveChatEnableSettings(state, chatId, chatSettings.effectiveEnabled, chatSettings.chatWasEnabled);
    if (verifiedHealth?.ok) data.health = verifiedHealth;
    const serverConfigured = isServerConfigured(state.settings);
    state.serverConnectionIssue = serverConfigured ? undefined : describeServerConnectionIssue(state.settings);
    state.activityStatusError = undefined;
    state.activityReady = !serverConfigured;
    state.publishActivity?.();
    if (memoryToolsWereEnabled !== state.settings.memoryToolsEnabled) {
      const registration = state.settings.memoryToolsEnabled
        ? state.restoreMemoryToolDiscoveryRegistration?.()
        : state.syncMemoryToolRegistration?.(false);
      await registration?.catch((error) => addLog(state.logs, "warn", `Memory tool registration update failed: [오류 원문 제외]`, "TOOL_REGISTRATION_UPDATE_FAILED"));
      state.automaticTurnPacket = undefined;
      if (!state.settings.memoryToolsEnabled) showActionSaveState({ kind: "success", message: "기억 도구를 중지했어요. 수동 설치한 외부 도구는 Provider 설정에서도 꺼 주세요." });
    }
    await syncQuizSettings(state, client, quizWasEnabled);
    if (chatId) {
      const current = await readDashboardContext(state);
      if (current.chatId !== chatId || current.characterId !== characterId) throw new Error("채팅이 바뀌어 설정 저장을 취소했어요.");
    }
    const apiKey = String(values.serverLlmApiKey ?? "").trim();
    const submittedServerLlm = {
      relaxAuxiliaryCensorship: formData.has("relaxAuxiliaryCensorship"),
      sourcePdf: sourcePdfUnavailable({engine:extractionEngine,...readServerModelConnection(formData)})
        ? verifiedHealth?.serverLlm?.sourcePdf ?? {enabled:false,fontPt:6}
        : {enabled:formData.has('sourcePdfEnabled'),fontPt:Number(values.sourcePdfFontPt ?? verifiedHealth?.serverLlm?.sourcePdf?.fontPt ?? 6)},
      engine: extractionEngine,
      maxInputTokens: Number(values.maxInputTokens ?? verifiedHealth?.serverLlm?.maxInputTokens ?? 80000),
      maxOutputTokens: Number(values.maxOutputTokens ?? verifiedHealth?.serverLlm?.maxOutputTokens ?? 24000),
      embeddingTimeoutMs: Number(values.embeddingTimeoutSeconds ?? (verifiedHealth?.serverLlm?.embeddingTimeoutMs ?? 15000) / 1000) * 1000,
      rerankTimeoutMs: Number(values.rerankTimeoutSeconds ?? (verifiedHealth?.serverLlm?.rerankTimeoutMs ?? 45000) / 1000) * 1000,
      llmTimeoutMs: Number(values.llmTimeoutSeconds ?? (verifiedHealth?.serverLlm?.llmTimeoutMs ?? 300000) / 1000) * 1000,
      ...readServerModelConnection(formData),
    };
    // On first connection, preserve the server's discovered model settings while
    // allowing this explicitly chosen prompt option to be saved immediately.
    const nextServerLlm = serverLlmSettingsForSave(bootstrappingServerConnection,verifiedHealth?.serverLlm,submittedServerLlm,apiKey,pdfEdits);
    let retryEstimateChat: string | undefined;
    if (serverConfigured && serverLlmUpdateRequired(verifiedHealth?.serverLlm, nextServerLlm, apiKey)) {
      const result = await client.request<{ worker: ServerWorkerStatus }>("/v1/admin/server-llm", {
        method: "PUT",
        body: JSON.stringify({ ...nextServerLlm, ...(apiKey ? { apiKey } : {}) }),
      });
      state.serverWorker = result.worker;
      if (state.current && isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId)) retryEstimateChat = state.current.chatId;
    }
    if(serverConfigured&&nextTranslation) {
      const current=displayedTranslationConnection(previousTranslation);
      if(Boolean(nextTranslation.apiKey)||!data.health?.translationConnection||Object.entries(nextTranslation).some(([key,value])=>key!=="apiKey"&&current[key as keyof typeof current]!==value)) {
        const response=await client.request<{config:TranslationConnectionPublicConfig}>("/v1/admin/translation",{method:"PUT",body:JSON.stringify(nextTranslation)});
        if(data.health)data.health.translationConnection=response.config;
        const key=root.querySelector<HTMLInputElement>('[name="translationServerApiKey"]');if(key)key.value="";
      }
    }
    if(serverConfigured&&nextMcp) {
      const currentMcp=data.health?.mcpSelector;
      const changed=Boolean(nextMcp.apiKey)||!currentMcp||Object.entries(nextMcp).some(([key,value])=>key!=="apiKey"&&(currentMcp as any)[key]!==value);
      if(changed){
        const response=await client.request<{config:McpSelectorPublicConfig}>("/v1/admin/mcp-selector",{method:"PUT",body:JSON.stringify(nextMcp)});
        if(data.health)data.health.mcpSelector=response.config;
        if(state.lastPrepare)state.lastPrepare.mcpRequestTimeoutMs=mcpRequestTimeoutMs(response.config);
        const keyField=root.querySelector<HTMLInputElement>('[name="mcpApiKey"]');if(keyField)keyField.value="";
      }
    }
    if (serverConfigured && state.current && dashboardChat(data, state.current.chatId)) {
      const result = await client.request<{ memoryLanguage: MemoryLanguage; pendingMemoryLanguage?: MemoryLanguage }>(`/v1/chats/${encodeURIComponent(state.current.chatId)}`, {
        method: "PATCH", body: JSON.stringify({ profile: state.current.profile, includeUserMessages: state.current.includeUserMessages,
          memoryLanguage, memoryLanguageSource: Object.hasOwn(memoryLanguages, state.current.chatId) ? "chat" : "default",
          ...(clearPendingMemoryLanguage ? { clearPendingMemoryLanguage: true } : {}) }),
      });
      const previousLanguage = dashboardCanonicalLanguage(state, state.current.chatId, data);
      if (previousLanguage !== result.memoryLanguage) {
        invalidateChatTranslations(state.current.chatId); translations.clear(); memoryTranslationErrors.clear(); translationRequested.clear();
      }
      Object.assign(dashboardChat(data, state.current.chatId), result);
      state.activeMemoryLanguages = { ...state.activeMemoryLanguages, [state.current.chatId]: result.memoryLanguage };
    }
    const enabled = state.current && isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId);
    if (!enabled || !chatWasEnabled) syncedSettingsSource = undefined;
    const translationChanged = translationOutputSettingsChanged(previousTranslation, { settings: state.settings,
      extraction: nextServerLlm, connection: data.health?.translationConnection ?? nextTranslation });
    const sameScope = () => state.settings.serverUrl === nextServerConnection.serverUrl && state.current?.chatId === chatId && state.current?.characterId === characterId;
    return async () => {
      if (!sameScope()) return;
      if (serverConfigured && enabled && chatWasEnabled && chatId && characterId) {
        const scope = await readCurrentChatScope();
        if (!sameScope() || scope.chatId !== chatId || scope.characterId !== characterId) return;
        const baseline = syncedSettingsSource;
        const receipt = data.sourceReceipt;
        const unchanged = !bootstrappingServerConnection && !clearPendingMemoryLanguage && baseline?.receipt?.sourceInventory
          && baseline.signature === extractionSettingsSignature(state.settings, chatId, characterId)
          && baseline.receipt.sourceInventory === receipt?.sourceInventory && baseline.receipt.sourceRevision === receipt.sourceRevision
          && baseline.receipt.serverInstanceId === receipt.serverInstanceId && !receipt.sourceChangeHeld && sameMessageSourceInputs(baseline.inputs, scope.hostSnapshot.chat);
        if (!unchanged) {
          const context = await readCurrentContext(state, { hostSnapshot: scope.hostSnapshot,
            sourceReceipt: !bootstrappingServerConnection && data.chatId === chatId ? receipt : undefined });
          if (!sameScope()) return;
          const prepared = await client.prepare(makePrepareRequest(context, 0, { deferExtraction: false }), 5_000);
          if (!sameScope()) return;
          state.lastPrepare = prepared;
          if (!prepared.sourceChangeHeld) rememberSettingsSource(context);
        }
      }
      if (retryEstimateChat && sameScope()) {
        const estimate = await client.request<{ jobs: number }>(`/v1/chats/${encodeURIComponent(retryEstimateChat)}/jobs/retry-failed/estimate`);
        if (sameScope()) retryOffer = estimate.jobs > 0 ? { chatId: retryEstimateChat, count: estimate.jobs } : undefined;
      }
      if (translationChanged && sameScope() && state.current && data.health?.instanceId) {
        const chatId = state.current.chatId;
        const queued = translationRequested.size > 0 || (state.translationActivity?.pending ?? 0) > 0;
        const records = await loadCurrentChatTranslationSources(state, client, chatId, { serverInstanceId: data.health.instanceId, memoryLanguage: dashboardCanonicalLanguage(state, chatId, data) }, () => state.current?.chatId === chatId);
        try { await applyTranslationSettingsChange(state, records, queued); }
        finally { translations.clear(); memoryTranslationErrors.clear(); translationRequested.clear(); }
      }
      if (serverConfigured && !state.settings.workerPaused) void drainWorker(state, client);
    };
  };

  const restoreChatBackup = async (bytes: ArrayBuffer) => {
    const response=await client.raw("/v1/import/chat",{method:"POST",headers:{"Content-Type":"application/zip"},body:backupRequestBody(bytes)},180_000);
    const restored=await response.json() as any;
    invalidateRestoredChatState(state,restored.chatId);
    state.settings.serverInstances[state.settings.serverUrl.replace(/\/$/,"")]=restored.serverInstanceId;
    restoreChatSettings(state.settings,restored.chatId,restored.chatSettings,restored.characterId);
    await saveStoredJson(CACHE_KEY,state.cache);
    await saveSettings(state.settings);
    await alertDashboard("채팅의 RCM 기록과 설정을 복원했어요.");
    await refresh();
  };

  const restoreCompleteBackup = async (bytes: ArrayBuffer) => {
    const response = await client.raw("/v1/import/restore", { method: "POST", headers: { "Content-Type": "application/zip" }, body: backupRequestBody(bytes) }, 180_000);
    const restored = await response.json() as any;
    for(const chatId of new Set([...Object.keys(state.cache),...(state.current?[state.current.chatId]:[])]))invalidateRestoredChatState(state,chatId);
    await saveStoredJson(CACHE_KEY,state.cache);
    if (supportedSettingsRevision(restored.pluginSettings?.settingsRevision)) {
      state.settings = mergeCompleteBackupSettings(state.settings, restored.pluginSettings);
      await saveSettings(state.settings);
    }
    addLog(state.logs, "info", `Complete memory backup restored (${Number(restored.vectorsRestored ?? 0)} vectors)`, "BACKUP_RESTORED");
    await alertDashboard("기억 복원이 완료됐어요. 현재 서버 주소와 토큰은 유지됐어요. 복원된 임베딩·보조 모델 키와 서버 설정을 적용하려면 RCM 서버를 재시작해 주세요.");
    await refresh();
  };

  const transplantChatBackup = async (bytes: ArrayBuffer, sourceChatId: string) => {
    if (!state.current) throw new Error("현재 채팅을 찾지 못했어요.");
    const targetChatId = state.current.chatId;
    if (!dashboardChat(data,targetChatId)) await syncCompleteSourceLedger(client, await readCurrentContext(state, { snapshotMode: "full" }));
    const path = `/v1/import/transplant?sourceChatId=${encodeURIComponent(sourceChatId)}&targetChatId=${encodeURIComponent(targetChatId)}`;
    const response = await client.raw(path, { method: "POST", headers: { "Content-Type": "application/zip" }, body: backupRequestBody(bytes) }, 180_000);
    const result = await response.json() as any;
    invalidateRestoredChatState(state,targetChatId);
    await saveStoredJson(CACHE_KEY,state.cache);
    addLog(state.logs, "info", `Memory transplanted without re-extraction (${Number(result.memories ?? 0)} memories)`, "MEMORY_TRANSPLANTED");
    await refresh();
  };

  const activeDisplay = (): TranslationDisplay => activeCanonicalLanguage() === "ko" ? "en" : state.settings.translationDisplay;
  const datasetsLoaded = (tab: Tab): boolean => dashboardDatasetsForTab(tab).every((dataset) => data.loadedDatasets?.includes(dataset));
  const renderAlbums = () => {
    if (!isServerConfigured(state.settings)) {
      return notice("서버를 연결하면 앨범을 볼 수 있어요.", {
        action: btn("서버 설정 열기", { kind: "quiet", action: "tab", data: { tab: "settings", settingsSection: "server" } }),
      });
    }
    if (data.connectionIssue) {
      return notice(data.connectionIssue.detail, { tone: "cut", action: btn("다시 시도", { action: "refresh" }) });
    }
    if (data.health && !data.health.capabilities?.memoryAlbum) return notice("연결된 서버에서 앨범 기능을 지원하지 않아요.");
    return albumShelf.render();
  };
  const activeContent = (view = translations) => albumView.active ? albumView.render() : albumWizard.active ? albumWizard.render() : setupView.picker ? setupSourcesPage(setupView.picker) : !state.current && !["data", "settings", "albums"].includes(activeTab) ? noActiveChat(data, activeTab, state)
    : foreignScreenData() ? loading()
    : activeTab === "albums" ? renderAlbums()
    : activeTab === "overview" ? overview(state, data, view, datasetsLoaded("overview"), sentView, dailyMemoryView)
    : activeTab === "initial" ? initialCalibrationPage(data, peopleView, view, activeDisplay(), peopleManagement.mergePreview, socialEditor, peopleManagement.deletePreview, setupView.confirming, timelineView.accessEditing, state.lineageProbe, worldEditor && !worldEditorOnNow ? worldEditor : undefined)
    : activeTab === "story" ? storySpinePage(data, view, storyView, koreanTranslationEnabled(state.settings.autoTranslate, state.settings.translationDisplay, activeCanonicalLanguage()), activeCanonicalLanguage(), state.current ? state.settings.storyOverviewBackups[state.current.chatId] : undefined, datasetsLoaded("story"))
    : activeTab === "timeline" ? organizationView.open ? memoryOrganization(organizationView, data.memories, view, activeDisplay(), state.settings.translationDisplay) : timeline(data, selectedMemory, view, timelineView, koreanTranslationEnabled(state.settings.autoTranslate, state.settings.translationDisplay, activeCanonicalLanguage()), activeCanonicalLanguage(), memoryTranslationErrors.get(selectedMemory))
      : activeTab === "relationships" ? relationshipsV2(state, data, selectedRelationship, view, activeDisplay(), peopleManagement.mergePreview, intimacyEditor, relationshipSection, relationshipEditing, relationshipTier, relationshipMobileDetail, relationshipQuery, socialEditor, worldEditor, relationshipEditingDirection, pairView.diaryFilter, pairView.diarySort, pairView.anniversaryEditorEntryId, { mode: pairEmotionMode, ...pairFlowViews.get(selectedRelationship) }, timelineView.accessEditing)
        : activeTab === "world" ? worldEditor && worldEditorOnNow ? `<div class="now-edit">${worldEditorPanel(data, worldEditor, "현재")}</div>`
            : renderNowPage(data, data.personaEntity, nowFilter, nowSort, promiseStatusInFlight, view, activeDisplay(), { ...nowView, accessEditing: timelineView.accessEditing })
          : activeTab === "reviews" ? (scopedProcessingReview()?`<div class="ph-review-owner"><span class="ph-chat">${escapeHtml(scopedProcessingReview()!.title)}</span>${btn('처리로 돌아가기',{kind:'quiet',action:'processing-review-close'})}</div>${attentionPage(scopedProcessingReview()!.data,new Map(),activeDisplay(),attentionView)}`:attentionPage(data, view, activeDisplay(), attentionView))
            : activeTab === "conflicts" ? conflicts(data)
              : activeTab === "operations" ? operations(state, data, processing.view)
                : activeTab === "data" ? dataManagement(state, data, dataView, translations)
                  : settingsV2(state, data, settingsSection, voyageSaveState, voyageSaveBusy, cacheStats, settingsSectionOpen, googleSettingsScope === googleSettingsContext() ? googleSettingsRecords.length : 0);

  let translationFrame = 0;
  const patchTranslatedMemory = (id: string) => {
    pendingTranslationPatches.add(id);
    if (translationFrame || !dashboardOpen || activeTab !== "timeline" || formDirty || hasActiveSelection()) return;
    translationFrame = requestAnimationFrame(() => {
      translationFrame = 0;
      if (!dashboardOpen || activeTab !== "timeline" || formDirty || hasActiveSelection()) return;
      const ids = new Set(pendingTranslationPatches);
      pendingTranslationPatches.clear();
      const numbers = dashboardSceneNumbers(data.memories);
      const display = activeDisplay();
      const byId = new Map(data.memories.map(memory => [memory.id, memory]));
      const template = document.createElement("template");
      const patch = (element: Element | null, html: string) => {
        if (!element) return;
        template.innerHTML = html;
        patchTranslationChildren(element, template.content);
      };
      for (const row of root.querySelectorAll<HTMLElement>("[data-translate-memory]")) {
        const id = row.dataset.translateMemory!;
        const memory = byId.get(id);
        if (!memory || !ids.has(id)) continue;
        patch(row.querySelector(".row__slug b"), memorySlugHtml(memory, numbers, translations, display));
        patch(row.querySelector(".row__title"), memoryDisplayTitle(memory, translations, display));
        patch(row.querySelector(".row__sub"), displayText(String(memory.content ?? ""), translations.get(`${id}:content`), display));
      }
      if (ids.has(selectedMemory) && !timelineView.creating) {
        const reader = root.querySelector(".timeline article.reader");
        if (reader) {
          const { topLevel } = timelineMemoryView(data.memories, timelineView);
          const names = data.entities.flatMap(entity => [entity.name, entity.displayName, ...(entity.aliases ?? [])]).filter(Boolean);
          template.innerHTML = timelineReader(data, byId.get(selectedMemory), topLevel, translations, timelineView,
            display === "ko", activeCanonicalLanguage(), numbers, names, memoryTranslationErrors.get(selectedMemory));
          decorateFoldSummaries(template.content);
          if (template.content.firstElementChild) patchTranslationChildren(reader, template.content.firstElementChild);
        }
      }
      renderedPageContent = "";
      if (!data.timelinePage && timelineView.query) timelineActions.applySearch(data.memories.length);
      updateTopbar();
    });
  };

  const scheduleTranslationRetry = () => {
    if (!dashboardOpen || translationRetryTimer !== undefined) return;
    const cooldownMs = translationCooldownMs();
    translationRetryTimer = setTimeout(() => {
      translationRetryTimer = undefined;
      if (!dashboardOpen) return;
      if (activeTab === "timeline") observeVisibleMemories();
      else render();
    }, cooldownMs || 60_000);
  };

  const deferTranslationRetry = () => {
    if (!dashboardOpen || translationRetryTimer !== undefined) return true;
    if (translationCooldownMs()) {
      scheduleTranslationRetry();
      return true;
    }
    return false;
  };

  const queueMemoryTranslation = async (memory: any, surface: "row" | "reader", force = false) => {
    const sourceLanguage = activeCanonicalLanguage();
    if (!state.settings.autoTranslate || state.settings.translationDisplay === "en" || sourceLanguage === "ko" || !state.current || state.current.chatId !== data.chatId || !data.health?.instanceId) return;
    if (force) {
      if (translationRetryTimer !== undefined) clearTimeout(translationRetryTimer);
      translationRetryTimer = undefined;
    } else if (deferTranslationRetry()) return;
    const provider = state.settings.translationProvider;
    const reader = surface === "reader";
    const requestKey = `${surface}:${memory.id}:${provider}:${memory.updated_at}:${memoryEvidence(memory).length}`;
    if (!force && translationRequested.has(requestKey)) return;
    translationRequested.add(requestKey);
    const sourceData = data;
    const lookup = hydratedSources;
    const records = (reader ? memoryTranslationRecords(memory, data) : withSceneTranslationContext(memoryListTranslationRecords(memory), { memories: [memory], relationships: data.relationships }))
      .filter(record => lookup?.get(record.itemId) !== record.text || !translations.has(record.itemId)).map(record => ({ ...record,
      serverInstanceId: data.health!.instanceId, chatId: state.current!.chatId, sourceLanguage }));
    if (!records.length) {
      if (reader && memoryTranslationErrors.delete(memory.id)) patchTranslatedMemory(memory.id);
      return;
    }
    const pending = translateRecords(state, records);
    if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) screenTiming?.translation(pending);
    updateTopbar();
    const results = await pending;
    if (!dashboardOpen || data.memories !== sourceData.memories || state.current?.chatId !== sourceData.chatId || state.settings.translationProvider !== provider) { translationRequested.delete(requestKey); return; }
    const failure = results.find(result => result.error)?.error;
    if (failure) {
      if (reader) memoryTranslationErrors.set(memory.id, failure);
      translationRequested.delete(requestKey);
      scheduleTranslationRetry();
    } else if (reader) memoryTranslationErrors.delete(memory.id);
    for (const result of results) {
      if (!result.error) translations.set(result.itemId, result.translated);
    }
    patchTranslatedMemory(memory.id);
    if(data.timelinePage && timelineView.query.trim() && activeDisplay()==='ko' && results.some(result=>!result.error && !result.cached))scheduleTimelineSearch();
  };

  let structuredRecordsCache: { snapshot: DashboardData; key: string; records: StructuredTranslationRecord[] } | undefined;
  const visibleStructuredRecords = (snapshot: DashboardData) => {
    const detail = activeTab === "world" && nowView.mode === "now" && !nowView.listOnly
      && (nowView.mobileDetail || window.matchMedia("(min-width: 900px)").matches)
      ? (nowView.selected || root.querySelector<HTMLElement>('[data-action="select-now-record"][aria-current="true"]')?.dataset.key) : undefined;
    const key = JSON.stringify([activeTab, dailyMemoryKey(snapshot.chatId ?? "", new Date()), storyView, selectedRelationship, sentView.open, dailyMemoryView, nowView.calendar, nowView.mode, detail]);
    if (structuredRecordsCache?.snapshot === snapshot && structuredRecordsCache.key === key) return structuredRecordsCache.records;
    const records = structuredTranslationRecords(state, snapshot, activeTab, storyView, selectedRelationship, sentView.open, dailyMemoryView, nowView.calendar, nowView.mode, detail);
    structuredRecordsCache = { snapshot, key, records };
    return records;
  };
  const hydratedLists = new WeakMap<any[], Map<string, string>>();
  const hydratedViews = new WeakMap<DashboardData, Map<string, Promise<boolean | void>>>();
  let hydratedScope = "";
  const hydratedSources = new Map<string, string>();
  const readCachedMemoryTranslations = async (next: DashboardData, isCurrent: () => boolean) => {
    if(!["overview","timeline","story","initial","relationships","world","reviews"].includes(activeTab))return;
    const sourceLanguage = activeCanonicalLanguage();
    if (!state.current || state.current.chatId !== next.chatId || (next.serverUrl && next.serverUrl !== state.settings.serverUrl) || !next.health?.instanceId || sourceLanguage === "ko") return;
    const records = (["overview", "world", "initial", "relationships", "story", "reviews"].includes(activeTab)
      ? visibleStructuredRecords(next).map(record => ({ ...record,
        serverInstanceId: next.health!.instanceId, chatId: state.current!.chatId, sourceLanguage }))
      : organizationView.open
        ? [
            ...next.memories.map(memory => ({ serverInstanceId: next.health!.instanceId, chatId: state.current!.chatId, sourceLanguage, kind: "memory-title", itemId: `${memory.id}:title`, text: String(memory.title ?? "") })),
            ...(organizationView.tab === "organize" && organizationView.detail
              ? (organizationView.detail.memories?.length
                  ? organizationView.detail.memories
                  : next.memories.filter(memory => organizationView.data.ranges.find(r => r.id === organizationView.detail!.id)?.memoryIds.includes(memory.id)))
                .flatMap(memory => memoryTranslationRecords(memory, next))
                .map(record => ({ ...record, serverInstanceId: next.health!.instanceId, chatId: state.current!.chatId, sourceLanguage }))
              : []),
            ...(organizationView.tab === "compress" && organizationView.compressSubTab === "list"
              ? organizationView.compression.compressedItems.flatMap(card => [
                  ...memoryListTranslationRecords({ id: card.memoryId, title: card.title, content: card.content }),
                  ...card.children.flatMap(memoryListTranslationRecords),
                ]).map(record => ({ ...record, serverInstanceId: next.health!.instanceId, chatId: state.current!.chatId, sourceLanguage }))
              : []),
          ]
        : [...next.memories.flatMap(memory => [...memoryListCacheRecords(memory), ...(memory.foldedChildren ?? []).flatMap(memoryListTranslationRecords)]).map(record => ({ ...record,
          serverInstanceId: next.health!.instanceId, chatId: state.current!.chatId, sourceLanguage })), ...storyTranslationRecords(next.storySpine).map((record) => ({ ...record, serverInstanceId: next.health!.instanceId, chatId: state.current!.chatId, sourceLanguage })), ...next.reconciliationReviews.filter((item) => item.status === "pending").flatMap((item) => {
      const candidate = reconciliationTarget(item);
      return [
        { serverInstanceId: next.health!.instanceId, chatId: state.current!.chatId, sourceLanguage, kind: "reconciliation", itemId: `reconciliation:${item.id}:incoming`, text: String(item.incoming?.content ?? item.incoming?.value ?? item.incoming?.title ?? "") },
        { serverInstanceId: next.health!.instanceId, chatId: state.current!.chatId, sourceLanguage, kind: "reconciliation", itemId: `reconciliation:${item.id}:candidate`, text: String(candidate?.value?.content ?? candidate?.value?.value ?? candidate?.value?.title ?? "") },
      ];
    })]).filter((item) => item.text);
    if (!records.length) return;
    const nextScope = JSON.stringify([state.settings.serverUrl, next.health.instanceId, next.chatId]);
    if (hydratedScope !== nextScope) { translations.clear(); hydratedSources.clear(); hydratedScope = nextScope; }
    const lookupRecords=records.filter(record=>hydratedSources.get(record.itemId)!==record.text);
    for (const record of records) {
      if (hydratedSources.has(record.itemId) && hydratedSources.get(record.itemId) !== record.text) translations.delete(record.itemId);
      hydratedSources.set(record.itemId, record.text);
    }
    const scope = evidenceScope(), provider = state.settings.translationProvider, tab = activeTab;
    const cached = await readCachedTranslations(state, lookupRecords, provider);
    if (!dashboardOpen || !isCurrent() || scope !== evidenceScope() || state.settings.translationProvider !== provider) return;
    let changed = false;
    if (tab === "timeline") {
      const hits = new Map(cached.map(item => [item.itemId, item.text]));
      hydratedLists.set(next.memories, hits);
      for (const record of lookupRecords) if (!hits.has(record.itemId) && translations.delete(record.itemId)) changed = true;
    }
    for (const item of cached) {
      if (translations.get(item.itemId) !== item.translated) changed = true;
      translations.set(item.itemId, item.translated);
    }
    return changed;
  };

  const hydrateCachedMemoryTranslations = (next: DashboardData, isCurrent: () => boolean) => {
    const key = JSON.stringify([evidenceScope(), activeTab, organizationView.open && [organizationView.tab, organizationView.compressSubTab, organizationView.detail?.id], dailyMemoryKey(next.chatId ?? "", new Date()), storyView, selectedRelationship, sentView.open, dailyMemoryView, nowView.calendar, nowView.mode, nowView.selected, selectedMemory, state.settings.translationProvider]);
    let views = hydratedViews.get(next);
    if (!views) hydratedViews.set(next, views = new Map());
    let pending = views.get(key);
    if (!pending) {
      pending = readCachedMemoryTranslations(next, isCurrent).then(changed => {
        if (isCurrent()) views!.set(key, Promise.resolve(false));
        else views!.delete(key);
        return changed;
      }).catch(error => { views!.delete(key); throw error; });
      views.set(key, pending);
    }
    return pending;
  };

  let activeHydration: Promise<void> | undefined;
  const hydrateVisibleTranslations = () => {
    const snapshot = data, tab = activeTab, generation = refreshGeneration, scope = evidenceScope();
    const translated = activeDisplay() === "ko";
    const current = () => dashboardOpen && data === snapshot && tab === activeTab && generation === refreshGeneration && scope === evidenceScope();
    const task = hydrateCachedMemoryTranslations(snapshot, current).then(changed => {
      if (changed && translated && current() && activeDisplay() === "ko" && !formDirty && !hasActiveSelection()) render(true, false, true);
    }).catch(() => {}).finally(() => {
      if (activeHydration === task) activeHydration = undefined;
    });
    activeHydration = task;
    if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) screenTiming?.translation(task);
  };

  const observeVisibleMemories = () => {
    translationObserver?.disconnect();
    if (!state.settings.autoTranslate || state.settings.translationDisplay === "en" || activeCanonicalLanguage() === "ko" || activeTab !== "timeline") return;
    // Mobile keeps the selected reader in the DOM while only the list is visible.
    translationObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting && entry.target.isConnected) {
        const { translateMemory, translateReader } = (entry.target as HTMLElement).dataset;
        const memory = data.memories.find((item) => item.id === (translateReader ?? translateMemory));
        if (memory) void queueMemoryTranslation(memory, translateReader ? "reader" : "row");
      }
    });
    root.querySelectorAll<HTMLElement>("[data-translate-memory], [data-translate-reader]").forEach(element => translationObserver?.observe(element));
  };

  const queueStructuredTranslations = async () => {
    if (activeHydration) {
      await activeHydration;
      if (!dashboardOpen) return;
    }
    const sourceLanguage = activeCanonicalLanguage();
    if (!state.settings.autoTranslate || state.settings.translationDisplay === "en" || sourceLanguage === "ko" || !["overview", "story", "world", "initial", "relationships", "reviews"].includes(activeTab) || !state.current || !data.health?.instanceId) return;
    if (deferTranslationRetry()) return;
    const provider = state.settings.translationProvider;
    const snapshot = data, scope = evidenceScope();
    const requestKey = (item: Pick<TranslationSource, "kind" | "itemId" | "text">) => JSON.stringify([scope, provider, item.kind, item.itemId, item.text]);
    const pending = translateVisibleStructuredRecords(state,
      visibleStructuredRecords(data).map(record => ({ ...record, serverInstanceId: data.health!.instanceId, chatId: state.current!.chatId, sourceLanguage })),
      translations, translationRequested, requestKey);
    if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) screenTiming?.translation(pending);
    const results = await pending;
    if (!results.length) return;
    if (!dashboardOpen || data !== snapshot || scope !== evidenceScope() || provider !== state.settings.translationProvider) return;
    for (const result of results) {
      if (result.error) translationRequested.delete(requestKey(result));
    }
    if (results.some((result) => result.error)) scheduleTranslationRetry();
    applyStructuredTranslationCompletion(results, translations, {
      dashboardOpen,
      activeTab,
      formDirty,
      hasActiveSelection: hasActiveSelection(),
      render: () => render(true, false, true),
    });
  };

  const contentTemplates = new Map<TranslationDisplay, { data: DashboardData; tab: Tab; template: ReturnType<typeof createTranslationTemplate> }>();
  const renderedHtml = new WeakMap<HTMLElement, string>();
  const setHtmlIfChanged = (element: HTMLElement, next: string) => {
    if (renderedHtml.get(element) === next) return;
    element.innerHTML = next;
    renderedHtml.set(element, next);
  };

  const pencilCount = () => Math.max(0, Number(state.statusSummary?.pendingReviews ?? 0));
  // The bar names a scene the way the reader shows it: its translation while translations are on.
  const crumbMemoryTitle = (memory: any): string => koreanTranslationEnabled(state.settings.autoTranslate, state.settings.translationDisplay, activeCanonicalLanguage())
    ? translations.get(`${memory.id}:title`) ?? "" : "";
  // The memory organization screen sits over the timeline; the bar names it instead of the scene chosen behind it.
  const screenCrumbs = () => {
    const crumbs = buildCrumbs(currentViewSnapshot(), data, navigationStack.toArray(), crumbMemoryTitle);
    return organizationView.open && activeTab === "timeline" ? [...crumbs.slice(0, -1), { label: "기억 정리·압축" }] : crumbs;
  };
  const currentShell = () => renderShell({
    tab: activeTab,
    crumbs: screenCrumbs(),
    translation: state.settings.translationDisplay === "en" ? "en" : "ko",
    pencilCount: pencilCount(),
    setupPending: setupPendingIn(data, state.lineageProbe),
    chatTitle: state.current?.chatTitle || state.current?.characterName || "",
  });

  const updateTopbar = () => {
    root.querySelectorAll<HTMLButtonElement>('[data-action="retry-failed"]').forEach(button => {
      button.disabled = retryBusy || !state.current || !isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId);
      if (retryBusy) {
        button.dataset.retryLabel ??= button.textContent ?? "다시 시도";
        button.textContent = "재시도 요청 중…";
      } else if (button.dataset.retryLabel !== undefined) {
        button.textContent = button.dataset.retryLabel;
        delete button.dataset.retryLabel;
      }
    });
    root.querySelectorAll<HTMLButtonElement>("[data-quiz-controls] button").forEach(button => { button.disabled = quizActionBusy || quizManagementBusy(state, data); });
    const topbar = root.querySelector<HTMLElement>(".topbar");
    if (!topbar) return;
    const summary = state.statusSummary;
    const floatingStatus = widgetState(state);
    const quizActivity = floatingStatus.kind === "quiz" ? floatingStatus.label : "";
    const sourceRecovery = state.currentJob?.sourceRecovery === true || state.serverWorker?.activeJob?.sourceRecovery === true;
    const auditing = state.currentJob?.phase === "post_extraction_audit" || state.serverWorker?.phase === "post_extraction_audit";
    const reconciling = state.currentJob?.phase === "state_reconciliation" || state.serverWorker?.phase === "state_reconciliation";
    const activity = refreshing ? "정보 갱신 중" : state.episodeActivity?.status === "holding" ? `에피소드 보류 중 · ${state.episodeActivity.turnCount}턴` : ["queued", "processing"].includes(state.episodeActivity?.status ?? "") ? "에피소드 정리 중" : sourceRecovery ? "원문 발췌 보완 중" : auditing ? "추출 재검수 중" : reconciling ? "상태 장부 대조 중" : (state.currentJob && state.currentJob.kind !== "quiz") || (state.serverWorker?.activeCalls ?? 0) > 0 ? "기억 추출 중" : (summary?.pendingEmbeddings ?? 0) > 0 ? ((summary?.embeddingRetryAt ?? 0) > Date.now() ? "다시 시도 대기 중" : "검색 인덱싱 중") : (state.translationActivity?.pending ?? 0) > 0 ? "번역 중" : quizActivity;
    const workState = dashboardTopbarWorkState(activity && activity === quizActivity ? "" : activity, state.serverConnectionIssue ?? data.connectionIssue);
    actionError = currentDashboardActionError(actionError, activeTab, state.current?.chatId);
    const currentStatus = retryBusy ? status("warn", "재시도 요청 중…") : settingsSaving
      ? status("warn", "저장 중…")
      : actionSaveState
      ? status(actionSaveState.kind === "success" ? "ok" : actionSaveState.kind === "info" ? "neutral" : "error", actionSaveState.message)
      : workState ? status(workState.kind, workState.text)
      : state.activityStatusError === SERVER_RESPONSE_DELAYED ? status("warn", "서버 응답 지연")
      : data.error ? status("error", "서버 확인 필요") : data.contextError ? status("warn", "채팅 확인 필요") : !state.current ? status("warn", "활성 채팅 없음") : quizActivity ? status("neutral", quizActivity) : status("ok", "동기화됨");
    const focusedDisplay = document.activeElement instanceof HTMLElement ? document.activeElement.closest<HTMLElement>('[data-action="set-translation-display"]') : null;
    setHtmlIfChanged(topbar, currentShell().bar);
    if (focusedDisplay && !focusedDisplay.isConnected) topbar.querySelector<HTMLElement>(`[data-display="${focusedDisplay.dataset.display}"]`)?.focus({ preventScroll: true });
    const statusElement = topbar.querySelector<HTMLElement>(".bar__state");
    if (statusElement) setHtmlIfChanged(statusElement, currentStatus);
    let errorRegion = root.querySelector<HTMLElement>(".dashboard-error");
    const page = root.querySelector<HTMLElement>(".page");
    if (!errorRegion && page) {
      errorRegion = document.createElement("div");
      errorRegion.className = "dashboard-error";
      (page.querySelector(".lock__notes") ?? page).prepend(errorRegion);
    }
    if (errorRegion) {
      const failure = actionError ?? { message: data.error ?? "", errorReport: data.errorReport };
      const report = failure.errorReport;
      const markup = actionError || (failure.message && report !== dismissedDataError) ? notice(failure.message, { tone: "cut", errorReport: report, action: iconBtn("close", "닫기", { action: "dismiss-action-error" }) }) : "";
      if (errorRegion.dataset.report !== markup) {
        errorRegion.innerHTML = markup;
        errorRegion.hidden = !markup;
        errorRegion.dataset.report = markup;
      }
    }
    const refreshButton = topbar.querySelector<HTMLButtonElement>('[data-action="refresh"]');
    if (refreshButton) refreshButton.disabled = refreshing;
  };

  const showActionSaveState = (next: ActionState, action?: string) => {
    if (next.kind === "error" && !next.message.trim()) {
      const control = action ? root.querySelector<HTMLElement>(`[data-action="${action}"]`) : undefined;
      next = { ...next, message: `${control?.getAttribute("aria-label") || control?.textContent?.trim() || "버튼 실행"} 실패 · ${errorMessage({ message: next.message })}` };
    }
    actionSaveState = next;
    actionError = next.kind === "error" ? { ...next, tab: activeTab, chatId: state.current?.chatId, action } : undefined;
    if (actionSaveTimer) clearTimeout(actionSaveTimer);
    updateTopbar();
    actionSaveTimer = setTimeout(() => {
      actionSaveState = undefined;
      actionSaveTimer = undefined;
      if (dashboardOpen) updateTopbar();
    }, 2_400);
  };

  const updateRegexRuleSummary = () => {
    const rules = Array.from(root.querySelectorAll<HTMLElement>("[data-regex-rule]"));
    const summary = root.querySelector<HTMLElement>(".settings-regex-summary");
    if (summary) setHtmlIfChanged(summary, regexRuleSummary(rules.length, rules.filter((rule) => rule.querySelector<HTMLInputElement>('input[name="customRuleEnabled"]')?.checked).length));
  };

  const updateNavBadges = () => {
    const nav = root.querySelector<HTMLElement>(".nav");
    if (nav) setHtmlIfChanged(nav, currentShell().nav);
    const secondaryNav = root.querySelector<HTMLElement>(".subnav");
    const group = dashboardNavigation(pencilCount()).find(group => group.id === dashboardNavGroup(activeTab));
    if (secondaryNav && group) setHtmlIfChanged(secondaryNav, dashboardSecondaryNavigation(group, activeTab));
  };

  const serverActivitySignature = () => JSON.stringify({
    statusClock: state.current ? state.settings.statusClock[state.current.chatId] : undefined,
    summary: state.statusSummary,
    worker: state.serverWorker,
    currentJob: state.currentJob?.id,
    workerBusy: state.workerBusy,
  });

  const measurePhoneClamps = () => {
    if (!dashboardOpen) return;
    root.querySelectorAll<HTMLDetailsElement>("details.clamp:not([open])").forEach((details) => {
      const text = details.querySelector<HTMLElement>(".clamp__text");
      if (text) details.toggleAttribute("data-fits", text.scrollHeight <= text.clientHeight + 1);
    });
  };
  const onDashboardResize = () => measurePhoneClamps();
  // A clamp opened while it overflowed may fit by the time it is closed again (the window may have grown).
  root.addEventListener("toggle", (event) => {
    if(event.target instanceof HTMLDetailsElement && event.target.open && event.target.dataset.capsuleId && data.timelinePage){
      const id=event.target.dataset.capsuleId,memory=data.memories.find(item=>item.id===id),snapshot=data;
      if(memory && !memory.capsuleLoaded){
        memory.capsuleLoaded=true;
        const query=timelineParameters();query.set('parent',id);query.set('reader','false');
        void client.request<any>(`/v1/chats/${encodeURIComponent(data.chatId!)}/dashboard-view?${query}`).then(result=>{
          if(!dashboardOpen || data!==snapshot)return;
          const children:any[]=result.datasets.memories.value.items;
          data={...data,translations:mergeDashboardTranslations(state,data.translations,result.translations),memories:[...data.memories,...children.filter(child=>!data.memories.some(item=>item.id===child.id))]};render();void hydrateVisibleTranslations();
        }).catch(()=>{memory.capsuleLoaded=false;});
      }
    }

    if (event.target instanceof HTMLDetailsElement && event.target.open && state.current && event.target.querySelector('[data-action="translate-canonical"]')) {
      const details = event.target;
      void loadCanonicalMenuPreview(details, state.current.chatId, client).catch(error => {
        const hint = details.querySelector<HTMLElement>('[data-action="translate-canonical"] .menu__hint');
        if (hint?.isConnected) hint.textContent = errorMessage(error);
      });
    }
    // Product-owned disclosure key grammar, shared with the render's open-state preservation.
    if (event.target instanceof HTMLDetailsElement && event.target.isConnected && event.target.open && event.target.dataset.preserveOpen?.startsWith('memory-evidence:')) {
      const id = event.target.dataset.preserveOpen.slice('memory-evidence:'.length);
      const memory = data.memories.find(item => item.id === id);
      if (memory?.evidenceSummary && memory.dashboardEvidence?.status!=='ready' && !evidenceLoader.read(memory, evidenceScope())) void loadEvidence(id);
    }
    if (event.target instanceof HTMLDetailsElement && event.target.classList.contains("clamp") && !event.target.open) measurePhoneClamps();
  }, true);
  window.addEventListener("resize", onDashboardResize, { passive: true });

  // The scene sheet is rendered with the story page; each render shows it modally again and wires its exits.
  let sheetShown = { scene: "", top: 0 };
  const presentSceneSheet = () => {
    const sheet = root.querySelector<HTMLDialogElement>("dialog.scene-sheet");
    if (!sheet || sheet.open) return;
    const again = sheet.dataset.scene === sheetShown.scene;
    sheet.addEventListener("close", () => {
      // A replaced sheet is no longer in the page; only the one the reader closed clears the state.
      if (!sheet.isConnected) return;
      storyView.expandedMemoryId = "";
      storyView.detailSheet = "";
      sheetShown = { scene: "", top: 0 };
      render();
    });
    sheet.addEventListener("click", (event) => { if (event.target === sheet) sheet.close(); });
    // A downward swipe that starts with the text scrolled to its top closes the sheet, as on iOS.
    const body = sheet.querySelector<HTMLElement>(".scene-sheet__body");
    let startY = Number.NaN;
    sheet.addEventListener("touchstart", (event) => { startY = (body?.scrollTop ?? 0) <= 0 ? event.touches[0]?.clientY ?? Number.NaN : Number.NaN; }, { passive: true });
    sheet.addEventListener("touchend", (event) => { if ((event.changedTouches[0]?.clientY ?? 0) - startY > 90) sheet.close(); }, { passive: true });
    body?.addEventListener("scroll", () => { sheetShown.top = body.scrollTop; }, { passive: true });
    // The same scene shown again after a render (a translation arrived) keeps its reading place and does not re-enter.
    if (again) sheet.classList.add("is-shown");
    sheet.showModal();
    if (again && body) body.scrollTop = sheetShown.top;
    else sheetShown = { scene: sheet.dataset.scene ?? "", top: 0 };
  };
  let gapDialog: HTMLDialogElement | undefined;
  let upgradeDialog: HTMLDialogElement | undefined;
  let upgradeBusy = false;
  const render = (preservePageScroll = true, completeSourceNavigation = false, translationOnly = false) => {
    const timingStartedAt = typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__ ? performance.now() : 0;
    try {
    if(data.translations && data.chatId && data.health?.instanceId) {
      const scope=JSON.stringify([state.settings.serverUrl,data.health.instanceId,data.chatId]);
      if(hydratedScope!==scope){translations.clear();hydratedSources.clear();hydratedScope=scope;}
      for(const [key,value] of seedDashboardTranslations(state,{serverInstanceId:data.health.instanceId,chatId:data.chatId},data.translations))translations.set(key,value);
    }
    for (const memory of data.memories) if(memory.dashboardEvidence?.status!=='ready') memory.dashboardEvidence = memory.evidenceSummary ? evidenceLoader.read(memory, evidenceScope()) : undefined;
    if(data.chatId && data.screenParameters && JSON.parse(data.screenParameters)[0]===activeTab) {const screens=screensFor(state),key=screenCacheKey(state,data.chatId,activeTab,data.health?.instanceId);screens.delete(key);screens.set(key,data);while(screens.size>20)screens.delete(screens.keys().next().value!);}
    if (gapDialog?.open && gapDialog.dataset.chatId !== data.chatId) gapDialog.close();
    if (upgradeDialog?.open && (upgradeDialog.dataset.chatId !== data.chatId || data.upgrade?.lock)) upgradeDialog.close();
    if (gapDialog?.open && data.gapRecovery) {
      const html = recoverySheet(data.gapRecovery, data.memories);
      if (gapDialog.dataset.rendered !== html) {
        const focused = document.activeElement instanceof HTMLButtonElement && gapDialog.contains(document.activeElement) ? { ...document.activeElement.dataset } : undefined;
        gapDialog.innerHTML = html;
        gapDialog.dataset.rendered = html;
        if (focused) ([...gapDialog.querySelectorAll<HTMLButtonElement>('button')].find(button => button.dataset.action === focused.action && button.dataset.jobIds === focused.jobIds)
          ?? gapDialog.querySelector<HTMLButtonElement>('[data-action="gap-close"]'))?.focus({ preventScroll: true });
      }
    }
    renderedDailyMemoryKey = data.homeView?.dailyKey ?? dailyMemoryKey(data.chatId ?? state.current?.chatId ?? "", new Date());
    setAvatarColors(data.entities ?? []);
    const previousSidebar = root.querySelector<HTMLElement>(".nav");
    const previousRows = root.querySelector<HTMLElement>("#memory-rows");
    const timelineAnchor = (() => {
      if (!previousRows) return undefined;
      const rows = Array.from(previousRows.querySelectorAll<HTMLElement>(":scope > .row[data-id]"));
      const anchor = rows.findLast((row) => row.offsetTop <= previousRows.scrollTop) ?? rows[0];
      return anchor?.dataset.id ? { id: anchor.dataset.id, offset: previousRows.scrollTop - anchor.offsetTop } : undefined;
    })();
    const preservedScroll = new Map(Array.from(root.querySelectorAll<HTMLElement>("[data-preserve-scroll]"))
      .map((element) => [element.dataset.preserveScroll!, { left: element.scrollLeft, top: element.scrollTop }] as const));
    const preservedOpen = new Map(Array.from(root.querySelectorAll<HTMLDetailsElement>("[data-preserve-open]"))
      .map((element) => [element.dataset.preserveOpen!, element.open] as const));
    const previousHistory = root.querySelector<HTMLElement>("[data-history-chat]");
    const openHistoryKey = previousHistory?.querySelector<HTMLDetailsElement>('details[name="operation-history"][open]')?.dataset.preserveOpen;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    const focusAction = previousFocus?.closest<HTMLElement>("[data-action]");
    const focusDisclosure = previousFocus?.closest<HTMLDetailsElement>("[data-preserve-open]");
    const focusDisclosureKey = focusDisclosure?.dataset.preserveOpen;
    const sidebarScroll = { left: previousSidebar?.scrollLeft ?? 0, top: previousSidebar?.scrollTop ?? 0 };
    const pageScroller = documentScroller(root);
    const pageScroll = { left: pageScroller?.scrollLeft ?? 0, top: pageScroller?.scrollTop ?? 0 };
    const rowsScroll = previousRows?.scrollTop ?? 0;
    const retryFailure = retryFeedback?.kind === "success" ? state.statusSummary?.embeddingError
      ? { last_error: state.statusSummary.embeddingError }
      : data.jobs.find(job => job.status === "failed" && parseJson<Record<string, unknown>>(job.payload_json, {}).pipelineManualRetry === true) : undefined;
    const retryNotice = retryFeedback && retryFeedback.chatId === state.current?.chatId
      ? notice(retryFailure?.last_error || retryFeedback.message, { tone: retryFailure || retryFeedback.kind === "error" ? "cut" : "plain", errorReport: retryFeedback.errorReport }) : "";
    const retrySuggestion = retryOffer?.chatId === state.current?.chatId && state.current && isChatMemoryEnabled(state.settings, state.current.chatId, state.current.characterId)
      ? notice(`새 설정을 저장했어요. 실패한 작업 ${retryOffer!.count}건을 다시 시도할 수 있어요.`, { action: btn("새 설정으로 다시 시도", { kind: "primary", action: "retry-failed", disabled: retryBusy }) }) : "";
    if (!translationOnly) contentTemplates.clear();
    const contentTemplate = contentTemplates.get(activeDisplay());
    let tabHtml: string;
    if (translationOnly && contentTemplate?.data === data && contentTemplate.tab === activeTab && contentTemplate.template.reusable) {
      tabHtml = contentTemplate.template.fill(translations);
    } else if (["overview", "story", "world", "initial", "relationships", "reviews"].includes(activeTab)) {
      const template = createTranslationTemplate(visibleStructuredRecords(data), translations, activeContent);
      contentTemplates.set(activeDisplay(), { data, tab: activeTab, template });
      tabHtml = template.fill(translations);
    } else { contentTemplates.clear(); tabHtml = activeContent(); }
    const content = retryNotice + retrySuggestion + tabHtml;
    if (!root.querySelector(".topbar")) root.innerHTML = renderScreenBar("") + '<main class="main" id="main-content"><div class="subnav"></div><div class="page"></div></main><nav class="nav" aria-label="RCM 메뉴"></nav>';
    const nav = root.querySelector<HTMLElement>(".nav")!;
    const secondaryNav = root.querySelector<HTMLElement>(".subnav")!;
    const page = root.querySelector<HTMLElement>(".page")!;
    setHtmlIfChanged(nav, currentShell().nav);
    const groups = dashboardNavigation(reviewBadgeVisible(state) ? Number(state.statusSummary?.pendingReviews ?? 0) : 0);
    const activeGroupId = dashboardNavGroup(activeTab);
    const activeGroup = groups.find((group) => group.id === activeGroupId) ?? groups[0]!;
    setHtmlIfChanged(secondaryNav, dashboardSecondaryNavigation(activeGroup, activeTab));
    secondaryNav.hidden = activeTab === "albums" || activeGroup.items.length === 0 || Boolean(setupView.picker);
    const activeElement = document.activeElement as HTMLElement | null;
    const protectFocusedControl = !albumView.active && !albumWizard.active && page.dataset.tab === activeTab && !organizationView.busy && Boolean(activeElement && page.contains(activeElement)
      && !(completeSourceNavigation && activeElement.closest('#organization-search-form input, #organization-jump-form input'))
      && isDashboardEditingControl(activeElement) && (!organizationView.open
        || activeElement.closest('#organization-addition-form textarea, #organization-search-form input, #organization-jump-form input')));
    const protectDirtyForm = formDirty && EDITABLE_DASHBOARD_TABS.includes(activeTab) && page.dataset.tab === activeTab;
    const pageContent = content;
    const pageUnchanged = page.dataset.tab === activeTab && renderedPageTab === activeTab && renderedPageContent === pageContent;
    let replacedPage = false;
    if (!pageUnchanged && !protectDirtyForm && !protectFocusedControl) {
      page.dataset.tab = activeTab;
      page.innerHTML = pageContent;
      renderedPageTab = activeTab;
      renderedPageContent = pageContent;
      deferredPageRender = false;
      replacedPage = true;
      renderedScreen = { screenParameters: data.screenParameters, dataVersion: data.dataVersion };
      if (albumView.active) albumView.hydrate();
      if (activeTab === "albums" && !albumWizard.active && !albumView.active) albumShelf.hydrate();
      if (focusSettings === "embedding" && !refreshing) {
        focusSettings = undefined;
        requestAnimationFrame(() => { root.querySelector("#voyage-form")?.scrollIntoView({ block: "center" }); root.querySelector<HTMLInputElement>('[name="voyageApiKey"]')?.focus({ preventScroll: true }); });
      }
    } else if (!pageUnchanged) {
      deferredPageRender = true;
    } else renderedScreen = { screenParameters: data.screenParameters, dataVersion: data.dataVersion };
    if ((protectDirtyForm || protectFocusedControl) && newDataAvailable && !page.querySelector(".new-data")) {
      page.insertAdjacentHTML("afterbegin", `<div class="notice new-data" role="status">${icon("clock")}<div><strong>새 데이터 있음</strong><div class="sub">편집 내용을 보호하고 있어요. 저장하거나 취소하면 최신 서버 데이터를 반영해요.</div></div></div>`);
    }
    if (!newDataAvailable) page.querySelector(".new-data")?.remove();
    applyUpgradeReadOnly(document.body,controlChatLocked);
    updateTopbar();
    if (!albumView.active) decorateFoldSummaries(page);
    const nextSidebar = root.querySelector<HTMLElement>(".nav");
    const nextRows = root.querySelector<HTMLElement>("#memory-rows");
    root.querySelectorAll<HTMLDetailsElement>("[data-preserve-open]").forEach((element) => {
      if (element.getAttribute("name") === "operation-history") return;
      if (element.dataset.preserveOpen?.startsWith("setup-") && preservedOpen.has(element.dataset.preserveOpen)) element.open = preservedOpen.get(element.dataset.preserveOpen)!;
      else if (preservedOpen.get(element.dataset.preserveOpen!)) element.open = true;
    });
    const nextHistory = root.querySelector<HTMLElement>("[data-history-chat]");
    if (replacedPage && previousHistory && nextHistory && previousHistory.dataset.historyChat === nextHistory.dataset.historyChat) {
      nextHistory.querySelectorAll<HTMLDetailsElement>('details[name="operation-history"]').forEach(element => {
        element.open = element.dataset.preserveOpen === openHistoryKey;
      });
    }
    nextSidebar?.scrollTo(sidebarScroll);
    if (preservePageScroll) pageScroller?.scrollTo(pageScroll);
    root.querySelectorAll<HTMLElement>("[data-preserve-scroll]").forEach((element) => {
      const position = preservedScroll.get(element.dataset.preserveScroll!);
      if (position) element.scrollTo(position);
    });
    if (nextRows) {
      const anchor = timelineAnchor && Array.from(nextRows.querySelectorAll<HTMLElement>(":scope > .row[data-id]"))
        .find((row) => row.dataset.id === timelineAnchor.id);
      nextRows.scrollTop = anchor ? anchor.offsetTop + timelineAnchor.offset : rowsScroll;
    }
    if (focusAction?.dataset.action) {
      restoreDashboardActionFocus(root,focusAction);
    } else if (focusDisclosureKey) {
      root.querySelector<HTMLDetailsElement>(`[data-preserve-open="${focusDisclosureKey}"]`)?.querySelector<HTMLElement>("summary")?.focus({ preventScroll: true });
    }
    layoutRelationshipFlow(root);
    if (!data.timelinePage && activeTab === "timeline") timelineActions.applySearch(data.memories.length);
    if (activeTab === "story") applyStorySearch();
    if (activeTab === "story") presentSceneSheet();
    if (activeTab === "initial") peopleActions.applySearch();
    if (activeTab === "relationships" && relationshipSection !== "acquaintances") applyRelationshipSearch();
    if (activeTab === "reviews") {
      attention.applySearch();
      const scope = scopedProcessingReview()?.data ?? data;
      const selectedId = root.querySelector<HTMLElement>('[data-attention-detail]')?.dataset.attentionDetail;
      const pending = scope.reconciliationReviews.find(item => `duplicate:${item.id}` === selectedId)
        ?? scope.extractionAudits.find(item => `audit:${item.id}` === selectedId || (item.smallReviews ?? []).some((candidate:any) => `small:${item.id}:${candidate.id}` === selectedId));
      if (scope.chatId && selectedId && pending?.detailsLoaded === false && !pending.detailLoading && !pending.detailError) {
        void loadAttentionDetail(client,scope.chatId,scope,selectedId).then(() => { if ((scopedProcessingReview()?.data ?? data) === scope && dashboardOpen) render(false); });
      }
    }
    if (replacedPage) setEditorBaselines(page);
    root.setAttribute("aria-busy", "false");
    // Move only each horizontal control, preserving the page and reader positions.
    root.querySelectorAll<HTMLElement>(".tabs, .seg").forEach(control => {
      const selected = control.querySelector<HTMLElement>('[aria-selected="true"], [aria-pressed="true"], input:checked')?.closest<HTMLElement>("button, label");
      if (!selected || control.scrollWidth <= control.clientWidth) return;
      const box = control.getBoundingClientRect(), item = selected.getBoundingClientRect();
      if (item.left < box.left) control.scrollLeft += item.left - box.left;
      else if (item.right > box.right) control.scrollLeft += item.right - box.right;
    });
    snow.update(activeTab === "overview");
    measurePhoneClamps();
    observeVisibleMemories();
    observeTimelinePage();
    if (replacedPage) void readVisibleCacheStats();
    void loadGoogleSettingsRecords();
    queueMicrotask(() => { if (dashboardOpen) void queueStructuredTranslations(); });
    } finally {
      if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) screenTiming?.rendered(performance.now() - timingStartedAt);
    }
  };

  const currentNavigationOwner = () => dashboardScrollOwner(root);

  const currentNavigationScroll = (): number => currentNavigationOwner().read();

  const currentViewSnapshot = (): ViewSnapshot => ({
    tab: activeTab,
    peopleView: { ...peopleView },
    selectedRelationship,
    relationshipPerson,
    relationshipMobileDetail,
    selectedMemory,
    timelineMobileDetail: timelineView.mobileDetail,
    scrollTop: currentNavigationScroll(),
    scrollOwner: currentNavigationOwner().kind,
  });

  const applyNavigationSnapshot = (next: Partial<ViewSnapshot>): void => {
    if (next.peopleView && typeof next.peopleView === "object") Object.assign(peopleView, next.peopleView);
    if (next.selectedRelationship !== undefined) selectedRelationship = next.selectedRelationship;
    if (next.relationshipPerson !== undefined) relationshipPerson = next.relationshipPerson;
    if (next.relationshipMobileDetail !== undefined) relationshipMobileDetail = next.relationshipMobileDetail;
    if (next.selectedMemory !== undefined) selectedMemory = next.selectedMemory;
    if (next.timelineMobileDetail !== undefined) timelineView.mobileDetail = next.timelineMobileDetail;
  };

  const refresh = async (options: { forceApply?: boolean; navigation?: DashboardNavigationRefresh } = {}) => {
    const generation = ++refreshGeneration;
    const requestedTab = activeTab;
    if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) {
      screenTiming = new DashboardLoadTiming(state, client, requestedTab === "overview" ? "home" : requestedTab, screenTap);
      screenTap = undefined;
    }
    const requestedServer = state.settings.serverUrl;
    let requestChatId = state.current?.chatId;
    const stillCurrent = () => generation === refreshGeneration && dashboardOpen && state.settings.serverUrl === requestedServer && state.current?.chatId === requestChatId;
    refreshing = true;
    updateTopbar();
    if (options.navigation) hydrateVisibleTranslations();
    try {
      const manifest=homeInjectionManifest(state,data.health?.instanceId);
      const searches=state.current && state.lastTurnSearches?.chatId === state.current.chatId ? state.lastTurnSearches.calls : [];
      const now=new Date(), date=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
      const parameters:Record<string,string>={selectedPerson:peopleView.selectedId,selectedPair:selectedRelationship,calendar:String(nowView.mode==='calendar'),year:String(nowView.calendar?.year ?? ''),month:String(nowView.calendar?.month ?? ''),selectedDate:nowView.calendar?.selectedDate ?? '',selectedGroupId:storyView.selectedGroupId,selectedPart:storyView.selectedPart ?? '',date,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,offset:String(dailyMemoryView.key === dailyMemoryKey(state.current?.chatId ?? '',now) ? dailyMemoryView.offset : 0),
        sentOpen:String(sentView.open),translationMemoryIds:(manifest?.memoryIds ?? []).join(','),nowMode:nowView.mode,selectedRecord:nowView.selected,
        persona:state.current?.identityHints?.userPersonaName ?? '',memoryIds:[...new Set([...(manifest?.memoryIds ?? []),...searches.flatMap(call=>call.memoryIds)])].join(','),
        stateIds:[...(manifest?.assertionIds ?? []).map(id=>`assertion:${id}`),...(manifest?.beliefIds ?? []).map(id=>`belief:${id}`),...(manifest?.promiseIds ?? []).map(id=>`promise:${id}`),...(manifest?.stateEvidenceIds ?? [])].join(','),
        reader:String(!window.matchMedia("(max-width:899px)").matches || timelineView.mobileDetail),display:activeDisplay(),selected:selectedMemory,query:timelineView.query,sortOrder:timelineView.sortOrder ?? 'descending',bookmarkedOnly:String(timelineView.bookmarkedOnly),landmarkOnly:String(timelineView.landmarkOnly),pinnedOnly:String(timelineView.pinnedOnly),alwaysInjectOnly:String(timelineView.alwaysInjectOnly),includeInactive:String(timelineView.includeInactive)};
      const processingRead = requestedTab === 'operations' && state.current && isServerConfigured(state.settings) ? processing.refresh() : undefined;
      const refreshed = await loadDashboardData(state, client, { tab: requestedTab, previous: data, reuseContext:contextRead,parameters,
        onCached: cached=>{if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) { if(screenTiming)screenTiming.cache="hit"; } if((!contextRead || !pageShowsScreen(cached)) && dashboardOpen && activeTab === requestedTab){data=cached;requestChatId=cached.chatId;if(requestedTab==='timeline' && !selectedMemory && cached.timelinePage?.reader){selectedMemory=cached.timelinePage.reader.id;parameters.selected=selectedMemory;}render();}} });
      if ((typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) && refreshed.unchanged && screenTiming) screenTiming.cache="revalidated";
      contextRead=!refreshed.contextError;
      requestChatId = refreshed.chatId;
      if (requestedTab === "operations" && refreshed.health?.ok && !refreshed.connectionIssue) await (processingRead ?? processing.refresh());
      if (!stillCurrent()) return;
      if (requestedTab === "albums") {
        if (refreshed.health?.capabilities?.memoryAlbum && !refreshed.connectionIssue) {
          await albumShelf.refresh(`${state.settings.serverUrl}:${refreshed.health.instanceId ?? ""}`);
        } else albumShelf.clear();
      }
      if (!stillCurrent()) return;
      if (refreshed.chatId === state.current?.chatId) data.quizStatus = refreshed.quizStatus;
      if (organizationView.open && requestedTab==="timeline" && refreshed.timelinePage && refreshed.chatId) {
        const all=await client.request<{items:any[]}>(`/v1/chats/${encodeURIComponent(refreshed.chatId)}/memories?view=rows`);
        if (!stillCurrent()) return;
        refreshed.memories=all.items; refreshed.timelinePage=undefined;
      }
      await organizationActions.refreshData();
      if (!stillCurrent()) return;
      const previousIssue = state.serverConnectionIssue;
      if (refreshed.connectionIssue) {
        const confirmed = noteServerConnectionFailure(state, state.settings, refreshed.connectionIssue.kind === "incompatible" ? new ServerCompatibilityError(Number(refreshed.health?.apiRevision)) : new Error(refreshed.error ?? refreshed.connectionIssue.technical ?? refreshed.connectionIssue.detail));
        refreshed.connectionIssue = confirmed;
        if (!confirmed) {
          state.activityReady = true;
          if (previousIssue || state.activityStatusError === SERVER_RESPONSE_DELAYED) state.publishActivity?.();
          refreshing = false;
          updateTopbar();
          return;
        }
      } else noteServerConnectionSuccess(state);
      const connectionChanged = previousIssue?.kind !== state.serverConnectionIssue?.kind
        || previousIssue?.detail !== state.serverConnectionIssue?.detail
        || state.activityReady !== true;
      state.activityReady = true;
      if (connectionChanged) state.publishActivity?.();
      const recovered = await reconcileAutomaticServerPause(state, client, {
        failedJobs: refreshed.jobs.filter((job) => job.status === "failed").length,
        worker: refreshed.health?.serverWorker ?? state.serverWorker,
        available: !refreshed.connectionIssue && !refreshed.jobsError && !refreshed.error && Boolean(refreshed.health?.serverWorker ?? state.serverWorker),
      });
      if (!stillCurrent()) return;
      if (recovered && refreshed.health && state.serverWorker) refreshed.health.serverWorker = state.serverWorker;
      if (generation !== refreshGeneration || !dashboardOpen) return;
      if (refreshed.health?.ok) observeServerUpdateVersion(state, refreshed.health.version);
      if (retryFeedback && retryFeedback.chatId !== state.current?.chatId) retryFeedback = undefined;
      syncPendingReviewCount(state, refreshed.pendingReviews);
      if (refreshed.upgrade && state.statusSummary) state.statusSummary.upgrade = refreshed.upgrade;
      if (activeTab === "reviews") syncReviewActivity(state, refreshed);
      if (shouldDeferDashboardRefresh(options.forceApply === true, formDirty || connectionCheckBusy, activeTab, hasActiveSelection())) {
        pendingData = refreshed;
        newDataAvailable = true;
      } else {
        const chatChanged = data.chatId !== refreshed.chatId;
        data = refreshed;
        if (chatChanged) nowView.calendar = undefined;
        pendingData = undefined;
        newDataAvailable = false;
      }
      if (timelineView.retryDeletion && !timelineView.retryDeletion.ids.some(id=>data.memories.some(memory=>memory.id===id && memory.userOnlyRetry===true))) timelineView.retryDeletion=undefined;
      if (timelineView.canonicalSelection) {
        const activeIds = new Set(data.memories.filter((memory) => memory.active !== false).map((memory) => String(memory.id)));
        for (const id of [...timelineView.canonicalSelection]) if (!activeIds.has(id)) timelineView.canonicalSelection.delete(id);
      }
      if (!pendingData) {
        const validationTarget = options.navigation?.snapshotAfterRefresh() ?? currentViewSnapshot();
        applyNavigationSnapshot(availableNavigationSnapshot(validationTarget, data));
      }
      if (refreshed.health?.instanceId) {
        const serverUrl = state.settings.serverUrl.replace(/\/$/, "");
        if (state.settings.serverInstances[serverUrl] !== refreshed.health.instanceId) {
          state.settings.serverInstances[serverUrl] = refreshed.health.instanceId;
          await saveSettings(state.settings);

        }
      }
      await setupActions.observeRefresh(refreshed, stillCurrent);
      if (!stillCurrent()) return;
      if (activeTab !== "overview") {
        const timelineMemories = timelineMemoryView(data.memories, timelineView);
        const visibleTimelineIds = new Set([...timelineMemories.matching, ...timelineMemories.topLevel].map((memory) => String(memory.id)));
        if (!visibleTimelineIds.has(selectedMemory) && !data.timelinePage?.reader) selectedMemory = timelineDefaultMemoryId(data.memories, timelineView);
        if(data.timelinePage?.reader)selectedMemory=data.timelinePage.reader.id;
        const availableStoryGroups = storyGroups(data.storySpine);
        if (!availableStoryGroups.some((item) => item.key === storyView.selectedGroupId)) {
          const selectedStory = availableStoryGroups.at(-1);
          storyView.selectedGroupId = selectedStory?.key ?? "";
          storyView.expandedMemoryId = "";
          storyView.detailSheet = "";
        }
      }
    } catch (error) {
      if (!stillCurrent() || String(error).includes('Dashboard request superseded')) return;
      console.error("[RCM dashboard] initial data load failed", error);
      const confirmed = noteServerConnectionFailure(state, state.settings, error);
      if (confirmed) data = { ...data, error: String(error), errorReport: formatServerError(error), connectionIssue: confirmed };
    } finally {
      if (generation === refreshGeneration) {
        refreshing = false;
        updateTopbar();
      }
    }
    if (generation !== refreshGeneration || !dashboardOpen) return;
    const failed = (data.failedDatasets ?? []).filter((dataset) => dashboardDatasetsForTab(activeTab).includes(dataset));
    if (!failed.length) {
      dashboardRetryCancel?.();
      dashboardRetryCancel = undefined;
      dashboardRetryAttemptKey = "";
    } else {
      const retryKey = `${state.current?.chatId ?? ""}:${activeTab}`;
      if (!dashboardRetryCancel && dashboardRetryAttemptKey !== retryKey) {
        dashboardRetryAttemptKey = retryKey;
        dashboardRetryCancel = scheduleDashboardRetry(retryKey, (key) => {
          const current = dashboardOpen && key === `${state.current?.chatId ?? ""}:${activeTab}`;
          if (!current) dashboardRetryCancel = undefined;
          return current;
        },
        async () => {
          dashboardRetryCancel = undefined;
          await refresh();
        });
      }
    }
    if (!pendingData) {
      if(!data.unchanged || !pageShowsScreen(data))render();
      hydrateVisibleTranslations();
    } else { updateTopbar(); updateNavBadges(); }
    if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) screenTiming?.complete();
  };

  const navigation = createDashboardNavigationController({
    stack: navigationStack,
    getSnapshot: currentViewSnapshot,
    canNavigate: async (next) => {
      if (organizationView.open && !await discardReadyOrganizationCandidate()) return false;
      if (next.tab === "relationships" || (activeTab === "relationships" && (next.selectedRelationship !== undefined || next.tab !== undefined))) {
        return prepareRelationshipSheetSwitch();
      }
      return true;
    },
    applySnapshot: (next) => {
      const nextTab = next.tab ?? activeTab;
      if (albumWizard.active) albumWizard.clear();
      if (albumView.active) albumView.clear();
      if (activeTab === "albums" && nextTab !== "albums") albumShelf.clear();
      if (activeTab === "settings" && nextTab !== "settings") {
        document.documentElement.dataset.theme = filmTheme(state.settings.dashboardTheme);
        document.documentElement.dataset.wallpaper = state.settings.homeWallpaper ?? "bloom";
      }
      if (nextTab === "timeline" && activeTab !== "timeline") timelineView.mobileDetail = false;
      if (nextTab === "initial" && activeTab !== "initial") {
        peopleView.selectedId = "";
        peopleView.editing = false;
        peopleView.mobileDetail = false;
        peopleView.management = "";
      }
      if (nextTab === "relationships" && activeTab !== "relationships") {
        selectedRelationship = "";
        relationshipMobileDetail = false;
      }
      if (nextTab === "relationships" && next.selectedRelationship !== undefined) relationshipSection = "state";
      organizationView.open = false;
      timelineView.retryDeletion=undefined;
      timelineView.canonicalSelection=undefined;
      timelineView.creating = false;
      timelineView.editing = false;
      storyView.editingOverview = false;
      storyView.overviewDraft = undefined;
      activeTab = nextTab;
      formDirty = false;
      if (pendingData) {
        data = pendingData;
        pendingData = undefined;
        newDataAvailable = false;
      }
      applyNavigationSnapshot(next);
    },
    render: (next) => {
      render(false);
      if (next.scrollTop !== undefined) {
        currentNavigationOwner().restore(next.scrollTop);
      }
    },
    refresh: (navigationRequest) => refresh({ forceApply: true, navigation: navigationRequest }),
  });
  const navigate = navigation.navigate;
  const personNavigationView = (rawName: string): PeopleViewState => {
    const name = rawName.normalize("NFKC").trim().toLocaleLowerCase();
    const candidates = [...(data.initialCalibration?.entities ?? []), ...data.entities];
    const person = candidates.find((item: any) => [item.name, item.displayName, item.internalName, ...(item.aliases ?? [])]
      .some((value) => String(value ?? "").normalize("NFKC").trim().toLocaleLowerCase() === name));
    return {
      ...peopleView,
      selectedId: person ? String(person.id) : "",
      query: person ? "" : rawName,
      editing: false,
      mobileDetail: Boolean(person),
      management: "",
    };
  };

  const saveVoyageKey = async (form: HTMLFormElement): Promise<boolean> => {
    if (voyageSaveBusy) return false;
    const apiKey = String(new FormData(form).get("voyageApiKey") ?? "").trim();
    rememberDiagnosticSecrets([apiKey]);
    if (!apiKey) {
      voyageSaveState = { kind: "error", message: "Voyage API key를 입력해 주세요." };
      render();
      return false;
    }
    voyageSaveBusy = true;
    voyageSaveState = undefined;
    render();
    try {
      await client.request("/v1/admin/voyage-key", { method: "PUT", body: JSON.stringify({ apiKey }) }, 15_000);
      voyageSaveState = { kind: "success", message: "서버 검증을 통과해 저장했어요. Vector 검색을 사용할 수 있어요." };
      addLog(state.logs, "info", "Voyage API key validated and saved on the server", "EMBEDDING_KEY_SAVED");
      return true;
    } catch (error) {
      voyageSaveState = { kind: "error", message: errorMessage(error), errorReport: formatServerError(error) };
      addLog(state.logs, "error", `Voyage API key save failed: [오류 원문 제외]`, supportFailure("voyage_save", error));
      return false;
    } finally {
      voyageSaveBusy = false;
      render();
    }
  };

  const changeChatProfile = async (profile: RpProfile, combinedSave = false, profileClient = client): Promise<boolean> => {
    const id = state.current?.chatId, character = state.current?.characterId;
    const active = () => state.current?.chatId === id && state.current?.characterId === character;
    const result = await applyChatProfileChange(state,data,profile,profileClient);
    if (!result || !active()) return false;
    if (!combinedSave) {
      await saveSettings(state.settings);
      if (!active()) return false;
      if (result === "local") render();
      else await refresh({ forceApply: true });
      if (!active()) return false;
      showActionSaveState({ kind: "success", message: "프로필은 다음 실행부터 적용해요." });
    }
    return true;
  };

  const savePersonColor = (form: HTMLFormElement, color: string | null) =>
    peopleActions.saveColor(form, color, () => refresh({ forceApply: true }));

  installRelationshipFlowScrub(root);

  let dragScroll: { element: HTMLElement; pointerId: number; startX: number; scrollLeft: number; moved: boolean } | undefined;
  let suppressDragClickUntil = 0;
  let timelineLongPress: { pointerId: number; memoryId: string; startX: number; startY: number; timer: number } | undefined;
  let longPressTriggered: { pointerId: number; memoryId: string } | undefined;
  let suppressLongPressClick: { memoryId: string; expiresAt: number } | undefined;
  const cancelTimelineLongPress = () => {
    if (!timelineLongPress) return;
    window.clearTimeout(timelineLongPress.timer);
    timelineLongPress = undefined;
  };
  root.addEventListener("pointerdown", (event) => {
    if (
      activeTab === "timeline"
      && !timelineView.canonicalSelection
      && !timelineView.retryDeletion
      && !timelineView.mergingScenes
      && Boolean(data.health?.capabilities?.canonicalTranslation || data.health?.capabilities?.sceneMerge)
      && (event.pointerType !== "mouse" || event.button === 0)
    ) {
      const row = (event.target as HTMLElement | null)?.closest<HTMLElement>('#memory-rows [data-action="select-memory"]');
      const memoryId = row?.dataset.id ?? "";
      if (row && memoryId && row.dataset.active !== "false") {
        cancelTimelineLongPress();
        longPressTriggered = undefined;
        const pointerId = event.pointerId;
        timelineLongPress = {
          pointerId,
          memoryId,
          startX: event.clientX,
          startY: event.clientY,
          timer: window.setTimeout(() => {
            if (!timelineLongPress || timelineLongPress.pointerId !== pointerId) return;
            timelineLongPress = undefined;
            if (activeTab !== "timeline" || timelineView.canonicalSelection || timelineView.retryDeletion || timelineView.mergingScenes) return;
            const memory = data.memories.find((item) => String(item.id) === memoryId);
            if (!memory || memory.active === false) return;
            timelineView.canonicalSelection = new Set([memoryId]);
            timelineView.retryDeletion = undefined;
            timelineView.mobileDetail = false;
            longPressTriggered = { pointerId, memoryId };
            suppressLongPressClick = { memoryId, expiresAt: Date.now() + 800 };
            try { navigator.vibrate?.(12); } catch {}
            render();
          }, 450),
        };
      }
    }
    if (event.pointerType === "touch" || event.button !== 0) return;
    const element = (event.target as HTMLElement).closest<HTMLElement>("[data-drag-scroll]");
    if (!element || element.scrollWidth <= element.clientWidth) return;
    dragScroll = { element, pointerId: event.pointerId, startX: event.clientX, scrollLeft: element.scrollLeft, moved: false };
  });
  root.addEventListener("pointermove", (event) => {
    if (timelineLongPress && timelineLongPress.pointerId === event.pointerId) {
      if (Math.hypot(event.clientX - timelineLongPress.startX, event.clientY - timelineLongPress.startY) > 10) {
        cancelTimelineLongPress();
      }
    }
    if (!dragScroll || dragScroll.pointerId !== event.pointerId) return;
    const delta = event.clientX - dragScroll.startX;
    if (!dragScroll.moved && Math.abs(delta) < 5) return;
    if (!dragScroll.moved) {
      dragScroll.moved = true;
      // Capturing on pointer-down retargets a normal click to the overflowing
      // rail, so linked-memory buttons stop receiving clicks when the rail is
      // actually scrollable. Capture only after a deliberate drag begins.
      dragScroll.element.setPointerCapture(event.pointerId);
    }
    dragScroll.element.classList.add("is-dragging");
    dragScroll.element.scrollLeft = dragScroll.scrollLeft - delta;
    event.preventDefault();
  });
  const finishDragScroll = (event: PointerEvent) => {
    if (timelineLongPress && timelineLongPress.pointerId === event.pointerId) cancelTimelineLongPress();
    if (longPressTriggered && longPressTriggered.pointerId === event.pointerId) {
      suppressLongPressClick = { memoryId: longPressTriggered.memoryId, expiresAt: Date.now() + 450 };
      longPressTriggered = undefined;
    }
    if (!dragScroll || dragScroll.pointerId !== event.pointerId) return;
    if (dragScroll.moved) suppressDragClickUntil = Date.now() + 250;
    dragScroll.element.classList.remove("is-dragging");
    if (dragScroll.element.hasPointerCapture(event.pointerId)) dragScroll.element.releasePointerCapture(event.pointerId);
    dragScroll = undefined;
  };
  root.addEventListener("pointerup", finishDragScroll);
  root.addEventListener("pointercancel", finishDragScroll);
  root.addEventListener("scroll", cancelTimelineLongPress, true);
  root.addEventListener("contextmenu", (event) => {
    if (timelineLongPress || longPressTriggered || (suppressLongPressClick && Date.now() < suppressLongPressClick.expiresAt)) {
      event.preventDefault();
    }
  });
  root.addEventListener("click", (event) => {
    if (Date.now() < suppressDragClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (suppressLongPressClick) {
      const pending = suppressLongPressClick;
      if (Date.now() >= pending.expiresAt) {
        suppressLongPressClick = undefined;
      } else {
        const clickedRow = (event.target as HTMLElement | null)?.closest<HTMLElement>('#memory-rows [data-action="select-memory"]');
        if (clickedRow?.dataset.id === pending.memoryId) {
          suppressLongPressClick = undefined;
          event.preventDefault();
          event.stopPropagation();
        }
      }
    }
  }, true);

  const discardReadyOrganizationCandidate = async (): Promise<boolean> => {
    const candidateId = organizationView.candidateId;
    const item = candidateId.startsWith("group:")
      ? organizationView.data.groups.find((group) => `group:${group.id}` === candidateId)
      : candidateId.startsWith('addition:') ? organizationView.data.additions?.find(run => `addition:${run.id}` === candidateId)
      : organizationView.data.regenerations.find((run) => `regeneration:${run.id}` === candidateId);
    if (!candidateId || item?.status !== "ready" || !state.current) return true;
    const confirmed = await confirmDashboard(
      "적용하지 않은 후보를 버릴까요? 이 후보는 다시 열 수 없어요.",
      false,
      { title: "후보 버리기", confirm: "후보 버리기", cancel: "계속 확인" },
    );
    if (!confirmed) return false;
    try {
      const chat = encodeURIComponent(state.current.chatId);
      if (candidateId.startsWith("group:")) await client.request(`/v1/chats/${chat}/memory-groups/${encodeURIComponent(item.id)}/discard`, { method: "POST" });
      else if (candidateId.startsWith('addition:')) await client.request(`/v1/chats/${chat}/memory-additions/${encodeURIComponent(item.id)}/discard`, { method: 'POST' });
      else await client.request(`/v1/chats/${chat}/regenerations/${encodeURIComponent(item.id)}`, { method: "DELETE" }, 120_000);
      organizationView.candidateId = "";
      organizationView.selection = [];
      organizationView.mobileDetail = Boolean(organizationView.focusedId);
      await refresh({ forceApply: true });
      return true;
    } catch (error) {
      organizationView.error = errorMessage(error); organizationView.errorReport = formatServerError(error);
      render();
      return false;
    }
  };

  const onDashboardClick = async (event: MouseEvent) => {
    const clickedElement = event.target as HTMLElement;
    const target = clickedElement.closest<HTMLElement>("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    if(action==='processing-review'){
      event.preventDefault();
      const chatId=target.dataset.chatId;if(!chatId)return;
      const unit=processing.view.history?.items.find(u=>u.chatId===chatId);
      try{await loadProcessingReview(chatId,unit?.chatTitle??'이 채팅');attention.applyTabFilter(target.dataset.attentionFilter);activeTab='reviews';render();}
      catch(error){showActionSaveState({kind:'error',message:errorMessage(error),errorReport:formatServerError(error)});}
      return;
    }
    if(action==='processing-review-close'){if(await navigate({tab:'operations'},{push:false,resetHistory:true})){processingReview=undefined;render();}return;}
    if(isAttentionMutationAction(action)&&scopedProcessingReview()){
      event.preventDefault();try{await mutateProcessingReview(action,target);}catch(error){showActionSaveState({kind:'error',message:errorMessage(error),errorReport:formatServerError(error)});}return;
    }
    if (action?.startsWith('processing-')) {
      event.preventDefault();
      const pending=processing.action(action,target.dataset);
      render();
      await pending;
      render();
      return;
    }
    if (action === 'retry-memory-evidence') { await loadEvidence(target.dataset.id ?? '', true); return; }
    if (upgradeEditLocked(target,controlChatLocked)) return;
    if (action === 'upgrade-start') { await setupActions.openUpgrade(target.dataset.backup === 'true'); return; }
    if (action?.startsWith('upgrade-')) {
      if (upgradeBusy) return;
      const chatId = data.chatId;
      if (!chatId || chatId !== state.current?.chatId) return;
      upgradeBusy = true;
      target.setAttribute('aria-busy', 'true');
      try {
        if (action === 'upgrade-sheet') {
          const status = await client.getUpgrade(chatId);
          if (!dashboardOpen || state.current?.chatId !== chatId) return;
          status.workEnabled = status.workEnabled !== false && isChatMemoryEnabled(state.settings,chatId,state.current.characterId);
          upgradeDialog?.close();
          upgradeDialog = openUpgradeSheet(status, { start: async backup => {
            if (state.current?.chatId !== chatId) return;
            await setupActions.openUpgrade(backup);
          } });
          upgradeDialog.dataset.chatId = chatId;
        } else {
          const status = await client.getUpgrade(chatId);
          if (state.current?.chatId !== chatId) return;
          const runId = status.lock?.runId ?? status.lastRun?.runId;
          if (action === 'upgrade-dismiss') await client.dismissUpgrade(chatId);
          else if (runId && action === 'upgrade-cancel' && (status.lock?.phase ?? status.lastRun?.phase) === 1) await client.cancelUpgrade(chatId, runId);
          else if (runId && action === 'upgrade-resume') { await syncCurrentSourceLedger(client,state,chatId); await client.resumeUpgrade(chatId, runId); }
          else if (runId && action === 'upgrade-finish-retry') { await syncCurrentSourceLedger(client,state,chatId); await client.retryUpgradeFinish(chatId, runId); }
          await refresh({ forceApply: true });
        }
      } catch (error) {
        // A non-resumable response changes the available recovery action immediately.
        if (action === 'upgrade-resume' && error instanceof ServerRequestError && error.code === 'RUN_NOT_RESUMABLE' && data.upgrade?.lastRun) {
          data.upgrade.lastRun.error = error.code; render(false);
        }
        showActionSaveState({ kind: 'error', message: upgradeErrorReason((error as { code?: string }).code), errorReport: formatServerError(error) }, action);
      } finally { upgradeBusy = false; state.requestActivityRefresh?.(); target.removeAttribute('aria-busy'); }
      return;
    }
    if (data.health?.capabilities?.memoryAlbum && ["album-menu", "open-album", "new-album", "update-album", "export-album-html", "copy-album-board", "duplicate-album", "delete-album"].includes(action ?? "")) {
      if (action === "new-album") { activeTab = "albums"; await albumWizard.open(target.dataset.chatId, Number(target.dataset.startStep ?? 1)); }
      else if (action === "open-album" && target.dataset.albumId) { activeTab = "albums"; albumWizard.clear(); await albumView.openAlbumView(target.dataset.albumId); }
      else if (action === "update-album" && target.dataset.albumId) { activeTab = "albums"; albumWizard.clear(); await albumView.openAlbumUpdate(target.dataset.albumId); }
      else if (action === "export-album-html" && target.dataset.albumId) { activeTab = "albums"; albumWizard.clear(); await albumView.openAlbumExport(target.dataset.albumId); }
      else if (action === "copy-album-board" && target.dataset.albumId) { activeTab = "albums"; albumWizard.clear(); await albumView.openAlbumBoard(target.dataset.albumId); }
      else await albumShelf.handle(target);
      return;
    }
    if (action === "open-setup-sources" || action === "initial-retry") {
      await setupActions.open(action, target);
      return;
    }
    if (action?.startsWith("setup-") && setupView.picker) {
      event.preventDefault();
      await setupActions.handlePickerAction(action, target);
      return;
    }
    if (action === 'gap-close') { gapDialog?.close(); return; }
    if (action === 'gap-sheet' && data.gapRecovery) {
      gapDialog?.remove();
      gapDialog = document.createElement('dialog');
      gapDialog.className = 'dialog film gap-sheet';
      gapDialog.dataset.chatId = data.chatId;
      gapDialog.setAttribute('aria-labelledby', 'gap-title');
      gapDialog.innerHTML = recoverySheet(data.gapRecovery, data.memories);
      gapDialog.dataset.rendered = gapDialog.innerHTML;
      document.body.append(gapDialog);
      gapDialog.addEventListener("click", onDashboardClick);
      gapDialog.addEventListener('click', event => { if (event.target === gapDialog) gapDialog?.close(); });
      gapDialog.showModal();
      return;
    }
    if (action === 'gap-dismiss') {
      data.gapRecoveryDismissed = true;
      await saveStoredJson(`rcm:gap-dismissed:${serverScopeKey(state.settings, state.current?.chatId ?? '')}`, true);
      render(); return;
    }
    if (action === "tab") setupView.picker = undefined;
    if (action === "test-connection") {
      const status = target.closest("[data-connection-check]")?.querySelector<HTMLElement>("[data-connection-result]");
      const form = root.querySelector<HTMLFormElement>("#settings-form");
      if (!status || !form) return;
      if (connectionCheckBusy || settingsSaving) { status.textContent = "진행 중인 확인 또는 저장이 끝난 뒤 다시 시도해 주세요."; return; }
      connectionCheckBusy = true;
      maskSecretInputs(root);
      const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-action="test-connection"], [data-action="submit-form"][data-form-id="settings-form"]')].filter(button => !button.disabled);
      buttons.forEach(button => { button.disabled = true; });
      status.textContent = target.dataset.target === "risu" ? "Risu 응답 확인 중… 호스트의 대기 시간과 출력 설정을 따라요." : "응답 확인 중…";
      target.setAttribute("aria-busy", "true");
      try {
        const started = Date.now();
        if (target.dataset.target === "translation" && new FormData(form).get("translationProvider") !== "server") {
          state.translationStats ??= { calls: 0, items: 0 };
          const probe = { ...state, settings: { ...state.settings, ...translationSettings(Object.fromEntries(new FormData(form))) } };
          await callTranslationBatch(probe, { scenes: [], other: [{ id: "connection", text: "Hello", partIndex: 0, partCount: 1 }] });
          state.translationStats = probe.translationStats;
        } else await testSettingsConnection(state, new FormData(form), target.dataset.target ?? "", root.querySelector<HTMLInputElement>('[name="voyageApiKey"]')?.value ?? "");
        const elapsed = Date.now() - started;
        if (status.isConnected) { status.classList.remove("is-error"); status.innerHTML = `${icon("check")}<span>응답 ${(elapsed / 1000).toFixed(1)}초</span>`; }
        addLog(state.logs, "info", `Connection check succeeded (${target.dataset.target})`, "CONNECTION_CHECK_SUCCEEDED");
      } catch (error) {
        if (status.isConnected) { status.classList.add("is-error"); status.innerHTML = `${icon("error")}<span>${escapeHtml(error instanceof Error ? error.message : "연결 확인 실패")}</span>${errorDetails(formatServerError(error))}`; }
        addLog(state.logs, "warn", `Connection check failed (${target.dataset.target})`, supportFailure("connection_test", error, { target: target.dataset.target }), (error as { detail?: string }).detail);
      } finally {
        connectionCheckBusy = false;
        buttons.forEach(button => { button.disabled = false; });
        target.removeAttribute("aria-busy");
      }
      return;
    }
    if (action === "toggle-secret") {
      toggleSecretInput(target);
      return;
    }
    if (action === "clear-plugin-logs") {
      state.logs.length = 0;
      await clearPrepareFailures(state);
      render();
      showActionSaveState(state.prepareFailuresStorageError
        ? { kind: "error", message: "이전 실패 기록을 기기에서 지우지 못했어요. 다시 시도해 주세요." }
        : { kind: "success", message: "기록을 비웠어요." });
      return;
    }
    if (action === "copy-error-details") {
      const block = target.closest(".fold")?.querySelector<HTMLElement>(".error-report");
      if (!block) return;
      const copied = await copyText(block.textContent ?? "", () => block);
      target.textContent = copied ? "복사했어요" : MANUAL_COPY_MESSAGE;
      return;
    }
    if (action === "copy-processing-diagnostics") {
      const field = target.closest(".fold")?.querySelector<HTMLTextAreaElement>("textarea[data-processing-diagnostic]");
      if (!field) return;
      const copied = await copyText(field.value, () => { field.hidden = false; return field; });
      showActionSaveState({ kind: copied ? "success" : "error", message: copied ? "진단 정보를 복사했어요." : MANUAL_COPY_MESSAGE });
      return;
    }
    if (action === "copy-plugin-diagnostics") {
      const summary = pluginDiagnosticSummary(state, data);
      const copied = await copyText(summary, () => {
        const section = target.closest("section"); if (!section) return;
        let field = section.querySelector<HTMLTextAreaElement>("textarea[data-copy-manual]");
        if (!field) {
          field = document.createElement("textarea"); field.readOnly = true; field.dataset.copyManual = "";
          field.setAttribute("aria-label", "진단 정보"); field.style.cssText = "width:100%;min-height:160px;font:inherit";
          section.append(field);
        }
        field.value = summary; return field;
      });
      showActionSaveState({ kind: copied ? "success" : "error", message: copied ? "진단 정보를 복사했어요." : MANUAL_COPY_MESSAGE });
      return;
    }
    if (["data-search", "data-filter", "select-probe-source", "ack-delete"].includes(action ?? "")) return;
    // The pair sheet shows one editor at a time; opening another asks before dropping typed changes, then closes the rest.
    if (["edit-relationship", "new-intimacy", "edit-intimacy", "new-anniversary", "new-first-met", "designate-anniversary", "edit-address", "new-social", "edit-social", "new-world", "edit-world", "end-world", "delete-world"].includes(action ?? "")
      && activeTab === "relationships") {
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      formDirty = false;
      if (!["new-anniversary", "new-first-met", "designate-anniversary"].includes(action ?? "")) pairView.anniversaryEditorEntryId = "";
    }
    if (action === "restore-crumb") {
      const crumbs = screenCrumbs();
      if (await handleShellNavigationAction(target, crumbs, navigation, navigationStack)) {
        updateTopbar();
      }
      return;
    }
    if (action === "back-relationship-list" && !navigationStack.size && !await prepareRelationshipSheetSwitch()) return;
    if (["open-relationship", "back-relationship-list"].includes(action ?? "") && await handleDashboardNavigationAction(target, {
      navigation,
      showRelationshipList: () => {
        selectedRelationship = "";
        relationshipMobileDetail = false;
        render();
      },
    })) {
      if (action === "open-relationship" && target.dataset.scrollTarget === "pair-diary") {
        await navigation.waitForRefresh();
        root.querySelector<HTMLElement>('[data-pair-section="diary"]')?.scrollIntoView({ block: "start" });
      }
      return;
    }
    if (action === "close") {
      if (organizationView.open && !await discardReadyOrganizationCandidate()) return;
      if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) screenTiming?.cancel();
      dashboardOpen = false;
      state.dashboardOpen = false;
      albumWizard.clear();
      albumView.clear();
      albumShelf.clear();
      snow.dispose();
      sentView.packetTranslation = undefined;
      if (translationRetryTimer !== undefined) clearTimeout(translationRetryTimer);
      translationRetryTimer = undefined;
      unsubscribeActivity?.();
      translationObserver?.disconnect();timelineObserver?.disconnect();
      if(timelineSearchTimer)clearTimeout(timelineSearchTimer);
      client.onDashboardHealthChanged=undefined;
      window.removeEventListener("resize", onDashboardResize);
      if (actionSaveTimer) clearTimeout(actionSaveTimer);
      dashboardRetryCancel?.();
      dashboardRetryCancel = undefined;
      gapDialog?.remove();
      upgradeDialog?.close();
      await closeDashboardContainer(state);
      return;
    }
    if (action === "set-translation-display") {
      const display = target.dataset.display;
      if (display !== "ko" && display !== "en") return;
      await applyTranslationDisplay(state, display, saveSettings, () => {
        if (activeTab !== "timeline" || organizationView.open) {
          updateTopbar();
          // A cold switch shares the tab's complete cache hydration; provider work stays bounded below.
          if (display === "ko") {
            const snapshot = data, tab = activeTab;
            const pending = activeHydration ?? hydrateCachedMemoryTranslations(snapshot, () => data === snapshot && activeTab === tab);
            void Promise.resolve(pending).catch(() => {}).then(() => {
              if (dashboardOpen && data === snapshot && activeTab === tab) render(true, false, true);
            });
          } else render(true, false, true);
          return;
        }
        updateTopbar();
        const current = data;
        const apply = () => {
          if (!dashboardOpen || activeTab !== "timeline" || data !== current) return;
          for (const memory of data.memories) patchTranslatedMemory(memory.id);
          observeVisibleMemories();
    observeTimelinePage();
        };
        if (activeDisplay() === "ko" && !hydratedLists.has(data.memories)) {
          void hydrateCachedMemoryTranslations(current, () => data === current && activeTab === "timeline").catch(() => {}).then(apply);
        } else apply();
      }).catch(error => showActionSaveState({ kind: "error", message: errorMessage(error), errorReport: formatServerError(error) }, action));
      if(activeTab==='timeline' && data.timelinePage && timelineView.query.trim())await refresh({forceApply:true});
      return;
    }
    if (action === "tab") {
      if (typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) screenTap = performance.now();
      dashboardRetryCancel?.();
      dashboardRetryCancel = undefined;
      const nextTab = target.dataset.tab as Tab;
      processingReview=undefined;
      if (nextTab === "world") nowView.mobileDetail = false;
      sentView.open = false;
      const previousSettingsSection = settingsSection;
      const previousAttentionView = { ...attentionView };
      if (nextTab === "settings" && (SETTINGS_SECTIONS as readonly string[]).includes(target.dataset.settingsSection ?? "")) {
        settingsSection = target.dataset.settingsSection as SettingsSection;
        settingsSectionOpen = true;
      } else if (nextTab === "settings") settingsSectionOpen = false;
      if (nextTab === "reviews") attention.applyTabFilter(target.dataset.attentionFilter);
      if (await navigate({
        tab: nextTab, scrollTop: 0, selectedMemory: "", timelineMobileDetail: false,
        selectedRelationship: "", relationshipPerson: "", relationshipMobileDetail: false,
        peopleView: { ...peopleView, selectedId: "", editing: false, mobileDetail: false, management: "" },
      }, { push: false, resetHistory: true })) {
        // A top-level tab opens at its top, never at the previous page's scroll depth.
        documentScroller(root)?.scrollTo({ top: 0 });
      } else {
        settingsSection = previousSettingsSection;
        Object.assign(attentionView, previousAttentionView);
      }
      return;
    }
    if (action === "open-initial-calibration") {
      activeTab = "initial";
      peopleView.selectedId = "";
      peopleView.editing = false;
      peopleView.mobileDetail = false;
      peopleView.management = "";
      formDirty = false;
      render(false);
      void refresh({ forceApply: true });
      return;
    }
    if (action === "add-regex-rule") {
      const list = root.querySelector<HTMLElement>("[data-regex-rules]");
      if (!list) return;
      const disclosure = root.querySelector<HTMLDetailsElement>("[data-regex-disclosure]");
      if (disclosure) disclosure.open = true;
      const shell = document.createElement("div");
      shell.innerHTML = regexRuleEditor({ name: "", enabled: true, pattern: "", flags: "gis" });
      const row = shell.firstElementChild as HTMLElement | null;
      if (!row) return;
      list.append(row);
      const empty = list.querySelector<HTMLElement>("[data-regex-empty]");
      if (empty) empty.hidden = true;
      updateRegexRuleSummary();
      row.querySelector<HTMLInputElement>('input[name="customRuleName"]')?.focus();
      formDirty = true;
      return;
    }
    if (action === "remove-regex-rule") {
      const list = target.closest("[data-regex-rules]");
      target.closest("[data-regex-rule]")?.remove();
      const empty = list?.querySelector<HTMLElement>("[data-regex-empty]");
      if (empty) empty.hidden = Boolean(list?.querySelector("[data-regex-rule]"));
      updateRegexRuleSummary();
      formDirty = true;
      return;
    }
    if (action === "embedding-settings") {
      activeTab = "settings";
      settingsSection = "model";
      settingsSectionOpen = true;
      focusSettings = "embedding";
      render(false);
      return;
    }
    if (action === "clear-scoped-setting" || action === "reset-scoped-settings") {
      const form = root.querySelector<HTMLFormElement>("#settings-form");
      form?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-scoped-setting]").forEach(control => {
        if (control.disabled || action === "clear-scoped-setting" && control.name !== target.dataset.name) return;
        control.value = control.tagName === "SELECT" ? "inherit" : "";
      });
      if (action === "reset-scoped-settings") {
        const clearPending = form?.querySelector<HTMLInputElement>('[name="clearPendingMemoryLanguage"]');
        if (clearPending) clearPending.value = "true";
      }
      syncMemoryBudgetControls(root); syncScopedSettingsControls(root); formDirty = true;
      return;
    }
    if (action === "settings-section") {
      const next = target.dataset.section as SettingsSection;
      if (!(SETTINGS_SECTIONS as readonly string[]).includes(next)) return;
      maskSecretInputs(root);
      settingsSection = next;
      const count = root.querySelector<HTMLElement>("[data-scope-count]"); if (count) count.hidden = next !== "memory";
      settingsSectionOpen = true;
      void readVisibleCacheStats();
      void loadGoogleSettingsRecords();
      root.querySelectorAll<HTMLElement>("[data-settings-pane]").forEach((pane) => { pane.hidden = pane.dataset.settingsPane !== next; });
      root.querySelectorAll<HTMLElement>('.settingspage .tab[data-action="settings-section"]').forEach((button) => button.setAttribute("aria-selected", String(button.dataset.section === next)));
      root.querySelectorAll<HTMLElement>(".settings-nav__row").forEach((row) => { if (row.dataset.section === next) row.setAttribute("aria-current", "true"); else row.removeAttribute("aria-current"); });
      root.querySelector(".settingspage")?.classList.add("is-open");
      root.querySelectorAll<HTMLElement>("[data-settings-model-extra]").forEach(element => { element.hidden = next !== "model"; });
      if (next === "server" && target.closest(".notice")) root.querySelector<HTMLInputElement>('[name="serverUrl"]')?.focus({ preventScroll: true });
      documentScroller(root)?.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return;
    }
    if (action === "settings-model-jump") {
      const key = target.dataset.target ?? "";
      const dest = key === "mcp"
        ? root.querySelector<HTMLElement>("[data-mcp-selector]")
        : root.querySelector<HTMLElement>(`[data-model-anchor="${key}"]`);
      dest?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      return;
    }
    if (action === "settings-back") {
      maskSecretInputs(root);
      settingsSectionOpen = false;
      root.querySelector(".settingspage")?.classList.remove("is-open");
      documentScroller(root)?.scrollTo({ top: 0 });
      return;
    }
    if (action === 'retry-attention-detail') {
      const scope = scopedProcessingReview()?.data ?? data;
      for (const item of [...scope.extractionAudits,...scope.reconciliationReviews]) item.detailError = undefined;
      render(false); return;
    }
    if (attention.handleViewAction(action, target)) return;
    if (action === "load-data-inventory") {
      void dataActions.loadInventory(data, () => activeTab === "data");
      return;
    }
    if (dataActions.handleViewAction(action, target, data)) return;
    if (action === "confirm-deleted-chat-cleanup") {
      if (!await dataActions.cleanup(data)) return;
      ++refreshGeneration;
      pendingData = undefined;
      newDataAvailable = false;
      await refresh({ forceApply: true });
      return;
    }
    if (action === "apply-probed-lineage" && state.current && state.lineageProbe?.result?.fingerprint) {
      if (currentLineageOperation(state)?.status === "running") return;
      const parentChatId = target.dataset.parentId || state.lineageProbe.selectedParentId;
      if (!parentChatId) return;
      const chatId = state.current.chatId;
      const fingerprint = state.lineageProbe.result.fingerprint;
      try {
        await runLineageOperation(state, chatId, "select", async () => {
          const current = await readCurrentContext(state);
          if (current.chatId !== chatId) throw new Error("채팅이 변경됐어요. 현재 채팅에서 다시 선택해 주세요.");
          return client.request(`/v1/chats/${encodeURIComponent(chatId)}/lineage/apply`, { method: "POST", body: JSON.stringify({ ...lineageProbePayload(current), parentChatId, fingerprint }) }, 60_000);
        }, parentChatId);
        state.lineageProbe = undefined;
        addLog(state.logs, "info", "Read-only lineage match applied without provider calls", "LINEAGE_MATCH_APPLIED");
        await refresh({ forceApply: true });
      } catch (error) {
        const failedProbe = state.lineageProbe;
        if (failedProbe) state.lineageProbe = { key: failedProbe.key, status: "failed", result: failedProbe.result, selectedParentId: parentChatId, error: lineageFailureMessage(error) };
        showActionSaveState({ kind: "error", message: lineageFailureMessage(error), errorReport: formatServerError(error) });
        render();
      }
      return;
    }
    if (action === "dismiss-action-error") {
      actionError = undefined;
      actionSaveState = undefined;
      dismissedDataError = data.errorReport;
      updateTopbar();
      return;
    }
    if (action === "refresh") { await refresh(); return; }
    if (action === "check-update") {
      try {
        await refreshUpdateStatus(state, client, { remote: true, force: true });
      } catch (error) { showActionSaveState({ kind: "error", message: errorMessage(error), errorReport: formatServerError(error) }); }
      render();
      await showCompletedProductReleaseNotice(state);
      return;
    }
    if (action === "stage-server-update") {
      if ([state.serverConnectionIssue, data.connectionIssue].some(issue => issue?.kind === "incompatible" && issue.requiredUpdate === "plugin")) return;
      target.setAttribute("disabled", "true");
      try {
        const result = await installServerUpdate(state, client);
        if (result.status === "completed") {
          showActionSaveState({ kind: "success", message: `RCM ${result.targetVersion ?? "새 버전"} 서버 업데이트를 완료했어요.` });
          await refresh({ forceApply: true });
          await showCompletedProductReleaseNotice(state);
        }
        else if (result.status === "failed" && !state.updateApplying?.error) showActionSaveState({ kind: "error", message: result.message ?? "서버 업데이트를 완료하지 못했어요." });
      } catch (error) { showActionSaveState({ kind: "error", message: errorMessage(error), errorReport: formatServerError(error) }); }
      render();
      return;
    }
    if (action === "edit-story-overview") {
      const overview = data.storySpine?.overview;
      if (!overview) return;
      storyView.editingOverview = true;
      storyView.overviewDraft = String(overview.summary ?? "");
      formDirty = false;
      render(false);
      window.requestAnimationFrame(() => root.querySelector<HTMLTextAreaElement>('#story-overview-form textarea[name="summary"]')?.focus());
      return;
    }
    if (action === "load-story-overview-backup" && state.current) {
      const backup = state.settings.storyOverviewBackups[state.current.chatId];
      if (!backup) return;
      storyView.editingOverview = true;
      storyView.overviewDraft = backup.summary;
      formDirty = false;
      render(false);
      window.requestAnimationFrame(() => root.querySelector<HTMLTextAreaElement>('#story-overview-form textarea[name="summary"]')?.focus());
      return;
    }
    if (action === "cancel-story-overview") {
      formDirty = editorHasChanges();
      if (formDirty && !await confirmDashboard("저장하지 않은 줄거리 수정을 버릴까요?")) return;
      storyView.editingOverview = false;
      storyView.overviewDraft = undefined;
      formDirty = false;
      if (pendingData) { data = pendingData; pendingData = undefined; newDataAvailable = false; }
      render(false);
      return;
    }
    if (action === "toggle-story-index") {
      storyView.indexOpen = !storyView.indexOpen;
      render(false);
      return;
    }
    if (action === "select-story-season") {
      // A season opens on its latest act, with the episode row back at its start.
      storyView.selectedPart = target.dataset.season ?? "";
      storyView.selectedGroupId = target.dataset.groupId ?? "";
      storyView.expandedMemoryId = "";
      storyView.detailSheet = "";
      if(data.health?.capabilities?.dashboardViews)await refresh({forceApply:true});else render();
      return;
    }
    if (action === "toggle-story-overview") {
      storyView.overviewExpanded = !storyView.overviewExpanded;
      render();
      return;
    }
    if (action === "scroll-story-reel") {
      const dir = Number(target.dataset.dir ?? 1);
      const railEl = target.closest(".actsec")?.querySelector<HTMLElement>(".reel");
      if (railEl) {
        const step = Math.max(280, Math.round(railEl.clientWidth * 0.78));
        railEl.scrollBy({ left: dir * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
      return;
    }
    if (action === "select-story-group") {
      // An episode card or the act index puts that act on screen, in its own season, and brings it into view.
      target.closest<HTMLDetailsElement>("details[data-menu]")?.removeAttribute("open");
      storyView.selectedGroupId = target.dataset.groupId ?? "";
      storyView.selectedPart = target.dataset.season ?? "";
      storyView.expandedMemoryId = "";
      storyView.detailSheet = "";
      if(data.health?.capabilities?.dashboardViews)await refresh({forceApply:true});else render();
      // After render has restored the page position, glide to the act and stop below the sticky act bar.
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
        const shown = root.querySelector<HTMLElement>(".actview");
        const scroller = documentScroller(root);
        if (!shown || !scroller) return;
        // Only bars that stay pinned while scrolling cover the act.
        const barBottom = Math.max(0, ...Array.from(root.querySelectorAll<HTMLElement>(".topbar, .reelnav"))
          .filter((bar) => /sticky|fixed/u.test(getComputedStyle(bar).position))
          .map((bar) => bar.getBoundingClientRect().bottom));
        scroller.scrollTo({ top: scroller.scrollTop + shown.getBoundingClientRect().top - barBottom - 12, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }));
      return;
    }
    if (action === "toggle-story-memory" || action === "open-story-sheet") {
      const id = target.dataset.memoryId ?? "";
      const previousMain = documentScroller(root);
      const mainPosition = { left: previousMain?.scrollLeft ?? 0, top: previousMain?.scrollTop ?? 0 };
      target.blur();
      if(id && data.health?.capabilities?.dashboardViews)await readMemory(id);
      storyView.expandedMemoryId = action === "toggle-story-memory" && storyView.expandedMemoryId !== id ? id : "";
      storyView.detailSheet = action === "open-story-sheet" ? target.dataset.sheet ?? "" : "";
      render();
      const restorePosition = () => documentScroller(root)?.scrollTo(mainPosition);
      restorePosition();
      window.requestAnimationFrame(() => {
        restorePosition();
        window.requestAnimationFrame(restorePosition);
      });
      return;
    }
    if ((action === "toggle-story-pin" || action === "toggle-story-hidden" || action === "rebuild-story-spine") && state.current) {
      const chat = encodeURIComponent(state.current.chatId);
      if (action === "rebuild-story-spine") {
        const estimate=await client.request<{segment:number;arc:number;overview:number;total:number}>(`/v1/chats/${chat}/story-spine/rebuild/estimate`);
        if (!await confirmDashboard(`줄거리를 처음부터 다시 만들까요? 기억과 원문은 바뀌지 않아요.\n보조 모델 약 ${estimate.total}회 (구간 ${estimate.segment} · 줄거리 묶음 ${estimate.arc} · 전체 개요 ${estimate.overview}). 긴 구간은 나뉘어 조금 더 늘 수 있어요.`)) return;
        await syncCurrentSourceLedger(client,state,decodeURIComponent(chat));
        await client.request(`/v1/chats/${chat}/story-spine/rebuild`, { method: "POST" });
        void drainWorker(state, client);
      } else {
        await client.request(`/v1/chats/${chat}/story-spine/${encodeURIComponent(target.dataset.groupId ?? "")}`, {
          method: "PATCH",
          body: JSON.stringify(action === "toggle-story-pin" ? { pinned: target.dataset.value === "true" } : { hidden: target.dataset.value === "true" }),
        });
      }
      await refresh({ forceApply: true });
      return;
    }
    if (action === "close-scene-sheet") {
      target.closest<HTMLDialogElement>("dialog")?.close();
      return;
    }
    if (action === "next-daily-memory") {
      const key = dailyMemoryKey(data.chatId ?? state.current?.chatId ?? "", new Date());
      dailyMemoryView.offset = dailyMemoryView.key === key ? dailyMemoryView.offset + 1 : 1;
      dailyMemoryView.key = key;
      if(data.homeView) await refresh({forceApply:true}); else render();
      root.querySelector<HTMLElement>('[data-action="next-daily-memory"]')?.focus({ preventScroll: true });
      void queueStructuredTranslations();
      return;
    }
    if (action === "open-timeline-memory") {
      storyView.expandedMemoryId = "";
      storyView.detailSheet = "";
      await navigate({ tab: "timeline", selectedMemory: target.dataset.memoryId ?? "", timelineMobileDetail: true }, { push: true });
      resetTimelineDetailScroll(root);
      return;
    }
    if (action === "pair-flow-scrub") {
      const scene = Number(target.dataset.scene);
      if (!Number.isInteger(scene) || scene < Number(target.dataset.first) || scene > Number(target.dataset.last)) return;
      const view = pairFlowViews.get(selectedRelationship) ?? {};
      Object.assign(view, { axis: target.dataset.axis, scene });
      pairFlowViews.set(selectedRelationship, view);
      const readout = target.closest(".duet-panel")?.querySelector<HTMLElement>("[data-flow-readout]");
      if (readout) setHtmlIfChanged(readout, renderFlowReadout(data, [target.dataset.from!, target.dataset.to!], target.dataset.axis as import("./dashboard/relationship-flow.js").FlowAxis, scene,
        (canonical, key) => displayText(canonical, translations.get(key), activeDisplay())));
      return;
    }
    if (action === "pair-emotion-view" || action === "pair-flow-axis") {
      const view = pairFlowViews.get(selectedRelationship) ?? {};
      if (action === "pair-emotion-view") pairEmotionMode = target.dataset.value === "flow" ? "flow" : "now";
      else Object.assign(view, { axis: target.dataset.axis, scene: undefined });
      pairFlowViews.set(selectedRelationship, view);
      const identity = { action, value: target.dataset.value, axis: target.dataset.axis };
      render();
      Array.from(root.querySelectorAll<HTMLElement>("[data-action]")).find(element => element.dataset.action === identity.action
        && element.dataset.value === identity.value && element.dataset.axis === identity.axis)?.focus({ preventScroll: true });
      return;
    }
    if (pairActions.handleViewAction(action, target)) return;
    if (action === "open-sent-now") {
      nowFilter = "all";
      await handleSentNowNavigation(target, { navigation, getData: () => data, view: nowView, render });
      root.querySelector<HTMLElement>('[data-action="select-now-record"][aria-current="true"]')?.scrollIntoView({ block: "nearest" });
      root.querySelector<HTMLElement>(".readercol")?.scrollIntoView({ block: "start" });
      return;
    }
    if (action === "open-now-record") {
      const key = target.dataset.key ?? "";
      if (!await navigate({ tab: "world" }, { push: true })) return;
      Object.assign(nowView, { mode: "now", selected: key, mobileDetail: Boolean(key), listOnly: false });
      render();
      return;
    }
    if (action === "add-access-holder") {
      const list = root.querySelector(".access-holder-list");
      const index = Math.max(-1, ...Array.from(list?.querySelectorAll<HTMLInputElement>('input[name="holder"]') ?? []).map(input => Number(input.id.replace("access-holder-", "")))) + 1;
      list?.insertAdjacentHTML("beforeend", accessHolderRow("", "witnessed", index));
      list?.querySelector<HTMLInputElement>(`#access-holder-${index}`)?.focus();
      formDirty = true;
      return;
    }
    if (action === "remove-access-holder") {
      target.closest(".access-holder-row")?.remove();
      formDirty = true;
      root.querySelector<HTMLButtonElement>('[data-action="add-access-holder"]')?.focus();
      return;
    }
    if (["edit-detail-text","edit-event-reason","hide-detail","hide-event","hide-dialogue","restore-detail","restore-event","restore-dialogue","cancel-memory-line"].includes(action ?? "")) {
      const isDialogue = action?.includes("dialogue") === true;
      const allowed = isDialogue ? data.health?.capabilities?.dialogueHiding : data.health?.capabilities?.memoryLineEditing;
      if (!allowed || !state.current) return;
      if (!isDialogue && editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      const kind = isDialogue ? "dialogue" : action?.includes("event") ? "event" : "detail";
      const id = kind === "dialogue" ? target.dataset.dialogueId : kind === "event" ? target.dataset.eventId : target.dataset.detailId;
      if (action === "cancel-memory-line") { timelineView.textEditing=undefined; formDirty=false; render(); return; }
      if (action?.startsWith("edit-")) {
        timelineView.textEditing={id:id ?? "",kind: kind === "event" ? "event" : "detail"}; timelineView.accessEditing=undefined; formDirty=false; render();
        const input=root.querySelector<HTMLTextAreaElement>('#memory-line-form textarea');
        if (input) { input.style.height=`${input.scrollHeight}px`; input.focus(); }
        return;
      }
      const hidden=action?.startsWith("hide-") === true;
      let rewriteStory: boolean | undefined = undefined;
      if (hidden) {
        if (kind === "dialogue") {
          if (!await confirmDashboard("이 주요 대사를 기억 검색과 전달에서 뺄까요? 나중에 되돌릴 수 있어요.")) return;
          rewriteStory = false;
        } else if (data.health?.capabilities?.memoryLineStoryRewriteOption) {
          const answer = await confirmHideLineWithStoryOption(
            kind === "detail"
              ? "이 세부 기억을 기억 검색과 전달에서 뺄까요? 나중에 되돌릴 수 있어요."
              : "이 관계 사건을 기억 검색과 전달에서 뺄까요? 나중에 되돌릴 수 있어요. 이미 반영된 관계 수치는 그대로예요.",
            kind === "detail" ? "세부 기억 빼기" : "관계 사건 빼기",
          );
          if (!answer.confirmed) return;
          rewriteStory = answer.rewriteStory;
        } else {
          const message = kind === "detail"
            ? "이 세부 기억을 기억 검색과 전달에서 뺄까요? 나중에 되돌릴 수 있어요."
            : "이 관계 사건을 기억 검색과 전달에서 뺄까요? 나중에 되돌릴 수 있어요. 이미 반영된 관계 수치는 그대로예요.";
          if (!await confirmDashboard(message)) return;
        }
      }
      target.setAttribute("disabled", "true");
      try {
        await saveMemoryLine(target.dataset.memoryId ?? "",id ?? "",kind,{hidden, ...(rewriteStory !== undefined ? { rewriteStory } : {})});
        timelineView.textEditing=undefined;
        if (isDialogue) timelineView.accessEditing=undefined;
        formDirty=false;
        render();
      } catch(error) {
        target.removeAttribute("disabled");
        showActionSaveState({kind:"error",errorReport: formatServerError(error), message:errorMessage(error)});
      }
      return;
    }
    if (action === "edit-detail-access") {
      // Selecting a quote for copying must not open its editor on pointer release.
      const selection = root.ownerDocument.getSelection();
      if (target.matches(".lines .subtitle") && event.detail > 0 && selection?.toString()
        && (target.contains(selection.anchorNode) || target.contains(selection.focusNode))) return;
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      formDirty = false;
      timelineView.textEditing=undefined;
      timelineView.accessEditing = timelineView.accessEditing === target.dataset.detailId
        ? undefined : target.dataset.detailId ?? "";
      render();
      root.querySelector<HTMLElement>('#detail-access-form select[name="speaker"], #detail-access-form input[name="holder"]')?.focus();
      return;
    }
    if (action === "cancel-detail-access") {
      timelineView.accessEditing = undefined;
      formDirty = false;
      render();
      return;
    }
    if (action?.startsWith("progress-") && state.current) {
      target.setAttribute("disabled","true");
      try {
        await pairActions.changeProgress(action, target, state.current.chatId);
        formDirty = false;
        state.automaticTurnPacket=undefined;
        await refresh({forceApply:true});
      } catch(error) { showActionSaveState({kind:"error",errorReport: formatServerError(error), message:errorMessage(error)}); }
      finally { target.removeAttribute("disabled"); }
      return;
    }
    if (action === "submit-form") {
      const form = target.dataset.formId
        ? root.querySelector<HTMLFormElement>(`#${target.dataset.formId}`)
        : target.closest<HTMLFormElement>("form");
      if (!form) return;
      try { if (form.id === "settings-form") validateSettingsNumbers(form); }
      catch (error) { showActionSaveState({ kind: "error", message: errorMessage(error) }); return; }
      if (!form.reportValidity()) return;
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      return;
    }
    if (action === "inherit-from-chat") {
      await dataActions.inheritFromChat(target, confirmDashboard, alertDashboard, refresh);
      return;
    }
    if ((typeof __RCM_DISTRIBUTION__ === "undefined" || !__RCM_DISTRIBUTION__) && action === "toggle-retrieval-diagnostics") {
      const chatId = target.dataset.chatId ?? "";
      try {
        const enabled = await setRetrievalDiagnostics(client, data, chatId, target.dataset.enabled !== "true");
        addLog(state.logs, "info", `Retrieval diagnostics ${enabled ? "enabled" : "disabled"} for chat ${chatId}`, "RETRIEVAL_DIAGNOSTICS_CHANGED");
        render();
      } catch (error) { showActionSaveState({ kind: "error", message: errorMessage(error), errorReport: formatServerError(error) }); render(); }
      return;
    }
    if (action === "export-complete-backup" || action === "export-chat-backup") { try { const chatId=action==="export-chat-backup"?(target.dataset.chatId||state.current?.chatId):undefined;if(action==="export-chat-backup"&&!chatId)throw new Error("백업할 채팅을 선택해 주세요.");await dataActions.exportBackup(chatId); } catch (error) { dataView.backupExportError = errorMessage(error); dataView.backupExportErrorReport = formatServerError(error); render(); } return; }
    if (action === "confirm-data-operation" && dataView.confirmation) {
      if (dataView.cleanupRunning) return;
      try {
        const result = await dataActions.confirmOperation(() => data, chooseExtractionReviewOverride,
          picker => { if (picker) setupView.picker = picker; activeTab = "initial"; },
          chatId => {
            ++refreshGeneration; // Ignore reads started before the deletion.
            data = { ...emptyData(), chatId, health: data.health, adminChats: data.adminChats.filter(item => item.id !== chatId) };
            pendingData = undefined;
            newDataAvailable = false;
            organizationActions.reset();
            render();
          });
        if (result) await refresh(result);
      } catch (error) {
        const message = String(error);
        showActionSaveState({ kind: "error", errorReport: formatServerError(error), message: message.includes("(INITIAL_SETUP_REQUIRED)")
          ? "Risu에서 이 채팅을 열고 설정 재료를 골라 주세요. 기존 기억은 삭제되지 않았어요."
          : message });
        render();
      }
      return;
    }
    if (action === "retry-lineage-open" && state.current) {
      if (currentLineageOperation(state)?.status === "running") return;
      state.chatOpen = undefined;
      try { await resolveOpenedChat(state, client); await refresh(); }
      catch { render(); }
      return;
    }
    if (['select-lineage', 'decline-lineage', 'acknowledge-lineage', 'revert-lineage'].includes(action ?? '')
      && (!hasFreshChatStatus(state) || data.chatId !== state.current?.chatId || data.serverUrl !== state.settings.serverUrl)) {
      await refresh(); return;
    }
    if (action === "select-lineage" && state.current) {
      if (currentLineageOperation(state)?.status === "running") return;
      const chatId = state.current.chatId;
      const serverUrl = state.settings.serverUrl;
      const parentChatId = target.dataset.parentId;
      const fingerprint = data.lineage?.ambiguousCandidates?.find(item => item.chatId === parentChatId)?.fingerprint;
      try {
        await runLineageOperation(state, chatId, "select", async () => {
          const current = await readCurrentContext(state);
          if (current.chatId !== chatId || state.settings.serverUrl !== serverUrl) throw new Error("채팅이 변경됐어요. 현재 채팅에서 다시 선택해 주세요.");
          const result = await client.request<ChatLineageStatus & { memoryLanguage?: MemoryLanguage; initialCalibration: InitialCalibrationActivity }>(`/v1/chats/${encodeURIComponent(chatId)}/lineage/select`, {
            method: "POST", body: JSON.stringify({ ...lineageProbePayload(current), parentChatId, fingerprint }),
          }, 60_000);
          return { lineage: result, memoryLanguage: result.memoryLanguage, initialCalibration: result.initialCalibration };
        }, parentChatId);
        await refresh();
      } catch { render(); }
      return;
    }
    if (action === "lineage-choose-again" && state.current) {
      if (currentLineageOperation(state)?.status !== "failed") return;
      state.lineageOperation = undefined;
      state.publishActivity?.();
      render(); return;
    }
    if (action === "decline-lineage" && state.current) {
      if (currentLineageOperation(state)?.status === "running") return;
      await client.request(`/v1/chats/${encodeURIComponent(state.current.chatId)}/lineage/decline`, { method: "POST", body: JSON.stringify({ fingerprint: target.dataset.fingerprint }) }, 15_000);
      await refresh(); return;
    }
    if (action === "acknowledge-lineage" && state.current) {
      const chatId = state.current.chatId;
      const serverUrl = state.settings.serverUrl;
      const result = await client.request<{ lineage: ChatLineageStatus }>(`/v1/chats/${encodeURIComponent(chatId)}/lineage/acknowledge`, { method: "POST" }, 30_000);
      if (state.settings.serverUrl !== serverUrl || state.current?.chatId !== chatId) return;
      syncLineageActivity(state, chatId, result.lineage);
      await refresh(); return;
    }
    if (action === "revert-lineage" && state.current) {
      const chatId = state.current.chatId;
      const serverUrl = state.settings.serverUrl;
      if (!await confirmDashboard("상속 연결을 끊고, 이어받은 뒤 바뀌지 않은 기록만 지울까요? 이 채팅에서 만든 기록과 그 기록이 참조하는 자료는 남겨요. 구버전 상속처럼 구분할 수 없는 기록도 남겨요.")) return;
      if (state.current?.chatId !== chatId || state.settings.serverUrl !== serverUrl) return;
      const result = await client.request<{ lineage: ChatLineageStatus }>(`/v1/chats/${encodeURIComponent(chatId)}/lineage/revert`, { method: "POST" }, 30_000);
      if (state.settings.serverUrl !== serverUrl || state.current?.chatId !== chatId) return;
      delete state.settings.lineageSettingsFrom[chatId];
      await saveSettings(state.settings);
      syncLineageActivity(state, chatId, result.lineage);
      await refresh(); return;
    }
    if (['canonical-memory-select','retry-memory-select'].includes(action ?? '') && data.timelinePage && data.chatId) {
      const all=await client.request<any>(`/v1/chats/${encodeURIComponent(data.chatId)}/memories?view=rows`);
      data.memories=all.items;data.timelinePage=undefined;
    }
    if (action === 'canonical-memory-check') return;
    if (action === 'canonical-memory-select') {
      timelineView.canonicalSelection = timelineView.canonicalSelection ? undefined : new Set();
      timelineView.retryDeletion = undefined;
      timelineView.mobileDetail = false;
      render(); return;
    }
    if (action === "retry-memory-check") return;
    if (action === "retry-memory-select") {
      if (timelineView.retryDeletion?.busy) return;
      const day=target.dataset.day ?? "";
      timelineView.canonicalSelection = undefined;
      beginRetryMemorySelection(timelineView,day,timelineRetryGroups(data.memories,timelineView).get(day) ?? []);
      timelineView.mobileDetail=false;
      render();
      root.querySelector<HTMLInputElement>('[data-action="retry-memory-check"]')?.focus({preventScroll:true});
      return;
    }
    if (action === "retry-memory-cancel") {
      if (!timelineView.retryDeletion?.busy) { timelineView.retryDeletion=undefined; render(); }
      return;
    }
    if (action === "select-memory") {
      if (timelineView.canonicalSelection && window.matchMedia("(max-width: 899px)").matches) {
        if (timelineView.mergingScenes || target.dataset.active === "false") return;
        const id = target.dataset.id ?? "";
        if (!id) return;
        if (timelineView.canonicalSelection.has(id)) timelineView.canonicalSelection.delete(id);
        else timelineView.canonicalSelection.add(id);
        render();
        return;
      }
      formDirty = editorHasChanges();
      if (formDirty && !await confirmDashboard("저장하지 않은 정본 변경을 버리고 다른 기억을 열까요?")) return;
      formDirty = false;
      navigation.supersede();
      selectedMemory = target.dataset.id ?? "";
      await readMemory(selectedMemory);
      const memory = data.memories.find((item) => item.id === selectedMemory);
      timelineActions.select("select-memory");
      render(false);
      resetTimelineDetailScroll(root);
      if (memory) void queueMemoryTranslation(memory, "reader");
      return;
    }
    if (action === "new-manual-memory") {
      const choice = await chooseMemoryCreation();
      if (!choice) return;
      if (choice === 'source') {
        if (!state.current) return;
        await organizationActions.openAdditionFromMemory(() => ({ selectedMemory,
          memoryOpen: !timelineView.creating && (!window.matchMedia('(max-width: 899px)').matches || timelineView.mobileDetail) }));
        return;
      }
      formDirty = false;
      timelineActions.beginManual();
      render(false);
      return;
    }
    if (action === "cancel-manual-memory") {
      formDirty = editorHasChanges();
      if (formDirty && !await confirmDashboard("저장하지 않은 기억을 버리고 목록으로 돌아갈까요?")) return;
      formDirty = false;
      timelineActions.closeDetail();
      render(false);
      return;
    }
    if (action === "timeline-filter" || action === "timeline-order" || action === "edit-memory") {
      selectedMemory = timelineActions.handleViewAction(action, target, data.memories, selectedMemory);
      if(data.timelinePage && action !== "edit-memory") await refresh({forceApply:true}); else render(false);
      return;
    }
    if (action === "timeline-back") {
      formDirty = editorHasChanges();
      if (formDirty && !await confirmDashboard("저장하지 않은 정본 변경을 버리고 목록으로 돌아갈까요?")) return;
      formDirty = false;
      timelineView.editing = false;
      timelineView.creating = false;
      if (navigationStack.size) {
        await navigation.back(() => undefined);
        return;
      }
      timelineView.mobileDetail = false;
      render(false);
      return;
    }
    if (action === "timeline-adjacent" && target.dataset.id) {
      formDirty = editorHasChanges();
      if (formDirty && !await confirmDashboard("저장하지 않은 정본 변경을 버리고 다른 기억을 열까요?")) return;
      formDirty = false;
      selectedMemory = target.dataset.id;
      await readMemory(selectedMemory);
      timelineActions.select("timeline-adjacent");
      render(false);
      resetTimelineDetailScroll(root);
      const memory = data.memories.find((item) => item.id === selectedMemory);
      if (memory) void queueMemoryTranslation(memory, "reader");
      return;
    }
    if (action === "cancel-memory-edit") {
      formDirty = editorHasChanges();
      if (formDirty && !await confirmDashboard("저장하지 않은 정본 변경을 버리고 수정 화면을 닫을까요?")) return;
      formDirty = false;
      timelineView.editing = false;
      if (pendingData) { data = pendingData; pendingData = undefined; newDataAvailable = false; }
      render();
      return;
    }
    if (action === "retry-translation") {
      const memory = data.memories.find((item) => item.id === target.dataset.id);
      if (memory) void queueMemoryTranslation(memory, "reader", true);
      return;
    }
    if (action === "retranslate-google") {
      if (googleSettingsBusy || !googleSettingsScope || googleSettingsScope !== googleSettingsContext()) return;
      const records = googleSettingsRecords;
      ++googleSettingsLoad; // A pre-click lookup must not restore the old count after replacement.
      googleSettingsLoadingScope = "";
      googleSettingsBusy = true;
      patchGoogleSettingsRow();
      try {
        if (await applyGoogleRetranslation(state, records)) {
          translations.clear(); memoryTranslationErrors.clear(); translationRequested.clear();
          showActionSaveState({ kind: "success", message: "Google 번역을 보조 모델로 다시 번역했어요." });
        }
      } catch (error) {
        showActionSaveState({ kind: "error", message: errorMessage(error), errorReport: formatServerError(error) });
      } finally {
        googleSettingsBusy = false;
        googleSettingsRecords = []; googleSettingsScope = "";
        render();
      }
      return;
    }
    if (action === "clear-translation-cache" || action === "clear-chat-translation-cache") {
      if (action === "clear-chat-translation-cache") { if (!state.current) return; await invalidateTranslationCache(state, { chatId: state.current.chatId, serverInstanceId: data.health?.instanceId }); }
      else await clearTranslationCache(state);
      translations.clear();
      memoryTranslationErrors.clear();
      translationRequested.clear();
      ++cacheStatsRead;
      cacheStats = await translationCacheStats(state);
      googleSettingsRecords = []; googleSettingsScope = "";
      render();
      return;
    }
    if (action === "quiz-reset-stats" || action === "quiz-regenerate") {
      const chatId = state.current?.chatId;
      if (!chatId || quizActionBusy || !data.health?.capabilities?.quizManagement) return;
      quizActionBusy = true;
      const controls = root.querySelectorAll<HTMLButtonElement>("[data-quiz-controls] button");
      controls.forEach(button => { button.disabled = true; });
      try {
        const status = await client.quizStatus(chatId);
        if (state.current?.chatId !== chatId) return;
        data.quizStatus = status;
        if (status.generating) {
          showActionSaveState({ kind: "info", message: "퀴즈 만드는 중이에요. 끝난 뒤 다시 시도해 주세요." });
          return;
        }
        const regenerate = action === "quiz-regenerate";
        const message = regenerate
          ? (status.unanswered ? `안 푼 퀴즈 ${status.unanswered}개를 정리하고 새로 만들어요. 보조 모델을 한 번 호출해요.` : "새 퀴즈를 만들어요. 보조 모델을 한 번 호출해요.")
          : "연속 정답·정답률이 0이 돼요. 문제는 그대로예요.";
        if (!await confirmDashboard(message, false, { title: "이 채팅 퀴즈", confirm: regenerate ? "새로 만들기" : "점수 초기화" }) || state.current?.chatId !== chatId) return;
        if (regenerate) {
          const result = await client.quizRegenerate(chatId);
          const reasons = { model_not_configured: "보조 모델을 설정하면 퀴즈를 만들 수 있어요.", no_material: "새로 낼 재료가 아직 없어요", generating: "퀴즈 만드는 중이에요. 끝난 뒤 다시 시도해 주세요.", disabled: "퀴즈 사용을 켜고 저장한 뒤 다시 시도해 주세요." };
          showActionSaveState({ kind: "info",
            message: result.enqueued ? "새 퀴즈 만들기를 시작했어요." : reasons[result.reason ?? "no_material"] });
        } else {
          await client.quizResetStats(chatId);
          showActionSaveState({ kind: "success", message: "이 채팅의 퀴즈 점수를 초기화했어요." });
        }
        await state.refreshQuizWidget?.();
        await refresh();
      } catch (error) {
        showActionSaveState({ kind: "error", errorReport: formatServerError(error), message: `퀴즈 작업을 완료하지 못했어요. ${String(error)}` });
      } finally {
        quizActionBusy = false;
        updateTopbar();
      }
      return;
    }
    if (peopleActions.handleViewAction(action, target)) {
      if(action==='select-person' && data.health?.capabilities?.dashboardViews)await refresh({forceApply:true});
      return;
    }
    if (action === "relationship-filter") {
      if (!await prepareRelationshipSheetSwitch()) return;
      const value = target.dataset.value ?? "all";
      if (["all", "primary", "supporting"].includes(value)) relationshipTier = value;
      relationshipMobileDetail = false;
      render(false);
      return;
    }
    if (action === "reset-person-color") {
      const form = target.closest<HTMLFormElement>("form");
      if (form) await savePersonColor(form, null);
      return;
    }
    if (action === "close-person" || action === "close-person-editor") {
      await peopleActions.closePerson(action, async () => {
        formDirty = editorHasChanges();
        if (formDirty && !await confirmDashboard("저장하지 않은 인물 변경을 버릴까요?")) return false;
        formDirty = false;
        return true;
      }, async () => {
        if (!navigationStack.size) return false;
        await navigation.back(() => undefined);
        return true;
      });
      return;
    }
    if (action === "open-person-relations") {
      await navigate({
        tab: "relationships",
        relationshipPerson: target.dataset.name ?? "",
        selectedRelationship: "",
        relationshipMobileDetail: false,
      }, { push: true });
      return;
    }
    if (action === "open-relationship-person") {
      await navigate({
        tab: "initial",
        peopleView: personNavigationView(target.dataset.personName ?? ""),
      }, { push: true });
      return;
    }
    if (action === "open-now-owner") {
      await navigate({ tab: "initial", peopleView: personNavigationView(target.dataset.owner ?? "") }, { push: true });
      return;
    }
    if (action === "open-now-attention") {
      await navigate({ tab: "reviews" }, { push: true });
      return;
    }
    if (action === "now-select") {
      if (nowView.selectionBusy) return;
      nowView.selection = nowView.selection ? undefined : new Set();
      if (nowView.selection) { nowSort = "stale"; nowView.mobileDetail = false; }
      render(); return;
    }
    if (action === "now-filter") {
      const next = target.dataset.value as NowFilter;
      if (["all", "seed", "promise", "belief", "condition", "goal", "secret"].includes(next)) nowFilter = next;
      nowView.selection?.clear();
      render();
      return;
    }
    if (action === "relationship-section") {
      if (!await prepareRelationshipSheetSwitch()) return;
      navigation.supersede();
      relationshipSection = target.dataset.section === "acquaintances" ? "acquaintances" : "state";
      selectedRelationship = "";
      relationshipMobileDetail = false;
      render(); return;
    }
    if (action === "edit-relationship") { intimacyEditor = undefined; relationshipEditingDirection = target.dataset.directionKey ?? ""; relationshipEditing = true; render(); return; }
    if (action === "close-relationship-editor") {
      formDirty = editorHasChanges();
      if (formDirty && !await confirmDashboard("저장하지 않은 관계 변경을 버릴까요?")) return;
      relationshipEditing = false; relationshipEditingDirection = ""; intimacyEditor = undefined; formDirty = false; render(); return;
    }
    if (action === "reset-relationship-auto") {
      const [from, to] = (target.dataset.key ?? "").split("|");
      if (!from || !to || !state.current) return;
      if (!await confirmDashboard("수동으로 고정한 관계 요약과 값을 해제하고, 저장된 초기 상태와 관계 변화를 기준으로 다시 계산할까요?\n\n완료 전까지 현재 값이 표시될 수 있어요.")) return;
      await syncCurrentSourceLedger(client,state,state.current.chatId);
      const chat = encodeURIComponent(state.current.chatId);
      const result = await client.request<{ ok: boolean }>(`/v1/chats/${chat}/relationships`, { method: "PATCH", body: JSON.stringify({ from, to, clear: true }) });
      if (!result.ok) throw new Error("자동 계산으로 되돌리지 못했어요.");
      await invalidateTranslations({ itemIdPrefix: `relationship:${from}|${to}:` });
      relationshipEditing = false;
      relationshipEditingDirection = "";
      formDirty = false;
      await refresh({ forceApply: true });
      showActionSaveState({ kind: "success", message: "수동 수정을 해제하고 관계를 다시 계산하고 있어요." });
      return;
    }
    if (action === "open-home-widgets") {
      const dialog = document.createElement("dialog");
      dialog.className = "dialog film";
      dialog.setAttribute("aria-labelledby", "rcm-widgets-title");
      const current = state.settings.homeWidgets ?? {};
      const body = `<p class="dialog__text">홈 화면에 보여줄 위젯을 골라 주세요. 달력 위젯을 꺼도 ‘현재 → 달력’ 탭에서 언제든 쓸 수 있어요.</p><div class="wg-picker">${HOME_WIDGET_DEFS.map((item) => `<label class="check"><input type="checkbox" name="widget" value="${item.key}"${current[item.key] !== false ? " checked" : ""}><span>${escapeHtml(item.label)}<small>${escapeHtml(item.hint)}</small></span></label>`).join("")}</div>`;
      dialog.innerHTML = dialogHtml({ id: "rcm-widgets-title", title: "홈 위젯 설정", body, confirm: "적용", cancel: "취소" });
      document.body.append(dialog);
      try {
        const saved = await new Promise<boolean>((resolve) => {
          dialog.addEventListener("click", (ev) => {
            const button = (ev.target as Element | null)?.closest<HTMLButtonElement>("button[value]");
            if (button) dialog.close(button.value);
          });
          dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm"), { once: true });
          dialog.showModal();
        });
        if (saved) {
          const nextWidgets: Partial<Record<HomeWidgetKey, boolean>> = {};
          dialog.querySelectorAll<HTMLInputElement>('input[name="widget"]').forEach((box) => {
            nextWidgets[box.value as HomeWidgetKey] = box.checked;
          });
          state.settings = { ...state.settings, homeWidgets: nextWidgets };
          await saveSettings(state.settings);
          render();
          showActionSaveState({ kind: "success", message: "홈 위젯 설정을 저장했어요." });
        }
      } finally {
        dialog.remove();
      }
      return;
    }
    if (action === "open-calendar" || action === "open-calendar-new") {
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      const targetDate = target.dataset.date;
      const anchor = resolveCalendarAnchor(data, nowView.calendar);
      const pickedDate = targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate) ? targetDate : anchor.selectedDate;
      const [y, m] = pickedDate.split("-").map(Number);
      const targetChatId = data.chatId ?? state.current?.chatId;
      nowView.mode = "calendar";
      nowView.selection?.clear();
      nowView.selected = "";
      nowView.mobileDetail = false;
      nowView.calendar = {
        year: y || anchor.year,
        month: m || anchor.month,
        selectedDate: pickedDate,
        ...(action === "open-calendar-new" && data.health?.capabilities?.calendarEvents
          ? { editing: { chatId: targetChatId, serverUrl: state.settings.serverUrl, title: "", date: pickedDate, allDay: true, time: "14:00", recurrence: "once", participants: [], privateToParticipants: false, note: "" } }
          : {}),
      };
      formDirty = false;
      activeTab = "world";
      render();
      window.scrollTo({ top: 0 });
      void refresh();
      hydrateVisibleTranslations();
      return;
    }
    if (action === "now-mode") {
      const raw = target.dataset.value;
      const next = raw === "past" ? "past" : raw === "calendar" ? "calendar" : "now";
      if (nowView.mode !== next) {
        if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
        formDirty = false;
        nowView.mode = next;
        nowView.selection?.clear();
        nowView.selected = "";
        nowView.mobileDetail = false;
        if (next === "calendar" && !nowView.calendar) {
          nowView.calendar = storyDateCalendarView(data);
        }
      }
      if(data.health?.capabilities?.dashboardViews)await refresh({forceApply:true});else render();
      hydrateVisibleTranslations();
      return;
    }
    if (action === "calendar-month") {
      const delta = Number(target.dataset.delta ?? 0);
      if (!delta) return;
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      const anchor = resolveCalendarAnchor(data, nowView.calendar);
      let nextMonth = anchor.month + delta;
      let nextYear = anchor.year;
      while (nextMonth < 1) { nextMonth += 12; nextYear -= 1; }
      while (nextMonth > 12) { nextMonth -= 12; nextYear += 1; }
      const nextSelected = `${String(nextYear).padStart(4, "0")}-${String(nextMonth).padStart(2, "0")}-01`;
      nowView.calendar = { ...(nowView.calendar ?? {}), year: nextYear, month: nextMonth, selectedDate: nextSelected, editing: undefined };
      formDirty = false;
      if(data.health?.capabilities?.dashboardViews)await refresh({forceApply:true});else render();
      hydrateVisibleTranslations();
      return;
    }
    if (action === "calendar-today") {
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      nowView.calendar = storyDateCalendarView(data);
      formDirty = false;
      if(data.health?.capabilities?.dashboardViews)await refresh({forceApply:true});else render();
      hydrateVisibleTranslations();
      return;
    }
    if (action === "calendar-select-day") {
      const date = target.dataset.date ?? "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      const [y, m] = date.split("-").map(Number);
      nowView.calendar = { ...(nowView.calendar ?? {}), year: y, month: m, selectedDate: date, editing: undefined };
      formDirty = false;
      if(data.health?.capabilities?.dashboardViews)await refresh({forceApply:true});else render();
      hydrateVisibleTranslations();
      return;
    }
    if (action === "new-calendar-event") {
      if (!data.health?.capabilities?.calendarEvents) return;
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      const anchor = resolveCalendarAnchor(data, nowView.calendar);
      const date = target.dataset.date && /^\d{4}-\d{2}-\d{2}$/.test(target.dataset.date) ? target.dataset.date : anchor.selectedDate;
      nowView.calendar = {
        ...anchor,
        editing: { chatId: data.chatId ?? state.current?.chatId, serverUrl: state.settings.serverUrl, title: "", date, allDay: true, time: "14:00", recurrence: "once", participants: [], privateToParticipants: false, note: "" },
      };
      formDirty = false;
      render();
      root.querySelector<HTMLInputElement>('#calendar-event-form input[name="title"]')?.focus();
      return;
    }
    if (action === "edit-calendar-event") {
      const id = target.dataset.id ?? "";
      const existing = (data.calendarEvents ?? []).find((item) => item.id === id);
      if (!existing) return;
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      const anchor = resolveCalendarAnchor(data, nowView.calendar);
      nowView.calendar = {
        ...anchor,
        editing: {
          id: existing.id,
          chatId: data.chatId ?? state.current?.chatId,
          serverUrl: state.settings.serverUrl,
          title: existing.title,
          date: existing.date,
          allDay: existing.allDay,
          time: existing.time ?? "14:00",
          recurrence: existing.recurrence,
          participants: [...existing.participants],
          privateToParticipants: existing.privateToParticipants,
          note: existing.note ?? "",
        },
      };
      formDirty = false;
      render();
      root.querySelector<HTMLInputElement>('#calendar-event-form input[name="title"]')?.focus();
      return;
    }
    if (action === "cancel-calendar-event") {
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      if (nowView.calendar) nowView.calendar.editing = undefined;
      formDirty = false;
      render(); return;
    }
    if (action === "open-calendar-source") {
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      const nowKind = target.dataset.nowKind;
      const nowId = target.dataset.nowId ?? "";
      const chains = buildRecordChains(data);
      let matchedKey = "";
      for (const chain of chains.values()) {
        if (chain.kind !== nowKind) continue;
        const cur = chain.current ?? chain.versions[0]?.item;
        const cid = String(cur?.id ?? cur?.promise_id ?? "");
        if (cid === nowId) { matchedKey = chain.key; break; }
      }
      nowView.mode = "now";
      nowFilter = "all";
      nowView.listOnly = false;
      nowView.selected = matchedKey;
      nowView.mobileDetail = Boolean(matchedKey);
      formDirty = false;
      render();
      documentScroller(root)?.scrollTo({ top: 0 });
      return;
    }
    if (action === "add-record-to-calendar") {
      if (!data.health?.capabilities?.calendarEvents) return;
      if (editorHasChanges() && !await confirmDashboard("저장하지 않은 변경을 버릴까요?")) return;
      const kind = target.dataset.kind;
      const id = target.dataset.id ?? "";
      const anchor = resolveCalendarAnchor(data, nowView.calendar);
      let title = "";
      let date = anchor.selectedDate;
      let time = "";
      let participants: string[] = [];
      if (kind === "promise") {
        const row = data.promises.find((item: any) => String(item.id) === id);
        if (row) {
          title = String(row.content ?? "").slice(0, 120);
          participants = [row.promisor, row.promisee].filter(Boolean);
          const extracted = extractDatedScheduleFromText(promiseScheduledFor(row), { referenceDate: anchor.asOfIso, allowYearless: true });
          if (extracted) { date = extracted.date; time = extracted.time ?? ""; }
        }
      } else if (kind === "assertion") {
        const row = data.assertions.find((item: any) => String(item.id) === id);
        if (row) {
          title = String(row.value ?? "").slice(0, 120);
          if (row.subject) participants = [String(row.subject)];
          const extracted = extractDatedScheduleFromText(row.value);
          if (extracted) { date = extracted.date; time = extracted.time ?? ""; }
        }
      }
      const [y, m] = date.split("-").map(Number);
      nowView.mode = "calendar";
      nowView.selected = "";
      nowView.mobileDetail = false;
      nowView.calendar = {
        year: y || anchor.year,
        month: m || anchor.month,
        selectedDate: date,
        editing: { chatId: data.chatId ?? state.current?.chatId, serverUrl: state.settings.serverUrl, title, date, allDay: !time, time: time || "14:00", recurrence: "once", participants, privateToParticipants: false, note: "" },
      };
      formDirty = false;
      render(); return;
    }
    if (action === "delete-calendar-event") {
      if (!state.current || !data.health?.capabilities?.calendarEvents || nowView.calendar?.busy) return;
      const id = target.dataset.id ?? "";
      const targetChatId = data.chatId ?? state.current.chatId;
      const targetServerUrl = state.settings.serverUrl;
      if (!id || !targetChatId || !await confirmDashboard("이 일정을 달력에서 삭제할까요?", false, { title: "일정 삭제", confirm: "삭제", cancel: "취소", danger: true })) return;
      if (state.current?.chatId !== targetChatId || state.settings.serverUrl !== targetServerUrl) {
        showActionSaveState({ kind: "error", message: "다른 채팅으로 바뀌어서 삭제를 취소했어요." });
        return;
      }
      if (nowView.calendar) nowView.calendar.busy = true;
      render();
      try {
        await client.request<{ ok: boolean }>(`/v1/chats/${encodeURIComponent(targetChatId)}/calendar-events/${encodeURIComponent(id)}`, { method: "DELETE" });
        invalidateAutomaticTurnPacket(state, targetChatId);
        if (data.chatId === targetChatId && state.current?.chatId === targetChatId && state.settings.serverUrl === targetServerUrl) {
          data.calendarEvents = (data.calendarEvents ?? []).filter((item) => item.id !== id);
          showActionSaveState({ kind: "success", message: "일정을 삭제했어요." });
        }
      } catch (error) {
        showActionSaveState({ kind: "error", errorReport: formatServerError(error), message: errorMessage(error) });
      } finally {
        if (nowView.calendar) nowView.calendar.busy = false;
        render();
      }
      return;
    }
    if (action === "select-now-record") {
      // On a wide screen, choosing the open record again closes the reader and leaves the list alone.
      if (window.matchMedia("(min-width: 900px)").matches && target.getAttribute("aria-current") === "true") {
        nowView.listOnly = true;
        nowView.selected = "";
        render(); return;
      }
      nowView.listOnly = false;
      navigation.supersede();
      nowView.selected = target.dataset.key ?? "";
      nowView.mobileDetail = Boolean(nowView.selected);
      render();
      hydrateVisibleTranslations();
      if (nowView.mobileDetail) window.scrollTo({ top: 0 });
      return;
    }
    if (action === "open-sent") {
      navigation.supersede();
      sentView.open = true;
      sentView.more.clear();
      render();
      window.scrollTo({ top: 0 });
      void queueStructuredTranslations();
      return;
    }
    if (action === "translate-sent-packet") {
      const packet = sentView.packetTranslation;
      if (!packet || packet.pending) return;
      if (packet.translated !== undefined) { packet.showing = !packet.showing; render(); return; }
      packet.pending = true; packet.error = undefined; render();
      try {
        const translated = await translatePacket(state, packet.source, activeCanonicalLanguage(), () => dashboardOpen && sentView.packetTranslation === packet);
        if (dashboardOpen && sentView.packetTranslation === packet) { packet.translated = translated; packet.showing = true; }
      } catch (error) {
        const code = (error as { code?: string })?.code ?? "MODEL_CONNECTION_FAILED";
        packet.error = settingsFailureMessage({ code }, "translation");
      } finally { packet.pending = false; if (dashboardOpen) render(); }
      return;
    }
    if (action === "close-sent") {
      sentView.open = false;
      render(); return;
    }
    if (action === "sent-more") {
      sentView.more.add(target.dataset.key ?? "");
      render(); return;
    }
    if (action === "now-back") {
      nowView.mobileDetail = false;
      render(); return;
    }
    if (action === "new-world") {
      const kind = target.dataset.kind as WorldEditor["kind"];
      if (!["assertion", "belief", "promise"].includes(kind)) return;
      worldEditor = { kind, mode: "create", social: target.dataset.social === "true", stateKind: target.dataset.stateKind, subject: target.dataset.personName,
        target: target.dataset.relationTarget, relationKind: target.dataset.relationKind, lockSubject: target.dataset.lockSubject === "true" };
      worldEditorOnNow = activeTab === "world";
      formDirty = false;
      render();
      root.querySelector<HTMLElement>(".world-editor")?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (action === "edit-world" || action === "end-world" || action === "delete-world") {
      const kind = target.dataset.kind as WorldEditor["kind"];
      if (!["assertion", "belief", "promise"].includes(kind) || !target.dataset.id) return;
      worldEditor = { kind, id: target.dataset.id, promiseStatus: kind === "promise" ? target.dataset.status : undefined, mode: action === "edit-world" ? "edit" : action === "end-world" ? "end" : "delete", social: target.dataset.social === "true" };
      worldEditorOnNow = activeTab === "world";
      formDirty = false;
      render();
      root.querySelector<HTMLElement>(".world-editor")?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (action === "swap-relation") {
      const form = target.closest<HTMLFormElement>("form");
      const subject = form?.elements.namedItem("subject") as HTMLInputElement | null;
      const other = form?.elements.namedItem("relationTarget") as HTMLInputElement | null;
      if (!form || !subject || !other) return;
      [subject.value, other.value] = [other.value, subject.value];
      syncRelationForm(form);
      syncEditorDirtyState();
      return;
    }
    if (action === "cancel-world-edit") {
      formDirty = false;
      worldEditor = undefined;
      if (pendingData) { data = pendingData; pendingData = undefined; newDataAvailable = false; }
      render();
      return;
    }
    if (action === "new-intimacy") { formDirty = false; relationshipEditing = false; relationshipEditingDirection = ""; intimacyEditor = { participantA: target.dataset.a, participantB: target.dataset.b }; render(); return; }
    if (action === "edit-intimacy") { formDirty = false; relationshipEditing = false; relationshipEditingDirection = ""; intimacyEditor = { id: target.dataset.id }; render(); return; }
    if (action === "cancel-intimacy") {
      formDirty = false;
      intimacyEditor = undefined;
      if (pendingData) { data = pendingData; pendingData = undefined; newDataAvailable = false; }
      render();
      return;
    }
    if (action === "save-voyage-key") {
      const form = root.querySelector<HTMLFormElement>("#voyage-form");
      if (form && await saveVoyageKey(form)) await refresh();
      return;
    }
    if (action === "remove-voyage-key") {
      if (!await confirmDashboard("현재 RCM 서버에 저장된 Voyage API key를 제거할까요? 검색은 FTS로 계속돼요.", false, { confirm: "키 제거", danger: true })) return;
      try {
        await client.request("/v1/admin/voyage-key", { method: "DELETE" });
        addLog(state.logs, "info", "Voyage API key removed from the server", "EMBEDDING_KEY_REMOVED");
        await refresh();
      } catch (error) { showActionSaveState({ kind: "error", message: errorMessage(error), errorReport: formatServerError(error) }); render(); }
      return;
    }
    if(action === "remove-translation-key") {
      try {
        const response=await client.request<{config:TranslationConnectionPublicConfig}>("/v1/admin/translation-key",{method:"DELETE"});
        if(data.health)data.health.translationConnection=response.config;
        render();
      }catch(error){showActionSaveState({kind:"error",errorReport: formatServerError(error), message:`번역 인증정보 제거 실패 · ${errorMessage(error)}`});}
      return;
    }
    if(action === "remove-mcp-key") {
      try {
        const response=await client.request<{config:McpSelectorPublicConfig}>("/v1/admin/mcp-selector-key",{method:"DELETE"});
        if(data.health)data.health.mcpSelector=response.config;
        render();
      }catch(error){showActionSaveState({kind:"error",errorReport: formatServerError(error), message:`MCP 인증정보 제거 실패 · ${errorMessage(error)}`});}
      return;
    }
    if (action === "remove-server-llm-key") {
      if (!await confirmDashboard("현재 선택한 프로바이더의 인증정보를 제거할까요? 서버 처리는 즉시 일시정지돼요.", false, { confirm: "인증정보 제거", danger: true })) return;
      try {
        const result = await client.request<{ worker: ServerWorkerStatus }>("/v1/admin/server-llm-key", { method: "DELETE" });
        state.serverWorker = result.worker;
        state.settings.workerPaused = true;
        await saveSettings(state.settings);
        addLog(state.logs, "info", "Server LLM API key removed; worker paused", "MODEL_KEY_REMOVED");
        await refresh();
      } catch (error) { showActionSaveState({ kind: "error", message: errorMessage(error), errorReport: formatServerError(error) }); render(); }
      return;
    }
    if (!state.current) return;
    const actionChatId = state.current.chatId, actionTab = activeTab;
    const chat = encodeURIComponent(actionChatId);
    state.requestActivityRefresh?.();
    try {
      if (action === 'merge-scenes') {
        if (timelineView.mergingScenes) return;
        const validation = validateContiguousSceneMerge(mergeableSceneCandidates(data.memories), timelineView.canonicalSelection ?? []);
        if (!validation.ok) {
          const message = validation.reason === "not_contiguous"
            ? "타임라인에서 연속된 장면만 합칠 수 있어요."
            : validation.reason === "mixed_dated_undated"
              ? "날짜가 있는 장면과 없는 장면은 따로 합칠 수 있어요."
            : validation.reason === "need_two"
              ? "합칠 장면을 2개 이상 선택해 주세요."
              : "일반 활성 장면만 합칠 수 있어요.";
          showActionSaveState({ kind: "error", message }, action);
          return;
        }
        const numbers = dashboardSceneNumbers(data.memories);
        const byId = new Map(data.memories.map((memory) => [String(memory.id), memory]));
        const scenes = validation.orderedIds.map((id) => {
          const memory = byId.get(id);
          const translatedTitle = translations.get(`${id}:title`);
          const title = (koreanTranslationEnabled(state.settings.autoTranslate, state.settings.translationDisplay, activeCanonicalLanguage()) && translatedTitle)
            ? translatedTitle : String(memory?.title ?? id);
          return { slug: memory ? memorySlug(memory, numbers) : id, title };
        });
        const serverUrl = state.settings.serverUrl;
        if (!await confirmDashboard("", false, {
          title: "장면 합치기",
          confirm: `${scenes.length}개 장면 합치기`,
          cancel: "취소",
          bodyHtml: sceneMergeConfirmation(scenes),
        })) return;
        if (state.current?.chatId !== actionChatId || state.settings.serverUrl !== serverUrl) return;
        timelineView.mergingScenes = true;
        render();
        try {
          const merged = await client.request<{ ok: boolean; memoryId: string; mergedIds: string[]; detailCount: number; dialogueCount: number }>(
            `/v1/chats/${chat}/memories/merge`,
            { method: "POST", body: JSON.stringify({ memoryIds: validation.orderedIds }) },
            130_000,
          );
          if (state.current?.chatId !== actionChatId || state.settings.serverUrl !== serverUrl) return;
          timelineView.canonicalSelection = undefined;
          selectedMemory = merged.memoryId;
          translations.clear(); memoryTranslationErrors.clear(); translationRequested.clear();
          invalidateAutomaticTurnPacket(state, actionChatId);
          await refresh({ forceApply: true });
          showActionSaveState({ kind: "success", message: `${merged.mergedIds.length}개 장면을 하나로 합쳤어요.` });
        } catch (error: any) {
          const shouldSync = error?.name === "AbortError" || error?.status === 409;
          if (shouldSync && state.current?.chatId === actionChatId && state.settings.serverUrl === serverUrl) {
            await refresh({ forceApply: true }).catch(() => undefined);
          }
          throw error;
        } finally {
          timelineView.mergingScenes = false;
          render();
        }
        return;
      } else if (action === 'translate-canonical') {
        const memoryIds = target.dataset.id ? [target.dataset.id] : [...(timelineView.canonicalSelection ?? [])];
        const endpoint = `/v1/chats/${chat}/canonical-translation`, serverUrl = state.settings.serverUrl;
        const estimate = await client.request<CanonicalTranslationPreview>(`${endpoint}/preview`, { method:'POST',body:JSON.stringify({memoryIds}) });
        if (state.current?.chatId !== actionChatId || state.settings.serverUrl !== serverUrl) return;
        const language = CANONICAL_LANGUAGE_UI_NAMES[estimate.language];
        if (!await confirmDashboard('', false, { title:'정본 언어로 바꾸기',confirm:`${language}로 바꾸기`,cancel:'취소',bodyHtml:canonicalTranslationConfirmation(estimate) })) return;
        if (state.current?.chatId !== actionChatId || state.settings.serverUrl !== serverUrl) return;
        const result = await client.request<{jobId:string;calls:number}>(`${endpoint}/start`, { method:'POST',body:JSON.stringify({memoryIds}) });
        if (state.current?.chatId !== actionChatId || state.settings.serverUrl !== serverUrl) return;
        timelineView.canonicalSelection = undefined;
        showActionSaveState({kind:'success',message:result.calls ? '정본 언어로 바꾸기를 시작했어요. 관리 → 처리에서 진행 상황을 볼 수 있어요.' : '바꿀 문장이 없어요.'});
        void drainWorker(state,client);
        if (result.calls) followCanonicalTranslation(client, actionChatId, result.jobId, {
          active: () => dashboardOpen && state.current?.chatId === actionChatId && state.settings.serverUrl === serverUrl,
          changed: async () => {
            translations.clear(); memoryTranslationErrors.clear(); translationRequested.clear();
            invalidateAutomaticTurnPacket(state, actionChatId);
            await refresh();
          },
          done: async message => {showActionSaveState({kind:'success',message});},
          failed: error => showActionSaveState({kind:'error',message:errorMessage(error),errorReport:formatServerError(error)}),
        });
      } else if (action === 'retry-memory-delete') {
        await deleteRetryMemorySelection(timelineView,data.memories,client,actionChatId,async (message,labels)=>{
          const selection=timelineView.retryDeletion!;
          const numbers=sceneNumbers(data.memories);
          const items=selection.ids.filter(id=>selection.selected.has(id)).map(id=>data.memories.find(memory=>memory.id===id && memory.userOnlyRetry===true)).filter(Boolean);
          const bodyHtml=`<p class="dialog__text">${escapeHtml(message)}</p><ul class="retry-delete-list">${items.map(memory=>`<li><span>${escapeHtml(memorySlug(memory,numbers))}</span><b>${escapeHtml(String(memory.title ?? memory.id))}</b></li>`).join("")}</ul>`;
          const accepted=await confirmDashboard(message,false,{...labels,bodyHtml});
          if (accepted) render();
          return accepted;
        });
        await refresh({forceApply:true});
        render();
        return;
      }
      if (action === 'edit-seed' || action === 'now-cleanup') {
        if (nowView.selectionBusy) return;
        const operation = target.dataset.operation ?? '';
        const items = action === 'edit-seed' ? [{kind:'seed',id:target.dataset.id ?? ''}]
          : buildNowPage(data,data.personaEntity,nowFilter,nowSort,nowView.mode).groups.flatMap(group=>group.rows)
            .filter(row=>nowView.selection?.has(row.key) && row.type !== 'promise')
            .map(row=>({kind:row.type === 'seed' ? 'seed' : row.type === 'belief' ? 'belief' : 'assertion',id:row.id}));
        if (!items.length) return;
        if (operation === 'delete' && !await confirmDashboard(items.every(item=>item.kind === 'seed')
          ? '복선 표시만 지우고, 그 장면의 기억은 남겨요.' : '선택한 기록을 삭제할까요? 복선 표시를 지워도 그 장면의 기억은 남겨요.', false,
          {title:`${items.length}개 삭제`,confirm:'삭제',danger:true})) return;
        nowView.selectionBusy = true; render();
        try {
          const result: {ok:boolean;results?:Array<{id:string;kind:string;ok:boolean;error?:string}>} = action === 'edit-seed'
            ? await client.request<{ok:boolean}>(`/v1/chats/${chat}/seeds/${encodeURIComponent(items[0]!.id)}`, {method:operation === 'delete' ? 'DELETE' : 'PATCH',...(operation === 'delete' ? {} : {body:JSON.stringify({action:operation})})})
            : await client.request<{ok:boolean;results:Array<{id:string;kind:string;ok:boolean;error?:string}>}>(`/v1/chats/${chat}/now/cleanup`,{method:'POST',body:JSON.stringify({action:operation,items})});
          const results = result.results ?? items.map(item=>({...item,ok:true,error:undefined}));
          for (const item of results.filter(item=>item.ok)) {
            for (const row of buildNowPage(data,data.personaEntity,nowFilter,nowSort,nowView.mode).groups.flatMap(group=>group.rows)) if (row.id === item.id) nowView.selection?.delete(row.key);
          }
          nowView.selected = ''; nowView.mobileDetail = false;
          await refresh({forceApply:true});
          const failures = results.filter(item=>!item.ok);
          showActionSaveState(failures.length ? {kind:'error',message:`${results.length-failures.length}개 정리했어요 · ${failures.map(item=>`${item.id}: ${item.error}`).join(' / ')}`}
            : {kind:'success',message:operation === 'delete' ? '삭제했어요' : operation === 'reopen' ? '다시 열었어요' : '지난 기록으로 옮겼어요'});
        } finally { nowView.selectionBusy = false; render(); }
        return;
      }
      if (isAttentionMutationAction(action)) {
        const result = await attention.mutate(action, target, chat, data,
          message => showActionSaveState({ kind: "success", message }),
          (message, options) => confirmDashboard(message, false, options));
        if (!result) return;
        if (result.kind === "reconciliation") {
          await invalidateReconciliationTranslations(state.current.chatId, data, result);
          formDirty = false;
          addLog(state.logs, "info", `Duplicate review resolved: ${result.resolution}`, "DUPLICATE_REVIEW_RESOLVED");
        } else if (result.kind === "small") {
          formDirty = false;
        } else if (result.kind === "audit") {
          addLog(state.logs, "info", "Extraction audit queued again with its preserved source and first draft", "AUDIT_REQUEUED");
        }
      } else if (action?.startsWith('organization-') || action === 'related-source') {
        if (['organization-open', 'related-source'].includes(action) && data.timelinePage && data.chatId) {
          const chatId = data.chatId, server = state.settings.serverUrl;
          const [rows] = await Promise.all([
            client.request<{ items: any[] }>(`/v1/chats/${encodeURIComponent(chatId)}/memories?view=rows`),
            organizationActions.handleAction(action, target, chat),
          ]);
          if (data.chatId === chatId && state.settings.serverUrl === server) {
            data = { ...data, memories: rows.items, timelinePage: undefined };
            render();
          }
        } else {
          await organizationActions.handleAction(action, target, chat);
        }
        if (action==="organization-close" && data.health?.capabilities?.dashboardViews) await refresh({forceApply:true});
        else if (organizationView.open && activeDisplay()==="ko") hydrateVisibleTranslations();
        return;
      }
      if (isAnniversaryAction(action)) {
        const result = await pairActions.mutateAnniversary(action, target, {
          getData: () => data, getChatId: () => state.current!.chatId,
          queue: landmarkPatchQueue, currentLandmarks: currentMemoryLandmarks,
          confirmDelete: message => confirmDashboard(message, false, { confirm: "기념일 삭제", danger: true }),
        });
        if (!result) return;
        if (action === "delete-anniversary") await invalidateTranslations({ itemIdPrefix: `landmark:${target.dataset.memoryId}#` });
        if (result.refresh) await refresh({ forceApply: true });
        else render();
        showActionSaveState({ kind: "success", message: result.message });
        return;
      }
      if (isInitialSetupAction(action)) {
        const result = await setupActions.mutateInitial(action, target, chat, peopleActions);
        if (!result) return;
        if (action === "save-initial-relationship") {
          const id = target.dataset.id ?? "";
          const baseline = data.initialCalibration?.relationships?.find((item: any) => item.id === id);
          await invalidateTranslations({ itemId: `initial-relationship:${id}:summary` });
          if (baseline) await invalidateTranslations({ itemIdPrefix: `relationship:${baseline.from}|${baseline.to}:` });
        }
        if (result.clearEditor) formDirty = false;
        await refresh({ forceApply: true });
      } else if (action === "go-entity-merge") {
        activeTab = "initial";
        peopleActions.enterMerge();
      } else if (action === "delete-intimacy") {
        await client.request(`/v1/chats/${chat}/physical-intimacy/${encodeURIComponent(target.dataset.id ?? "")}`, { method: "DELETE" });
        intimacyEditor = undefined;
        await refresh({ forceApply: true });
        showActionSaveState({ kind: "success", message: "스킨십 기록 삭제됨" });
      } else if (action === "confirm-end-world" || action === "confirm-delete-world") {
        const kind = target.dataset.kind as WorldEditor["kind"];
        const itemId = target.dataset.id ?? "";
        const mode = action === "confirm-end-world" ? "end" : "delete";
        await client.request(`/v1/chats/${chat}/world-state/${encodeURIComponent(kind)}/${encodeURIComponent(itemId)}?mode=${mode}`, { method: "DELETE" });
        showActionSaveState({ kind: "success", message: mode === "end" ? "종료됨" : "삭제됨" });
        await invalidateWorldTranslations(kind, itemId);
        formDirty = false;
        worldEditor = undefined;
        nowView.selected = "";
        nowView.mobileDetail = false;
        if (pendingData) { data = pendingData; pendingData = undefined; newDataAvailable = false; }
        addLog(state.logs, "info", `${kind} ${mode === "end" ? "ended" : "deleted"} in the ledger`, "LEDGER_ENTRY_REMOVED");
      } else if (action === "approve-backfill") {
        requireChatMemoryEnabled(state, state.current.chatId);
        const extractionReviewOverride = await chooseExtractionReviewOverride(
          "과거 대화 백필을 재검수할까요?",
          `기존 기억은 유지하고 아직 처리하지 않은 원문만 기억으로 만들어요. 2차 재검수는 호출량과 비용이 늘어나요.`,
          state.settings.postExtractionReview,
        );
        if (extractionReviewOverride === undefined) return;
        const fullContext = await syncCurrentSourceLedger(client,state,decodeURIComponent(chat));
        const prepared = await client.prepare(withExtractionReviewOverride(
          makePrepareRequest(fullContext, 0, { forceBackfill: true, deferExtraction: false }),
          extractionReviewOverride,
        ), 120_000);
        state.statusSummary = {
          ...(state.statusSummary ?? { queuedJobs: 0, failedJobs: 0, pendingReviews: 0, pendingEmbeddings: 0, failedEmbeddings: 0 }),
          initialCalibration: prepared.initialCalibration,
          lineage: prepared.lineage,
        };
        state.publishStatusSummary?.();
        const serverUrl = state.settings.serverUrl.replace(/\/$/, "");
        state.settings.serverInstances[serverUrl] = prepared.serverInstanceId;
        if (setupPickerNeeded(prepared.initialCalibration?.status, prepared.lineage, state.lineageProbe)) {
          await setupActions.loadPicker(fullContext.chatId);
          activeTab = "initial";
        }
        state.settings.backfillApproved[`${prepared.serverInstanceId}:${fullContext.chatId}`] = true;
        await saveSettings(state.settings);
        void drainWorker(state, client);
      } else if (action === "set-profile") {
        await changeChatProfile(target.dataset.profile as RpProfile);
      } else if (action === "regenerate-episode" || action === "regenerate-canonical") {
        await organizationActions.regenerate(action, target, chat);
        return;
      } else if (action === 'toggle-now-always-inject') {
        const enabled = target.dataset.value === 'true';
        const selected=nowView.selected || root.querySelector<HTMLElement>('[data-action="select-now-record"][aria-current="true"]')?.dataset.key || '';
        const count=await toggleNowAlwaysInject(client,data,actionChatId,target.dataset.kind ?? '',target.dataset.id ?? '',enabled);
        invalidateAutomaticTurnPacket(state,actionChatId);
        if (state.current?.chatId !== actionChatId || activeTab !== actionTab) return;
        nowView.selected=selected;
        showActionSaveState({kind:'success',message:enabled ? `항상 전달을 켰어요 · ${count}` : '항상 전달을 껐어요'});
        render();
        return;
      } else if (action === 'toggle-always-inject') {
        const memory = data.memories.find(item => item.id === target.dataset.id);
        if (!memory) return;
        const message = await toggleAlwaysInject(client, state.current.chatId, memory, (data.alwaysInject as any)?.totalCount ?? data.alwaysInject?.items.length ?? data.memories.filter(item => item.alwaysInject).length);
        showActionSaveState({ kind: 'success', message });
      } else if (action === 'gap-start' || action === 'gap-retry' || action === 'resplit-extraction') {
        await syncCurrentSourceLedger(client,state,decodeURIComponent(chat));
        if (action === 'gap-start') await client.startGapRecovery(state.current.chatId);
        else if (action === 'resplit-extraction') await client.request(`/v1/chats/${chat}/jobs/${encodeURIComponent(target.dataset.jobId ?? '')}/resplit`, { method: 'POST' });
        else {
          const jobIds = target.dataset.jobIds ? parseJson<string[]>(target.dataset.jobIds, []) : target.dataset.jobId ? [target.dataset.jobId] : data.gapRecovery?.results.filter(row => row.canRetry).map(row => row.jobId) ?? [];
          await client.request(`/v1/chats/${chat}/jobs/retry-failed`, { method: 'POST', body: JSON.stringify({ jobIds }) });
        }
        gapDialog?.close();
        void drainWorker(state, client);
      } else if (action === "toggle-bookmark" || action === "toggle-pin" || action === "toggle-memory") {
        const memory = data.memories.find((item) => item.id === target.dataset.id);
        if (!memory) return;
        const body = action === "toggle-bookmark" ? { bookmarked: !memory.bookmarked }
          : action === "toggle-pin" ? { pinned: !memory.pinned } : { active: !memory.active };
        await client.request(`/v1/chats/${chat}/memories/${encodeURIComponent(memory.id)}`, { method: "PATCH", body: JSON.stringify(body) });
      } else if (action === "delete-memory") {
        const id = target.dataset.id ?? "";
        if (!await confirmDashboard("이 기억과 연결된 trace/edge를 영구 삭제할까요? Risu 원문은 삭제되지 않아요.", false, { title: "기억 삭제", confirm: "기억 삭제", danger: true })) return;
        await client.request(`/v1/chats/${chat}/memories/${encodeURIComponent(id)}`, { method: "DELETE" });
        await invalidateTranslations({ itemIdPrefix: `${id}:` });
        await invalidateTranslations({ itemIdPrefix: `landmark:${id}#` });
        selectedMemory = "";
      } else if (isPeopleManagementAction(action)) {
        const result = await peopleActions.manage(action, target, chat);
        if (!result || !result.refresh) return;
        if (result.resetRelationship) { selectedRelationship = ""; relationshipPerson = ""; relationshipMobileDetail = false; }
        if (result.message) showActionSaveState({ kind: "success", message: result.message });
      } else if (action === "set-persona") {
        const message = await peopleActions.setPersona(target, state.current.chatId);
        showActionSaveState({ kind: "success", message });
      } else if (action === "new-social" || action === "edit-social") {
        socialEditor = peopleActions.socialEditor(action, target);
        render();
        root.querySelector<HTMLInputElement>('#social-form input[name="holder"]')?.focus();
        return;
      } else if (action === "edit-address") {
        intimacyEditor = undefined;
        relationshipEditing = false;
        socialEditor = peopleActions.socialEditor(action, target);
        formDirty = false;
        render();
        root.querySelector<HTMLInputElement>('#social-form input[name="addressTerms"]')?.focus();
        return;
      } else if (action === "cancel-social") {
        socialEditor = undefined;
        formDirty = false;
        render();
        return;
      } else if (action === "delete-social") {
        await peopleActions.deleteSocial(target, chat);
      } else if (action === "backfill-social") {
        requireChatMemoryEnabled(state, state.current.chatId);
        const preview = await client.request<{ sourceGroups: number; postExtractionReview: boolean; busy: boolean }>(`/v1/chats/${chat}/social-knowledge/backfill/preview`);
        if (preview.busy || preview.sourceGroups === 0) {
          addLog(state.logs, "info", preview.busy ? "이미 지인 관계 백필이 진행 중입니다." : "처리할 원문이 없습니다.", "SOCIAL_BACKFILL_CHECKED");
          await refresh({ forceApply: true });
          return;
        }
        const reviewNote = preview.postExtractionReview ? "\n검수가 켜져 있으면 보조 호출이 더해질 수 있어요." : "";
        if (!await confirmDashboard(`지인 관계를 다시 찾을까요?\n원문 묶음 ${preview.sourceGroups}개 · 보조 호출 약 ${preview.sourceGroups}번${reviewNote}\n처리된 이야기 전체를 다시 읽어요.`)) return;
        await syncCurrentSourceLedger(client,state,decodeURIComponent(chat));
        const result = await client.request<{ queuedJobs: number }>(`/v1/chats/${chat}/social-knowledge/backfill`, { method: "POST" });
        addLog(state.logs, "info", result.queuedJobs ? `지인 관계 백필 ${result.queuedJobs}개 묶음을 대기열에 추가했습니다.` : "이미 지인 관계 백필이 진행 중이거나 처리할 원문이 없습니다.", "SOCIAL_BACKFILL_REQUESTED");
      } else if (action === "drain-worker") {
        await drainWorker(state, client);
      } else if (action === "pause-worker") {
        state.settings.workerPaused = true;
        if (state.settings.extractionEngine === "server") state.serverWorker = await client.pauseServerWorker();
        await saveSettings(state.settings);
        addLog(state.logs, "info", state.settings.extractionEngine === "server"
          ? "Server queue paused; active HTTP requests were aborted"
          : state.workerBusy ? "Queue pause requested; the current model call may finish" : "Queue paused", "QUEUE_PAUSED");
      } else if (action === "resume-worker") {
        await syncCurrentSourceLedger(client,state,decodeURIComponent(chat));
        state.settings.workerPaused = false;
        delete state.settings.workerAttention;
        await saveSettings(state.settings);
        await updateWorkerMenuButton(state);
        if (state.settings.extractionEngine === "server") state.serverWorker = await client.resumeServerWorker(state.workerId,decodeURIComponent(chat));
        addLog(state.logs, "info", "Queue resumed by user", "QUEUE_RESUMED");
        void drainWorker(state, client);
      } else if (action === "retry-failed") {
        if (retryBusy || !state.current) return;
        requireChatMemoryEnabled(state, state.current.chatId);
        const chatId = state.current.chatId;
        await retryFailedWork(state, client, chatId, (busy, feedback) => {
          retryBusy = busy;
          retryFeedback = feedback ? { ...feedback, chatId } : undefined;
          if (feedback?.kind === "success") {
            retryOffer = undefined;
            if (state.current?.chatId === chatId && state.statusSummary) {
              state.statusSummary.failedEmbeddings = 0;
              state.statusSummary.embeddingError = undefined;
            }
          }
          render();
        });
        activeTab = "operations";
        await refresh({ forceApply: true });
        return;
      } else if (action === "acknowledge-backfill") {
        const runId = target.dataset.runId ?? "";
        if (!runId) return;
        const previousAcknowledged = data.coldStartProgress?.acknowledged;
        const closedLocally = acknowledgeBackfillLocally(data, runId);
        if (closedLocally) render();
        try {
          await client.request(`/v1/chats/${chat}/backfill-runs/${encodeURIComponent(runId)}/acknowledge`, { method: "POST" });
        } catch (error) {
          if (closedLocally && data.coldStartProgress?.backfillRunId === runId) {
            data.coldStartProgress.acknowledged = previousAcknowledged;
            render();
          }
          throw error;
        }
        addLog(state.logs, "info", "Backfill result acknowledged", "BACKFILL_ACKNOWLEDGED");
      } else if (action === "delete-queue") {
        if (!await confirmDashboard(`${state.settings.workerPaused ? "" : "안전한 삭제를 위해 worker를 먼저 일시정지해요.\n\n"}현재 채팅의 queued/failed/만료된 작업을 삭제할까요? 원문은 보존되며 자동 재생성을 막기 위해 취소 상태로 표시돼요.`)) return;
        await pauseWorkerForQueueMutation(state, client);
        const result = await client.request<{ deletedJobs: number; cancelledMessages: number }>(`/v1/chats/${chat}/jobs`, { method: "DELETE" });
        addLog(state.logs, "info", `${result.deletedJobs} extraction job(s) deleted; ${result.cancelledMessages} source message(s) cancelled`, "JOBS_CANCELLED");
        showActionSaveState({ kind: "success", message: `대기열 ${result.deletedJobs}건 삭제됨 · worker 일시정지` });
      } else if (action === "clear-completed-jobs") {
        if (!await confirmDashboard("완료·취소·교체된 작업 기록을 대기열 목록에서 정리할까요? 기억과 검토 기록은 그대로 보존돼요.")) return;
        const result = await client.request<{ archivedJobs: number }>(`/v1/chats/${chat}/jobs/completed`, { method: "DELETE" });
        addLog(state.logs, "info", `${result.archivedJobs} completed job record(s) archived`, "JOBS_ARCHIVED");
        showActionSaveState({ kind: "success", message: `완료 기록 ${result.archivedJobs}건 정리됨` });
      } else if (action === "restore-cancelled") {
        requireChatMemoryEnabled(state, state.current.chatId);
        if (!await confirmDashboard(`${state.settings.workerPaused ? "" : "안전한 복구를 위해 worker를 먼저 일시정지해요.\n\n"}취소된 원문을 pending 상태로 되돌릴까요? 다음 동기화에서 작업이 다시 생성될 수 있지만, worker는 일시정지를 유지해요.`)) return;
        await syncCurrentSourceLedger(client,state,decodeURIComponent(chat));
        await pauseWorkerForQueueMutation(state, client);
        const result = await client.request<{ restoredMessages: number }>(`/v1/chats/${chat}/jobs/requeue-cancelled`, { method: "POST" });
        addLog(state.logs, "info", `${result.restoredMessages} cancelled source message(s) restored to pending`, "SOURCES_RESTORED");
        showActionSaveState({ kind: "success", message: `취소 원문 ${result.restoredMessages}개 복구됨 · worker 일시정지` });
      }
      actionError = currentDashboardActionError(actionError, activeTab, state.current?.chatId, action);
      await refresh({ forceApply: true });
    } catch (error) {
      if (state.current?.chatId !== actionChatId || activeTab !== actionTab || isBenignDashboardActionError(action, error)) { await refresh(); return; }
      const message = errorMessage(error);
      addLog(state.logs, "error", `Dashboard action failed: [오류 원문 제외]`, supportFailure("dashboard_action", error));
      showActionSaveState({ kind: "error", errorReport: formatServerError(error), message: `${target.getAttribute("aria-label") || target.textContent?.trim() || "선택한 작업"} 실패 · ${message}` }, action);
    } finally { state.requestActivityRefresh?.(); }
  };
  root.addEventListener("click", onDashboardClick);

  root.addEventListener("keydown", async (event) => {
    // The host blocks native form submission, so Enter in the source finders dispatches it.
    const finder = event.key === "Enter" && !event.isComposing ? (event.target as HTMLElement).closest<HTMLFormElement>("#organization-search-form, #organization-jump-form") : null;
    if (finder) {
      event.preventDefault();
      finder.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      return;
    }
    if (event.key !== "Escape") return;
    if (timelineView.retryDeletion && !timelineView.retryDeletion.busy) {
      event.preventDefault(); timelineView.retryDeletion=undefined; render(false); return;
    }
    if (organizationView.open && organizationView.candidateId) {
      event.preventDefault();
      if (await discardReadyOrganizationCandidate()) {
        organizationView.candidateId = "";
        organizationView.mobileDetail = Boolean(organizationView.focusedId);
        render(false);
      }
      return;
    }
  });

  root.addEventListener("keydown", event => {
    if(event.isComposing || event.key!=="Enter" || !(event.target instanceof HTMLInputElement) || !event.target.closest("#pair-progress-form, #settings-form"))return;
    event.preventDefault();
    const form = event.target.closest("form");
    if (form?.id === "settings-form") root.querySelector<HTMLButtonElement>('[data-action="submit-form"][data-form-id="settings-form"]')?.click();
    else form?.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));
  });
  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    if (upgradeEditLocked(form,controlChatLocked)) return;
    if (form.id === "settings-form" && (settingsSaving || connectionCheckBusy)) return;
    if (form.id === "album-wizard-form") { await albumWizard.submit(); return; }
    const values = Object.fromEntries(new FormData(form));
    if (form.id === "person-color-form") { await savePersonColor(form, String(values.color ?? "")); return; }
    if (form.id === 'organization-search-form' || form.id === 'organization-jump-form' || form.id === 'organization-addition-form') {
      await organizationActions.submit(form, values);
      return;
    }
    const mutationForm = ["cleanup-opened-chats-form", "pair-progress-form", "memory-form", "manual-memory-form", "story-overview-form", "relationship-form", "social-form", "world-state-form", "intimacy-form", "anniversary-form", "anniversary-new-form", "detail-access-form", "memory-line-form", "calendar-event-form"].includes(form.id);
    if (mutationForm && form.getAttribute("aria-busy") === "true") return;
    const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"], button[data-action="submit-form"]')
      ?? root.querySelector<HTMLButtonElement>(`button[data-action="submit-form"][data-form-id="${form.id}"]`);
    if (mutationForm) { state.requestActivityRefresh?.(); form.setAttribute("aria-busy", "true"); if (submitButton) submitButton.disabled = true; }
    let successMessage = "";
    try {
      if (form.id === "cleanup-opened-chats-form") {
        const selected = new Set(JSON.parse(form.dataset.chatIds ?? "[]") as string[]);
        if (!selected.size || !await confirmDashboard("RCM을 사용한 적 없는 채팅의 서버 사본을 정리해요. Risu 채팅은 그대로 남고, 다시 열면 원문이 동기화돼요.", false,
          { title: "미사용 서버 사본 정리", confirm: "서버 사본 정리", danger: true })) return;
        const chatIds = unusedChatCopyIds(data, state.current?.chatId).filter(id => selected.has(id) && !controlChatLocked(id));
        if (!chatIds.length) {
          showActionSaveState({ kind: "info", message: "정리할 미사용 서버 사본이 없어요." });
          return;
        }
        const result = await client.request<{ deletedChats: number }>("/v1/admin/chats/cleanup-unengaged", {
          method: "POST", body: JSON.stringify({ chatIds, workerId: state.workerId, currentChatId: state.current?.chatId }),
        });
        await refresh();
        showActionSaveState({ kind: "success", message: `${result.deletedChats}개를 정리했어요. 사용 중인 채팅과 연결된 기록은 유지해요.` });
        return;
      } else if (form.id === "settings-form") {
        settingsSaving = true;
        if (submitButton) submitButton.disabled = true;
        updateTopbar();
        await settingsSourceWork;
        const followUp = await persistSettingsForm(form);
        const voyageForm = root.querySelector<HTMLFormElement>("#voyage-form");
        const voyageKey = voyageForm ? String(new FormData(voyageForm).get("voyageApiKey") ?? "").trim() : "";
        const voyageSaved = !voyageKey || await saveVoyageKey(voyageForm!);
        addLog(state.logs, "info", "Settings persistence verified", "SETTINGS_SAVED");
        settingsSaving = false;
        const savedChat = state.current?.chatId, savedServer = state.settings.serverUrl;
        void finishSettingsSave(
          () => { if (voyageSaved) showActionSaveState({ kind: "success", message: "저장됨" }); },
          async () => {
            const work = followUp?.() ?? Promise.resolve();
            settingsSourceWork = work.catch(() => {});
            try { await work; } finally { if (dashboardOpen) await refresh(); }
          },
          error => {
            addLog(state.logs, "error", "Dashboard refresh after settings save failed", supportFailure("dashboard_action", error));
            if (dashboardOpen && state.current?.chatId === savedChat && state.settings.serverUrl === savedServer) {
              actionError = { kind: "error", tab: activeTab, chatId: savedChat, message: errorMessage(error), errorReport: formatServerError(error) };
              updateTopbar();
            }
          });
        if (!voyageSaved) throw new Error("일반 설정은 저장했지만 Voyage 키 검증에 실패했어요.");
        return;
      } else if (form.id === "voyage-form") {
        if (await saveVoyageKey(form)) await refresh();
        return;
      } else if (!state.current) {
        throw new Error("현재 채팅 정보를 아직 불러오는 중이에요.");
      } else if (form.id === "pair-progress-form") {
        await pairActions.addProgress(form, values, state.current.chatId);
        formDirty = false;
        successMessage = "진도 추가됨";
        state.automaticTurnPacket=undefined;
      } else if (form.id === "story-overview-form") {
        const overview = data.storySpine?.overview;
        const groupId = form.dataset.groupId ?? overview?.groupId ?? "";
        const summary = String(values.summary ?? "").trim();
        if (!groupId || !overview) throw new Error("수정할 전체 요약을 찾지 못했어요.");
        if (!summary) throw new Error("지금까지의 이야기를 입력해 주세요.");
        const chatId = state.current.chatId;
        const chat = encodeURIComponent(chatId);
        const result = await client.request<{ ok: boolean }>(`/v1/chats/${chat}/story-spine/${encodeURIComponent(groupId)}`, { method: "PATCH", body: JSON.stringify({ summary }) });
        if (!result.ok) throw new Error("줄거리 요약을 저장하지 못했어요.");
        state.settings.storyOverviewBackups = { ...state.settings.storyOverviewBackups, [chatId]: {
          summary, groupId, startOrdinal: Number(overview.startOrdinal ?? 0), endOrdinal: Number(overview.endOrdinal ?? 0), savedAt: Date.now(),
        } };
        try { await saveSettings(state.settings); }
        catch (error) { addLog(state.logs, "warn", `Story overview saved, but its rebuild draft backup failed: [오류 원문 제외]`, "STORY_DRAFT_BACKUP_FAILED"); }
        await invalidateTranslations({ itemId: storyTranslationKey(storyGroupKey(overview, "overview"), "summary") });
        storyView.editingOverview = false;
        storyView.overviewDraft = undefined;
        formDirty = false;
        successMessage = "지금까지의 이야기 저장됨";
      } else if (form.id === "memory-line-form") {
        await saveMemoryLine(form.dataset.memoryId ?? "",form.dataset.lineId ?? "",form.dataset.kind === "event" ? "event" : "detail",{text:String(values.text ?? "")});
        timelineView.textEditing=undefined; formDirty=false; successMessage="세부 기억을 저장했어요";
      } else if (form.id === "detail-access-form") {
        const memoryId = form.dataset.memoryId ?? "", detailId = form.dataset.detailId ?? "";
        const grants = Array.from(form.querySelectorAll<HTMLElement>(".access-holder-row")).map(row => ({
          name: row.querySelector<HTMLInputElement>('input[name="holder"]')!.value.trim(),
          basis: row.querySelector<HTMLSelectElement>('select[name="basis"]')!.value as import("@rcm/shared").ItemAccessBasis,
        })).filter(item => item.name);
        if (new Set(grants.map(item => item.name.normalize("NFKC").toLocaleLowerCase())).size !== grants.length) throw new Error("같은 인물을 두 번 입력하지 말아 주세요.");
        const holders = grants.map(item => item.name), bases = Object.fromEntries(grants.map(item => [item.name, item.basis]));
        const itemKind = form.dataset.itemKind as AccessEditorKind;
        const kind = itemKind === "dialogue" ? "dialogues" : "details";
        const result = await saveMemoryAccess(client,state,state.current.chatId,memoryId,detailId,itemKind,
          {holders,bases,everyone:(form.elements.namedItem("detailAccessEveryone") as HTMLInputElement | null)?.checked ?? false,
            ...(itemKind === "dialogue" ? {speaker:String(values.speaker ?? "")} : {})});
        const detail = itemKind === "memory" ? data.memories.find(item => item.id === detailId) : itemKind === "promise" ? data.promises.find(item => item.id === detailId) : itemKind === "physical_milestone" ? data.physicalIntimacy.find(item => item.id === detailId) : data.memories.find((item) => item.id === memoryId)?.[kind === "dialogues" ? "keyDialogues" : "details"]?.find((item: any) => item.id === detailId);
        if (detail) { detail.access = result.access; detail.knownBy = result.knownBy; detail.knownByEveryone = result.access.everyone;
          if (itemKind === "dialogue") detail.speaker = result.speaker; }
        timelineView.accessEditing = undefined;
        formDirty = false;
        successMessage = itemKind === "dialogue" ? "대사를 저장했어요" : "아는 인물과 인지 경로 저장됨";
      } else if (form.id === "anniversary-new-form") {
        const label = String(values.label ?? "").trim();
        const storyTime = String(values.storyTime ?? "").trim();
        const a = form.dataset.a ?? "", b = form.dataset.b ?? "";
        if (!label) throw new Error("기념일 이름을 입력해 주세요.");
        if (!storyTime) throw new Error("작중 날짜를 입력해 주세요.");
        if (!a || !b) throw new Error("기념일을 붙일 두 사람을 찾지 못했어요.");
        const note = String(values.note ?? "").trim();
        const kind = String(values.anniversaryKind ?? "anniversary_basis");
        const chat = encodeURIComponent(state.current.chatId);
        const result = await client.request<{ ok: boolean; id: string }>(`/v1/chats/${chat}/memories`, { method: "POST", body: JSON.stringify({
          title: label, content: note || `${label} — ${a} · ${b} (설정상 과거)`, storyTime, participants: [a, b],
          landmarkKinds: dateAnniversaryLandmarks(label, [a, b], storyTime, kind),
        }) });
        if (!result.ok || !result.id) throw new Error("기념일을 저장하지 못했어요.");
        pairView.anniversaryEditorEntryId = "";
        formDirty = false;
        pendingData = undefined; newDataAvailable = false;
        successMessage = "기념일 추가됨";
      } else if (form.id === "calendar-event-form") {
        if (nowView.calendar?.busy) return;
        const targetChatId = form.dataset.chatId || data.chatId || state.current.chatId;
        const targetServerUrl = form.dataset.serverUrl || state.settings.serverUrl;
        if (!targetChatId || state.current.chatId !== targetChatId || state.settings.serverUrl !== targetServerUrl) {
          throw new Error("다른 채팅으로 바뀌어서 이 일정은 저장하지 않았어요. 현재 채팅에서 다시 확인해 주세요.");
        }
        const chat = encodeURIComponent(targetChatId);
        const eventId = form.dataset.eventId ?? "";
        const calFormData = new FormData(form);
        const allDay = calFormData.has("allDay");
        const participants = calFormData.getAll("participant").map((value) => String(value).trim()).filter(Boolean);
        const payload = {
          title: String(values.title ?? "").trim(),
          date: String(values.date ?? "").trim(),
          allDay,
          time: allDay ? null : (String(values.time ?? "").trim() || null),
          recurrence: (["once", "monthly", "yearly"].includes(String(values.recurrence)) ? String(values.recurrence) : "once") as CalendarRecurrence,
          participants,
          privateToParticipants: participants.length > 0 && calFormData.has("privateToParticipants"),
          note: String(values.note ?? "").trim() || null,
        };
        if (!payload.title) throw new Error("일정 제목을 입력해 주세요.");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.date)) throw new Error("올바른 날짜를 골라 주세요.");
        if (nowView.calendar) nowView.calendar.busy = true;
        try {
          const result = eventId
            ? await client.request<{ ok: boolean; item: CalendarEvent }>(`/v1/chats/${chat}/calendar-events/${encodeURIComponent(eventId)}`, { method: "PATCH", body: JSON.stringify(payload) })
            : await client.request<{ ok: boolean; item: CalendarEvent }>(`/v1/chats/${chat}/calendar-events`, { method: "POST", body: JSON.stringify(payload) });
          invalidateAutomaticTurnPacket(state, targetChatId);
          if (data.chatId === targetChatId && state.current?.chatId === targetChatId && state.settings.serverUrl === targetServerUrl) {
            const existing = (data.calendarEvents ?? []).filter((item) => item.id !== result.item.id);
            data.calendarEvents = [...existing, result.item].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
            const [y, m] = result.item.date.split("-").map(Number);
            nowView.calendar = { year: y, month: m, selectedDate: result.item.date, editing: undefined, busy: false };
            formDirty = false;
            successMessage = eventId ? "일정을 수정했어요." : "일정을 추가했어요.";
          } else {
            formDirty = false;
          }
        } finally {
          if (nowView.calendar) nowView.calendar.busy = false;
        }
      } else if (form.id === "anniversary-form") {
        const label = String(values.label ?? "").trim();
        if (!label) throw new Error("기념일 이름을 입력해 주세요.");
        const memoryId = form.dataset.memoryId ?? "";
        const memory = data.memories.find((item) => item.id === memoryId);
        const pair = buildPairs(data, data.personaEntity).find((item) => item.key === selectedRelationship);
        if (!memory || !pair) throw new Error("기념일로 지정할 관계 기록을 찾지 못했어요.");
        await landmarkPatchQueue.enqueue(memoryId,
          () => currentMemoryLandmarks(memoryId),
          (latest) => [...latest, ...dateAnniversaryLandmarks(label, [pair.a, pair.b], "", String(values.anniversaryKind ?? "anniversary_basis"))],
          async (landmarkKinds) => {
            const result = await client.patchMemory(state.current!.chatId, memoryId, { landmarkKinds });
            if (!result.ok) throw new Error("기념일을 저장하지 못했어요.");
            await invalidateTranslations({ itemIdPrefix: `landmark:${memoryId}#` });
          });
        pairView.anniversaryEditorEntryId = "";
        formDirty = false;
        successMessage = "기념일로 지정됨";
      } else if (form.id === "manual-memory-form") {
        const chat = encodeURIComponent(state.current.chatId);
        const participants = String(values.participants ?? "").split(",").map((value) => value.trim()).filter(Boolean);
        const storyTime = String(values.storyTime ?? "").trim();
        const landmarkKinds = landmarksFromForm(form, [], participants, storyTime).kinds;
        const result = await client.request<{ ok: boolean; id: string }>(`/v1/chats/${chat}/memories`, { method: "POST", body: JSON.stringify({
          title: String(values.title ?? "").trim(), content: String(values.content ?? "").trim(), storyTime, participants, landmarkKinds,
        }) });
        if (!result.ok || !result.id) throw new Error("수동 기억을 저장하지 못했어요.");
        const locations = String(values.locations ?? "").split(",").map((value) => value.trim()).filter(Boolean);
        if (locations.length) await client.patchMemory(state.current.chatId, result.id, { locations });
        selectedMemory = result.id;
        timelineView.creating = false;
        timelineView.mobileDetail = true;
        formDirty = false;
        successMessage = "타임라인 기억 추가됨";
      } else if (form.id === "memory-form") {
        const chatId = state.current.chatId;
        const memoryId = form.dataset.memoryId ?? "";
        const locations = String(values.locations ?? "").split(",").map((value) => value.trim()).filter(Boolean);
        const memory = data.memories.find((item) => item.id === memoryId);
        const existingLandmarks = Array.isArray(memory?.landmarkKinds) ? memory.landmarkKinds : [];
        let participants = Array.isArray(memory?.participants) ? memory.participants : [];
        if (!participants.length && typeof memory?.participants_json === "string") {
          try { participants = JSON.parse(memory.participants_json); } catch { participants = []; }
        }
        const landmarks = landmarksFromForm(form, existingLandmarks, participants, String(values.storyTime ?? "").trim());
        const initial = new Map<string, unknown>(JSON.parse(form.dataset.initialSignature ?? "[]") as Array<[string, unknown]>);
        const changed = (name: string, value: unknown): boolean => !initial.has(name) || initial.get(name) !== value;
        const patch: Record<string, unknown> = {};
        if (changed("title", String(values.title ?? ""))) patch.title = values.title;
        if (changed("content", String(values.content ?? ""))) patch.content = values.content;
        if (changed("storyTime", String(values.storyTime ?? ""))) patch.storyTime = String(values.storyTime ?? "").trim() || null;
        if (changed("locations", String(values.locations ?? ""))) patch.locations = locations;
        if (changed("participants", String(values.participants ?? ""))) patch.participants = [...new Set(String(values.participants ?? "").split(",").map((value) => value.trim()).filter(Boolean))];
        // Picking any kind makes the scene a landmark; clearing every chip makes it an ordinary scene again.
        if (JSON.stringify(landmarks.kinds) !== JSON.stringify(existingLandmarks)) patch.landmarkKinds = landmarks.kinds;
        if (Boolean(memory?.landmark) !== landmarks.landmark) patch.landmark = landmarks.landmark;
        if (Object.keys(patch).length === 0) {
          formDirty = false;
          successMessage = "변경 사항 없음";
        } else {
          const result = await client.patchMemory(chatId, memoryId, patch);
          if (!result.ok) throw new Error("기억을 찾지 못해 저장하지 못했어요. 새로고침 후 다시 시도해 주세요.");
          invalidateAutomaticTurnPacket(state,chatId);
        }
        if ("title" in patch) {
          await invalidateTranslations({ itemId: `${memoryId}:title` });
        }
        if ("content" in patch) {
          await invalidateTranslations({ itemId: `${memoryId}:content` });
        }
        if ("locations" in patch) await invalidateTranslations({ itemIdPrefix: `${memoryId}:location:` });
        if ("landmarkKinds" in patch) await invalidateTranslations({ itemIdPrefix: `landmark:${memoryId}#` });
        formDirty = false;
        timelineView.editing = false;
        pendingData = undefined; newDataAvailable = false;
        successMessage = "기억 저장됨";
      } else if (form.id === "relationship-form") {
        const chat = encodeURIComponent(state.current.chatId);
        const from = String(values.from ?? ""), to = String(values.to ?? "");
        let changes = 0;
        const nextSummary = String(values.summary ?? "").trim();
        const initialBaselineId = form.dataset.initialBaselineId;
        if (initialBaselineId && data.initialCalibration?.status === "awaiting_confirmation") {
          await setupActions.saveRelationshipBaseline(initialBaselineId, chat, values, Object.keys(relationshipLevels), nextSummary);
          await invalidateTranslations({ itemId: `initial-relationship:${initialBaselineId}:summary` });
          await invalidateTranslations({ itemIdPrefix: `relationship:${from}|${to}:` });
          changes = 1;
        } else {
          const locked=(form.elements.namedItem("locked") as HTMLInputElement | null)?.checked ?? false;
          changes = await saveRelationshipEdits(client, state, data, translations, values, locked);
        }
        formDirty = false;
        successMessage = changes ? (initialBaselineId ? "초기 관계 저장됨" : "관계 상태 저장됨") : "변경 사항 없음";
        relationshipEditing = false;
        relationshipEditingDirection = "";
        intimacyEditor = undefined;
        if (!changes) {
          render();
          showActionSaveState({ kind: "success", message: successMessage });
          return;
        }
      } else if (form.id === "social-form") {
        const chat = encodeURIComponent(state.current.chatId);
        const holder = String(values.holder ?? "").trim(), subject = String(values.subject ?? "").trim();
        const affected = (item: any) => item.holder === holder && item.subject === subject
          || item.holder === form.dataset.originalHolder && item.subject === form.dataset.originalSubject;
        const previous = data.socialKnowledge.filter(affected);
        const result = await client.request<{ items: any[] }>(`/v1/chats/${chat}/social-knowledge`, { method: "PUT", body: JSON.stringify({
          holder: String(values.holder ?? "").trim(), subject: String(values.subject ?? "").trim(), level: values.level,
          ...(values.description === undefined ? {} : { description: String(values.description).trim() }),
          knownAs: String(values.knownAs ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          ...(values.addressTerms === undefined ? {} : { addressTerms: String(values.addressTerms).split(",").map((value) => value.trim()).filter(Boolean) }),
          previousHolder: form.dataset.originalHolder || undefined,
          previousSubject: form.dataset.originalSubject || undefined,
          // The 부르는 이름 sheet has no lock control; leaving locked out keeps the pair's current lock.
          ...(form.elements.namedItem("locked") instanceof HTMLInputElement ? { locked: (form.elements.namedItem("locked") as HTMLInputElement).checked } : {}),
        }) });
        if (!Array.isArray(result.items)) throw new Error("지인 관계 저장 결과를 확인하지 못했어요.");
        const translationKeys = new Set([...previous, ...result.items.filter(affected)].flatMap(item => [
          `initial-social:${item.holder}|${item.subject}`, ...(item.cognition ?? []).map((detail: any) => `social-cognition:${detail.id}`),
        ]));
        for (const itemId of translationKeys) await invalidateTranslations({ itemId });
        data.socialKnowledge = result.items;
        successMessage = socialEditor?.focus === "address" ? "이름·호칭 저장됨" : "지인 관계 저장됨";
        socialEditor = undefined;
        formDirty = false;
      } else if (form.id === "intimacy-form") {
        const chat = encodeURIComponent(state.current.chatId);
        const itemId = form.dataset.id ?? "";
        const body = {
          participantA: String(values.participantA ?? "").trim(), participantB: String(values.participantB ?? "").trim(),
          act: String(values.act ?? ""), customLabel: String(values.customLabel ?? "").trim() || undefined,
          initiator: String(values.initiator ?? "").trim() || undefined,
          interactionContext: String(values.interactionContext ?? "ambiguous"),
          circumstance: String(values.circumstance ?? "").trim() || undefined,
          autoInject: (form.elements.namedItem("autoInject") as HTMLInputElement | null)?.checked !== false,
        };
        await client.request(`/v1/chats/${chat}/physical-intimacy${itemId ? `/${encodeURIComponent(itemId)}` : ""}`, { method: itemId ? "PATCH" : "POST", body: JSON.stringify(body) });
        if (itemId) await invalidateTranslations({ itemIdPrefix: `intimacy:${itemId}:` });
        formDirty = false;
        intimacyEditor = undefined;
        pendingData = undefined; newDataAvailable = false;
        successMessage = itemId ? "스킨십 기록 수정됨" : "스킨십 기록 추가됨";
      } else if (form.id === "world-state-form") {
        const chat = encodeURIComponent(state.current.chatId);
        const kind = form.dataset.kind as WorldEditor["kind"];
        const itemId = form.dataset.id ?? "";
        const creating = form.dataset.mode === "create";
        const body: Record<string, unknown> = { kind, ...(creating ? {} : { id: itemId }), locked:(form.elements.namedItem("locked") as HTMLInputElement | null)?.checked ?? false };
        for (const key of ["subject", "predicate", "holder", "promisor", "promisee", "value", "content", "polarity", "status", "scope", "scheduledFor", "statusReason", "sourceMessageId", "recency"]) {
          if (values[key] !== undefined) body[key] = String(values[key]).trim();
        }
        if (kind === "promise") body.pinned = (form.elements.namedItem("pinned") as HTMLInputElement | null)?.checked ?? false;
        if (values.stateKind !== undefined) {
          body.stateKind = String(values.stateKind);
          if (["goal", "secret"].includes(String(values.stateKind))) body.knownBy = String(values.knownBy ?? "").split(",").map((value) => value.trim()).filter(Boolean);
        }
        if (values.relationTarget !== undefined) {
          const relationKind = String(values.relationKind ?? "interpersonal");
          const relationTarget = String(values.relationTarget).trim(), relationLabel = String(values.relationLabel ?? "").trim();
          const subject = String(values.subject ?? "").trim();
          const mutual = relationKind === "interpersonal" && values.relationMutual !== undefined;
          const overlap = findRelationOverlap(data.assertions, { id: creating ? undefined : itemId, subject, target: relationTarget, label: relationLabel, kind: relationKind, mutual });
          if (overlap) {
            const existing = overlap.item;
            const existingText = relationPreview(String(existing.subject), String(existing.socialRelation.target), String(existing.socialRelation.label), relationKind, existing.socialRelation.direction === "mutual");
            if (overlap.overlap === "reverse" && creating && await confirmDashboard(`${existingText}이(가) 이미 있어요. 서로 같은 관계로 합칠까요?`, false, { confirm: "서로 같은 관계로 합치기" })) {
              const merged = await client.request<{ ok: boolean }>(`/v1/chats/${chat}/world-state`, { method: "PATCH", body: JSON.stringify({
                kind: "assertion", id: String(existing.id),
                socialRelation: { ...existing.socialRelation, direction: "mutual" }, knownBy: existing.socialRelation.knownBy ?? [], knownByEveryone: existing.socialRelation.knownByEveryone ?? false,
              }) });
              if (!merged.ok) throw new Error("관계를 합치지 못했어요.");
              await invalidateWorldTranslations("assertion", String(existing.id));
              formDirty = false;
              worldEditor = undefined;
              pendingData = undefined; newDataAvailable = false;
              await refresh({ forceApply: true });
              showActionSaveState({ kind: "success", message: "서로 같은 관계로 합쳤어요" });
              return;
            }
            if (overlap.overlap !== "reverse") {
              worldEditor = { kind: "assertion", id: String(existing.id), mode: "edit", social: true };
              formDirty = false;
              render();
              showActionSaveState({ kind: "info", message: `${existingText}이(가) 이미 있어 그 관계를 열었어요.` });
              return;
            }
            if (creating) return;
          }
          // The ledger key follows the relation; an existing key is kept while the relation's name and party stay the same.
          const keepKey = !creating && form.dataset.originalLabel === relationLabel && form.dataset.originalTarget === relationTarget && form.dataset.originalPredicate;
          body.predicate = keepKey ? form.dataset.originalPredicate : `${relationLabel} · ${relationTarget}`;
          body.value = String(values.value ?? "").trim() || relationPreview(subject, relationTarget, relationLabel, relationKind, mutual);
          body.socialRelation = { target: relationTarget, label: relationLabel, kind: relationKind, direction: mutual ? "mutual" : "directed" };
          body.knownByEveryone = (form.elements.namedItem("relationKnownByEveryone") as HTMLInputElement | null)?.checked ?? false;
          body.knownBy = String(values.relationKnownBy ?? "").split(",").map(value => value.trim()).filter(Boolean);
        }
        const result = await client.request<{ ok: boolean; item?: any }>(`/v1/chats/${chat}/world-state`, { method: creating ? "POST" : "PATCH", body: JSON.stringify(body) });
        if (!result.ok) throw new Error("기록을 저장하지 못했어요.");
        if (!creating && !result.item) throw new Error("저장 후 서버 값을 다시 확인하지 못했어요.");
        if (!creating && kind === "assertion") data.assertions = data.assertions.map((item) => item.id === itemId ? result.item : item);
        if (!creating && kind === "belief") data.beliefs = data.beliefs.map((item) => item.id === itemId ? result.item : item);
        if (!creating && kind === "promise") data.promises = data.promises.map((item) => item.id === itemId ? result.item : item);
        const savedId = String(result.item?.id ?? itemId ?? "");
        await invalidateWorldTranslations(kind, savedId);
        formDirty = false;
        worldEditor = undefined;
        pendingData = undefined; newDataAvailable = false;
        successMessage = creating ? "기록 추가됨" : "기록 저장됨";
      }
      await refresh({ forceApply: mutationForm });
      if (successMessage) showActionSaveState({ kind: "success", message: successMessage });
    } catch (error) {
      const duplicateId = String(error).match(/existingId=([^\s]+)/)?.[1];
      if (duplicateId && form.id === "intimacy-form") {
        intimacyEditor = { id: duplicateId };
        showActionSaveState({ kind: "info", message: "같은 기록이 있어 기존 항목 수정 화면을 열었어요." });
        render();
        return;
      }
      if (form.id === "world-state-form" && String(error).includes("REVERSE_RELATION_EXISTS")) {
        showActionSaveState({ kind: "error", message: "반대 방향으로 같은 관계가 이미 있어요. 그 관계를 서로 같은 관계로 바꿔 주세요." });
        if (duplicateId) { formDirty = false; worldEditor = { kind: "assertion", id: duplicateId, mode: "edit", social: true }; render(); }
        return;
      }
      if (duplicateId && form.id === "world-state-form") {
        formDirty = false;
        worldEditor = { kind: form.dataset.kind as WorldEditor["kind"], id: duplicateId, mode: "edit", social: form.dataset.social === "true" };
        showActionSaveState({ kind: "info", message: "같은 활성 항목이 있어 기존 항목 수정 화면을 열었어요." });
        render();
        return;
      }
      if (form.id === "settings-form") {
        settingsSaving = false;
        addLog(state.logs, "error", `Settings save failed: [오류 원문 제외]`, supportFailure("settings_save", error));
        const attempted = new FormData(form);
        showActionSaveState({ kind: "error", errorReport: formatServerError(error), message: settingsSaveFailureMessage(error, {
          serverUrl: String(attempted.get("serverUrl") ?? state.settings.serverUrl).trim(),
          serverToken: String(attempted.get("serverToken") ?? state.settings.serverToken).trim(),
        }) });
      } else {
        showActionSaveState({ kind: "error", message: errorMessage(error), errorReport: formatServerError(error) });
        if (mutationForm) showActionSaveState({ kind: "error", errorReport: formatServerError(error), message: `저장 실패 · ${errorMessage(error)}` });
      }
      if (form.id !== "settings-form") render();
    } finally {
      if (form.id === "settings-form") {
        settingsSaving = false;
        if (submitButton) submitButton.disabled = false;
        updateTopbar();
      }
      if (mutationForm) state.requestActivityRefresh?.();
      if (mutationForm && form.isConnected) {
        form.removeAttribute("aria-busy");
        if (submitButton) submitButton.disabled = false;
      }
    }
  });

  root.addEventListener("input", (event) => {
    const relationForm = (event.target as HTMLElement).closest<HTMLFormElement>('#world-state-form[data-social="true"]');
    if (relationForm) syncRelationForm(relationForm);
    const input = event.target as HTMLInputElement;
    if (input.dataset.action === 'choose-small-review-source') { attention.handleViewAction(input.dataset.action, input); return; }
    if (input.closest("[data-memory-budget]")) syncMemoryBudgetControls(root);
    if (input.closest("#settings-form")) {syncScopedSettingsControls(root);syncSourcePdfSettings(root);}
    if (setupActions.handleSearch(input)) return;

    // The colour sheet's preview face follows the picker live; saving still goes through submit-form.
    if (input.name === "birthdayMonth" && input.closest(".person-editor")) {
      const day = input.closest("form")?.querySelector<HTMLSelectElement>('[name="birthdayDay"]');
      if (day) {
        const previous = Number(day.value), limit = birthdayMonthDays(Number(input.value)) || 31;
        day.innerHTML = `<option value="">일 없음</option>${Array.from({ length: limit }, (_, i) => `<option value="${i + 1}"${previous === i + 1 ? " selected" : ""}>${i + 1}일</option>`).join("")}`;
      }
    }
    if (input.name === "color" && input.closest("#person-color-form")) input.closest("#person-color-form")?.querySelector<HTMLElement>(".person-color-preview")?.style.setProperty("--pick", input.value);
    if (organizationActions.handleInput(input)) return;
    if (input.matches('#memory-line-form textarea')) { input.style.height="auto"; input.style.height=`${input.scrollHeight}px`; }
    if (input.closest("#calendar-event-form")) {
      const form = input.closest<HTMLFormElement>("#calendar-event-form")!;
      if (input.dataset.action === "calendar-allday-toggle") {
        const timeInput = form.querySelector<HTMLInputElement>('input[name="time"]');
        const timeField = form.querySelector<HTMLElement>(".cal-form__time-field");
        if (timeInput) timeInput.disabled = input.checked;
        if (timeField) timeField.toggleAttribute("data-all-day", input.checked);
      }
      if (input.name === "participant") {
        const anyChecked = form.querySelectorAll<HTMLInputElement>('input[name="participant"]:checked').length > 0;
        const priv = form.querySelector<HTMLInputElement>('input[name="privateToParticipants"]');
        if (priv) {
          priv.disabled = !anyChecked;
          if (!anyChecked) priv.checked = false;
        }
      }
    }
    if (input.closest("#pair-progress-form") || input.closest("#memory-form") || input.closest("#manual-memory-form") || input.closest("#story-overview-form") || input.closest("#intimacy-form") || input.closest("#social-form") || input.closest("#world-state-form") || input.closest("#relationship-form") || input.closest("#anniversary-form") || input.closest("#anniversary-new-form") || input.closest("#detail-access-form") || input.closest("#memory-line-form") || input.closest("#calendar-event-form") || input.closest(".person-editor") || input.closest(".initial-relationship-editor")) syncEditorDirtyState();
    if (input.dataset.action === "people-search") {
      peopleView.query = input.value;
      peopleActions.applySearch();
      return;
    }
    if (input.dataset.action === "relationship-search") {
      relationshipQuery = input.value;
      applyRelationshipSearch();
      return;
    }
    if (input.dataset.action === "data-search") {
      dataActions.applySearch(input.value);
      return;
    }
    if (input.dataset.action === "attention-search") {
      attentionView.query = input.value;
      attention.applySearch();
      return;
    }
    if (input.dataset.action === "social-search") {
      const query = input.value.trim().toLocaleLowerCase();
      let visible = 0;
      root.querySelectorAll<HTMLElement>("[data-social-group]").forEach((group) => {
        let groupVisible = 0;
        group.querySelectorAll<HTMLElement>("[data-social-row]").forEach((row) => {
          const match = !query || Boolean(row.textContent?.toLocaleLowerCase().includes(query));
          row.hidden = !match;
          if (match) groupVisible += 1;
        });
        group.hidden = groupVisible === 0;
        if (query && groupVisible) (group as HTMLDetailsElement).open = true;
        visible += groupVisible;
      });
      const count = root.querySelector<HTMLElement>("[data-social-count]");
      if (count) count.textContent = `${visible}개`;
      const empty = root.querySelector<HTMLElement>("[data-social-search-empty]");
      if (empty) empty.hidden = visible > 0;
      return;
    }
    if (input.id === "story-overview-summary") {
      storyView.overviewDraft = input.value;
      const count = root.querySelector<HTMLElement>("[data-story-overview-count]");
      if (count) {
        const next = storyOverviewCount(input.value, Number(count.dataset.limit) || 0);
        count.textContent = next.text;
        count.classList.toggle("is-over", next.over);
      }
      return;
    }
    if (input.dataset.action === "story-search") {
      storyView.query = input.value;
      applyStorySearch();
      return;
    }
    if (input.id !== "memory-search") return;
    timelineView.query = input.value;
    if(data.timelinePage) {
      scheduleTimelineSearch();
    } else timelineActions.applySearch(data.memories.length);
  });

  root.addEventListener("change", async (event) => {
    const input = event.target as HTMLInputElement;
    if (upgradeEditLocked(input,controlChatLocked)) return;
    if (input.closest("[data-memory-budget]")) syncMemoryBudgetControls(root);
    if (input.closest("#settings-form")) syncScopedSettingsControls(root);
    if (input.name === "characterEnabled") syncChatEnabledControl(root, input.checked);
    if (input.name === "narrationViewpoint") {
      const changed = root.querySelector<HTMLInputElement>('[name="narrationViewpointChanged"]');
      if (changed) changed.value = "true";
    }
    if (input.name === "memoryLanguage") {
      const clearPending = root.querySelector<HTMLInputElement>('[name="clearPendingMemoryLanguage"]');
      if (clearPending) clearPending.value = String(input.value === "inherit");
      const serverValue = root.querySelector<HTMLInputElement>('[name="memoryLanguageServerValue"]');
      if (serverValue) serverValue.value = "";
    }
    if (input.name === "landmarkKind" && input.value === "other") {
      const other = input.closest("form")?.querySelector<HTMLElement>("[data-landmark-other]");
      if (other) other.hidden = !input.checked;
    }
    const relationForm = input.closest<HTMLFormElement>('#world-state-form[data-social="true"]');
    if (relationForm) syncRelationForm(relationForm);
    if (input.name === "stateKind" && input.closest("#world-state-form")) {
      const value = input.value;
      input.closest("form")?.querySelectorAll<HTMLElement>("[data-state-only]").forEach((node) => { node.hidden = !(node.dataset.stateOnly ?? "").split(" ").includes(value); });
      const title = input.closest(".reader")?.querySelector<HTMLElement>(".reader__title[data-title-verb]");
      if (title) title.textContent = `${worldRecordLabel("assertion", { stateKind: value })} ${title.dataset.titleVerb}`;
    }
    if (input.closest("#calendar-event-form")) {
      const form = input.closest<HTMLFormElement>("#calendar-event-form")!;
      if (input.dataset.action === "calendar-allday-toggle") {
        const timeInput = form.querySelector<HTMLInputElement>('input[name="time"]');
        const timeField = form.querySelector<HTMLElement>(".cal-form__time-field");
        if (timeInput) timeInput.disabled = input.checked;
        if (timeField) timeField.toggleAttribute("data-all-day", input.checked);
      }
      if (input.name === "participant") {
        const anyChecked = form.querySelectorAll<HTMLInputElement>('input[name="participant"]:checked').length > 0;
        const priv = form.querySelector<HTMLInputElement>('input[name="privateToParticipants"]');
        if (priv) {
          priv.disabled = !anyChecked;
          if (!anyChecked) priv.checked = false;
        }
      }
    }
    if (input.closest("#pair-progress-form") || input.closest("#memory-form") || input.closest("#manual-memory-form") || input.closest("#story-overview-form") || input.closest("#intimacy-form") || input.closest("#social-form") || input.closest("#world-state-form") || input.closest("#relationship-form") || input.closest("#anniversary-form") || input.closest("#anniversary-new-form") || input.closest("#detail-access-form") || input.closest("#memory-line-form") || input.closest("#calendar-event-form") || input.closest(".person-editor") || input.closest(".initial-relationship-editor")) syncEditorDirtyState();
    if (input.name === "customRuleEnabled") updateRegexRuleSummary();
    if (input.name === "dashboardTheme") {
      document.documentElement.dataset.theme = filmTheme(input.value === "light" ? "light" : "dark");
      return;
    }
    if (input.name === "homeWallpaper") {
      document.documentElement.dataset.wallpaper = input.value;
      return;
    }
    if (input.dataset.action === 'canonical-memory-check' && input instanceof HTMLInputElement) {
      const selection = timelineView.canonicalSelection, key = input.dataset.key ?? '';
      if (!selection) return;
      if (input.checked) selection.add(key); else selection.delete(key);
      render(); return;
    }
    if (input.dataset.action === 'retry-memory-check' && input instanceof HTMLInputElement) {
      const selection=timelineView.retryDeletion;
      if (!selection || selection.busy || !selection.ids.includes(input.dataset.key ?? '')) return;
      if (input.checked) selection.selected.add(input.dataset.key!); else selection.selected.delete(input.dataset.key!);
      render(); return;
    }
    if (input.dataset.action === 'now-check' && input instanceof HTMLInputElement) {
      if (nowView.selectionBusy) return;
      const key=input.dataset.key ?? '';
      if (input.checked) nowView.selection?.add(key); else nowView.selection?.delete(key);
      render(); return;
    }
    if (input.dataset.action === "now-sort") {
      nowSort = input.value === "stale" ? "stale" : "recent";
      render();
      return;
    }
    if (input.dataset.action === "pair-diary-sort") {
      pairActions.applyDiarySort(input.value);
      return;
    }
    if (input.dataset.action === "data-filter") { dataActions.applyFilter(input.value); return; }
    if (input.dataset.action === "select-probe-source" && state.lineageProbe) {
      state.lineageProbe.selectedParentId = input.value || undefined;
      render(); return;
    }
    if (dataActions.acknowledgeDelete(input)) return;
    if (["translationProvider", "translationSlot", "translationServerProvider", "translationServerEndpoint", "translationServerCredentialSource"].includes(input.name)) {
      updateTranslationConnectionControls(root,input.name);
      if (input.name === "translationProvider") void loadGoogleSettingsRecords();
      return;
    }
    if (input.closest('#settings-form')) syncSourcePdfSettings(root);
    if (input.name === "extractionEngine") {
      root.querySelectorAll<HTMLElement>("[data-engine-fields]").forEach((element) => { element.hidden = element.dataset.engineFields !== input.value; });
      const auxiliary = root.querySelector<HTMLSelectElement>('select[name="auxiliaryMode"]');
      const staticModel = root.querySelector<HTMLElement>("[data-static-model]");
      if (staticModel) staticModel.hidden = input.value !== "risu" || auxiliary?.value !== "static";
      return;
    }
    if (input.name === "auxiliaryMode") {
      const staticModel = root.querySelector<HTMLElement>("[data-static-model]");
      const engine = root.querySelector<HTMLSelectElement>('select[name="extractionEngine"]')?.value;
      if (staticModel) staticModel.hidden = engine !== "risu" || input.value !== "static";
      return;
    }
    if(["mcpProvider","mcpEndpoint","mcpCredentialSource"].includes(input.name)) {updateMcpSelectorControls(root,input.name);return;}
    if (input.name === "serverLlmProvider") {
      maskSecretInputs(root);
      const configured = new Set((input.dataset.configuredProviders ?? "").split(",").filter(Boolean));
      const configuredHere = configured.has(input.value);
      const keyStatus = root.querySelector<HTMLElement>("[data-provider-key-status]");
      const keyInput = root.querySelector<HTMLInputElement>('input[name="serverLlmApiKey"]');
      const remove = root.querySelector<HTMLElement>('[data-remove-server-row]');
      if (keyStatus) keyStatus.textContent = configuredHere ? "인증정보 저장됨" : "인증정보 없음";
      if (keyInput) {
        keyInput.value = "";

      }
      if (remove) remove.hidden = !configuredHere;
      updateProviderFields(root, "serverLlm");
      syncSourcePdfSettings(root);
      return;
    }
    if (input.id !== "backup-file" || !input.files?.[0]) return;
    try {
      const bytes = await input.files[0].arrayBuffer();
      input.value = "";
      const response = await client.raw("/v1/import/inspect", { method: "POST", headers: { "Content-Type": "application/zip" }, body: backupRequestBody(bytes) }, 60_000);
      const inspection = await response.json() as any;
      const scope = inspection?.manifest?.scope;
      if (scope === "complete") {
        if (await confirmDashboard("현재 RCM 서버의 모든 기억과 설정을 이 백업으로 교체할까요? 현재 설치의 서버 주소와 토큰은 유지돼요.")) await restoreCompleteBackup(bytes);
        return;
      }
      if (scope !== "chat") throw new Error("지원하지 않는 백업 종류예요.");
      const sourceChatId = inspection?.manifest?.chats?.[0]?.id;
      if (!sourceChatId) throw new Error("백업에서 원래 채팅 ID를 찾지 못했어요.");
      const canTransplant = Boolean(state.current?.chatId && state.current.chatId !== sourceChatId);
      const choice = await chooseChatBackupImport(canTransplant);
      if (choice === "original") await restoreChatBackup(bytes);
      else if (choice === "current") await transplantChatBackup(bytes, sourceChatId);
    } catch (error) { showActionSaveState({ kind: "error", message: errorMessage(error), errorReport: formatServerError(error) }); render(); }
  });

  root.addEventListener("focusout", () => {
    queueMicrotask(() => {
      if (!deferredPageRender || formDirty || hasActiveSelection()) return;
      const page = root.querySelector<HTMLElement>(".page");
      const active = document.activeElement as HTMLElement | null;
      if (page && active && page.contains(active) && active.matches("input, select, textarea")) return;
      render();
    });
  });

  document.addEventListener("selectionchange", () => {
    if (hasActiveSelection() || formDirty) return;
    if (pendingData) {
      data = pendingData;
      pendingData = undefined;
      newDataAvailable = false;
      render();
      return;
    }
    if (pendingTranslationPatches.size) {
      const ids = [...pendingTranslationPatches];
      pendingTranslationPatches.clear();
      for (const id of ids) {
        const memory = data.memories.find((item) => item.id === id);
        if (memory) patchTranslatedMemory(id);
      }
    }
  });

  render();
  await state.setStatusWidgetHidden?.(true);
  try { await risuai.showContainer("fullscreen"); }
  catch (error) {
    await state.setStatusWidgetHidden?.(false);
    throw error;
  }
  // PocketRisu reparents a previously display:none sandbox iframe when showing
  // it. Let Chromium schedule a visible frame before replacing the shell with
  // network-backed content, otherwise the completed render can remain visually
  // stale until the next pointer event even though the DOM is already current.
  await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
  state.dashboardOpen = true;
  state.requestActivityRefresh?.();
  const themeReady = applyDashboardTheme(state.settings.dashboardTheme);
  lastServerActivitySignature = serverActivitySignature();
  lastLiveDataSignature = dashboardLiveDataSignature(state.statusSummary, state.current);
  const toolRegistrationSignature = () => JSON.stringify([state.memoryToolRegistration?.status, state.memoryToolRegistration?.failures]);
  let lastToolRegistrationSignature = toolRegistrationSignature();
  const refreshFromActivity = async () => {
    if (refreshing) { activityRefreshPending = true; return; }
    do {
      activityRefreshPending = false;
      await refresh();
    } while (dashboardOpen && activityRefreshPending);
  };
  let lastTranslationStatsSignature = JSON.stringify(state.translationStats);
  let lastLineageProbe = state.lineageProbe;
  const unsubscribeConnection = subscribeDashboardConnection(state, issue => {
    data = { ...data, connectionIssue: issue, loadedDatasets: issue ? data.loadedDatasets : [] };
  }, () => render(), refreshFromActivity);
  const unsubscribeStatus = subscribeActivity(state, () => {
    if (!dashboardOpen) return;
    const lineageProbeChanged = lastLineageProbe !== state.lineageProbe;
    lastLineageProbe = state.lineageProbe;
    if (currentLineageOperation(state)) { render(); return; }
    const summary = state.statusSummary;
    const busy = !!state.currentJob || (state.serverWorker?.activeCalls ?? 0) > 0 || (summary?.queuedJobs ?? 0) > 0 || (summary?.pendingEmbeddings ?? 0) > 0 || ["queued", "processing"].includes(state.episodeActivity?.status ?? "");
    const nextServerSignature = serverActivitySignature();
    const serverActivityChanged = nextServerSignature !== lastServerActivitySignature;
    const nextLiveDataSignature = dashboardLiveDataSignature(summary, state.current);
    const liveDataChanged = nextLiveDataSignature !== lastLiveDataSignature;
    lastServerActivitySignature = nextServerSignature;
    lastLiveDataSignature = nextLiveDataSignature;
    if (lineageProbeChanged || liveDataChanged && activeTab === "overview") render();
    updateTopbar();
    updateNavBadges();
    if (activeTab === "overview" && renderedDailyMemoryKey !== dailyMemoryKey(data.chatId ?? state.current?.chatId ?? "", new Date())) {
      if(data.homeView)void refresh({forceApply:true});
      else {render();void queueStructuredTranslations();}
    }
    const translationStatsSignature = JSON.stringify(state.translationStats);
    if (translationStatsSignature !== lastTranslationStatsSignature) {
      lastTranslationStatsSignature = translationStatsSignature;
      void readVisibleCacheStats();
      if (activeTab === "operations") render();
    }
    const nextToolRegistrationSignature = toolRegistrationSignature();
    if (nextToolRegistrationSignature !== lastToolRegistrationSignature) {
      lastToolRegistrationSignature = nextToolRegistrationSignature;
      if (activeTab === "operations") render();
    }
    if (!serverActivityChanged && !liveDataChanged) return;
    const recoveryRunning = data.gapRecovery?.results.some(row => ['queued', 'leased'].includes(row.status));
    const resplitRunning = data.jobs.some(job => job.status === 'superseded' && (parseJson<any>(job.payload_json, {}).resplitJobIds ?? []).some((id: string) => data.jobs.some(child => child.id === id && ['queued', 'leased'].includes(child.status))));
    if (liveDataChanged || (activityWasBusy && !busy) || (serverActivityChanged && (activeTab === "settings" || activeTab === 'overview' && (recoveryRunning || resplitRunning)))) void refreshFromActivity();
    activityWasBusy = busy;
  });
  unsubscribeActivity = () => { unsubscribeConnection(); unsubscribeStatus(); };
  await refresh();
  if (activityRefreshPending) void refreshFromActivity();

  if (isServerConfigured(state.settings) && !state.updateDashboardChecked) {
    state.updateDashboardChecked = true;
    await refreshUpdateStatus(state, client, { remote: true, force: true });
    render();
  }
  await themeReady;
  await showCompletedProductReleaseNotice(state);

}
