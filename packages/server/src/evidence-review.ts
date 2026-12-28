import { inspectSourceReferences, rescueDialogueEvidence, sourceRangeIsVisible, dialogueMessageMatches, normalizeRecognitionReferences, type ExtractionDraftResult, type SourceReferenceIssue } from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
export type EvidenceIssue = SourceReferenceIssue;

export type WithheldRecognition = {
  holder: string;
  what: string;
  reasonCode: "holder_access_unverified";
};

const shortDisplayText = (value: unknown): string => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 160);

export function describeWithheldRecognitions(draft: ExtractionDraftResult, resolveIdentity?: (value:string)=>import("@rcm/shared").ResolvedEntityIdentity): WithheldRecognition[] {
  const normalized = normalizeRecognitionReferences(draft,resolveIdentity);
  return normalized.rejected.flatMap((issue) => {
    const social = draft.socialKnowledge?.[issue.index];
    if (!social) return [];
    const memory = draft.memories.find((item) => item.key === social.memoryKey);
    const what = shortDisplayText((issue.detailKeys.length ? issue.detailKeys : (social.cognitionDetailKeys ?? []))
      .map((key) => memory?.details?.find((detail) => detail.key === key)?.text)
      .filter(Boolean)
      .join(" · ")) || shortDisplayText(memory?.title) || "인식 기록";
    return [{ holder: shortDisplayText(social.holder), what, reasonCode: issue.reasonCode }];
  });
}

export function evidenceReviewIsBlocking(jobStatus: string | undefined, payload: Record<string, unknown>): boolean {
  // Archiving a terminal job hides its history without reopening evidence review.
  if (jobStatus === "done" || jobStatus === "completed" || jobStatus === "archived") return false;
  return payload.sourceRecovery !== true;
}

export function countBlockingExtractionAudits(db: RcmDatabase, chatId: string): number {
  const rows = db.prepare(`SELECT a.status,j.status AS job_status,json_object('sourceRecovery',j.payload_json -> '$.sourceRecovery') AS payload_json
    FROM extraction_audits a LEFT JOIN jobs j ON j.id=a.job_id AND j.chat_id=a.chat_id
    WHERE a.chat_id=? AND a.status IN ('pending_review','failed')`).all(chatId) as Array<{ status: string; job_status?: string; payload_json?: string }>;
  return rows.filter((row) => {
    try { return evidenceReviewIsBlocking(row.job_status, JSON.parse(row.payload_json || "{}")); }
    catch { return true; }
  }).length;
}

export function sourceMessages(db: RcmDatabase, chatId: string, sourceIds: string[]) {
  return db.prepare(`SELECT message_id AS id,role,canonical_content AS content,canonical_hash AS canonicalHash FROM messages WHERE chat_id=?
    AND message_id IN (SELECT value FROM json_each(?)) AND lifecycle IN ('committed','client_pruned')
    AND memory_excluded=0 AND host_visibility IN ('active','all_before')`).all(chatId, JSON.stringify(sourceIds)) as Array<{ id: string; role: string; content: string; canonicalHash: string }>;
}

type Sources = ReturnType<typeof sourceMessages>;

// Passages need one location. Plain citations only identify a message.
function uniqueQuote(messages: Sources, quote: string, precision: "message" | "span") {
  if (!quote.trim()) return;
  let match: { messageId: string; startOffset: number } | undefined;
  for (const { id, content } of messages) {
    for (let at = content.indexOf(quote); at >= 0; at = content.indexOf(quote, at + 1)) {
      if (!sourceRangeIsVisible(content, at, at + quote.length)) continue;
      if (match) return;
      match = { messageId: id, startOffset: at };
      if (precision === "message") break;
    }
  }
  return match;
}

/** Mutate only a fresh draft. Unknown IDs, unresolved selectors and versioned
 * ranges stay with their own validators. Never change quotes or access scope. */
export function repairEvidenceMessageIds(draft: ExtractionDraftResult, messages: Sources): void {
  const sources = new Map(messages.map(m => [m.id, m.content]));
  function visit(value: unknown): void {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) return value.forEach(visit);
    const item = value as Record<string, unknown>;
    if (Array.isArray(item.evidence)) for (const citation of item.evidence) {
      if (!citation || typeof citation.messageId !== "string" || typeof citation.quote !== "string"
        || Object.keys(citation).length !== 2) continue;
      const current = sources.get(citation.messageId);
      if (current === undefined || current.includes(citation.quote)) continue;
      const match = uniqueQuote(messages, citation.quote, "message");
      if (match) citation.messageId = match.messageId;
    }
    for (const [key, child] of Object.entries(item)) if (key !== "evidence") visit(child);
  }
  visit(draft);
}

export function rescueDraftDialogues(db: RcmDatabase, chatId: string, sourceIds: string[], draft: ExtractionDraftResult): ExtractionDraftResult {
  const messages = sourceMessages(db, chatId, sourceIds);
  const rescued = structuredClone(draft);
  repairEvidenceMessageIds(rescued, messages);
  for (const memory of rescued.memories) for (const dialogue of memory.keyDialogues ?? []) {
    const matches = dialogueMessageMatches(dialogue.text, messages).filter(match => match.complete);
    if (matches.length !== 1) continue;
    const {message,segments} = matches[0]!;
    dialogue.messageId = message.id;
    dialogue.evidence = segments.map(({startOffset,endOffset,quote}) => ({
      messageId:message.id,canonicalHash:message.canonicalHash,startOffset,endOffset,quote}));
  }
  for (const passage of rescued.sourcePassages ?? []) {
    const span = uniqueQuote(messages, passage.quote, "span");
    if (span) { passage.messageId = span.messageId; passage.startOffset = span.startOffset; }
  }
  return rescueDialogueEvidence(rescued, messages);
}

export function inspectDraftEvidence(db: RcmDatabase, chatId: string, sourceIds: string[], draft: ExtractionDraftResult): EvidenceIssue[] {
  return inspectSourceReferences(draft, sourceMessages(db, chatId, sourceIds));
}

export function describeEvidenceReview(db: RcmDatabase, chatId: string, jobId: string, draft: ExtractionDraftResult, sourceIds: string[]) {
  const job = db.prepare("SELECT status,json_object('sourceRecovery',payload_json -> '$.sourceRecovery','batchId',json_extract(payload_json,'$.batchId')) AS payload_json FROM jobs WHERE id=? AND chat_id=?").get(jobId, chatId) as { status: string; payload_json: string } | undefined;
  const payload = JSON.parse(job?.payload_json ?? "{}");
  const issues = inspectDraftEvidence(db, chatId, sourceIds, draft);
  const sourceMessages = db.prepare(`SELECT message_id AS id,role,ordinal,canonical_content AS content FROM messages WHERE chat_id=?
    AND message_id IN (SELECT value FROM json_each(?)) AND lifecycle IN ('committed','client_pruned')
    AND memory_excluded=0 AND host_visibility IN ('active','all_before') ORDER BY ordinal`).all(chatId, JSON.stringify(sourceIds));
  const appliedMemories = payload.batchId ? (db.prepare("SELECT count(*) AS n FROM memories WHERE chat_id=? AND source_batch_id=? AND active=1").get(chatId, payload.batchId) as { n: number }).n : 0;
  return { blocking: evidenceReviewIsBlocking(job?.status, payload), issues, sourceMessages, appliedMemories };
}
