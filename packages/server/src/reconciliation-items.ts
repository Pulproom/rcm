import { randomUUID } from "node:crypto";
import type { StateObservation } from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { remapStateMemoryKeys } from "./extraction-memory-keys.js";

export type ObservationKind = StateObservation["kind"];
export interface Candidate { id: string; kind: ObservationKind; value: Record<string, unknown>; immutable?: boolean }
export interface CandidateEntry { itemRef: string; observation: StateObservation; candidates: Candidate[]; reviewReason?: string }
export const UNSUPPLIED_STATE_REVIEW_REASON = 'Same-property prior candidates were not supplied to the state model; review before creating concurrent state';

export function recordReconciliationReview(db: RcmDatabase, chatId: string, jobId: string, sourceIds: string[], entry: CandidateEntry, decision: unknown, error: string): void {
  const revision = (db.prepare("SELECT revision FROM chats WHERE id=?").get(chatId) as { revision: number }).revision;
  db.prepare(`INSERT INTO reconciliation_items(id,chat_id,job_id,item_ref,item_kind,incoming_json,candidates_json,model_decision_json,model_error,source_message_ids_json,status,created_revision,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,'pending',?,?)`).run(randomUUID(), chatId, jobId, entry.itemRef, entry.observation.kind, JSON.stringify({ item: entry.observation }), JSON.stringify(entry.candidates), decision ? JSON.stringify(decision) : null, error, JSON.stringify(sourceIds), revision, Date.now());
  if(error===UNSUPPLIED_STATE_REVIEW_REASON) db.prepare("UPDATE jobs SET payload_json=json_set(payload_json,'$.stateInput.reviewCount',COALESCE(json_extract(payload_json,'$.stateInput.reviewCount'),0)+1) WHERE id=? AND json_type(payload_json,'$.stateInput')='object'").run(jobId);
}

/** Completion shares the storage mapping, including reserved/deleted-key suffixes.
 * Model decisions contain ledger IDs, not memory keys; do not rewrite their text. */
export function remapReconciliationReviews(db: RcmDatabase, chatId: string, jobId: string, keys: ReadonlyMap<string,string>): void {
  const rows = db.prepare("SELECT id,incoming_json,resolution_json FROM reconciliation_items WHERE chat_id=? AND job_id=? AND status='pending'")
    .all(chatId,jobId) as Array<{id:string;incoming_json:string;resolution_json:string|null}>;
  for (const row of rows) {
    const incoming=JSON.parse(row.incoming_json);
    const resolution=row.resolution_json ? JSON.parse(row.resolution_json) : null;
    if (resolution?.editedItem) resolution.editedItem=remapStateMemoryKeys(resolution.editedItem,keys);
    db.prepare('UPDATE reconciliation_items SET incoming_json=?,resolution_json=? WHERE id=?')
      .run(JSON.stringify({...incoming,item:remapStateMemoryKeys(incoming.item,keys)}),resolution ? JSON.stringify(resolution) : null,row.id);
  }
}

export function recordAutomatic(db: RcmDatabase, chatId: string, jobId: string, sourceIds: string[], entry: CandidateEntry, decision: unknown, status: string): void {
  const revision = (db.prepare("SELECT revision FROM chats WHERE id=?").get(chatId) as { revision: number }).revision;
  const timestamp = Date.now();
  db.prepare(`INSERT INTO reconciliation_items(id,chat_id,job_id,item_ref,item_kind,incoming_json,candidates_json,model_decision_json,source_message_ids_json,status,resolution_json,created_revision,created_at,resolved_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(randomUUID(), chatId, jobId, entry.itemRef, entry.observation.kind, JSON.stringify({ item: entry.observation }), JSON.stringify(entry.candidates), JSON.stringify(decision), JSON.stringify(sourceIds), status, JSON.stringify({ automatic: true }), revision, timestamp, timestamp);
}
