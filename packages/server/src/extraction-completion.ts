import { assertUpgradeJobWritable } from './upgrade-lock.js';
import { assertUpgradeJobSource } from './upgrade-run.js';
import { deletedMemoryKeys } from './user-deletions.js';
import { episodeMemoryKeys } from "./regeneration-items.js";
import { refreshEpisodeRegenerationPreview } from "./regeneration.js";
import { ModelContentValidationError } from "@rcm/shared";
import { recordSmallReviews, storedReviewParents, ingestReviewedDialogue, finishSmallReviewRetry, readSmallReviews } from "./small-review.js";
import { recordAuditAdditionDrops } from "./extraction-audit.js";
import type { JobTrigger } from "@rcm/shared";
import { maybeEnqueueQuiz } from "./quiz.js";
import { completeMemoryAddition } from './memory-addition.js';
import { ExtractionAggregateSchema, normalizeRecognitionReferences, validSourcePassageAccess, validateSourceRecoveryPatch } from "@rcm/shared";
import { storeSourcePassages } from "./source-evidence.js";
import { ExtractionResultSchema, type ExtractionAuditSubmission, type ExtractionDraftResult, type ReconciliationSubmission, type StructuredIssue } from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { applyMemoryRecallObservations, dedupeKeyDialogues, ingestExtraction, normalizeGeneratedCardShapes, isolateExtractionSources, isolateMemoryIdentityCollisions, validateDialogueEvidence, normalizePromiseMemoryAssociations, validateExtractionSources } from "./ingest.js";
import { markJobComplete, recordSourceRecoveryOutcome } from "./jobs.js";
import { appendJobStateDrops } from "./job-progress.js";
import { applyExtractionAuditPatch, blockingAuditFamily, recordExtractionAudit, resolveAuditAttempts } from "./extraction-audit.js";
import { socialOnlyResult } from "./social-knowledge.js";
import { flushRelationshipProjectionQueue, queueLaggingRelationshipProjections } from "./relationship-projections.js";
import { fingerprintMatches, extractionContinuationProgress, type SourceFingerprintItem } from "./source-fingerprint.js";
import { lockInitialCalibration } from "./initial-calibration.js";
import { maybeEnqueueStorySpine } from "./story-spine.js";
import { applyReconciliation, prepareReconciliation } from "./reconciliation.js";
import { remapReconciliationReviews } from "./reconciliation-items.js";
import { enqueueFinalLedgerConsistency } from "./ledger-consistency.js";
import { inspectDraftEvidence, rescueDraftDialogues } from "./evidence-review.js";
import { buildEntityIdentityResolver } from "./entities.js";
import type { RecallAtomReference } from "./atom-relations.js";
import { extractionMemoryKeyMap, remapExtractionMemoryKeys } from "./extraction-memory-keys.js";
import { finishStateExtraction, usesStateExtraction, recordStateObservationDrops, type StateObservationDrop } from "./state-extraction.js";
import { recordSeedResolutionDrops, type SeedResolutionDrop } from "./story-seeds.js";

export interface DialogueRecoveryCandidate {
  /** A stable key for one frozen candidate, independent of repaired source IDs. */
  ref: string;
  parentMemoryId?: string;
  dialogue: NonNullable<ExtractionDraftResult["memories"][number]["keyDialogues"]>[number];
}

export class ExtractionValidationError extends ModelContentValidationError {
  readonly code = "EXTRACTION_SOURCE_INVALID";
  readonly summary = "기억 후보의 필수 출처를 확인할 수 없어 작업을 저장하지 못했어요.";
  readonly issues: StructuredIssue[];

  constructor(messages: string[]) {
    super(`Extraction source validation failed: ${messages.slice(0, 8).join("; ")}`);
    this.issues = messages.slice(0, 20).map((message) => ({ kind: "source_validation", message }));
  }
}

export function completeExtractionJob(
  db: RcmDatabase,
  jobId: string,
  workerId: string,
  result: ExtractionDraftResult,
  reconciliation?: ReconciliationSubmission,
  audit?: ExtractionAuditSubmission,
): { chatId: string; warnings: string[]; pendingReconciliations: number } {
  assertUpgradeJobWritable(db,jobId);
  const job = db.prepare("SELECT chat_id,type,payload_json FROM jobs WHERE id=? AND lease_owner=? AND status='leased'").get(jobId, workerId) as
    | { chat_id: string; type: string; payload_json: string }
    | undefined;
  if (!job) throw Object.assign(new Error("Lease not found"), { code: "LEASE_NOT_FOUND" });
  if (job.type === 'memory_addition') return completeMemoryAddition(db, jobId, workerId, result, reconciliation, audit);
  const payload = JSON.parse(job.payload_json) as { upgradeRunId?:string; promptContract?: "e1d" | "e1e" | "e1f"; sourceMessageIds?: string[]; sourceFingerprint?: SourceFingerprintItem[]; resolvedSetup?: { messages?: Array<{ content: string }> }; postExtractionReview?: boolean; sourceRecovery?: boolean; smallReviewRetry?: {auditId: string; candidateId: string}; dialogueRecovery?: DialogueRecoveryCandidate[]; retryOfAuditId?: string; retryOfJobId?: string; continuationDraft?: ExtractionDraftResult; continuationHistory?: string[]; batchId?: string; regenerationRunId?: string; backfillRunId?: string; trigger?: JobTrigger; recallCandidates?: Array<{ memoryId: string; accessibleTo: string[] }>; recallAtomRefs?: RecallAtomReference[] };
  assertUpgradeJobSource(db,job.chat_id,payload);
  recordAuditAdditionDrops(db, jobId, payload, audit);
  if (payload.regenerationRunId) {
    const run = db.prepare("SELECT status FROM regeneration_runs WHERE id=? AND chat_id=?").get(payload.regenerationRunId, job.chat_id) as { status: string } | undefined;
    if (!run || !['queued', 'processing'].includes(run.status)) throw new Error("Regeneration candidate is no longer accepting results");
  }
  const sourceMessageIds = payload.sourceMessageIds ?? [];
  if (payload.sourceFingerprint?.length && !fingerprintMatches(db, job.chat_id, payload.sourceFingerprint)) {
    db.transaction(() => {
      db.prepare("UPDATE extraction_audits SET status='stale',error='Source fingerprint changed',updated_at=? WHERE job_id=?").run(Date.now(), jobId);
      db.prepare("UPDATE jobs SET status='done',lease_owner=NULL,leased_until=NULL,last_error='Source fingerprint changed before completion',updated_at=? WHERE id=?").run(Date.now(), jobId);
      db.prepare("UPDATE extraction_batches SET status='superseded',updated_at=? WHERE job_id=? AND status IN ('queued','processing')").run(Date.now(), jobId);
      if (payload.regenerationRunId) db.prepare("UPDATE regeneration_runs SET status='stale',error='Source fingerprint changed',updated_at=? WHERE id=?").run(Date.now(), payload.regenerationRunId);
      else for (const id of sourceMessageIds) db.prepare("UPDATE messages SET extraction_state=CASE WHEN host_visibility IN ('active','all_before') THEN 'pending' ELSE 'blocked' END,updated_at=? WHERE chat_id=? AND message_id=?").run(Date.now(), job.chat_id, id);
    })();
    return { chatId: job.chat_id, warnings: ["원문이 변경되어 오래된 추출·검수 결과를 적용하지 않았어요."], pendingReconciliations: 0 };
  }
  if (sourceMessageIds.length > 0) {
    const placeholders = sourceMessageIds.map(() => "?").join(",");
    const current = db.prepare(`SELECT message_id,host_visibility,extraction_state FROM messages WHERE chat_id=? AND message_id IN (${placeholders})`)
      .all(job.chat_id, ...sourceMessageIds) as Array<{ message_id: string; host_visibility: string; extraction_state: string }>;
    const changed = current.length !== sourceMessageIds.length || current.some((message) => !["active", "all_before"].includes(message.host_visibility) || message.extraction_state === "held" || message.extraction_state === "excluded_episode");
    if (changed) {
      db.transaction(() => {
        db.prepare("UPDATE jobs SET status='done',lease_owner=NULL,leased_until=NULL,last_error='Source visibility changed before completion',updated_at=? WHERE id=?").run(Date.now(), jobId);
        db.prepare("UPDATE extraction_batches SET status='superseded',updated_at=? WHERE job_id=? AND status IN ('queued','processing')").run(Date.now(), jobId);
        if (payload.regenerationRunId) db.prepare("UPDATE regeneration_runs SET status='stale',error='Source visibility changed',updated_at=? WHERE id=?").run(Date.now(), payload.regenerationRunId);
        else for (const message of current) {
          const next = !["active", "all_before"].includes(message.host_visibility) ? "blocked" : message.extraction_state === "held" ? "held" : message.extraction_state === "excluded_episode" ? "excluded_episode" : "pending";
          db.prepare("UPDATE messages SET extraction_state=?,updated_at=? WHERE chat_id=? AND message_id=?").run(next, Date.now(), job.chat_id, message.message_id);
        }
      })();
      return { chatId: job.chat_id, warnings: ["원문 가시성이 바뀌어 오래된 추출 결과를 저장하지 않았어요."], pendingReconciliations: 0 };
    }
  }
  const original = ExtractionAggregateSchema.parse(payload.regenerationRunId ? {
    ...result, pairProgress: undefined, entities: [], stateObservations: [], relationshipEvents: [], socialKnowledge: [],
    relationshipBaselines: [], physicalIntimacy: [], memoryRecallObservations: [],
  } : { ...result, pairProgress: undefined });
  if (payload.postExtractionReview && (!audit?.patch || audit.error) && !original.unfinishedSource?.length) {
    throw new Error(audit?.error ? `Extraction audit failed: ${audit.error}` : "Worker did not provide the requested extraction audit");
  }
  if (payload.sourceRecovery && audit?.patch) validateSourceRecoveryPatch(audit.patch, original);
  const reviewed = audit?.patch ? applyExtractionAuditPatch(db, job.chat_id, sourceMessageIds, original, audit.patch) : { result: original, pendingRefs: [] as string[] };
  let submitted = rescueDraftDialogues(db, job.chat_id, sourceMessageIds, reviewed.result);
  let recognitionReviewDraft: ExtractionDraftResult | undefined;
  let recognitionIssues: ReturnType<typeof normalizeRecognitionReferences>["rejected"] = [];
  let seedResolutionDrops: SeedResolutionDrop[] = [];
  let stateObservationDrops: StateObservationDrop[] = [];
  let stateReviewRefs=new Set<string>();
  const budgetPayload = payload as typeof payload & { auxiliaryBudget?: { maxInputTokens?: number }; serverLlmSnapshot?: { maxInputTokens?: number } };
  let reconciliationBudget = Number(budgetPayload.auxiliaryBudget?.maxInputTokens ?? budgetPayload.serverLlmSnapshot?.maxInputTokens ?? 80_000);
  if (usesStateExtraction(job.type, payload) && !submitted.unfinishedSource?.length && !reviewed.pendingRefs.length
    && !inspectDraftEvidence(db, job.chat_id, sourceMessageIds, submitted).some(issue => issue.blocking)) {
    const completed = finishStateExtraction(db, job.chat_id, sourceMessageIds, submitted, reconciliation, reconciliationBudget, undefined, jobId);
    // The state call already fit its input budget; these remaining passes only validate/store full DB candidates.
    reconciliationBudget = Number.MAX_SAFE_INTEGER;
    submitted = completed.draft;
    reconciliation = completed.reconciliation;
    recognitionReviewDraft = completed.recognitionReviewDraft;
    recognitionIssues = completed.recognitionIssues;
    seedResolutionDrops = completed.seedResolutionDrops;
    stateObservationDrops = completed.stateObservationDrops;
    stateReviewRefs=new Set(completed.stateReviews.map(review=>review.entry.itemRef));
    Object.assign(payload, completed.progressDiagnostics);
  }
  const recognition = normalizeRecognitionReferences(submitted,buildEntityIdentityResolver(db,job.chat_id));
  if (recognition.rejected.length) {
    recognitionReviewDraft ??= submitted;
    recognitionIssues.push(...recognition.rejected);
  }
  submitted = recognition.result;
  const evidenceIssues = inspectDraftEvidence(db, job.chat_id, sourceMessageIds, submitted);
  const statePreparation = prepareReconciliation(db, job.chat_id, submitted, reconciliationBudget);
  if (evidenceIssues.some((issue) => issue.blocking) || reviewed.pendingRefs.some((ref) => !ref.startsWith("dialogue:") && !ref.startsWith("source:") && !ref.startsWith("relation:")) || statePreparation.deferred.length) {
    db.transaction(() => {
      // A failed review is another attempt at the original blocked extraction.
      const owner = payload.retryOfAuditId && !payload.sourceRecovery
        ? blockingAuditFamily(db, job.chat_id, payload.retryOfAuditId).root : undefined;
      // A pending patch removes its targets from the applied draft. Keep them for the next review.
      const retained = reviewed.pendingRefs.length ? original : submitted;
      recordExtractionAudit(db, job.chat_id, owner?.job_id ?? jobId, sourceMessageIds, retained, audit, "pending_review", "Cumulative state evidence requires review", payload.sourceFingerprint);
      db.prepare("UPDATE jobs SET status=?,payload_json=?,lease_owner=NULL,leased_until=NULL,last_error='Cumulative state evidence requires review',updated_at=? WHERE id=?")
        .run(owner ? "superseded" : "failed", JSON.stringify({ ...payload, evidenceBlocked: true, evidenceIssues, stagedDraft: retained }), Date.now(), jobId);
      if (payload.regenerationRunId) db.prepare("UPDATE regeneration_runs SET status='failed',error='Candidate evidence requires review',updated_at=? WHERE id=?").run(Date.now(), payload.regenerationRunId);
      else if (payload.batchId) db.prepare("UPDATE extraction_batches SET status='pending_review',draft_json=?,updated_at=? WHERE id=?")
        .run(JSON.stringify(retained), Date.now(), payload.batchId);
    })();
    return { chatId: job.chat_id, warnings: ["상태 근거를 확인할 수 없어 해당 채팅의 후속 기억 처리를 보류했어요."], pendingReconciliations: 1 };
  }
  const exactRange = (range: { messageId: string; quote: string; startOffset?: number }): boolean => {
    if (!sourceMessageIds.includes(range.messageId)) return false;
    const source = db.prepare("SELECT canonical_content FROM messages WHERE chat_id=? AND message_id=?").get(job.chat_id, range.messageId) as { canonical_content: string } | undefined;
    return Boolean(source?.canonical_content?.includes(range.quote)) && (range.startOffset === undefined || source!.canonical_content.slice(range.startOffset, range.startOffset + range.quote.length) === range.quote);
  };
  // A bad optional excerpt must not discard independently validated memories.
  // Keep the unmodified submission in review; only exact in-job excerpts may reach ingestion.
  const passageSources = new Map(sourceMessageIds.map((id) => [id, (db.prepare("SELECT canonical_content FROM messages WHERE chat_id=? AND message_id=?").get(job.chat_id, id) as { canonical_content: string } | undefined)?.canonical_content ?? ""]));
  const validPassages = (submitted.sourcePassages ?? []).flatMap((passage, index) => {
    if (!exactRange(passage) || evidenceIssues.some((issue) => issue.path === `sourcePassages[${index}]`)) return [];
    const access = validSourcePassageAccess(passage, passageSources, passage.access);
    return access.length || passage.access.length === 0 ? [{ ...passage, access }] : [];
  });
  const rejectedPassages = (submitted.sourcePassages?.length ?? 0) - validPassages.length;
  const rejectedAccessGrants = evidenceIssues.filter((issue) => /^(?:sourcePassages\[\d+\]\.access\[\d+\]|sourceFieldReviews\[\d+\])$/.test(issue.path)
    && issue.reason === "access_unverified").length;
  const rejectedDialogues = submitted.memories.reduce((sum, memory, index) => sum + (memory.keyDialogues ?? []).filter((_dialogue, dialogueIndex) =>
    evidenceIssues.some((issue) => issue.path.startsWith(`memories[${index}].keyDialogues[${dialogueIndex}]`))).length, 0);
  const rejectedExcerpts = rejectedPassages + rejectedAccessGrants + rejectedDialogues;
  const sourceReviewSummary = [
    rejectedPassages + rejectedDialogues ? `${rejectedPassages + rejectedDialogues} source excerpts` : undefined,
    rejectedAccessGrants ? `${rejectedAccessGrants} access grants` : undefined,
  ].filter(Boolean).join(" and ");
  const input = { ...submitted, sourcePassages: validPassages,
    memories: submitted.memories.map((memory, index) => ({ ...memory, keyDialogues: (memory.keyDialogues ?? []).filter((_dialogue, dialogueIndex) =>
      !evidenceIssues.some((issue) => issue.path.startsWith(`memories[${index}].keyDialogues[${dialogueIndex}]`))) })) };
  const episodicDraft = ExtractionResultSchema.parse({
    language: input.language, entities: input.entities, memories: input.memories,
    relationshipEvents: input.relationshipEvents, socialKnowledge: input.socialKnowledge,
    relationshipBaselines: input.relationshipBaselines, physicalIntimacy: input.physicalIntimacy,
    memoryRecallObservations: input.memoryRecallObservations, sourcePassages: input.sourcePassages,
    atomRelations: input.atomRelations,
  });
  const normalizedEpisodic = normalizePromiseMemoryAssociations(db, job.chat_id,
    validateDialogueEvidence(db, job.chat_id, sourceMessageIds, job.type === "social_backfill" ? socialOnlyResult(episodicDraft) : episodicDraft));
  const observationEvidenceErrors = input.stateObservations.flatMap((observation) => observation.evidence
    .filter((evidence) => !sourceMessageIds.includes(evidence.messageId))
    .map((evidence) => `state observation ${observation.key} cites a message outside this extraction job: ${evidence.messageId}`));
  const rangeErrors = (input.unfinishedSource ?? []).flatMap((range) => exactRange(range) ? [] : ["Invalid exact source range"]);
  const validationErrors = [...rangeErrors, ...validateExtractionSources(db, job.chat_id, sourceMessageIds, normalizedEpisodic.result), ...observationEvidenceErrors];
  if (validationErrors.length) throw new ExtractionValidationError(validationErrors);
  if (input.unfinishedSource?.length) {
    const {signature,progress} = extractionContinuationProgress(db,job.chat_id,sourceMessageIds,payload.continuationDraft?.unfinishedSource,input.unfinishedSource);
    const history = payload.continuationHistory ?? [];
    const stalled = !progress;
    const next = { ...payload, continuationDraft: submitted, continuationHistory: [...history, signature] };
    db.transaction(() => {
      db.prepare("UPDATE jobs SET payload_json=?,status=?,attempts=CASE WHEN ? THEN attempts ELSE 0 END,lease_owner=NULL,leased_until=NULL,last_error=?,updated_at=? WHERE id=?")
        .run(JSON.stringify(next), stalled ? "failed" : "queued", Number(stalled), stalled ? "Extraction continuation made no progress; review required" : null, Date.now(), jobId);
      if (payload.regenerationRunId && stalled) db.prepare("UPDATE regeneration_runs SET status='failed',error='Continuation made no progress',updated_at=? WHERE id=?").run(Date.now(), payload.regenerationRunId);
      if (payload.batchId && !payload.regenerationRunId) db.prepare("UPDATE extraction_batches SET draft_json=?,status=?,updated_at=? WHERE id=?")
        .run(JSON.stringify(submitted), stalled ? "pending_review" : "processing", Date.now(), payload.batchId);
      if (stalled) recordExtractionAudit(db, job.chat_id, jobId, sourceMessageIds, submitted, undefined, "pending_review", "Continuation made no progress", payload.sourceFingerprint);
    })();
    return { chatId: job.chat_id, warnings: [stalled ? "미완료 구간이 줄지 않아 검토가 필요해요." : "남은 원문 범위를 이어서 처리해요."], pendingReconciliations: stalled ? 1 : 0 };
  }
  let pendingReconciliations = 0;
  const finishRetry = () => {
    if (!payload.retryOfAuditId) return;
    const { members } = blockingAuditFamily(db, job.chat_id, payload.retryOfAuditId);
    resolveAuditAttempts(db, job.chat_id, members.length ? members : [{id:payload.retryOfAuditId, job_id:payload.retryOfJobId}]);
  };
  db.transaction(() => {
    if (payload.postExtractionReview && (!audit?.patch || audit.error)) {
      throw new Error(audit?.error ? `Extraction audit failed: ${audit.error}` : "Worker did not provide the requested extraction audit");
    }
    let audited: { result: ExtractionDraftResult; pendingRefs: string[] };
    audited = { result: input, pendingRefs: reviewed.pendingRefs };
    if (payload.sourceRecovery) {
      if (payload.smallReviewRetry) {
        const origin = db.prepare("SELECT draft_json FROM extraction_audits WHERE id=? AND chat_id=?").get(payload.smallReviewRetry.auditId, job.chat_id) as {draft_json: string} | undefined;
        const candidate = origin && readSmallReviews(JSON.parse(origin.draft_json)).find(item => item.id === payload.smallReviewRetry!.candidateId);
        if (!candidate || candidate.status !== "pending") { markJobComplete(db, jobId, workerId); return; }
      }
      const passages = audited.result.sourcePassages ?? [];
      if (passages.some((item) => !sourceMessageIds.includes(item.messageId))) throw new ModelContentValidationError("Recovery passage cites a source outside this job");
      const passagesAdded = storeSourcePassages(db, job.chat_id, passages, payload.batchId, sourceMessageIds);
      let unresolvedDialogues = 0;
      const pendingDialogues: DialogueRecoveryCandidate[] = [];
      for (const recovery of payload.dialogueRecovery ?? []) {
        const frozen = original.memories.find(memory => memory.key === recovery.ref)?.keyDialogues?.[0];
        const itemRef = frozen && `dialogue:${recovery.ref}:${frozen.messageId}:0`;
        if (itemRef && audit?.patch?.discardItemRefs.includes(itemRef)) continue;
        const memory = audited.result.memories.find(item => item.key === recovery.ref);
        const candidate = memory?.keyDialogues?.[0];
        const parent = recovery.parentMemoryId && db.prepare("SELECT m.id,m.known_by_json,c.revision FROM memories m JOIN chats c ON c.id=m.chat_id WHERE m.chat_id=? AND m.id=? AND m.active=1")
          .get(job.chat_id, recovery.parentMemoryId) as {id: string; known_by_json: string; revision: number} | undefined;
        if (!candidate || !parent || candidate.text !== recovery.dialogue.text || candidate.speaker !== recovery.dialogue.speaker || candidate.kind !== recovery.dialogue.kind) {
          unresolvedDialogues++;
          pendingDialogues.push(recovery);
          continue;
        }
        ingestReviewedDialogue(db, job.chat_id, sourceMessageIds, memory!, parent.id);
      }
      const explicitlyDiscarded = Boolean(audit?.patch?.discardItemRefs.some(ref => ref.startsWith("source:")));
      const noExcerptSelected = passages.length === 0 && (original.sourcePassages ?? []).length === 0
        && payload.postExtractionReview === true && Boolean(audit?.patch);
      const verified = unresolvedDialogues === 0 && !reviewed.pendingRefs.length && !rejectedExcerpts
        && (passages.length > 0 || explicitlyDiscarded || noExcerptSelected || Boolean(payload.dialogueRecovery?.length))
        && passages.every(passage => Boolean(db.prepare(`SELECT 1 FROM source_passages p JOIN messages m ON m.chat_id=p.chat_id AND m.message_id=p.message_id AND m.canonical_hash=p.canonical_hash
          WHERE p.chat_id=? AND p.message_id=? AND p.quote=? AND p.active=1 AND json_array_length(p.access_json)>0 LIMIT 1`).get(job.chat_id, passage.messageId, passage.quote)));
      // Keep the pre-audit candidates for another attempt, with each stable parent mapping.
      // A failed dialogue must never be converted to a passage or silently disappear.
      const retained = verified ? audited.result : original;
      if (!verified && payload.dialogueRecovery?.length) {
        const retainedKeys = new Set(pendingDialogues.map(item => item.ref));
        retained.memories = retained.memories.filter(memory => retainedKeys.has(memory.key));
        db.prepare("UPDATE jobs SET payload_json=? WHERE id=?").run(JSON.stringify({...payload, dialogueRecovery: pendingDialogues}), jobId);
      }
      if (!payload.smallReviewRetry) recordExtractionAudit(db, job.chat_id, jobId, sourceMessageIds, retained, audit, verified ? "applied" : "pending_review",
        verified ? undefined : "Source or dialogue evidence remains unverified", payload.sourceFingerprint);
      const held = !verified && !payload.smallReviewRetry ? recordSmallReviews(db, job.chat_id, jobId, sourceMessageIds, retained,
        payload.batchId ?? payload.retryOfJobId ?? jobId, reviewed.pendingRefs,
        new Map((payload.dialogueRecovery ?? []).flatMap(item => item.parentMemoryId ? [[item.ref, item.parentMemoryId]] : []))) : 0;
      pendingReconciliations = verified || held ? 0 : Math.max(1, unresolvedDialogues + rejectedExcerpts + reviewed.pendingRefs.length);
      recordSourceRecoveryOutcome(db, jobId, verified
        ? { outcome: passagesAdded ? "added" : "no_excerpt", passagesAdded }
        : { outcome: "failed", failureCode: "SOURCE_RECOVERY_EVIDENCE_UNVERIFIED" });
      if (payload.smallReviewRetry) { finishSmallReviewRetry(db, job.chat_id, payload.smallReviewRetry, verified); pendingReconciliations = 0; }
      if (verified || held) markJobComplete(db, jobId, workerId);
      else db.prepare("UPDATE jobs SET status='failed',lease_owner=NULL,leased_until=NULL,last_error='Source or dialogue evidence remains unverified; review required',updated_at=? WHERE id=?")
        .run(Date.now(), jobId);
      if (!pendingReconciliations) finishRetry();
      return;
    }
    if (audit?.patch && !rejectedExcerpts) recordExtractionAudit(db, job.chat_id, jobId, sourceMessageIds, audited.pendingRefs.length ? original : input, audit, audited.pendingRefs.length ? "pending_review" : "applied", undefined, payload.sourceFingerprint);
    pendingReconciliations = audited.pendingRefs.length + recognitionIssues.length;
    if (rejectedExcerpts) {
      recordExtractionAudit(db, job.chat_id, jobId, sourceMessageIds, submitted, audit, "pending_review",
        `${sourceReviewSummary} could not be verified; valid memories retained`, payload.sourceFingerprint);
      pendingReconciliations += rejectedExcerpts;
    }
    if (payload.regenerationRunId) {
      const timeline = ExtractionResultSchema.parse({ language: audited.result.language, memories: audited.result.memories, sourcePassages: audited.result.sourcePassages, atomRelations: audited.result.atomRelations });
      normalizeGeneratedCardShapes(timeline, payload.promptContract);
      const previous = payload.batchId ? db.prepare("SELECT final_json FROM extraction_batches WHERE id=? AND chat_id=?").get(payload.batchId, job.chat_id) as { final_json: string | null } | undefined : undefined;
      const before = previous?.final_json ? ExtractionResultSchema.parse(JSON.parse(previous.final_json)) : undefined;
      const summarize = (value?: { memories: typeof timeline.memories }) => ({ memories: value?.memories.length ?? 0, details: value?.memories.reduce((sum, memory) => sum + (memory.details?.length ?? 0), 0) ?? 0, dialogues: value?.memories.reduce((sum, memory) => sum + (memory.keyDialogues?.length ?? 0), 0) ?? 0 });
      const guard = JSON.parse((db.prepare("SELECT preview_json FROM regeneration_runs WHERE id=?").get(payload.regenerationRunId) as { preview_json: string }).preview_json);
      const keys = episodeMemoryKeys(db, job.chat_id, payload.batchId!, guard.beforeCurrentMemories, timeline.memories);
      db.prepare("UPDATE regeneration_runs SET status='ready',preview_json=?,error=NULL,updated_at=? WHERE id=?").run(JSON.stringify({ ...guard, afterCurrentMemories: timeline.memories.map((memory, index) => ({ ...memory, key: keys[index] })), before: before ? ExtractionResultSchema.parse({ language: before.language, memories: before.memories }) : null, after: timeline, counts: { before: summarize(before), after: summarize(timeline) } }), Date.now(), payload.regenerationRunId);
      if (!markJobComplete(db, jobId, workerId)) throw new Error("Lease not found while staging episode regeneration");
      refreshEpisodeRegenerationPreview(db,job.chat_id,payload.regenerationRunId);
      return;
    }
    const reconciled = applyReconciliation(db, job.chat_id, jobId, sourceMessageIds, audited.result, reconciliation, reconciliationBudget,stateReviewRefs);
    pendingReconciliations += reconciled.pending;
    normalizeGeneratedCardShapes(reconciled.result, payload.promptContract);
    const final = dedupeKeyDialogues(job.type === "social_backfill" ? socialOnlyResult(reconciled.result) : reconciled.result);
    const keys = extractionMemoryKeyMap(final,payload.batchId ?? payload.retryOfJobId ?? jobId,deletedMemoryKeys(db,job.chat_id));
    const scoped = remapExtractionMemoryKeys(final,keys);
    remapReconciliationReviews(db,job.chat_id,jobId,keys);
    const normalized = normalizePromiseMemoryAssociations(db, job.chat_id, scoped);
    let storedResult = validateDialogueEvidence(db, job.chat_id, sourceMessageIds, normalized.result);
    const identityIsolation=isolateMemoryIdentityCollisions(db,job.chat_id,storedResult,payload.batchId);
    storedResult=identityIsolation.result;
    appendJobStateDrops(db,jobId,identityIsolation.drops);
    const sourceIsolation=isolateExtractionSources(db,job.chat_id,sourceMessageIds,storedResult);
    storedResult=sourceIsolation.result;
    appendJobStateDrops(db,jobId,sourceIsolation.drops);
    const pendingStateReviews = () => Number((db.prepare("SELECT COUNT(*) n FROM reconciliation_items WHERE job_id=? AND status='pending'").get(jobId) as {n:number}).n);
    const reviewsBeforeIngest = pendingStateReviews();
    const relationWarnings = ingestExtraction(db, job.chat_id, storedResult, jobId, payload.batchId,
      { sourceMessageIds, atomRefs: payload.recallAtomRefs ?? [] }, false, {preserveStoredCardShapes:true});
    pendingReconciliations += pendingStateReviews() - reviewsBeforeIngest;
    normalizedEpisodic.warnings.push(...relationWarnings);
    recordSeedResolutionDrops(db,jobId,seedResolutionDrops);
    recordStateObservationDrops(db,jobId,stateObservationDrops);
    if (relationWarnings.length) {
      db.prepare("UPDATE jobs SET payload_json=json_set(payload_json,'$.atomRelationWarnings',json(?)) WHERE id=?")
        .run(JSON.stringify(relationWarnings), jobId);
      recordExtractionAudit(db, job.chat_id, jobId, sourceMessageIds, submitted, audit, pendingReconciliations ? "pending_review" : "applied",
        relationWarnings.join("; "), payload.sourceFingerprint);
    }
    if (recognitionReviewDraft) recordExtractionAudit(db, job.chat_id, jobId, sourceMessageIds, recognitionReviewDraft, audit, "pending_review",
      [recognitionIssues.map(issue => `socialKnowledge[${issue.index}]: ${issue.reason}`).join("; "),
        rejectedExcerpts ? `${sourceReviewSummary} could not be verified` : "", ...relationWarnings].filter(Boolean).join("; "), payload.sourceFingerprint);
    const held = recordSmallReviews(db, job.chat_id, jobId, sourceMessageIds, recognitionReviewDraft ?? submitted,
      payload.batchId ?? payload.retryOfJobId ?? jobId, reviewed.pendingRefs,storedReviewParents(db,job.chat_id,keys));
    pendingReconciliations = Math.max(0, pendingReconciliations - held);
    applyMemoryRecallObservations(db, job.chat_id, normalized.result.memoryRecallObservations, payload.recallCandidates ?? [], sourceMessageIds, payload.batchId);
    if (payload.batchId) db.prepare("UPDATE extraction_batches SET status=?,draft_json=?,final_json=?,audit_patch_json=?,updated_at=? WHERE id=?").run(reconciled.pending && !payload.upgradeRunId ? "pending_review" : "applied", JSON.stringify(recognitionReviewDraft ?? submitted), JSON.stringify(storedResult), audit?.patch ? JSON.stringify(audit.patch) : null, Date.now(), payload.batchId);
    if (job.type !== "social_backfill") lockInitialCalibration(db, job.chat_id);
    if (!markJobComplete(db, jobId, workerId, {memoryKeys:storedResult.memories.map(memory=>memory.key),
      memoryScope:payload.batchId ?? payload.retryOfJobId ?? jobId, skippedSource:submitted.skippedSource})) throw new Error("Lease not found while completing extraction");
    // New item-level reviews now own any remaining questions. Never replay stored state.
    finishRetry();
  })();
  if (payload.regenerationRunId) return { chatId: job.chat_id, warnings: normalizedEpisodic.warnings, pendingReconciliations };
  // Source recovery only restores evidence; it does not change canonical state.
  if (payload.sourceRecovery) return { chatId: job.chat_id, warnings: [], pendingReconciliations };
  if (payload.upgradeRunId) return {chatId:job.chat_id,warnings:[],pendingReconciliations};
  const finalLedger = payload.backfillRunId ? enqueueFinalLedgerConsistency(db, job.chat_id, payload.backfillRunId) : undefined;
  if (!finalLedger || finalLedger.state === "not_needed") {
    queueLaggingRelationshipProjections(db, job.chat_id);
    flushRelationshipProjectionQueue(db, job.chat_id, payload.backfillRunId);
  }
  maybeEnqueueStorySpine(db, job.chat_id, payload.backfillRunId, payload.trigger ?? 'extraction');
  maybeEnqueueQuiz(db, job.chat_id);
  return { chatId: job.chat_id, warnings: [...normalizedEpisodic.warnings, ...(recognitionIssues.length ? ["접근 권한이 없는 인지 연결을 제외하고 원래 후보를 검토 상태로 보존했어요. 나머지 기억은 저장했어요."] : []), ...(rejectedExcerpts ? ["일부 원문 발췌 또는 접근 근거를 검토 상태로 보존하고 검증된 기억만 저장했어요."] : [])], pendingReconciliations };
}
