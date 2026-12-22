import type { RcmDatabase } from "./db.js";
import { extractionBufferStats } from "./jobs.js";
import { closedTurnInputSql } from "./turn-clock.js";

export interface IngestionSummary {
  ingestionState: "historical_pending" | "managed" | "cleared";
  bufferedMessages: number;
  waitingForAssistant: number;
  recoverableMessages: number;
  historicalBackfillMessages: number;
  bufferedTurns: number;
  protectedTurns: number;
  bufferedSourceTokens: number;
  extractionGroupTurns: number;
  excludedMessages: number;
}

/** Packet freshness needs existence, not dashboard counts or tokenization. */
export function hasBufferedSource(db: RcmDatabase, chatId: string, ingestionState: string): boolean {
  return Boolean(db.prepare(`SELECT 1 FROM messages m
    WHERE m.chat_id=? AND m.memory_excluded=0 AND m.lifecycle='committed' AND m.host_visibility IN ('active','all_before') AND m.extraction_state='pending'
      AND NOT ${closedTurnInputSql}
      AND ((?='managed' AND m.content IS NOT NULL) OR (m.role='user' AND NOT EXISTS (
        SELECT 1 FROM messages a WHERE a.chat_id=m.chat_id AND a.role='assistant' AND a.lifecycle='committed'
          AND a.host_visibility IN ('active','all_before') AND a.ordinal>m.ordinal)))
    LIMIT 1`).get(chatId, ingestionState));
}

type IngestionSource = { role: string; ordinal: number; lifecycle: string; host_visibility: string; extraction_state: string; memory_excluded: number; available: number; closed_input: number };

/** Reuse the provenance metadata already needed by the home date picker. */
export function ingestionSourceCounts(rows: readonly IngestionSource[]) {
  const visible = (row: IngestionSource) => ['active', 'all_before'].includes(row.host_visibility);
  const lastAssistant = rows.reduce((last, row) => row.role === 'assistant' && row.lifecycle === 'committed' && visible(row) ? Math.max(last, row.ordinal) : last, -1);
  const result = { pending: 0, recoverable: 0, excluded: 0, waiting: 0 };
  for (const row of rows) {
    if (row.memory_excluded === 1 && ['pending', 'committed', 'client_pruned'].includes(row.lifecycle)) result.excluded++;
    if (row.memory_excluded || row.closed_input || row.lifecycle !== 'committed' || !visible(row)) continue;
    if (row.available && row.extraction_state === 'pending') result.pending++;
    if (row.available && row.extraction_state === 'cancelled') result.recoverable++;
    if (row.role === 'user' && row.extraction_state === 'pending' && row.ordinal >= lastAssistant) result.waiting++;
  }
  return result;
}

export function ingestionSummary(db: RcmDatabase, chatId: string, summary = false, counts?: ReturnType<typeof ingestionSourceCounts>, membership?: ReturnType<typeof import('./turn-clock.js').sourceTurnMembership>): IngestionSummary {
  const chat = db.prepare("SELECT ingestion_state,extraction_group_turns FROM chats WHERE id=?").get(chatId) as { ingestion_state: IngestionSummary["ingestionState"]; extraction_group_turns:number } | undefined;
  if (summary) return {ingestionState:chat?.ingestion_state ?? "managed",bufferedMessages:0,waitingForAssistant:0,recoverableMessages:0,
    historicalBackfillMessages:0,bufferedTurns:0,protectedTurns:0,bufferedSourceTokens:0,excludedMessages:0,
    extractionGroupTurns:Math.min(50,Math.max(1,Math.round(chat?.extraction_group_turns ?? 6)))};
  const row = counts ?? db.prepare(`SELECT
    SUM(CASE WHEN memory_excluded=0 AND lifecycle='committed' AND host_visibility IN ('active','all_before') AND content IS NOT NULL AND extraction_state='pending' AND NOT ${closedTurnInputSql} THEN 1 ELSE 0 END) AS pending,
    SUM(CASE WHEN memory_excluded=0 AND lifecycle='committed' AND host_visibility IN ('active','all_before') AND content IS NOT NULL AND extraction_state='cancelled' THEN 1 ELSE 0 END) AS recoverable,
    SUM(CASE WHEN memory_excluded=1 AND lifecycle IN ('pending','committed','client_pruned') THEN 1 ELSE 0 END) AS excluded
    FROM messages m WHERE chat_id=?`).get(chatId) as { pending: number | null; recoverable: number | null; excluded: number | null };
  const waiting = counts?.waiting ?? (db.prepare("SELECT count(*) AS count FROM messages m WHERE m.chat_id=? AND m.memory_excluded=0 AND m.role='user' AND m.lifecycle='committed' AND m.host_visibility IN ('active','all_before') AND m.extraction_state='pending' AND NOT EXISTS (SELECT 1 FROM messages a WHERE a.chat_id=m.chat_id AND a.role='assistant' AND a.lifecycle='committed' AND a.host_visibility IN ('active','all_before') AND a.ordinal>m.ordinal)").get(chatId) as { count: number }).count;
  const state = chat?.ingestion_state ?? "managed";
  const pending = Number(row.pending ?? 0);
  const buffer = extractionBufferStats(db, chatId, membership);
  return {
    ingestionState: state,
    bufferedMessages: state === "managed" ? Math.max(0, pending - waiting) : 0,
    waitingForAssistant: waiting,
    recoverableMessages: Number(row.recoverable ?? 0),
    excludedMessages: Number(row.excluded ?? 0),
    historicalBackfillMessages: state === "historical_pending" ? pending : 0,
    ...buffer,
  };
}
