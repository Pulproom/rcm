export * from "./contracts.js";
export * from "./reconciliation.js";

export { estimateTokenUnits, estimateTokensFromUnits, estimateTokens } from "./token-estimate.js";
export * from "./entity-identity.js";
export * from "./entity-person-fields.js";
export * from "./pair-progress.js";
export * from "./album.js";
export * from "./album-together.js";
export * from "./album-draft.js";
export * from "./album-update.js";
export * from "./album-photo-fit.js";
export * from "./album-pair.js";
export { SHARED_PAST_GUIDANCE } from "./social-memory-guidance.js";
export { withKoreanParticle } from "./korean-particle.js";
export { EntityBirthdaySchema, birthdayMonthDays, type EntityBirthday } from "./birthday.js";
export * from "./state-response-recovery.js";
export * from "./state-writing-format.js";
export * from "./event-writing-format.js";
export { ModelContentValidationError, isModelContentRejection } from "./structured-repair.js";
export { normalizeSearchTokens, augmentSearchText, composeQuerySignals, RISU_CONTINUATION_MARKER } from "./query-signals.js";
export { cleanModelSourceText, modelImageRanges, stripThoughtBlocksText, THOUGHT_BLOCK_PATTERN, thoughtBlockRanges } from "./model-text.js";
export { contiguousSourceRangeSelection } from "./source-range-selection.js";
export { describeModelResponse, type ModelResponseDiagnostic, sanitizeDiagnosticText, CONNECTION_FAILURE_LABELS, connectionFailureReason, isProviderAuthenticationError, RISU_AUXILIARY_AUTH_FAILURE_MESSAGE, type ConnectionFailureCode } from "./support-diagnostics.js";
export { isPermanentProviderError, isProviderContextLimitError, projectRisuAuxiliaryCallDiagnostic, RISU_AUXILIARY_FAILURE_CODES, type RisuAuxiliaryCallDiagnostic } from "./support-diagnostics.js";
export { providerFailureMetadata, auxiliaryUsageMetadata, assertProviderOutputAllowed, type ProviderFailureMetadata } from './support-diagnostics.js';
export { SETTINGS_FAILURE_GUIDANCE, settingsFailureCode, settingsFailureMessage } from './support-diagnostics.js';

export const RCM_API_REVISION = 107;
export {
  RCM_PRODUCT_VERSION,
  RCM_PLUGIN_VERSION,
  RCM_SERVER_VERSION,
  ReleaseChannelSchema,
  ReleaseAssetSchema,
  ReleaseManifestSchema,
  compareNumericVersions,
  type ReleaseChannel,
  type ReleaseManifest,
} from "./release.js";
export { ChatBackupSettingsSchema, StatusClockSettingSchema, normalizeStatusClocks, type StatusClockSource, type StatusClockSetting, type ChatBackupSettings } from "./backup-settings.js";
export { ATOM_RELATION_GUIDANCE } from "./atom-relation-guidance.js";
export { DIALOGUE_SOURCE_FORM_GUIDANCE, KEY_DIALOGUE_SELECTION_GUIDANCE } from "./dialogue-source-guidance.js";
export { ACCESS_BASIS_GUIDANCE, STATE_CLASSIFICATION_GUIDANCE, FIRST_MEETING_GUIDANCE, WHOLE_ATOM_ACCESS_GUIDANCE } from "./state-classification.js";
export { INVALID_MEMORY_REF_MESSAGE, MEMORY_GUIDANCE, memoryGuidanceBlock, initialMemoryGuidanceBlock, sharedPastPacket, withMemoryGuidance, memoryEvidenceKind, sameMemoryLabels } from "./memory-presentation.js";
export { INITIAL_CALIBRATION_MEMORY_KEY_PREFIX, isInitialCalibrationMemory, isRecognitionMemory } from "./memory-origin.js";
export { MemoryGroupingResultSchema, MEMORY_GROUP_INPUT_TOKENS, groupingSystemPrompt, planGroupingInputs, validateGroupingResult, type MemoryGroupingResult, type GroupInputUnit, type GroupInputStage } from "./memory-grouping.js";
export { auxiliaryInputBudgetMessage, auxiliaryRepairTooLargeError, AUXILIARY_REPAIR_TOO_LARGE_MESSAGE, consumeAuxiliaryRepair, measureAuxiliaryPrompt, splitAuxiliarySource, type AuxiliaryPromptBudget, type AuxiliaryPromptMeasurement } from "./auxiliary-budget.js";
export { resolveAuditSourceReferences } from "./source-references.js";
export { buildSourceUnits, findAtomicDisplaySpans, joinSplitEmphasisQuote, resolveSourceQuote, sourceRangeIsVisible, dialogueSourceMatches, dialogueMessageMatches, preferAssistantDialogueSources, rescueDialogueEvidence, resolveModelSourceReferences, resolveDirectDialogueEvidence, inspectSourceReferences, validSourcePassageAccess, optionalSourceSelectorsOnly, sourceRepairMessages, applySourceRepairs, type SourceUnit, type SourceUnitBuildOptions, type SourceReferenceIssue } from "./source-references.js";
export { segmentSentences, type SentenceSegment } from "./sentence-segmentation.js";
export { planExtractionFieldRepair, applyExtractionFieldRepair, type ExtractionFieldRepair } from "./extraction-field-repair.js";
export { applySourceAccessPatch, validateSourceRecoveryPatch } from "./source-access-patch.js";
export { planSourceAccessRepair, applySourceAccessRepair, type SourceAccessRepairPlan } from "./source-access-repair.js";
export { validateStorySpineConsolidation, type StorySpineValidationContext } from "./story-spine-validation.js";
export { prepareAuxiliaryText, stripModelImageTags } from "./model-text.js";
export { MODEL_OUTPUT_TRUNCATED_MESSAGE, modelOutputTruncatedError, isStructuredOutputTruncated, normalizeStructuredModelOptionals, parseStructuredModelJson, StructuredJsonSyntaxError, type StructuredJsonParseResult, type StructuredJsonRepair } from "./structured-json.js";
export {
  INITIAL_AFFECTION_LEVELS,
  INITIAL_INTENSITY_LEVELS,
  INITIAL_INTIMACY_LEVELS,
  INITIAL_TRUST_LEVELS,
  INTENSITY_RELATIONSHIP_BASELINE_VALUES,
  ITEM_ACCESS_BASIS_VALUES,
  KEY_DIALOGUE_KIND_VALUES,
  MEMORY_DETAIL_KIND_VALUES,
  PHYSICAL_INTIMACY_ACT_VALUES,
  RELATIONSHIP_TREND_VALUES,
  SIGNED_RELATIONSHIP_BASELINE_VALUES,
} from "./structured-contract-values.js";
export { buildAuxiliaryRepairMessages, structuredJsonShapeDiagnostic, structuredValidationDiagnostic, isUnchangedStructuredRepair, validateStructuredRepairOrRegenerate, structuredJsonErrorWindow, type AuxiliaryRepairMessage, type AuxiliaryRepairRequest } from "./structured-repair.js";
export { canonicalizeSourceText, defaultCanonicalizationPolicy, imageComparisonText, isImageOnlySourceChange, sourceComparisonText, selectGigaTransTranslation, stripYumiTransportComments, validateCanonicalRemovalRule, type CanonicalizationPolicy, type CanonicalRemovalRule } from "./normalization.js";
export { STORY_TIME_GUIDANCE, formatStoryTime, compareParsedStoryTimes, compareStoryTimes, normalizeStoryTime, parseStoryTime, structuredStoryTimeEnd, storedStoryTimeEnd, storedStoryTimeHasClock, type ParsedStoryTime } from "./story-time.js";
export * from "./scene-order.js";
export * from "./quiz.js";

export { MAX_MEMORY_BUDGET, MemoryBudgetPresetSchema, type MemoryBudgetPreset } from "./memory-budget.js";

export { readSourceTransport, sourcePdfUnavailable, sourcePdfGeometry, sourcePdfAdvance, layoutSourcePdf, type SourcePdfSettings, type SourceTransport } from './source-pdf.js';

export { renderMcpAnswer, unrepeatedMcpEvidence, mcpSourcePresentation, type McpEvidence, type McpQuestionAnswer, type McpSourceMetadata, type McpSourceRange } from "./mcp-answer.js";

export { projectMemoryScene, renderMemoryScene, povSlots, isAuthorCard, emitsMemoryPlot, type MemoryScene, type CardRenderOptions } from "./memory-scene.js";

export { AUXILIARY_CENSORSHIP_RELAXATION, withAuxiliaryStoryFraming, ROLEPLAY_ARCHIVE_FRAMING, SOCIAL_MEMORY_GUIDANCE, PHYSICAL_CONTACT_GUIDANCE, OBSERVATION_CAUSE_GUIDANCE } from "./social-memory-guidance.js";
export { MEMORY_ADDITION_GUIDANCE, memoryAdditionRequestGuidance, validateMemoryAdditionRequestOutcome, memoryAdditionUserNote, memoryAdditionStopsAfterEvents } from "./memory-addition-guidance.js";
export type { GapRecoveryHole, GapRecoveryQueue, GapRecoveryStatus, AlwaysInjectEstimate } from './memory-maintenance.js';

export { ANNIVERSARY_KINDS, DEFAULT_ALWAYS_INJECT_KINDS, landmarkAlwaysInjected } from "./landmark-injection.js";

export * from "./reference-translation.js";
export { sourceRecoverySummary, type SourceRecoveryMetadata } from "./source-recovery.js";

export { JOB_KIND_VALUES, JOB_PIPELINE_STAGE_VALUES, WORKER_PHASE_VALUES, AUXILIARY_PURPOSE_VALUES, JOB_TRIGGER_VALUES, JOB_TRIGGER_LABELS, OPERATION_LABELS, operationLabel, type JobKind, type JobPipelineStage, type WorkerPhase, type AuxiliaryPurpose, type JobTrigger } from "./operation-labels.js";

export * from "./occasions.js";

export * from "./album-presentation.js";

export * from "./relationship-flow.js";
export * from "./album-bond.js";
export * from "./album-photos.js";
export { formatPromiseTime, storedTimeOccasion, type PromiseFirstMade } from './promise-time.js';

export { normalizeAndValidateSetupEvidence } from "./setup-evidence.js";
export { applyExtractionAuditPatchToDraft } from "./audit-patch.js";

export { NARRATOR_ARCHIVE_HOLDER, scopeOf, scopeRelation, includesPerson, isException, plotKnowers, headerScopeText, standaloneScopeText, lineScopeTag, secretTargets, formatTagNames, boundedNarrationName, viewpointUnknownTag, narrationLine, NARRATION_NAME_MAX_CHARACTERS, type KnowledgeScope } from "./knowledge-scope.js";

export { escapeMemoryText, escapeMemoryAttribute } from "./memory-escaping.js";

export { normalizeAuxiliaryShape, AuxiliaryShapeDiagnosticSchema, type AuxiliaryShapeDiagnostic, type AuxiliaryShapeContext } from "./auxiliary-shape.js";
export { normalizeAuxiliaryResponse } from "./auxiliary-response-shape.js";
export { estimateBackfillCalls } from './backfill-estimate.js';
export {
  MAX_MERGEABLE_SCENES,
  SceneMergeRequestSchema,
  SceneMergeSynthesisSchema,
  isMergeableScene,
  validateContiguousSceneMerge,
  sceneMergeSystemPrompt,
  type SceneMergeSynthesis,
  type MergeableSceneCandidate,
  type ContiguousSceneMergeValidation,
} from "./scene-merge.js";
export * from './canonical-prose.js';
export * from './calendar.js';
export { dashboardHomeMemory } from './dashboard-home.js';
export type { ProcessingModel, ProcessingTotals, ProcessingCall, ProcessingStage, ProcessingJob, ProcessingUnit, ProcessingTranslationDay, ProcessingHistory } from './processing-history.js';
export { processingRunId, PROCESSING_BATCH_TYPES, processingStageOrder, sumProcessingTotals } from './processing-history.js';

export * from './dashboard-model.js';
export * from './dashboard-pairs.js';
export * from './dashboard-pair-records.js';
export * from './dashboard-holidays.js';
export * from './daily-memory.js';
export * from './dashboard-calendar.js';
export * from './dashboard-timeline.js';
export * from './dashboard-records.js';
export * from './dashboard-now.js';
export * from './dashboard-home-pairs.js';
export * from './dashboard-story.js';
export * from './dashboard-view.js';
export {buildSceneLog,storyWeekday,type SceneChip,type SceneCard,type SceneDay} from './dashboard-scene-log.js';
export {dashboardPeople,dashboardPersonNames,matchPersonaEntity} from './dashboard-people.js';
export {buildCast,type CastMember} from './dashboard-cast.js';

export * from './translation-cache.js';
export * from './dashboard-translations.js';

export * from "./memory-compression.js";

export { LETTER_OCCASIONS, type LetterOccasion, type ChristmasLetter, type LetterHeader, type LetterContext } from "./christmas-mail.js";
