import type { PrepareClientTimings } from "./api-client.js";
import type { InjectedScene, TurnSearch } from "./turn-delivery.js";
import type { CanonicalizationPolicy, ChatLineageHint, ExtractionEngine, LineageProbeResponse, MemoryBudgetPreset, MemoryLanguage, MemoryToolOpportunity, MessageHostVisibility, ResolvedSetupProjection, RpProfile, SearchQuerySignal, ServerWorkerStatus, TurnPrepareResponse } from "@rcm/shared";
import type { ServerConnectionIssue } from "./connection.js";

export type AuxiliaryMode = "main" | "memory" | "otherAx" | "static";
export type TranslationProvider = "google" | "risu" | "server";
export type TranslationDisplay = "ko" | "en";
export type DashboardTheme = "dark" | "light";
export type HomeWallpaper = "bloom" | "ocean" | "sage" | "sunset" | "cinema" | "mono";

/** Numeric observations only; source sizes are UTF-16 code units, never content. */
export interface ContextReadTimings {
  count: number;
  totalMs: number;
  hostChatReadMs: number;
  descriptorComparisonMs: number;
  loreDatabaseReadMs: number;
  messageSourceResolutionMs: number;
  visibilityMs: number;
  messageCount: number;
  sourceChars: number;
  estimatedSourceTokens: number;
}

export interface ChatScopeTiming {
  stage: "initial" | "source_head" | "retry_setup_projection" | "retry_setup_capture" | "context" | "setup_projection" | "setup_capture" | "before_prepare" | "prepare_response" | "prepared_response" | "prepare_error" | "before_apply";
  totalMs: number;
  hostChatReadMs: number;
  hashingMs: number;
  fullHostChatReads: number;
}

export interface AutomaticInjectionTimings {
  /** Monotonic span with the widget's start/end boundaries. */
  totalMs: number;
  /** Exact wall-clock value computed by finishTiming for the widget. */
  floatingElapsedMs?: number;
  preflightMs: number;
  sourceHeadMs: number;
  contextRead: ContextReadTimings;
  chatScopeChecks: { count: number; totalMs: number; hashingMs: number; fullHostChatReads: number; calls: ChatScopeTiming[] };
  assertCurrentRequest: { count: number; totalMs: number; hashingMs: number };
  setupProjectionMs: number;
  setupCaptureMs: number;
  turnKeyHashMs: number;
  prepareRequestBuildMs: number;
  prepareRequestMs: number;
  postResponseChecksMs: number;
  /** All awaited registration calls, including preflight removal. */
  toolRegistrationMs: number;
  packetApplyMs: number;
}

export interface PluginSettings {
  settingsRevision: number;
  serverUrl: string;
  serverToken: string;
  defaultChatEnabled: boolean;
  characterEnabled: Record<string, boolean>;
  chatEnabled: Record<string, boolean>;
  lineageSettingsFrom: Record<string, string>;
  chatCatchUpPending: Record<string, boolean>;
  workerPaused: boolean;
  workerAttention?: { at: number; message: string };
  statusWidgetPosition?: { left: number; top: number };
  statusWidgetVisible?: boolean;
  majorAlerts?: boolean;
  incidentCursor?: number;
  incidentServerUrl?: string;
  quizEnabled?: boolean;
  defaultMemoryLanguage: MemoryLanguage;
  defaultExtractionGroupTurns: number;
  defaultIncludeUserMessages: boolean;
  defaultMemoryOnlyInjection: boolean;
  defaultPairProgress: boolean;
  defaultUpcomingOccasions: boolean;
  defaultProfile: RpProfile;
  profiles: Record<string, RpProfile>;
  statusClock: Record<string, import("@rcm/shared").StatusClockSetting>;
  /** Canonical name; empty string records an explicit omniscient choice for inheritance. */
  narrationViewpoint: Record<string, string>;
  /** Opaque downgrade data: preserve unchanged; never use for author retrieval or narration. */
  perspectives: Record<string, string[]>;
  detectedPerspectives: Record<string, string[]>;
  includeUserMessages: Record<string, boolean>;
  memoryOnlyInjection: Record<string, boolean>;
  upcomingOccasions: Record<string, boolean>;
  pairProgress: Record<string, boolean>;
  sourceProtectionTurns: number;
  editProtectionTurns: number;
  historyCutEnabled: boolean;
  /** Whole-request token limit for the history cut; undefined follows Risu maxContext minus maxResponse. */
  historyCutTokens?: number;
  canonicalizationPolicy: CanonicalizationPolicy;
  extractionGroupTurns: Record<string, number>;
  memoryLanguages: Record<string, MemoryLanguage>;
  backfillApproved: Record<string, boolean>;
  serverInstances: Record<string, string>;
  auxiliaryMode: AuxiliaryMode;
  extractionEngine: ExtractionEngine;
  postExtractionReview: boolean;
  staticModel: string;
  translationProvider: TranslationProvider;
  translationSlot: AuxiliaryMode | "translate";
  translationModel: string;
  translationMaxOutput: number;
  translationServerModel: string;
  translationServerMaxOutput: number;
  translationTemperature: number;
  translationThinking: import("@rcm/shared").ThinkingLevel;
  translationUseCardNote: boolean;
  translationUseLoreNote: boolean;
  translationLoreNoteName: string;
  translationBackground: boolean;
  translationDisplay: TranslationDisplay;
  autoTranslate: boolean;
  dashboardTheme: DashboardTheme;
  dashboardSkin: "phone";
  homeWallpaper?: HomeWallpaper;
  homeWidgets?: Partial<Record<"calendar" | "chapter" | "pairs" | "recent" | "sent" | "processing", boolean>>;
  christmasSnow: boolean;
  defaultMemoryBudget: MemoryBudgetPreset;
  memoryBudgets: Record<string, MemoryBudgetPreset>;
  mcpCap: number;
  memoryToolsEnabled: boolean;
  storyOverviewBackups: Record<string, { summary: string; groupId: string; startOrdinal: number; endOrdinal: number; savedAt: number }>;
}

export interface CachedChatState {
  memoryEpoch?: string;
  serverInstanceId?: string;
  stableAnchors: string;
  lastPacket: string;
  lastRevision: number;
  lastPreparedAt: number;
  lastInjectionManifest?: NonNullable<TurnPrepareResponse["injectionManifest"]>;
  /** Clarity and attached detail counts of the scenes in that manifest. */
  lastInjectionScenes?: InjectedScene[];
  lastInjectionStateSnapshots?: TurnPrepareResponse["stateSnapshots"];
  /** Memory-tool searches the model ran since that injection. */
  lastInjectedTokens?: number;
  lastInjectionAt?: number;
}

export interface RuntimeLog {
  event?: import("./support-diagnostics.js").SupportEvent;
  detail?: string;
  diagnostic?: import("./support-diagnostics.js").SupportDiagnostic;
  /** Development builds only: numeric dashboard phase timings. */
  timing?: import("./support-diagnostics.js").DashboardTimingLog;
  at: number;
  level: "info" | "warn" | "error";
  message: string;
}

export type { TimingEvent } from "./timing.js";

export interface CurrentContext {
  pocketSlotEnabled?: boolean;
  chatId: string;
  chatTitle: string;
  chatTitles?: Record<string, string>;
  characterId: string;
  characterName: string;
  storyNow?: import("@rcm/shared").StoryNow;
  narrationViewpoint?: string;
  identityHints: {
    userPersonaName?: string;
    hostCharacterName?: string;
    recentSpeakerNames: string[];
    cachedPerspectives: string[];
  };
  chat: any;
  profile: RpProfile;
  includeUserMessages: boolean;
  memoryOnlyInjection?: boolean;
  upcomingOccasions?: boolean;
  pairProgress?: boolean;
  sourceProtectionTurns?: number;
  editProtectionTurns?: number;
  canonicalizationPolicy?: CanonicalizationPolicy;
  extractionGroupTurns: number;
  memoryLanguage: MemoryLanguage;
  memoryLanguageSource?: "chat" | "default";
  sourceMessageCount: number;
  sourceActiveMessageCount: number;
  /** Local dashboard metadata only; never sent as a server/API field. Risu time is epoch milliseconds. */
  sourceMessageTimes?: Array<{ id: string; ordinal: number; time: number }>;
  estimatedSourceTokens: number;
  snapshotScope: "full" | "tail";
  hostIdentity?: import('@rcm/shared').TurnPrepareRequest['hostIdentity'];
  sourceSnapshot?: import('@rcm/shared').TurnPrepareRequest['sourceSnapshot'];
  snapshot: Array<{ id: string; role: "user" | "assistant" | "system"; content: string; ordinal: number; time?: number; generationId?: string; sourceKind: "risu_display" | "yumi_model"; disabled: boolean }>;
  messageVisibility?: Array<{ id: string; ordinal: number; visibility: MessageHostVisibility; role?: "user" | "assistant" | "system"; contentHash?: string; displayContentHash?: string }>;
  lineageHint?: ChatLineageHint;
  staticProjection: { hash: string; characterName: string };
  query: string;
  querySourceHash?: string;
  querySignals: SearchQuerySignal[];
  serverInstanceId?: string;
  backfillApproved: boolean;
  postExtractionReview?: boolean;
}

export type DashboardContext = Omit<CurrentContext, "chat" | "estimatedSourceTokens" | "snapshotScope" | "snapshot" | "lineageHint" | "staticProjection" | "query" | "querySignals"> & { estimatedSourceTokens?: number; snapshot?: never; snapshotScope?: never };

export interface RuntimeState {
  settings: PluginSettings;
  quizSupported?: boolean;
  quizSynced?: { chatId: string; enabled: boolean };
  cache: Record<string, CachedChatState>;
  /** First kept chat message ID per chat for the cache-friendly history cut. */
  historyCutAnchors?: Record<string, string>;
  historyCutHint?: {
    chatId: string; requestId: string; beforeId?: string; replyId?: string;
    forecast: import("./history-cut.js").CutForecast;
  };
  logs: RuntimeLog[];
  replyTimings?: import("./support-diagnostics.js").ReplyTiming[];
  prepareFailures?: import("./prepare-diagnostics.js").PrepareFailure[];
  prepareFailuresStorageError?: boolean;
  memoryToolRegistration?: {
    status: "unavailable" | "pending" | "registered" | "retrying" | "paused" | "disabled";
    at: number;
    failures: number;
  };
  current?: CurrentContext | DashboardContext;
  /** Identity already read by normal context sync; diagnostics only verify selection indices. */
  hostChatIdentity?: { characterIndex: number; chatIndex: number; chatId: string };
  lastPrepare?: TurnPrepareResponse;
  chatOpen?: { key: string; pending?: Promise<void>; resolved?: boolean };
  lineageOperation?: { chatId: string; serverUrl?: string; kind: "open" | "select" | "transfer"; status: "running" | "failed"; error?: string; parentChatId?: string; previousLineage?: import("@rcm/shared").ChatLineageStatus };
  statusScope?: { chatId: string; serverUrl: string };
  statusStale?: boolean;
  lastResolvedSetup?: { chatId: string; projection: ResolvedSetupProjection };
  activeMemoryLanguages?: Record<string, MemoryLanguage>;
  automaticTurnPacket?: {
    turnKey: string;
    chatId: string;
    referenceTurnKey: string;
    sourceInputs: ReturnType<typeof import("./context.js").readMessageSourceInputs>;
    sourceHashes: CurrentContext["messageVisibility"];
    storyNow?: import("@rcm/shared").StoryNow;
    narrationViewpoint?: string;
    memoryOnlyInjection?: boolean;
  upcomingOccasions?: boolean;
  pairProgress?: boolean;
    requestedBudget: number;
    promptSourceMessageIds: string[];
    historyCutBridges?: import("@rcm/shared").TurnPrepareRequest["historyCutBridges"];
    latestMessageId?: string;
    response: TurnPrepareResponse;
  };
  lastInjection?: {
    turnKey: string;
    chatId: string;
    packet: string;
    requestedBudget: number;
    preparedTokens: number;
    injectedTokens: number;
    removedTokens: number;
    historyCut?: { thresholdTokens: number; estimatedTokens: number; removedMessages: number; moved: boolean; roomTurns?: number };
    reused: boolean;
    prepareElapsedMs?: number;
    prepareTimeoutMs?: number;
    prepareClientTimings?: PrepareClientTimings;
    injectionTimings?: AutomaticInjectionTimings;
    packetApplyMs?: number;
    memoryToolRegistrationMs?: number;
    memoryToolRegistration?: "not_run" | "completed" | "failed";
    traceDelivery?: { eventId: string; requestId: string; status: "queued" | "succeeded" | "failed"; startedAt: number; elapsedMs?: number; error?: string };
    prepareRequestId?: string;
    prepareOutcome?: "fresh" | "reused" | "timeout" | "error" | "skipped";
    prepareError?: string;
    /** Client-side checkpoints used to distinguish server preparation from delivery. */
    clientStages?: {
      response: "received" | "not_received" | "not_requested";
      body: "read" | "not_read" | "failed";
      json: "parsed" | "failed" | "not_parsed";
      schema: "parsed" | "failed" | "not_parsed";
      packet: "injected" | "omitted";
      registration: "not_run" | "completed" | "failed";
      diagnostic: "queued" | "not_queued";
    };
    omitted: boolean;
    omissionReason?: "marker_absent" | "empty_packet" | "injection_budget" | "budget_zero" | "no_memories" | "unresolved_perspective" | "no_relevance";
    /** True when the provider request was rejected before dispatch. */
    blocked?: boolean;
    blockReason?: string;
    /** Whether the common interpretation guidance reached the model this turn. */
    guidanceInjected?: boolean;
    /** Whether the packet contained a record beyond the common guidance. */
    evidenceInjected?: boolean;
    manifest: NonNullable<TurnPrepareResponse["injectionManifest"]>;
    stateSnapshots?: TurnPrepareResponse["stateSnapshots"];
    at: number;
  };
  lastPromptValidation?: {
    chatId: string;
    status: "marker_present" | "existing_context" | "opening_omitted" | "marker_missing" | "disabled";
    at: number;
  };
  modelRequestEpoch?: number;
  unloaded?: boolean;
  mainRequest?: { id: string; signal: AbortSignal; preparing: boolean; cancel: () => void };
  pendingPrepare?: { requestId: string; chatId: string; startedAt: number; visible: boolean; choose: (choice: "omit" | "block") => void };
  upgradeBlocked?: {chatId:string;lock:import('./api-client.js').UpgradeLock};
  writingLetter?: boolean;
  runningRisuRecall?: boolean;
  activeModelRequest?: {
    chatId: string; characterId?: string; requestId?: string; turnKey?: string; referenceTurnKey?: string;
    latestMessageId?: string; promptSourceMessageIds?: string[]; mcpRequestTimeoutMs?: number;
    startedAt?: number; packet?: string; plannedTools?: string[];
  };
  mainGeneration?: {
    id: string; chatId?: string; expiresAt: number; resume: () => void;
    observe: (chatId: string | undefined, chat: any, hashes?: Array<{ id: string; displayContentHash?: string }>) => void;
    sources?: Map<string, { role: string; generationId?: string; visibility: string; hash?: string }>;
    streamingSeen?: boolean; outputId?: string; activitySignature?: string;
    lastStreaming?: boolean;
  };
  mainGenerationTimer?: ReturnType<typeof setTimeout>;
  mainGenerationWaiters?: Set<() => void>;
  retryCounts: Record<string, number>;
  workerId: string;
  idleTimer?: number;
  postResponseTimer?: number;
  pendingOutputSyncChatId?: string;
  pendingOutputSyncRequestId?: string;
  serverHeartbeatTimer?: number;
  requestWorkerHeartbeat?: () => void;
  leaseHeartbeatTimer?: ReturnType<typeof setInterval>;
  statusWidgetTimer?: number;
  setupAttention?: Record<string, { completedTurns: number; lastRequestId?: string; counting?: Promise<void> }>;
  activityTimer?: number;
  requestActivityRefresh?: () => void;
  dashboardOpen?: boolean;
  updateNextCheckAt?: number;
  updateLocalRecheckAt?: number;
  updateDashboardChecked?: boolean;
  updateCheckPromise?: Promise<RuntimeState["updateStatus"] | undefined>;
  updateApplying?: { targetVersion: string; startedAt: number; error?: string };
  updateStatus?: {
    configured: boolean;
    channel: "stable";
    currentServerVersion: string;
    apiRevision: number;
    checkedAt?: string;
    available: boolean;
    latestVersion?: string;
    latestPluginVersion?: string;
    latestServerVersion?: string;
    latestReleaseNotes?: string;
    minimumPluginVersion?: string;
    minimumServerVersion?: string;
    notesUrl?: string;
    pluginUrl?: string;
    canStageServer: boolean;
    canApplyAutomatically?: boolean;
    stagedVersion?: string;
    restartRequired?: boolean;
    error?: string;
  };
  workerBusy: boolean;
  currentJob?: { id: string; chatId: string; attempt: number; sourceMessageCount: number; sourceTurnCount?: number; startedAt: number; kind?: string; sourceRecovery?: boolean; sourceRecoveryMetadata?: import("@rcm/shared").SourceRecoveryMetadata; phase?: Exclude<import("@rcm/shared").WorkerPhase, "idle" | "faulted" | "paused"> };
  serverWorker?: ServerWorkerStatus;
  statusSummary?: {
    upgrade?: import('./api-client.js').UpgradeStatus;
    queuedJobs: number; failedJobs: number; blockingFailedJobs?: number; advisoryFailedJobs?: number; pendingReviews: number; pendingReconciliations?: number;
    waitingForAssistant?: number; bufferedMessages?: number; bufferedTurns?: number; bufferedSourceTokens?: number;
    extractionGroupTurns?: number; recoverableMessages?: number; historicalBackfillMessages?: number;
    ingestionState?: "historical_pending" | "managed" | "cleared"; pendingEmbeddings: number; failedEmbeddings: number; embeddingError?: string; embeddingRetryAt?: number;
    auxiliaryAuthFailed?: boolean;
    modelResponseDiagnostic?: import("@rcm/shared").ModelResponseDiagnostic;
    lastJobSourceRecovery?: import("@rcm/shared").SourceRecoveryMetadata;
    progress?: ActivityProgress;
    initialCalibration?: InitialCalibrationActivity;
    lineage?: import("@rcm/shared").ChatLineageStatus;
    episode?: EpisodeActivity | null;
  };
  episodeActivity?: EpisodeActivity | null;
  translationStats?: { calls: number; items: number; tokens?: number; lastError?: string };
  translationBackgroundRunning?: boolean;
  translationActivity?: { pending: number; error?: string };
  activitySubscribers?: Set<(summary: RuntimeState["statusSummary"]) => void>;
  activityRevision?: number;
  statusSummaryRevision?: number;
  activityReady?: boolean;
  activityStatusError?: string;
  serverConnectionIssue?: ServerConnectionIssue;
  serverConnectionFailureCount?: number;
  serverConnectionLastFailureAt?: number;
  heartbeatOutage?: { failures: number; firstFailureAt: number };
  connectionOutageNotified?: boolean;
  notifyConnectionOutage?: () => void;
  publishActivity?: () => void;
  publishStatusSummary?: () => void;
  refreshStatusWidget?: () => void;
  refreshQuizWidget?: () => Promise<void>;
  syncMemoryToolRegistration?: (enabled: boolean) => Promise<void>;
  restoreMemoryToolDiscoveryRegistration?: () => Promise<void>;
  setStatusWidgetHidden?: (hidden: boolean) => Promise<void>;
  /** Latest turn only: MCP questions and exact delivery responses, never serialized. */
  lastTurnSearches?: { chatId: string; turnKey: string; calls: TurnSearch[] };
  mcpTurnKey: string;
  mcpTraceCalls?: number;
  mcpReturnedMemoryIds?: string[];
  mcpReturnedMemorySignatures?: string[];
  mcpReturnedAtomKeys?: string[];
  mcpReturnedSourceRanges?: import("@rcm/shared").McpSourceRange[];
  mcpGuidanceDelivered?: boolean;
  retrievalTraceEnabled?: boolean;
  memoryToolAvailability?: Record<string, boolean>;
  memoryToolOpportunity?: { chatId: string; turnKey: string; referenceTurnKey: string; requestId?: string; value: MemoryToolOpportunity };
  memoryToolExposureKeys?: Record<string, boolean>;
  lastPromptSourceMessageIds?: string[];
  internalModelCalls?: Set<string>;
  risuConnectionTestRunning?: boolean;
  timingEvents?: import("./timing.js").TimingEvent[];
  openDashboard?: () => void;
  dashboardFocusSettings?: "model" | "embedding";
  /** Set by the chip's quiz before openDashboard: the memory the dashboard opens on. */
  dashboardFocusMemoryId?: string;
  lineageProbe?: { key: string; status: "checking" | "ready" | "failed"; result?: LineageProbeResponse; selectedParentId?: string; error?: string };
}

export interface ActivityProgress {
  manualRetry?: boolean;
  excludedMessages?: number;
  processedMessages: number;
  totalMessages: number;
  processedGroups: number;
  totalGroups: number;
  failedGroups: number;
  memories: number;
  details: number;
  pendingRelationshipPairs: number;
  pendingRelationshipProjectionJobs: number;
  processedTasks?: number;
  totalTasks?: number;
  failedTasks?: number;
  activeStage?: string;
  activeGroupOrdinal?: number;
  activeGroupTotal?: number;
  retryAttempt?: number;
  retryMax?: number;
  ledgerProcessed?: number;
  ledgerTotal?: number;
  ledgerFailed?: number;
  downstreamWaiting?: boolean;
  relationshipProcessed?: number;
  relationshipTotal?: number;
  relationshipFailed?: number;
  storyProcessed?: number;
  storyTotal?: number;
  storyPending?: number;
  storyFailed?: number;
  llmCalls?: number;
  repairCalls?: number;
  runComplete?: boolean;
  acknowledged?: boolean;
  backfillRunId?: string;
}

export interface InitialCalibrationActivity {
  job?: { id: string; phase: "waiting" | "running" | "retrying" };
  status: "unseeded" | "awaiting_setup" | "queued" | "awaiting_confirmation" | "ready" | "failed" | "inherited" | "skipped";
  origin?: "new_root" | "cold_start" | "inherited";
  confirmationRequired: boolean;
  locked: boolean;
  lastError?: string;
  updatedAt?: number;
}

export interface EpisodeActivity {
  id: string;
  status: "holding" | "queued" | "processing" | "failed";
  startOrdinal: number;
  endOrdinal?: number;
  sourceTokens: number;
  messageCount: number;
  turnCount: number;
  lastError?: string;
}
