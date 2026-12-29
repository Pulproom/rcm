import type { SourceRecoveryMetadata } from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { endProcessingAttempt } from "./processing-records.js";
import { reconcileSetupQueue } from "./setup-storage.js";
import { coverageRetryFamilies } from "./source-coverage.js";
import { isSourceSnapshotHeld } from "./source-snapshot.js";
import { sourceTurnMembership } from "./turn-clock.js";
import { assertChatUnlocked, assertUpgradeJobWritable } from "./upgrade-lock.js";

export function releaseJob(db: RcmDatabase, jobId: string, workerId: string): boolean {
  if(db.prepare(`SELECT 1 FROM processing_calls pc JOIN processing_attempts pa ON pa.id=pc.attempt_id
    JOIN jobs j ON j.id=pc.job_id WHERE pc.job_id=? AND pa.outcome='running' AND j.status='leased' AND j.lease_owner=? LIMIT 1`).get(jobId,workerId)) {
    endProcessingAttempt(db,jobId,'interrupted',{code:'WORKER_RELEASED'});
  }
  const result = db.prepare(`
    UPDATE jobs
    SET status='queued',attempts=MAX(0,attempts-1),lease_owner=NULL,leased_until=NULL,last_error=NULL,updated_at=?
    WHERE id=? AND lease_owner=? AND status='leased'
  `).run(Date.now(), jobId, workerId);
  return result.changes === 1;
}

export function renewJobLease(db: RcmDatabase, jobId: string, workerId: string, leaseSeconds: number): boolean {
  assertUpgradeJobWritable(db,jobId);
  const job = db.prepare('SELECT chat_id FROM jobs WHERE id=?').get(jobId) as { chat_id: string } | undefined;
  if (job && isSourceSnapshotHeld(db,job.chat_id)) {
    releaseJob(db,jobId,workerId);
    return false;
  }
  const timestamp = Date.now();
  return db.prepare(`UPDATE jobs SET leased_until=MAX(leased_until,?),updated_at=?
    WHERE id=? AND lease_owner=? AND status='leased' AND leased_until>=?`).run(
      timestamp + Math.max(1, leaseSeconds) * 8_000, timestamp, jobId, workerId, timestamp,
    ).changes === 1;
}

/** Explicit manual retry preserves cost and server checkpoints. The host has
 * no pre-call model/generation identity API, so its results cannot be reused. */
export function manualRetryPayload(payload: Record<string, unknown>): Record<string, unknown> {
  const next = { ...payload, repairBudgetUsed: false, stateRepairBudgetUsed: false, pipelineRepairCount: 0,
    trigger: 'retry', pipelineManualRetry: true, pipelineStage: 'queued', pipelineStageUpdatedAt: Date.now() };
  for (const key of ['pipelineRetryAttempt', 'pipelineMaxAttempts', 'pipelineRetryFrom','nextAttemptAt','providerFailure']) delete (next as Record<string, unknown>)[key];
  // A manual retry of a blocked extraction must not reuse the rejected draft.
  if (payload.evidenceBlocked) {
    delete (next as Record<string, unknown>).validatedExtractionCheckpoint;
    delete (next as Record<string, unknown>).validatedPreReconciliationCheckpoint;
  }
  if (payload.risuStageCheckpoints || payload.evidenceBlocked) {
    delete (next as Record<string, unknown>).risuStageCheckpoints;
    delete (next as Record<string, unknown>).validatedAuxiliaryParts;
  }
  if (payload.sourceRecoveryMetadata) {
    const { result: _previousResult, ...metadata } = payload.sourceRecoveryMetadata as SourceRecoveryMetadata;
    (next as Record<string, unknown>).sourceRecoveryMetadata = metadata;
  }
  return next;
}

/** Read-only preview guard; apply calls it again inside the import transaction. */
export function memoryTransferQueuedJobs(db: RcmDatabase, sourceChatId: string, targetChatId: string): number {
  if (db.prepare("SELECT 1 FROM jobs WHERE chat_id=? AND status='leased'").get(targetChatId)) throw new Error("TARGET_MEMORY_WORK_ACTIVE");
  if (db.prepare("SELECT 1 FROM jobs WHERE chat_id=? AND status IN ('queued','leased')").get(sourceChatId)) throw new Error("SOURCE_MEMORY_WORK_PENDING");
  return (db.prepare("SELECT COUNT(*) count FROM jobs WHERE chat_id=? AND status='queued'").get(targetChatId) as {count:number}).count;
}

/** Caller owns the transaction together with the replacement; never cancels a lease. */
function invalidateCancelledRegenerations(db:RcmDatabase,chatId:string,jobIds:string[]):void {
  if (!jobIds.length) return;
  db.prepare(`UPDATE regeneration_runs SET status='failed',error=?,updated_at=? WHERE status IN ('processing','ready')
    AND (shadow_chat_id=? OR id IN (SELECT json_extract(payload_json,'$.canonicalRegenerationRunId') FROM jobs
      WHERE chat_id=? AND id IN (SELECT value FROM json_each(?))))`)
    .run('재생성 작업을 취소해 후보를 적용할 수 없어요. 다시 만들어 주세요.',Date.now(),chatId,chatId,JSON.stringify(jobIds));
}

export function cancelQueuedMemoryTransferJobs(db: RcmDatabase, chatId: string): void {
  if (db.prepare("SELECT 1 FROM jobs WHERE chat_id=? AND status='leased'").get(chatId)) throw new Error("TARGET_MEMORY_WORK_ACTIVE");
  invalidateCancelledRegenerations(db,chatId,(db.prepare("SELECT id FROM jobs WHERE chat_id=? AND status='queued'").all(chatId) as Array<{id:string}>).map(row=>row.id));
  for (const table of ['extraction_batches','regeneration_runs']) {
    db.prepare(`UPDATE ${table} SET status='stale',updated_at=? WHERE chat_id=? AND status<>'applied'
      AND job_id IN (SELECT id FROM jobs WHERE chat_id=? AND status='queued')`).run(Date.now(),chatId,chatId);
  }
  db.prepare("DELETE FROM jobs WHERE chat_id=? AND status='queued'").run(chatId);
  db.prepare("UPDATE messages SET extraction_state='pending' WHERE chat_id=? AND extraction_state='queued'").run(chatId);
}

export function cancelExtractionJobs(db: RcmDatabase, chatId: string): { deletedJobs: number; cancelledMessages: number } {
  assertChatUnlocked(db,chatId);
  return db.transaction(() => {
    const timestamp = Date.now();
    const rows = db.prepare(`
      SELECT id,payload_json,CASE WHEN type='initial_calibration' AND status<>'failed' THEN json_extract(payload_json,'$.previousSetup') END previousSetup FROM jobs
      WHERE chat_id=? AND (status IN ('queued','failed') OR (status='leased' AND leased_until < ?))
    `).all(chatId, timestamp) as Array<{ id: string; payload_json: string; previousSetup: string|null }>;
    invalidateCancelledRegenerations(db,chatId,rows.map(row=>row.id));
    const messageIds = [...new Set(rows.flatMap((row) => {
      try { return (JSON.parse(row.payload_json) as { sourceMessageIds?: string[] }).sourceMessageIds ?? []; }
      catch { return []; }
    }))];
    let cancelledMessages = 0;
    const mark = db.prepare("UPDATE messages SET extraction_state='cancelled',updated_at=? WHERE chat_id=? AND message_id=? AND extraction_state='queued'");
    for (const messageId of messageIds) cancelledMessages += mark.run(timestamp, chatId, messageId).changes;
    const families=coverageRetryFamilies(db,chatId);
    const recoveryIds=new Set(rows.flatMap(row=>{
      const payload=JSON.parse(row.payload_json);
      return families.has(payload.batchId) ? payload.sourceMessageIds ?? [] : [];
    }));
    if (recoveryIds.size) for (const turn of sourceTurnMembership(db,chatId).filter(turn=>turn.some(source=>recoveryIds.has(source.message_id)))) {
      for (const source of turn) db.prepare('INSERT OR IGNORE INTO gap_recovery_messages(chat_id,message_id) VALUES(?,?)').run(chatId,source.message_id);
    }
    const remove = db.prepare("DELETE FROM jobs WHERE id=?");
    for (const row of rows) {
      db.prepare("UPDATE extraction_batches SET status='superseded',updated_at=? WHERE chat_id=? AND job_id=? AND status NOT IN ('applied','superseded')").run(timestamp,chatId,row.id);
      remove.run(row.id);
    }
    reconcileSetupQueue(db, chatId, rows.find(row => row.previousSetup)?.previousSetup);
    return { deletedJobs: rows.length, cancelledMessages };
  })();
}

export function requeueCancelledMessages(db: RcmDatabase, chatId: string): number {
  assertChatUnlocked(db,chatId);
  return db.prepare(`
    UPDATE messages SET extraction_state='pending',updated_at=?
    WHERE chat_id=? AND lifecycle='committed' AND host_visibility IN ('active','all_before') AND extraction_state='cancelled' AND content IS NOT NULL
  `).run(Date.now(), chatId).changes;
}
