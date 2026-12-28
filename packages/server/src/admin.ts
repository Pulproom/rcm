import { jobLastServedKey } from "./jobs.js";
import { closedTurnInputSql } from "./turn-clock.js";
import { countBlockingExtractionAudits } from "./evidence-review.js";
import { listDashboardConflicts } from "./conflicts.js";
import { countPendingSmallReviews } from "./small-review.js";
import { markSourceDeleted } from "./albums.js";
import { assertUserChat, hasActiveChatWork, userChatSql } from './chat-work.js';
import { assertChatUnlocked, upgradeLockSql } from './upgrade-lock.js';
import { lineageRevisionKey } from './lineage-revisions.js';
import { clearAuxiliaryInputs } from './auxiliary-input-cache.js';
import type { RcmDatabase } from "./db.js";
import type { EmbeddingService } from "./embedding.js";
import { deleteChatCaches, deleteDerivedRows, renewMemoryEpoch } from "./derived-state.js";
import { materializeInitialRelationshipProjections } from "./initial-calibration.js";
import { calendarEventsKey } from "./calendar-events.js";
import { memoryBookmarksKey, memoryPreferencesKey } from "./memory-bookmarks.js";
import { readPersonaName, viewPreferencesKey, writePersonaHint } from "./view-preferences.js";
import { userDeletionsKey, ledgerEditOriginsKey } from "./user-deletions.js";
import { removedAliasesKey } from "./entities.js";
import { dialogueAccessIdentityKey, detailAccessEditsKey } from "./item-access.js";
import { chatPacketBudgetKey } from "./story-spine.js";
import { narrationViewpointKey } from "./perspectives.js";

export interface ChatAdminSummary {
  id: string;
  upgradeLocked: boolean;
  chatTitle: string;
  characterId: string;
  characterName: string;
  profile: string;
  memoryLanguage: "en" | "ko" | "ja" | "zh";
  pendingMemoryLanguage?: "en" | "ko" | "ja" | "zh";
  updatedAt: number;
  engagedAt: number | null;
  lastSeenAt: number;
  messages: number;
  committedMessages: number;
  activeMessages: number;
  hasImportedMemory: boolean;
  clientPrunedMessages: number;
  disabledMessages: number;
  memories: number;
  relationships: number;
  assertions: number;
  beliefs: number;
  promises: number;
  pendingReviews: number;
  pendingConflicts: number;
  embeddings: number;
  jobs: number;
  reprocessableMessages: number;
  ingestionState: "historical_pending" | "managed" | "cleared";
  bufferedMessages: number;
  waitingForAssistant: number;
  recoverableMessages: number;
  historicalBackfillMessages: number;
  approximateBytes: number;
  retrievalDiagnosticsEnabled?: boolean;
  lineage?: { status: string; kind?: string; parentChatId?: string; parentTitle?: string; forkOrdinal?: number };
}

function activeLeaseCount(db: RcmDatabase, chatIds: string[]): number {
  if (chatIds.length === 0) return 0;
  const placeholders = chatIds.map(() => "?").join(",");
  return (db.prepare(`
    SELECT count(*) AS count FROM jobs
    WHERE chat_id IN (${placeholders}) AND status='leased' AND leased_until>=?
  `).get(...chatIds, Date.now()) as { count: number }).count;
}

function requireNoActiveLease(db: RcmDatabase, chatIds: string[]): void {
  chatIds.forEach(chatId=>{ assertUserChat(db,chatId); assertChatUnlocked(db,chatId); });
  if (activeLeaseCount(db, chatIds) > 0) throw new Error("Active extraction call must finish before deleting memory data");
}

export function listAdminChats(db: RcmDatabase, includeRetrievalDiagnostics = false): ChatAdminSummary[] {
  const rows = db.prepare(`
    SELECT c.engaged_at,c.last_seen_at,c.id,c.chat_title,c.character_id,c.profile,c.memory_language,c.pending_memory_language,CASE WHEN json_valid(c.static_json) THEN json_extract(c.static_json,'$.characterName') END AS character_name,c.ingestion_state,c.updated_at,
      ${upgradeLockSql('c.id')} AS upgrade_locked,
      l.status AS lineage_status,l.kind AS lineage_kind,l.parent_chat_id,
      COALESCE((SELECT chat_title FROM chats p WHERE p.id=l.parent_chat_id),l.parent_title) AS parent_title,l.fork_ordinal,
      (SELECT count(*) FROM messages m WHERE m.chat_id=c.id) AS messages,
      (SELECT count(*) FROM messages m WHERE m.chat_id=c.id AND m.source_kind<>'archive' AND m.host_visibility='active' AND m.lifecycle IN ('committed','pending')) AS active_messages,
      EXISTS(SELECT 1 FROM messages m WHERE m.chat_id=c.id AND m.source_kind='archive') AS has_imported_memory,
      (SELECT count(*) FROM messages m WHERE m.chat_id=c.id AND m.lifecycle='committed') AS committed_messages,
      (SELECT count(*) FROM messages m WHERE m.chat_id=c.id AND m.lifecycle='client_pruned') AS client_pruned_messages,
      (SELECT count(*) FROM messages m WHERE m.chat_id=c.id AND m.host_visibility IN ('disabled','comment')) AS disabled_messages,
      (SELECT count(*) FROM memories m WHERE m.chat_id=c.id) AS memories,
      (SELECT count(*) FROM relationship_projections r WHERE r.chat_id=c.id) AS relationships,
      (SELECT count(*) FROM assertions a WHERE a.chat_id=c.id) AS assertions,
      (SELECT count(*) FROM beliefs b WHERE b.chat_id=c.id) AS beliefs,
      (SELECT count(*) FROM promises p WHERE p.chat_id=c.id) AS promises,
      (SELECT count(*) FROM reconciliation_items r WHERE r.chat_id=c.id AND r.status='pending') AS pending_reviews,
      (SELECT count(*) FROM embedding_items e WHERE e.chat_id=c.id) AS embeddings,
      (SELECT count(*) FROM jobs j WHERE j.chat_id=c.id) AS jobs,
      (SELECT count(*) FROM server_meta s WHERE s.key='retrieval_trace_chat:' || c.id AND s.value='1') AS retrieval_diagnostics_enabled,
      (SELECT count(*) FROM messages m WHERE m.chat_id=c.id AND m.lifecycle IN ('committed','client_pruned') AND m.host_visibility IN ('active','all_before') AND m.memory_excluded=0 AND m.content IS NOT NULL AND m.extraction_state IN ('pending','cancelled') AND NOT ${closedTurnInputSql}) AS reprocessable_messages,
      (SELECT count(*) FROM messages m WHERE m.chat_id=c.id AND m.lifecycle='committed' AND m.host_visibility IN ('active','all_before') AND m.memory_excluded=0 AND m.content IS NOT NULL AND m.extraction_state='pending' AND NOT ${closedTurnInputSql}) AS buffered_messages,
      (SELECT count(*) FROM messages m WHERE m.chat_id=c.id AND m.role='user' AND m.lifecycle='committed' AND m.host_visibility IN ('active','all_before') AND m.memory_excluded=0 AND m.extraction_state='pending' AND NOT EXISTS (SELECT 1 FROM messages a WHERE a.chat_id=m.chat_id AND a.role='assistant' AND a.lifecycle='committed' AND a.host_visibility IN ('active','all_before') AND a.ordinal>m.ordinal)) AS waiting_for_assistant,
      (SELECT count(*) FROM messages m WHERE m.chat_id=c.id AND m.lifecycle IN ('committed','client_pruned') AND m.host_visibility IN ('active','all_before') AND m.memory_excluded=0 AND m.content IS NOT NULL AND m.extraction_state='cancelled') AS recoverable_messages,
      COALESCE((SELECT sum(length(CAST(content AS BLOB))) FROM messages m WHERE m.chat_id=c.id),0)
        + COALESCE((SELECT sum(length(CAST(title AS BLOB))+length(CAST(content AS BLOB))) FROM memories m WHERE m.chat_id=c.id),0) AS approximate_bytes
    FROM chats c LEFT JOIN chat_lineage l ON l.child_chat_id=c.id WHERE ${userChatSql('c')} ORDER BY c.updated_at DESC
  `).all() as Array<{
    upgrade_locked: number;
    engaged_at: number | null; last_seen_at: number; id: string; chat_title: string | null; character_id: string; profile: string; memory_language: "en" | "ko" | "ja" | "zh"; pending_memory_language: "en" | "ko" | "ja" | "zh" | null; character_name: string | null; ingestion_state: "historical_pending" | "managed" | "cleared"; updated_at: number;
    messages: number; active_messages: number; has_imported_memory: number; committed_messages: number; client_pruned_messages: number; disabled_messages: number; memories: number; relationships: number; assertions: number; beliefs: number; promises: number; pending_reviews: number; embeddings: number; jobs: number; retrieval_diagnostics_enabled: number; reprocessable_messages: number; buffered_messages: number; waiting_for_assistant: number; recoverable_messages: number; approximate_bytes: number;
    lineage_status: string | null; lineage_kind: string | null; parent_chat_id: string | null; parent_title: string | null; fork_ordinal: number | null;
  }>;
  return rows.map((row) => {
    const characterName = row.character_name || row.character_id;
    return {
      id: row.id,
      upgradeLocked:Boolean(row.upgrade_locked),
      chatTitle: row.chat_title?.trim() || "",
      characterId: row.character_id,
      characterName,
      profile: row.profile,
      memoryLanguage: row.memory_language,
      pendingMemoryLanguage: row.pending_memory_language ?? undefined,
      ...(includeRetrievalDiagnostics ? { retrievalDiagnosticsEnabled: row.retrieval_diagnostics_enabled > 0 } : {}),
      updatedAt: row.updated_at,
      engagedAt: row.engaged_at, lastSeenAt: row.last_seen_at,
      messages: row.messages,
      activeMessages: row.active_messages,
      hasImportedMemory: Boolean(row.has_imported_memory),
      committedMessages: row.committed_messages,
      clientPrunedMessages: row.client_pruned_messages,
      disabledMessages: row.disabled_messages,
      memories: row.memories,
      relationships: row.relationships,
      assertions: row.assertions,
      beliefs: row.beliefs,
      promises: row.promises,
      pendingReviews: row.pending_reviews + countBlockingExtractionAudits(db, row.id) + countPendingSmallReviews(db, row.id),
      pendingConflicts: listDashboardConflicts(db,row.id).filter(item => item.status === 'pending').length,
      embeddings: row.embeddings,
      jobs: row.jobs,
      reprocessableMessages: row.reprocessable_messages,
      ingestionState: row.ingestion_state,
      bufferedMessages: row.ingestion_state === "managed" ? row.buffered_messages : 0,
      waitingForAssistant: row.waiting_for_assistant,
      recoverableMessages: row.recoverable_messages,
      historicalBackfillMessages: row.ingestion_state === "historical_pending" ? row.buffered_messages : 0,
      approximateBytes: row.approximate_bytes,
      lineage: row.lineage_status ? { status: row.lineage_status, kind: row.lineage_kind ?? undefined, parentChatId: row.parent_chat_id ?? undefined, parentTitle: row.parent_title ?? undefined, forkOrdinal: row.fork_ordinal ?? undefined } : undefined,
    };
  });
}

export function resetDerivedChat(db: RcmDatabase, embeddings: EmbeddingService, chatId: string): boolean {
  const exists = db.prepare("SELECT 1 FROM chats WHERE id=?").get(chatId);
  if (!exists) return false;
  requireNoActiveLease(db, [chatId]);
  embeddings.removeChat(chatId);
  db.transaction(() => {
    deleteDerivedRows(db, chatId, { preserveInitialCalibration: true });
    materializeInitialRelationshipProjections(db, chatId);
    db.prepare(`
      UPDATE messages SET extraction_state='cancelled',updated_at=?
      WHERE chat_id=? AND content IS NOT NULL AND lifecycle IN ('committed','client_pruned') AND host_visibility IN ('active','all_before')
    `).run(Date.now(), chatId);
    db.prepare("DELETE FROM chat_lineage_items WHERE child_chat_id=? AND item_kind<>'message'").run(chatId);
    db.prepare("UPDATE chats SET ingestion_state='cleared',updated_at=? WHERE id=?").run(Date.now(), chatId);
  })();
  return true;
}

export function reprocessChat(
  db: RcmDatabase,
  embeddings: EmbeddingService,
  chatId: string,
  activatePendingMemoryLanguage = false,
): number {
  const chat = db.prepare("SELECT pending_memory_language FROM chats WHERE id=?").get(chatId) as { pending_memory_language: string | null } | undefined;
  if (!chat) throw new Error("Chat not found");
  requireNoActiveLease(db, [chatId]);
  embeddings.removeChat(chatId);
  const timestamp = Date.now();
  return db.transaction(() => {
    deleteDerivedRows(db, chatId, { preserveUserCorrections: false });
    clearAuxiliaryInputs(db, chatId);
    db.prepare("DELETE FROM memory_activation_state WHERE chat_id=?").run(chatId);
    for (const key of [memoryBookmarksKey(chatId), memoryPreferencesKey(chatId), userDeletionsKey(chatId),
      removedAliasesKey(chatId), ledgerEditOriginsKey(chatId), detailAccessEditsKey(chatId), dialogueAccessIdentityKey(chatId),
      `source_coverage_retry:${chatId}`, `source_coverage_family:${chatId}`, `source_coverage_folded:${chatId}`]) {
      db.prepare("DELETE FROM server_meta WHERE key=?").run(key);
    }
    db.prepare("DELETE FROM chat_lineage_items WHERE child_chat_id=? AND item_kind<>'message'").run(chatId);
    const changed = db.prepare(`
      UPDATE messages SET extraction_state='pending',updated_at=?
      WHERE chat_id=? AND content IS NOT NULL AND lifecycle IN ('committed','client_pruned') AND host_visibility IN ('active','all_before')
    `).run(timestamp, chatId).changes;
    if (activatePendingMemoryLanguage && chat.pending_memory_language) {
      db.prepare(`UPDATE chats SET memory_language=pending_memory_language,pending_memory_language=NULL,ingestion_state='managed',updated_at=? WHERE id=?`).run(timestamp, chatId);
    } else {
      db.prepare(`UPDATE chats SET ingestion_state='managed',updated_at=? WHERE id=?`).run(timestamp, chatId);
    }
    return changed;
  })();
}

export function prepareChatReprocess(db: RcmDatabase, chatId: string): number {
  requireNoActiveLease(db, [chatId]);
  return db.transaction(() => {
    const changed = db.prepare(`
      UPDATE messages SET extraction_state='pending',updated_at=?
      WHERE chat_id=? AND content IS NOT NULL AND lifecycle IN ('committed','client_pruned') AND host_visibility IN ('active','all_before')
    `).run(Date.now(), chatId).changes;
    db.prepare("UPDATE chats SET ingestion_state='managed',updated_at=? WHERE id=?").run(Date.now(), chatId);
    return changed;
  })();
}

export function deleteChats(db: RcmDatabase, embeddings: EmbeddingService, chatIds: string[]): number {
  const unique = [...new Set(chatIds)];
  if (unique.length === 0) return 0;
  requireNoActiveLease(db, unique);
  const placeholders = unique.map(() => "?").join(",");
  const children = db.prepare(`SELECT child_chat_id FROM chat_lineage
    WHERE status='inherited' AND parent_chat_id IN (${placeholders})
      AND child_chat_id NOT IN (${placeholders})`).all(...unique, ...unique) as Array<{ child_chat_id: string }>;
  children.forEach(child=>assertChatUnlocked(db,child.child_chat_id));
  return db.transaction(() => {
    // Resolve before deleting any ancestor, including multi-generation bulk cleanup.
    for (const child of children) writePersonaHint(db, child.child_chat_id, readPersonaName(db, child.child_chat_id));
    deleteChatCaches(db, unique);
    for (const chatId of unique) {
      embeddings.removeChat(chatId);
      markSourceDeleted(db, chatId);
      renewMemoryEpoch(db,chatId);
      clearAuxiliaryInputs(db,chatId);
      db.prepare("DELETE FROM server_meta WHERE key IN (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(`retrieval_trace_chat:${chatId}`, memoryBookmarksKey(chatId), memoryPreferencesKey(chatId), viewPreferencesKey(chatId), calendarEventsKey(chatId), `user_deletions:${chatId}`, `persona_hint:${chatId}`, `ledger_edit_origins:${chatId}`, removedAliasesKey(chatId), detailAccessEditsKey(chatId), dialogueAccessIdentityKey(chatId), `quiz_history_boundary:${chatId}`, `source_coverage_retry:${chatId}`, `source_coverage_family:${chatId}`, `source_coverage_folded:${chatId}`, lineageRevisionKey(chatId));
    }
    for (const chatId of unique) db.prepare("DELETE FROM server_meta WHERE key IN (?,?,?)").run(chatPacketBudgetKey(chatId),narrationViewpointKey(chatId),jobLastServedKey(chatId));
    return db.prepare(`DELETE FROM chats WHERE id IN (${placeholders})`).run(...unique).changes;
  })();
}

const DAY = 86_400_000;
const CLEANUP_KEY = "unengaged_chat_cleanup";

export function recentChatCleanup(db: RcmDatabase): { at: number; count: number } {
  const row = db.prepare("SELECT value FROM server_meta WHERE key=?").get(CLEANUP_KEY) as { value: string } | undefined;
  return row ? JSON.parse(row.value) : { at: 0, count: 0 };
}

/** Candidate IDs grant no deletion authority; every guard is read under the write transaction. */
export function deleteUnengagedChats(db: RcmDatabase, embeddings: EmbeddingService, candidates: string[], before?: number): number {
  candidates.forEach(id=>assertUserChat(db,id));
  return db.transaction(() => {
    const eligible = db.prepare(`SELECT c.id FROM chats c WHERE c.id=? AND ${userChatSql('c')} AND c.engaged_at IS NULL
      AND (? IS NULL OR c.last_seen_at<?)
      AND NOT EXISTS(SELECT 1 FROM memories WHERE chat_id=c.id)
      AND NOT EXISTS(SELECT 1 FROM jobs WHERE chat_id=c.id)
      AND NOT EXISTS(SELECT 1 FROM messages WHERE chat_id=c.id AND source_kind='archive')
      AND NOT EXISTS(SELECT 1 FROM server_meta WHERE key GLOB 'chat_open:*' AND value=c.id)
      AND NOT EXISTS(SELECT 1 FROM server_meta WHERE key = 'calendar_events:' || c.id)
      AND NOT EXISTS(SELECT 1 FROM chat_lineage WHERE child_chat_id=c.id OR parent_chat_id=c.id)`);
    let count = 0;
    for (const id of new Set(candidates)) {
      // Protect all lineage endpoints, including unresolved and multi-generation families.
      if (!eligible.get(id, before ?? null, before ?? null) || hasActiveChatWork(db, id)) continue;
      count += deleteChats(db, embeddings, [id]);
    }
    return count;
  }).immediate();
}

export function cleanupUnengagedChats(db: RcmDatabase, embeddings: EmbeddingService, timestamp = Date.now()): number {
  return db.transaction(() => {
    if (timestamp - recentChatCleanup(db).at < DAY) return 0;
    const before = timestamp - 30 * DAY;
    const ids = (db.prepare(`SELECT id FROM chats WHERE engaged_at IS NULL AND last_seen_at<? AND ${userChatSql()}`).all(before) as { id: string }[]).map(row => row.id);
    const count = deleteUnengagedChats(db, embeddings, ids, before);
    db.prepare("INSERT INTO server_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(CLEANUP_KEY, JSON.stringify({ at: timestamp, count }));
    console.info(`[RCM] Unengaged chat cleanup deleted=${count}`);
    return count;
  }).immediate();
}
