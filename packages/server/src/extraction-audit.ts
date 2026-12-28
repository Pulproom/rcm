import { applyExtractionAuditPatchToDraft } from "@rcm/shared";
import { randomUUID } from "node:crypto";
import type { ExtractionAuditPatch, ExtractionAuditSubmission, ExtractionDraftResult } from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { repairEvidenceMessageIds, sourceMessages } from "./evidence-review.js";
import { sourceFingerprint, type SourceFingerprintItem } from "./source-fingerprint.js";

/** Quiet job diagnostics, carried through payload rewrites and list projection. */
export function recordAuditAdditionDrops(db: RcmDatabase, jobId: string, payload: object, audit?: ExtractionAuditSubmission): void {
  if (!audit?.additionDrops?.length) return;
  Object.assign(payload, { auditAdditionDrops: audit.additionDrops });
  db.prepare("UPDATE jobs SET payload_json=json_set(payload_json,'$.auditAdditionDrops',json(?)) WHERE id=?")
    .run(JSON.stringify(audit.additionDrops), jobId);
}

export function applyExtractionAuditPatch(db: RcmDatabase, chatId: string, sourceIds: string[], draft: ExtractionDraftResult, patch: ExtractionAuditPatch): { result: ExtractionDraftResult; pendingRefs: string[] } {
  const messages = sourceMessages(db, chatId, sourceIds);
  const reviewed = applyExtractionAuditPatchToDraft(sourceIds, draft, patch, messages.map(row => row.id));
  repairEvidenceMessageIds(reviewed.result, messages);
  return reviewed;
}

/** Older retries each created a blocking audit. Only follow explicit retry links
 * for the same source revision; independent reviews may cover the same messages. */
export function blockingAuditFamily(db: RcmDatabase, chatId: string, auditId: string) {
  const rows = db.prepare(`SELECT a.id,a.job_id, json_extract(j.payload_json,'$.retryOfAuditId') AS parent
    FROM extraction_audits a JOIN jobs j ON j.id=a.job_id AND j.chat_id=a.chat_id
    WHERE a.chat_id=? AND a.status IN ('pending_review','failed') AND j.status='failed'
      AND COALESCE(json_extract(j.payload_json,'$.sourceRecovery'),0)=0
      AND a.source_fingerprint_json=(SELECT source_fingerprint_json FROM extraction_audits WHERE id=?)`)
    .all(chatId, auditId) as Array<{id:string;job_id:string;parent:string|null}>;
  const byId = new Map(rows.map(row => [row.id, row]));
  const rootOf = (id: string) => {
    const seen = new Set<string>();
    let row = byId.get(id);
    while (row?.parent && byId.has(row.parent) && !seen.has(row.id)) {
      seen.add(row.id);
      row = byId.get(row.parent);
    }
    return row;
  };
  const root = rootOf(auditId);
  return { root, members: rows.filter(row => rootOf(row.id) === root) };
}

export function resolveAuditAttempts(db: RcmDatabase, chatId: string, targets: Array<{id:string; job_id?:string}>) {
  const applied = db.prepare("UPDATE extraction_audits SET status='applied',error=NULL,updated_at=? WHERE id=? AND chat_id=?");
  const done = db.prepare("UPDATE jobs SET status='done',last_error=NULL,updated_at=? WHERE id=? AND chat_id=? AND status='failed'");
  for (const target of targets) {
    applied.run(Date.now(), target.id, chatId);
    if (target.job_id) done.run(Date.now(), target.job_id, chatId);
  }
}

export function recordExtractionAudit(db: RcmDatabase, chatId: string, jobId: string, sourceIds: string[], draft: ExtractionDraftResult, submission: ExtractionAuditSubmission | undefined, status: "pending_review" | "applied" | "failed", error?: string, expectedFingerprint?: SourceFingerprintItem[]): string {
  const id = randomUUID();
  const revision = (db.prepare("SELECT revision FROM chats WHERE id=?").get(chatId) as { revision: number }).revision;
  const timestamp = Date.now();
  const fingerprint = expectedFingerprint?.length ? expectedFingerprint : sourceFingerprint(db, chatId, sourceIds);
  db.prepare(`INSERT INTO extraction_audits(id,chat_id,job_id,status,source_message_ids_json,source_fingerprint_json,source_revision,draft_json,patch_json,error,usage_json,attempts,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,1,?,?) ON CONFLICT(job_id) DO UPDATE SET status=excluded.status,draft_json=excluded.draft_json,source_fingerprint_json=excluded.source_fingerprint_json,patch_json=excluded.patch_json,error=excluded.error,
    usage_json=excluded.usage_json,attempts=extraction_audits.attempts+1,updated_at=excluded.updated_at`).run(
      id, chatId, jobId, status, JSON.stringify(sourceIds), JSON.stringify(fingerprint), revision, JSON.stringify(draft), submission?.patch ? JSON.stringify(submission.patch) : null,
      error ?? submission?.error ?? null, JSON.stringify(submission?.usage ?? {}), timestamp, timestamp,
    );
  return id;
}
