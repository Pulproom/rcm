import { assertChatUnlocked, assertUpgradeJobWritable, chatUpgradeLock } from './upgrade-lock.js';
import { ROLEPLAY_ARCHIVE_FRAMING } from "@rcm/shared";
import { createHash, randomUUID } from "node:crypto";
import { acceptQuizItems, orderStoryMemories, estimateTokens, measureAuxiliaryPrompt, isScene, sceneNumbers, QUIZ_BATCH_SIZE, quizDateLabel, QUIZ_MIX, QUIZ_REFILL_BELOW,
  type QuizRegenerateResponse, type QuizStatus, type LeasedJob, type MemoryLanguage, type RpProfile, type QuizJobMeta, type QuizAnswerResponse, type QuizDraftItem, type QuizNextResponse, type QuizQuestion, type QuizStats } from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { auxiliaryModelReady } from "./server-llm.js";
import { initialCalibrationView } from "./initial-calibration.js";

export interface QuizSceneRow {
  id: string; memory_key: string; type: string; title: string; content: string;
  story_time: string | null; locations_json: string; participants_json: string;
  landmark: number; capsule_parent_id: string | null; created_revision: number; source_ordinal: number | null;
  lineCorrections?: string;
  sourceOnly?: boolean;
  sourceMessageIds?: string[];
  context?: string;
  sourceText?: string;
  created_at?: number;
}
export interface QuizMaterial {
  scenes: Array<{ ref: string; memoryId: string; rich: boolean; text: string; excerpt: string; questions: string[]; limit?: number; sourceMessageIds?: string[] }>;
  sceneCount: number;
  targetCount?: number;
}

const PROMPT_CAP = 40_000;
const INPUT_TOKEN_CAP = 10_000;
const EXCERPT_CAP = 1_200;
const PLAIN_CAP = 900;
const RICH_CAP = 3_200;

export function quizSceneRows(db: RcmDatabase, chatId: string): QuizSceneRow[] {
  return allQuizSceneRows(db, chatId).filter(row => row.active === 1);
}

// Inactive scenes still own dashboard numbers and the day's precision. Filter
// quiz material only after ordering the same complete scene set as the UI.
function allQuizSceneRows(db: RcmDatabase, chatId: string): Array<QuizSceneRow & { active: number }> {
  const rows = db.prepare(`SELECT m.id,m.memory_key,m.type,m.title,m.content,m.story_time,m.locations_json,m.participants_json,m.landmark,m.capsule_parent_id,m.created_revision,m.created_at,m.active,
      (SELECT json_group_array(json_object('id',id,'text',text,'hidden',user_hidden)) FROM
        (SELECT id,text,user_hidden FROM memory_details WHERE chat_id=m.chat_id AND memory_id=m.id AND (user_edited=1 OR user_hidden=1) ORDER BY id)) AS lineCorrections,
      (SELECT MIN(msg.ordinal) FROM evidence_spans e JOIN messages msg ON msg.chat_id=e.chat_id AND msg.message_id=e.message_id WHERE e.memory_id=m.id) AS source_ordinal
    FROM memories m WHERE m.chat_id=?`).all(chatId) as Array<QuizSceneRow & { active: number }>;
  return orderStoryMemories(rows.filter(isScene));
}

interface QuizStateRow {
  enabled: number; streak: number; best_streak: number; answered: number; correct: number; last_batch_scene_count: number;
}
interface QuizItemRow {
  id: string; format: QuizDraftItem["format"]; difficulty: QuizDraftItem["difficulty"]; question: string;
  options_json: string; answer_index: number; explanation: string; quote: string | null; memory_id: string;
  answered_at: number | null; chosen_index: number | null; correct: number | null;
  retry_after: number | null;
}

function sceneFingerprint(scene: Pick<QuizSceneRow, "title" | "content" | "lineCorrections">): string {
  return createHash("sha256").update(JSON.stringify([scene.title, scene.content,...(scene.lineCorrections && scene.lineCorrections !== "[]" ? [scene.lineCorrections] : [])])).digest("hex");
}

/** Capture before a source-guarded episode regeneration, never during an ordinary edit. */
export function snapshotRegenerationQuizzes(db: RcmDatabase, chatId: string, memoryIds: string[]) {
  const selected = new Set(memoryIds);
  return quizSceneRows(db, chatId).filter(scene => selected.has(scene.id)).map(scene => {
    const sources = db.prepare(`SELECT DISTINCT msg.message_id,
        CASE WHEN msg.canonical_hash<>'' THEN msg.canonical_hash ELSE msg.content_hash END hash
      FROM evidence_spans e JOIN messages msg ON msg.chat_id=e.chat_id AND msg.message_id=e.message_id
      WHERE e.chat_id=? AND e.memory_id=? AND msg.content IS NOT NULL
        AND msg.lifecycle IN ('committed','client_pruned') AND msg.host_visibility IN ('active','all_before')
      ORDER BY msg.message_id`).all(chatId, scene.id);
    return { id: scene.id, fingerprint: sceneFingerprint(scene), sources: sources.length ? JSON.stringify(sources) : null };
  });
}

export function preserveRegenerationQuizzes(db: RcmDatabase, chatId: string, before: ReturnType<typeof snapshotRegenerationQuizzes>): void {
  const after = new Map(snapshotRegenerationQuizzes(db, chatId, before.map(row => row.id)).map(row => [row.id, row]));
  const update = db.prepare(`UPDATE quiz_items SET memory_fingerprint=? WHERE chat_id=? AND memory_id=?
    AND retired_at IS NULL AND memory_fingerprint=?`);
  for (const prior of before) {
    const current = after.get(prior.id);
    if (prior.sources && current?.sources === prior.sources) update.run(current.fingerprint, chatId, prior.id, prior.fingerprint);
  }
}

export function snapshotMergedSceneQuizzes(db: RcmDatabase, chatId: string, memoryIds: string[]): Map<string, string> {
  const selected = new Set(memoryIds);
  return new Map(quizSceneRows(db, chatId).filter((scene) => selected.has(scene.id)).map((scene) => [scene.id, sceneFingerprint(scene)]));
}

export function preserveMergedSceneQuizzes(db: RcmDatabase, chatId: string, targetId: string, before: ReadonlyMap<string, string>): void {
  const after = quizSceneRows(db, chatId).find((scene) => scene.id === targetId);
  const nextFingerprint = after ? sceneFingerprint(after) : null;
  const updateValid = db.prepare(`UPDATE quiz_items SET memory_id=?,memory_fingerprint=? WHERE chat_id=? AND memory_id=?
    AND retired_at IS NULL AND (memory_fingerprint IS NULL OR memory_fingerprint=?)`);
  const repointOther = db.prepare("UPDATE quiz_items SET memory_id=? WHERE chat_id=? AND memory_id=?");
  for (const [oldId, oldFingerprint] of before) {
    if (nextFingerprint) updateValid.run(targetId, nextFingerprint, chatId, oldId, oldFingerprint);
    if (oldId !== targetId) repointOther.run(targetId, chatId, oldId);
  }
}

// A typed source reference in the existing quiz reference column; never a memory record.
const SOURCE_REF = "source-chunk:";
const QUIZ_SOURCE_LAG = 2;
const QUIZ_SOURCE_REFILL_TURNS = 3;
const QUIZ_MIN_SOURCE_TURNS = 6;
const QUIZ_MIN_MEMORIES = 3;

/** No boundary means no approved source range, never permission to consume history. */
function quizSourceBoundary(db: RcmDatabase, chatId: string): number {
  const chat = db.prepare("SELECT ingestion_state FROM chats WHERE id=?").get(chatId) as { ingestion_state: string } | undefined;
  if (chat?.ingestion_state !== "historical_pending") return -1;
  const row = db.prepare("SELECT value FROM server_meta WHERE key=?").get(`quiz_history_boundary:${chatId}`) as { value: string } | undefined;
  return row && Number.isSafeInteger(Number(row.value)) ? Number(row.value) : Number.MAX_SAFE_INTEGER;
}

function sourceProgress(db: RcmDatabase, chatId: string): { cutoff: number | null; turns: number; completedTurns: number } {
  const floor = quizSourceBoundary(db, chatId);
  const replies = db.prepare(`SELECT COUNT(*) n FROM messages WHERE chat_id=? AND role='assistant'
    AND ordinal>? AND lifecycle IN ('committed','client_pruned') AND host_visibility IN ('active','all_before')`).get(chatId, floor) as { n: number };
  const boundary = db.prepare(`SELECT ordinal FROM messages WHERE chat_id=? AND role='assistant'
    AND ordinal>? AND lifecycle IN ('committed','client_pruned') AND host_visibility IN ('active','all_before') ORDER BY ordinal DESC LIMIT 1 OFFSET ?`).get(chatId, floor, QUIZ_SOURCE_LAG) as { ordinal: number } | undefined;
  return { cutoff: boundary?.ordinal ?? null, turns: Math.max(0, replies.n - QUIZ_SOURCE_LAG), completedTurns: replies.n };
}

/** Check before enqueue and again before lease; a toggle never authorizes a model call. */
function quizGenerationEligible(db: RcmDatabase, chatId: string): boolean {
  const { status } = initialCalibrationView(db, chatId);
  if (status === "awaiting_setup" || status === "unseeded") return false;
  const memories = db.prepare("SELECT COUNT(*) n FROM memories WHERE chat_id=? AND active=1").get(chatId) as { n: number };
  return memories.n >= QUIZ_MIN_MEMORIES || sourceProgress(db, chatId).completedTurns >= QUIZ_MIN_SOURCE_TURNS;
}

function quizContentRows(db: RcmDatabase, chatId: string, scenes = quizSceneRows(db, chatId), includeSources = false): QuizSceneRow[] {
  if (!includeSources && scenes.length >= QUIZ_MIN_MEMORIES && !db.prepare("SELECT 1 FROM quiz_items WHERE chat_id=? AND memory_id LIKE 'source-chunk:%' AND retired_at IS NULL LIMIT 1").get(chatId)) return scenes;
  const { cutoff } = sourceProgress(db, chatId);
  const rows = db.prepare(`SELECT message_id,role,ordinal,CASE WHEN canonical_hash<>'' THEN canonical_content ELSE content END AS content,updated_at,memory_excluded FROM messages WHERE chat_id=?
    AND ordinal>? AND lifecycle IN ('committed','client_pruned') AND host_visibility IN ('active','all_before') ORDER BY ordinal`)
    .all(chatId, quizSourceBoundary(db, chatId)) as Array<{message_id:string;role:string;ordinal:number;content:string|null;updated_at:number;memory_excluded:number}>;
  const chunks: QuizSceneRow[] = [];
  let previousExchange = "";
  let previousExchangeIds: string[] = [];
  for (let index = 1; index < rows.length; index++) {
    const reply = rows[index]!, user = rows[index - 1]!;
    if (reply.memory_excluded || user.memory_excluded || reply.role !== "assistant" || user.role !== "user" || reply.content === null || user.content === null
      || cutoff === null || reply.ordinal > cutoff) continue;
    const nearest = scenes.filter(scene => scene.source_ordinal !== null && scene.source_ordinal <= user.ordinal)
      .sort((a,b) => b.source_ordinal! - a.source_ordinal!)[0];
    const context = [nearest ? "Nearest stored scene (context only): " + [nearest.story_time, ...JSON.parse(nearest.locations_json), ...JSON.parse(nearest.participants_json)].filter(Boolean).join(" · ") : "",
      previousExchange].filter(Boolean).join("\n");
    chunks.push({ id: SOURCE_REF + reply.message_id, memory_key: SOURCE_REF + reply.message_id, type: "source",
      title: "Earlier exchange", content: "User:\n" + user.content + "\nAssistant:\n" + reply.content,
      context, sourceText: "User:\n" + takeCharacters(user.content, 3000) + "\nAssistant:\n" + takeCharacters(reply.content, 3000), sourceOnly: true, story_time: null, locations_json: "[]", participants_json: "[]", landmark: 0,
      sourceMessageIds: [...previousExchangeIds, user.message_id, reply.message_id],
      capsule_parent_id: null, created_revision: 0, created_at: reply.updated_at, source_ordinal: reply.ordinal });
    previousExchange = "Preceding exchange — User:\n" + takeCharacters(user.content, 600) + "\nAssistant:\n" + takeCharacters(reply.content, 600);
    previousExchangeIds = [user.message_id, reply.message_id];
  }
  // Keep complete source units available for validation after switching to memories.
  return [...scenes, ...chunks];
}

export interface QuizUnit { row: QuizSceneRow; quota: number; remaining: number; weight: number }

/** Retired unanswered questions release quota; answered history always counts. */
export function quizUnits(db: RcmDatabase, chatId: string): QuizUnit[] {
  const scenes = quizSceneRows(db, chatId);
  const progress = sourceProgress(db, chatId);
  const replies = db.prepare(`SELECT ordinal,updated_at FROM messages WHERE chat_id=? AND role='assistant'
    AND ordinal>? AND lifecycle IN ('committed','client_pruned') AND host_visibility IN ('active','all_before') ORDER BY ordinal`)
    .all(chatId, quizSourceBoundary(db, chatId)) as Array<{ordinal:number;updated_at:number}>;
  const atTime = (time: number) => Math.max(0, replies.filter(reply => reply.updated_at <= time).length - QUIZ_SOURCE_LAG);
  const history = db.prepare(`SELECT q.memory_id,q.batch_id,q.created_at,json_extract(j.payload_json,'$.sourceTurns') source_turns
    FROM quiz_items q LEFT JOIN jobs j ON j.id=q.batch_id AND j.chat_id=q.chat_id
    WHERE q.chat_id=? AND (q.retired_at IS NULL OR q.answered_at IS NOT NULL) ORDER BY q.created_at,q.rowid`).all(chatId) as Array<{memory_id:string;batch_id:string;created_at:number;source_turns:number|null}>;
  const previousBatch = history.at(-1)?.batch_id;
  const details = db.prepare("SELECT memory_id,COUNT(*) n FROM visible_memory_details WHERE chat_id=? AND active=1 GROUP BY memory_id")
    .all(chatId) as Array<{memory_id:string;n:number}>;
  const sizes = db.prepare(`SELECT memory_id,SUM(chars) n FROM (
    SELECT DISTINCT e.memory_id,msg.message_id,length(msg.content) chars FROM evidence_spans e
    JOIN messages msg ON msg.chat_id=e.chat_id AND msg.message_id=e.message_id
    WHERE e.chat_id=? AND msg.content IS NOT NULL AND msg.lifecycle IN ('committed','client_pruned')
      AND msg.host_visibility IN ('active','all_before')) GROUP BY memory_id`).all(chatId) as Array<{memory_id:string;n:number}>;
  const detailCounts = new Map(details.map(row => [row.memory_id,row.n]));
  const sourceSizes = new Map(sizes.map(row => [row.memory_id,row.n]));
  return quizContentRows(db, chatId, scenes).filter(row => scenes.length < QUIZ_MIN_MEMORIES ? row.sourceOnly : !row.sourceOnly).map(row => {
    const quota = row.sourceOnly ? 2 : Math.max(3, Math.min(8, (detailCounts.get(row.id) ?? 0) + Math.ceil((sourceSizes.get(row.id) ?? 0) / 4000)));
    const asked = history.filter(item => item.memory_id === row.id);
    let used = 0, lastTurn: number | undefined;
    for (const item of asked) {
      const turn = item.source_turns ?? atTime(item.created_at);
      if (used >= quota && lastTurn !== undefined && turn - lastTurn >= 30) used = 0;
      used++; lastTurn = turn;
    }
    const elapsed = lastTurn === undefined ? 0 : Math.max(0, progress.turns - lastTurn);
    if (used >= quota && elapsed >= 30) used = 0;
    const createdTurn = atTime(row.created_at ?? 0);
    const weight = (asked.length ? 1 : 1.5) * (progress.turns - createdTurn <= 10 ? 1.5 : 1)
      * (1 + Math.min(1, elapsed / 60)) * (asked.some(item => item.batch_id === previousBatch) ? .3 : 1);
    return { row, quota, remaining: Math.max(0, quota - used), weight };
  });
}

function ensureState(db: RcmDatabase, chatId: string): void {
  db.prepare("INSERT OR IGNORE INTO quiz_state(chat_id,updated_at) VALUES(?,?)").run(chatId, Date.now());
}

function quizState(db: RcmDatabase, chatId: string): QuizStateRow {
  return db.prepare("SELECT enabled,streak,best_streak,answered,correct,last_batch_scene_count FROM quiz_state WHERE chat_id=?").get(chatId) as QuizStateRow;
}

function quizStats(db: RcmDatabase, chatId: string): QuizStats {
  const state = quizState(db, chatId);
  return { streak: state.streak, bestStreak: state.best_streak, answered: state.answered, correct: state.correct };
}

// The answer counter includes retries. A wrong attempt at N becomes eligible at N + 3.
const ELIGIBLE_QUIZ = `retired_at IS NULL AND (answered_at IS NULL OR (correct=0 AND
  retry_after <= (SELECT answered FROM quiz_state WHERE chat_id=quiz_items.chat_id)))`;

function openQuizCount(db: RcmDatabase, chatId: string): number {
  return (db.prepare(`SELECT COUNT(*) n FROM quiz_items WHERE chat_id=? AND ${ELIGIBLE_QUIZ}`).get(chatId) as { n: number }).n;
}

function retireInvalidQuizItems(db: RcmDatabase, chatId: string, scenes: QuizSceneRow[]): void {
  db.prepare(`UPDATE quiz_items SET retired_at=? WHERE chat_id=? AND retired_at IS NULL
    AND memory_id NOT IN (SELECT value FROM json_each(?))`).run(Date.now(), chatId, JSON.stringify(scenes.map(scene => scene.id)));
  const retireChanged = db.prepare(`UPDATE quiz_items SET retired_at=? WHERE chat_id=? AND memory_id=? AND retired_at IS NULL
    AND memory_fingerprint IS NOT NULL AND memory_fingerprint<>?`);
  for (const scene of scenes) retireChanged.run(Date.now(), chatId, scene.id, sceneFingerprint(scene));
}

function quizGenerating(db: RcmDatabase, chatId: string): boolean {
  return Boolean(db.prepare("SELECT 1 FROM jobs WHERE chat_id=? AND type='quiz' AND status IN ('queued','leased') LIMIT 1").get(chatId));
}

export function setQuizEnabled(db: RcmDatabase, chatId: string, enabled: boolean): void {
  db.transaction(() => {
    ensureState(db, chatId);
    db.prepare("UPDATE quiz_state SET enabled=?,updated_at=? WHERE chat_id=?").run(enabled ? 1 : 0, Date.now(), chatId);
    if (!enabled) db.prepare("UPDATE jobs SET status='superseded',lease_owner=NULL,leased_until=NULL,updated_at=? WHERE chat_id=? AND type='quiz' AND status='queued'").run(Date.now(), chatId);
  })();
}

/** Copy only quizzes whose material survived the fork, with new child-owned IDs. No queued work or prompts. */
export function inheritQuizzes(db: RcmDatabase, parent: string, child: string, memoryIds: Map<string, string>, messageIds: Map<string, string>, detailIds: Map<string, string>): number {
  const state = db.prepare("SELECT * FROM quiz_state WHERE chat_id=?").get(parent) as QuizStateRow | undefined;
  if (!state) return 0;
  const enabled = (db.prepare("SELECT enabled FROM quiz_state WHERE chat_id=?").get(child) as { enabled: number } | undefined)?.enabled ?? state.enabled;
  const parentScenes = new Map(quizContentRows(db, parent, quizSceneRows(db, parent), true).map(row => [row.id, row]));
  const childMemoryScenes = quizSceneRows(db, child);
  const childScenes = new Map(quizContentRows(db, child, childMemoryScenes, true).map(row => [row.id, row]));
  const sources = (chatId: string) => new Map((db.prepare(`SELECT message_id,content_hash,canonical_hash FROM messages WHERE chat_id=?
    AND lifecycle IN ('committed','client_pruned') AND host_visibility IN ('active','all_before') AND content IS NOT NULL`).all(chatId) as Array<{message_id:string;content_hash:string;canonical_hash:string}>).map(row => [row.message_id, row.canonical_hash || row.content_hash]));
  const parentSources = sources(parent), childSources = sources(child);
  const remapMessage = (id: string) => messageIds.get(id) ?? id;
  const mappedScenes = new Map<string, QuizSceneRow>();
  for (const before of parentScenes.values()) {
    const targetId = before.sourceOnly ? SOURCE_REF + remapMessage(before.id.slice(SOURCE_REF.length)) : memoryIds.get(before.id);
    const after = targetId && childScenes.get(targetId);
    if (!after || before.title !== after.title || before.content !== after.content) continue;
    const corrections = before.lineCorrections && JSON.stringify((JSON.parse(before.lineCorrections) as Array<{id:string}>).map(row => ({ ...row, id: detailIds.get(row.id) ?? row.id })).sort((a,b) => a.id.localeCompare(b.id)));
    const afterCorrections = after.lineCorrections && JSON.stringify((JSON.parse(after.lineCorrections) as Array<{id:string}>).sort((a,b) => a.id.localeCompare(b.id)));
    if (corrections !== afterCorrections) continue;
    const ids = before.sourceMessageIds ?? quizMemorySourceIds(db, parent, before.id);
    if (!ids.length || ids.some(id => !parentSources.has(id) || parentSources.get(id) !== childSources.get(remapMessage(id)))) continue;
    mappedScenes.set(before.id, after);
  }
  db.prepare("DELETE FROM quiz_items WHERE chat_id=?").run(child);
  db.prepare(`INSERT OR REPLACE INTO quiz_state(chat_id,enabled,streak,best_streak,answered,correct,last_batch_scene_count,updated_at)
    VALUES(?,?,?,?,?,?,?,?)`).run(child, enabled, state.streak, state.best_streak, state.answered, state.correct, state.last_batch_scene_count, Date.now());
  const batchIds = new Map<string, string>();
  const progress = sourceProgress(db, child);
  const insert = db.prepare(`INSERT INTO quiz_items(id,chat_id,batch_id,format,difficulty,question,options_json,answer_index,explanation,quote,memory_id,memory_fingerprint,
    position,created_at,answered_at,chosen_index,correct,retry_after,retired_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  let copied = 0;
  for (const row of db.prepare("SELECT * FROM quiz_items WHERE chat_id=? ORDER BY created_at,rowid").all(parent) as Array<QuizItemRow & { batch_id:string;memory_fingerprint:string|null;position:number;created_at:number;retired_at:number|null }>) {
    const scene = mappedScenes.get(row.memory_id);
    if (!scene || (row.memory_fingerprint && row.memory_fingerprint !== sceneFingerprint(parentScenes.get(row.memory_id)!))) continue;
    let batchId = batchIds.get(row.batch_id);
    if (!batchId) {
      batchId = randomUUID(); batchIds.set(row.batch_id, batchId);
      const job = db.prepare("SELECT payload_json FROM jobs WHERE id=? AND chat_id=? AND type='quiz'").get(row.batch_id, parent) as {payload_json:string}|undefined;
      const metadata = job ? JSON.parse(job.payload_json) : undefined;
      const turns = Number(metadata?.sourceTurns);
      // Archived provenance retains quota age; it can never be leased or refilled as a live job.
      db.prepare("INSERT INTO jobs(id,chat_id,type,status,payload_json,attempts,created_at,updated_at) VALUES(?,?,'quiz','archived',?,0,?,?)")
        .run(batchId, child, JSON.stringify({sourceTurns:Number.isFinite(turns) ? Math.min(turns,progress.turns) : progress.turns,
          sceneCount:childMemoryScenes.length, ...(metadata?.exhausted ? {exhausted:true} : {})}), row.created_at, Date.now());
    }
    insert.run(randomUUID(), child, batchId, row.format, row.difficulty, row.question, row.options_json, row.answer_index, row.explanation, row.quote,
      scene.id, sceneFingerprint(scene), row.position, row.created_at, row.answered_at, row.chosen_index, row.correct, row.retry_after, row.retired_at);
    copied++;
  }
  return copied;
}

export function disableAllQuizzes(db: RcmDatabase): void {
  for (const row of db.prepare('SELECT id FROM chats').all() as {id:string}[]) assertChatUnlocked(db,row.id);
  db.transaction(() => {
    db.prepare("UPDATE quiz_state SET enabled=0,updated_at=?").run(Date.now());
    db.prepare("UPDATE jobs SET status='superseded',lease_owner=NULL,leased_until=NULL,updated_at=? WHERE type='quiz' AND status='queued'").run(Date.now());
  })();
}

function enqueueQuiz(db: RcmDatabase, chatId: string, sceneCount: number): void {
  const timestamp = Date.now();
  db.prepare(`INSERT INTO jobs(id,chat_id,type,status,payload_json,attempts,created_at,updated_at)
    VALUES(?,?,'quiz','queued',?,0,?,?)`).run(randomUUID(), chatId, JSON.stringify({ sceneCount, sourceTurns: sourceProgress(db, chatId).turns }), timestamp, timestamp);
}

export function quizStatus(db: RcmDatabase, chatId: string): QuizStatus {
  return { unanswered: (db.prepare("SELECT COUNT(*) n FROM quiz_items WHERE chat_id=? AND retired_at IS NULL AND answered_at IS NULL").get(chatId) as { n: number }).n,
    generating: quizGenerating(db, chatId) };
}

/** Explicit replacement never cancels an in-flight model call. Retry after the existing job finishes. */
export function regenerateQuizzes(db: RcmDatabase, chatId: string): QuizRegenerateResponse {
  return db.transaction((): QuizRegenerateResponse => {
    if (!auxiliaryModelReady(db)) return { retired: 0, enqueued: false, reason: "model_not_configured" };
    if (quizGenerating(db, chatId)) return { retired: 0, enqueued: false, reason: "generating" };
    ensureState(db, chatId);
    if (!quizState(db, chatId).enabled) return { retired: 0, enqueued: false, reason: "disabled" };
    if (!quizGenerationEligible(db, chatId)) return { retired: 0, enqueued: false, reason: "no_material" };
    const retired = db.prepare("UPDATE quiz_items SET retired_at=? WHERE chat_id=? AND retired_at IS NULL AND answered_at IS NULL").run(Date.now(), chatId).changes;
    if (!quizUnits(db, chatId).some(unit => unit.remaining > 0)) return { retired, enqueued: false, reason: "no_material" };
    enqueueQuiz(db, chatId, quizSceneRows(db, chatId).length);
    return { retired, enqueued: true };
  })();
}

export function maybeEnqueueQuiz(db: RcmDatabase, chatId: string): boolean {
  if (chatUpgradeLock(db,chatId) || db.prepare("SELECT 1 FROM regeneration_runs WHERE shadow_chat_id=? AND mode='upgrade' AND phase=1").get(chatId)) return false;
  return db.transaction(() => {
    if (!auxiliaryModelReady(db) || !quizGenerationEligible(db, chatId)) return false;
    ensureState(db, chatId);
    const state = quizState(db, chatId);
    if (!state.enabled) return false;
    const scenes = quizSceneRows(db, chatId);
    const content = quizContentRows(db, chatId, scenes);
    retireInvalidQuizItems(db, chatId, content);
    const sceneCount = scenes.length;
    const open = (db.prepare("SELECT COUNT(*) n FROM quiz_items WHERE chat_id=? AND retired_at IS NULL AND answered_at IS NULL").get(chatId) as {n:number}).n;
    const available = Math.min(QUIZ_BATCH_SIZE, quizUnits(db, chatId).reduce((sum, unit) => sum + unit.remaining, 0));
    if (open > QUIZ_REFILL_BELOW || quizGenerating(db, chatId) || available < (open === 0 ? 1 : 3)) return false;
    const latest = db.prepare(`SELECT status,payload_json FROM jobs
      WHERE chat_id=? AND type='quiz' ORDER BY created_at DESC,rowid DESC LIMIT 1`).get(chatId) as { status: string; payload_json: string } | undefined;
    const progress = sourceProgress(db, chatId);
    const previous = latest ? JSON.parse(latest.payload_json) : undefined;
    if (previous && latest?.status !== "superseded") {
      const newTurns = progress.turns - (previous.sourceTurns ?? 0);
      const newScenes = sceneCount > (previous.sceneCount ?? 0);
      if ((latest?.status === "failed" || previous.exhausted) && !newScenes && newTurns < QUIZ_SOURCE_REFILL_TURNS) return false;
    }
    enqueueQuiz(db, chatId, sceneCount);
    return true;
  })();
}

/** Items have already passed the shared shape-only acceptance contract. */
export function storeQuizBatch(db: RcmDatabase, chatId: string, batchId: string, items: QuizDraftItem[], refs: Record<string, string>, sceneCount: number, fingerprints?: Record<string, string>): number {
  return db.transaction(() => {
    ensureState(db, chatId);
    const timestamp = Date.now();
    const insert = db.prepare(`INSERT INTO quiz_items(id,chat_id,batch_id,format,difficulty,question,options_json,answer_index,explanation,quote,memory_id,memory_fingerprint,position,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const scenes = new Map(quizContentRows(db, chatId).map(scene => [scene.id, scene]));
    let accepted = 0;
    for (const [position, item] of items.entries()) {
      const scene = scenes.get(refs[item.memoryRef]!);
      if (!scene || (fingerprints?.[item.memoryRef] && fingerprints[item.memoryRef] !== sceneFingerprint(scene))) continue;
      insert.run(randomUUID(), chatId, batchId, item.format, item.difficulty, item.question, JSON.stringify(item.options),
        item.answerIndex, item.explanation, item.quote ?? null, refs[item.memoryRef], scene ? sceneFingerprint(scene) : null, position, timestamp);
      accepted++;
    }
    db.prepare("UPDATE quiz_state SET last_batch_scene_count=?,updated_at=? WHERE chat_id=?").run(sceneCount, timestamp, chatId);
    return accepted;
  })();
}

/** Drops English glosses the model adds after Korean text, e.g. "비장(spleen)" → "비장". Parentheses after names or other Latin text stay. */
export function stripQuizGlosses(item: QuizDraftItem): QuizDraftItem {
  const strip = (text: string): string => text.replace(/(?<=[가-힣])\s*\((?=[^)]*[A-Za-z])[A-Za-z0-9\s'’\-/.,]+\)/g, "");
  return { ...item, question: strip(item.question), options: item.format === "ox" ? item.options : item.options.map(strip), explanation: strip(item.explanation) };
}

export function shuffleQuizOptions(item: QuizDraftItem, random: () => number = Math.random): QuizDraftItem {
  if (item.format === "ox") return item;
  const entries = item.options.map((text, index) => ({ text, index }));
  for (let index = entries.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [entries[index], entries[swapIndex]] = [entries[swapIndex]!, entries[index]!];
  }
  return { ...item, options: entries.map(entry => entry.text), answerIndex: entries.findIndex(entry => entry.index === item.answerIndex) };
}

export function nextQuiz(db: RcmDatabase, chatId: string, random: () => number = Math.random): QuizNextResponse {
  if (chatUpgradeLock(db,chatId)) {
    const state = quizState(db,chatId);
    return {enabled:state?.enabled!==0,available:false,remaining:quizStatus(db,chatId).unanswered,generating:false,question:null,
      stats:{streak:state?.streak??0,bestStreak:state?.best_streak??0,answered:state?.answered??0,correct:state?.correct??0}};
  }
  if (!db.prepare("SELECT 1 FROM chats WHERE id=?").get(chatId)) return {
    enabled: true, available: false, remaining: 0, generating: false, question: null,
    stats: { streak: 0, bestStreak: 0, answered: 0, correct: 0 }, waitingReason: "conversation_too_short",
  };
  return db.transaction(() => {
    ensureState(db, chatId);
    const scenes = quizContentRows(db, chatId);
    retireInvalidQuizItems(db, chatId, scenes);
    const remaining = openQuizCount(db, chatId);
    const item = remaining ? db.prepare(`SELECT * FROM quiz_items WHERE chat_id=? AND ${ELIGIBLE_QUIZ}
      ORDER BY rowid LIMIT 1 OFFSET ?`).get(chatId, Math.floor(random() * remaining)) as QuizItemRow : undefined;
    let question: QuizQuestion | null = null;
    if (item) {
      const scene = scenes.find(scene => scene.id === item.memory_id)!;
      question = { id: item.id, attemptToken: String(item.answered_at ?? 0), retry: item.answered_at !== null, format: item.format, difficulty: item.difficulty, question: item.question,
        options: JSON.parse(item.options_json) as string[], ...(scene.story_time ? { storyTime: scene.story_time } : {}) };
    }
    maybeEnqueueQuiz(db, chatId);
    const enabled = quizState(db, chatId).enabled === 1;
    const ready = auxiliaryModelReady(db);
    const generating = ready && Boolean(db.prepare("SELECT 1 FROM jobs WHERE chat_id=? AND type='quiz' AND status='leased'").get(chatId));
    const waitingReason = !enabled || question ? undefined : !ready ? "model_not_configured" as const
      : !quizGenerationEligible(db, chatId) || !quizUnits(db, chatId).length ? "conversation_too_short" as const
        : !quizGenerating(db, chatId) ? "material_exhausted" as const : undefined;
    return { enabled, available: enabled && question !== null,
      remaining, generating, question, stats: quizStats(db, chatId), ...(waitingReason ? { waitingReason } : {}) };
  })();
}

export function answerQuiz(db: RcmDatabase, chatId: string, itemId: string, chosenIndex: number, attemptToken: string): QuizAnswerResponse | null {
  return db.transaction(() => {
    const item = db.prepare("SELECT * FROM quiz_items WHERE chat_id=? AND id=?").get(chatId, itemId) as QuizItemRow | undefined;
    if (!item) return null;
    ensureState(db, chatId);
    retireInvalidQuizItems(db, chatId, quizContentRows(db, chatId));
    const eligible = attemptToken === String(item.answered_at ?? 0)
      && Boolean(db.prepare(`SELECT 1 FROM quiz_items WHERE id=? AND ${ELIGIBLE_QUIZ}`).get(itemId));
    if (!eligible && item.answered_at === null) return null;
    if (eligible) {
      const correct = chosenIndex === item.answer_index ? 1 : 0;
      // A persisted per-item attempt version, strictly increasing even within one millisecond.
      const timestamp = Math.max(Date.now(), (item.answered_at ?? 0) + 1);
      const retryAfter = correct ? null : quizState(db, chatId).answered + 1 + 3;
      db.prepare("UPDATE quiz_items SET answered_at=?,chosen_index=?,correct=?,retry_after=? WHERE id=?")
        .run(timestamp, chosenIndex, correct, retryAfter, itemId);
      db.prepare(`UPDATE quiz_state SET answered=answered+1,correct=correct+?,
        streak=CASE WHEN ?=1 THEN streak+1 ELSE 0 END,
        best_streak=MAX(best_streak,CASE WHEN ?=1 THEN streak+1 ELSE 0 END),updated_at=? WHERE chat_id=?`)
        .run(correct, correct, correct, timestamp, chatId);
      item.chosen_index = chosenIndex;
      item.correct = correct;
    }
    const memory = db.prepare("SELECT id,title,story_time,locations_json,active FROM memories WHERE chat_id=? AND id=?")
      .get(chatId, item.memory_id) as (Pick<QuizSceneRow, "id" | "title" | "story_time" | "locations_json"> & { active: number }) | undefined;
    const sceneNumber = memory?.active === 1 ? sceneNumbers(allQuizSceneRows(db, chatId)).get(memory.id) : undefined;
    const location = memory ? (JSON.parse(memory.locations_json) as string[])[0] : undefined;
    return { correct: item.correct === 1, chosenIndex: item.chosen_index!, answerIndex: item.answer_index,
      explanation: item.explanation, ...(item.quote !== null ? { quote: item.quote } : {}),
      scene: memory ? { memoryId: memory.id, title: memory.title, ...(sceneNumber !== undefined ? { sceneNumber } : {}),
        ...(memory.story_time ? { storyTime: memory.story_time } : {}), ...(location ? { location } : {}) } : null,
      stats: quizStats(db, chatId), remaining: openQuizCount(db, chatId) };
  })();
}

export function resetQuizStats(db: RcmDatabase, chatId: string): QuizStats {
  return db.transaction(() => {
    ensureState(db, chatId);
    // Rebase deadlines before clearing the counter, preserving each remaining wait.
    db.prepare("UPDATE quiz_items SET retry_after=MAX(0,retry_after-?) WHERE chat_id=? AND retry_after IS NOT NULL")
      .run(quizState(db, chatId).answered, chatId);
    db.prepare("UPDATE quiz_state SET streak=0,best_streak=0,answered=0,correct=0,updated_at=? WHERE chat_id=?").run(Date.now(), chatId);
    return quizStats(db, chatId);
  })();
}

export function selectQuizMaterial(db: RcmDatabase, chatId: string, random: () => number = Math.random): QuizMaterial {
  const rows = quizSceneRows(db, chatId);
  const units = quizUnits(db, chatId).filter(unit => unit.remaining > 0);
  const picks: Array<{unit: QuizUnit; limit: number}> = [];
  const slots = Math.min(QUIZ_BATCH_SIZE, units.reduce((sum, unit) => sum + Math.min(2, unit.remaining), 0));
  for (let count = 0; count < slots; count++) {
    const eligible = units.filter(unit => (picks.find(pick => pick.unit === unit)?.limit ?? 0) < Math.min(2, unit.remaining));
    let roll = random() * eligible.reduce((sum, unit) => sum + unit.weight, 0);
    const unit = eligible.find(unit => (roll -= unit.weight) < 0) ?? eligible.at(-1)!;
    const pick = picks.find(pick => pick.unit === unit);
    if (pick) pick.limit++; else picks.push({ unit, limit: 1 });
  }
  const scenes = picks.map(({unit, limit}, index) => {
    const row = unit.row, ref = `s${index + 1}`;
    const questions = (db.prepare(`SELECT question FROM quiz_items WHERE chat_id=? AND memory_id=? AND (retired_at IS NULL OR answered_at IS NOT NULL)
      ORDER BY created_at DESC,rowid DESC LIMIT 20`).all(chatId, row.id) as Array<{question:string}>).map(item => item.question);
    if (row.sourceOnly) return { ref, memoryId: row.id, rich: true, limit, questions, sourceMessageIds: row.sourceMessageIds,
      text: `[${ref}] Earlier exchange (reader sees no scene label; quiz subject: Source excerpt only; maximum ${limit} questions)
Context only, not a quiz subject:
${takeCharacters(row.context ?? "No preceding exchange available.", 1600)}
Quiz subject: the following user input and assistant reply only.`,
      excerpt: row.sourceText! };
    const label = quizDateLabel(row.story_time ?? undefined);
    const header = takeCharacters(`[${ref}] ${row.title} (reader sees: ${label || "no date label"}; maximum ${limit} questions) — Place: ${(JSON.parse(row.locations_json) as string[]).join(", ")} · Participants: ${(JSON.parse(row.participants_json) as string[]).join(", ")}`, 360);
    const plain = takeCharacters(header + "\n" + row.content, PLAIN_CAP);
    const rich = index < QUIZ_MIX.hard;
    return { ref, memoryId: row.id, rich, limit, questions, sourceMessageIds: quizMemorySourceIds(db, chatId, row.id), text: rich ? richText(db, chatId, row.id, plain) : plain,
      excerpt: sourceExcerpt(db, chatId, row.id, random) };
  });
  return { scenes, sceneCount: rows.length, targetCount: slots };
}

function takeCharacters(text: string, length: number): string {
  return Array.from(text).slice(0, length).join("");
}

function quizMemorySourceIds(db: RcmDatabase, chatId: string, memoryId: string): string[] {
  return (db.prepare(`SELECT message_id id FROM evidence_spans WHERE chat_id=? AND memory_id=?
    UNION SELECT json_extract(e.value,'$.messageId') FROM memories m,json_each(m.evidence_json) e WHERE m.chat_id=? AND m.id=?
    UNION SELECT json_extract(e.value,'$.messageId') FROM visible_memory_details d,json_each(d.evidence_json) e WHERE d.chat_id=? AND d.memory_id=? AND d.active=1
    UNION SELECT message_id FROM memory_dialogues WHERE chat_id=? AND memory_id=?
    UNION SELECT json_extract(e.value,'$.messageId') FROM memory_dialogues d,json_each(d.evidence_json) e WHERE d.chat_id=? AND d.memory_id=?`)
    .all(...Array.from({length:5},()=>[chatId,memoryId]).flat()) as Array<{id:string|null}>).flatMap(row=>row.id?[row.id]:[]);
}

function sourceExcerpt(db: RcmDatabase, chatId: string, memoryId: string, random: () => number, cap = EXCERPT_CAP): string {
  const messages = db.prepare(`SELECT DISTINCT msg.message_id,msg.ordinal,msg.content FROM evidence_spans e
    JOIN messages msg ON msg.chat_id=e.chat_id AND msg.message_id=e.message_id
    WHERE e.chat_id=? AND e.memory_id=? AND msg.content IS NOT NULL
      AND msg.memory_excluded=0 AND msg.lifecycle IN ('committed','client_pruned') AND msg.host_visibility IN ('active','all_before')
    ORDER BY msg.ordinal`).all(chatId, memoryId) as Array<{ content: string }>;
  const source = Array.from(messages.map(row => row.content).join("\n\n"));
  if (source.length <= cap) return source.join("");
  let start = Math.floor(random() * (source.length - cap + 1));
  // Only physical message/paragraph boundaries; RP prose is never interpreted.
  const before = source.slice(Math.max(0, start - 200), start).join("");
  const boundary = before.lastIndexOf("\n\n");
  if (boundary >= 0) start -= Array.from(before.slice(boundary + 2)).length;
  const window = source.slice(start, start + cap).join("");
  const end = window.lastIndexOf("\n\n");
  return end >= window.length * 0.75 ? window.slice(0, end) : window;
}

function richText(db: RcmDatabase, chatId: string, memoryId: string, plain: string): string {
  const details = db.prepare(`SELECT text FROM visible_memory_details WHERE chat_id=? AND memory_id=? AND active=1
    ORDER BY CASE role WHEN 'core' THEN 0 ELSE 1 END, rowid LIMIT 8`).all(chatId, memoryId) as Array<{ text: string }>;
  const dialogues = db.prepare(`SELECT speaker,text FROM memory_dialogues WHERE chat_id=? AND memory_id=? AND user_hidden=0 ORDER BY ordinal LIMIT 6`)
    .all(chatId, memoryId) as Array<{ speaker: string; text: string }>;
  const detailText = details.map(row => `- ${row.text}`).join("\n");
  const dialogueText = dialogues.map(row => `- ${row.speaker}: "${row.text}"`).join("\n");
  return takeCharacters(`${plain}\nDetails:\n${detailText}\nDialogue:\n${dialogueText}`, RICH_CAP);
}

export function buildQuizPrompt(material: QuizMaterial): { systemPrompt: string; userPrompt: string } {
  const target = material.targetCount ?? QUIZ_BATCH_SIZE;
  const systemPrompt = QUIZ_SYSTEM_PROMPT + `\nFor this batch, aim for ${target} items. ${target < QUIZ_BATCH_SIZE ? "For this short batch, prefer easy, memorable moments and vary difficulty where the material supports it." : "Aim for five easy, five medium and five hard items when the source supports that mix."} Return fewer items, even an empty items array, if the material does not support enough distinct, unambiguous questions. Do not pad the batch or repeat already asked facts with new wording. Earlier conversation entries are source passages, not stored memories; treat them as evidence for what happened or was said, not proof that every reported claim is true.`;
  const scenes = material.scenes.map(scene => ({ ...scene, history: scene.questions.join("\n") }));
  const render = () => "Scenes:\n\n" + scenes.map(scene => scene.text
    + (scene.excerpt ? `\nSource excerpt:\n${scene.excerpt}` : "")
    + (scene.history ? `\nAlready asked (ask something different):\n${scene.history}` : "")).join("\n\n")
    + "\n\n[출력 언어 지시] 위 장면과 원문 발췌가 영어·일본어·중국어 등 어떤 언어로 적혀 있든, 모든 question·options·explanation은 반드시 자연스러운 한국어(해요체)로 작성하고 JSON 객체만 반환하세요. 인물 이름·고유 지명·상호와 quote 필드만 원문 표기를 유지합니다.";
  const fits = () => {
    const userPrompt = render();
    return userPrompt.length <= PROMPT_CAP && measureAuxiliaryPrompt([
      { role: "system", content: systemPrompt }, { role: "user", content: userPrompt },
    ], estimateTokens, { maxInputTokens: INPUT_TOKEN_CAP, maxOutputTokens: 0 }).fits;
  };
  // Trim excerpts fairly first; keep scene headers even under a tight budget.
  for (const { field, floor } of [
    { field: "excerpt", floor: 200 }, { field: "text", floor: 0 },
    { field: "history", floor: 0 }, { field: "excerpt", floor: 0 },
  ] as const) {
    while (!fits()) {
      let changed = false;
      for (const scene of scenes) {
        const minimum = field === "text" ? Array.from(scene.text.split("\n")[0]!).length : floor;
        const length = Array.from(scene[field]).length;
        const target = Math.max(minimum, Math.floor(length * 0.75));
        if (target < length) { scene[field] = takeCharacters(scene[field], target); changed = true; }
      }
      if (!changed) break;
    }
  }
  if (!fits()) throw new Error("QUIZ_PROMPT_BUDGET: scene headers exceed input budget");
  return { systemPrompt, userPrompt: render() };
}

export const QUIZ_SYSTEM_PROMPT = `${ROLEPLAY_ARCHIVE_FRAMING}

You host a playful rewind game in Korean where readers relive memorable moments of their own roleplay story, like friends who love the same show. Fun comes first; remembering is the bonus. Each question aims for an "oh right, that happened!" moment.
Language: the scenes, dialogue and source excerpts may be written in English, Japanese or any other language, and may mix languages. The reader plays in Korean, so every question, option and explanation is natural Korean whatever language the material uses. Translate dialogue, descriptions, objects and ordinary places (a supermarket aisle, a kitchen, a station) into Korean. Only proper names stay as written: person names, named places such as a city or a shop, and titles keep a spelling the material uses and are never transliterated into Hangul. A foreign word that is itself the subject of the question also stays as written. quote is the only field that copies a line in its original language. No parenthetical translation glosses anywhere.
Tone: casual Korean 해요체 ("~였을까요?", "~는 뭐였죠?", "기억나요?"), warm and a little cheeky. Vary how questions open; do not repeat "~은 무엇인가요?".
All readers are adults: intimate and explicit scenes are fair game and are asked about like any other scene.
Material: use only the supplied scenes. Prefer funny beats, flustered or sweet moments, twists, in-character habits and signature lines or objects over dry who/where/what facts. Spread questions across the supplied material. Never exceed each unit's maximum question count (at most two per batch). A scene may support two questions only when they test distinct facts. For each scene, ask something different from its Already asked questions.
Source refs such as s1 or s3, message ordinals and input section labels are internal metadata, not story content. Use a source ref only in memoryRef; never mention these internal labels in question, options, explanation or quote. Do not use opaque labels like "scene 1" or "the supplied passage".
The reader sees the date label marked "reader sees" for memory scenes; do not repeat that label in the question. The reader does not see source exchanges or their context. Add a brief context cue only when the question would otherwise be ambiguous. Prefer (1) the preceding event or what the characters were doing, then (2) place or who was present, then (3) an explicitly supported in-story date/time only if the first two cannot disambiguate. Never invent dates or use storage timestamps. For source exchanges, the "Context only, not a quiz subject" section can orient the question but only the marked quiz subject supplies the tested fact. Include any necessary cue in the question without giving away the answer. Small details remain valid quiz subjects.
easy: a central fact of the scene (who, where, what happened). About half of the easy items are "ox" statements.
medium: a specific, memorable fact (a promise, a gift, a decision, a place).
hard: a small detail only an attentive reader remembers (a line of dialogue, an object, a number), phrased as a fan challenge. Use scenes that include Details, Dialogue or Source excerpt.
ox: options are ["O","X"], answerIndex 0 when the statement is true and 1 when false. Within each batch, roughly half of the OX statements are false. Make a false statement by changing exactly one concrete detail (person, place, object, number or speaker) to a plausible wrong one from the same story. The scene must establish the contradiction; never rely on vagueness or missing information to make it false.
choice4: exactly four different options. Wrong options are plausible and come from the same story where possible (other names, places, objects). Easy and medium items may use at most one obviously absurd wrong option that fits the characters; use each joke idea once per batch. Hard items keep all options plausible. Vary which position holds the correct option. Humor never changes or invents story facts and never mocks the reader.
explanation: a one-or-two-sentence mini replay of what happened, with a little feeling, rather than a grading justification. Even a wrong answer should leave the reader smiling. Retell only what the scenes state; add no atmosphere, causes or motives. Use plain 해요체 endings ("~였어요", "~했죠"), never "~답니다/~랍니다".
quote: optional, a short line copied from that scene.
Never ask about things the scenes do not state, about the future, or about the real world. Never reveal the answer in the question.
출력 언어 필수 규칙 (한국어 고정):
- 원문이 영어·일본어·중국어 등 어떤 언어로 쓰였더라도 question, options, explanation은 반드시 자연스러운 한국어(해요체)로 작성합니다.
- 질문·보기·해설을 일본어(히라가나·카타카나·일본어 문장), 중국어, 영어 문장으로 출력하지 마세요. 고유명사(인물 이름·고유 지명·상호·제목)만 원문 표기를 유지하고, 대사 내용·행동·물건·일반 장소는 모두 한국어로 옮깁니다.
- quote 필드만 원문 대사 한 줄을 그대로 복사할 수 있습니다.
예시(외국어 원문 → 한국어 퀴즈):
{"items":[{"format":"choice4","difficulty":"medium","question":"Sera가 부두 창고에서 Rin에게 들켰을 때 급히 숨긴 물건은 뭐였을까요?","options":["황동 열쇠","손전등","접힌 편지","오래된 시계"],"answerIndex":0,"explanation":"발소리를 듣고 당황한 Sera가 황동 열쇠를 주머니에 밀어 넣다 Rin과 눈이 마주쳤어요.","quote":"……見なかったことにして","memoryRef":"s1"}]}
Return one JSON object: {"items":[{"format":"choice4"|"ox","difficulty":"easy"|"medium"|"hard","question":"Korean string","options":["Korean string"],"answerIndex":integer,"explanation":"Korean string","quote"?:string,"memoryRef":string}]}
memoryRef is the supplied ref such as "s3".`;


export function buildQuizJob(db: RcmDatabase, row: { id: string; chatId: string; profile: RpProfile; memoryLanguage: MemoryLanguage; attempt: number; payload: { sceneCount?: number } }): LeasedJob | null {
  ensureState(db, row.chatId);
  if (!quizState(db, row.chatId).enabled || !quizGenerationEligible(db, row.chatId)) return null;
  const material = selectQuizMaterial(db, row.chatId);
  if (!material.scenes.length) return null;
  const current = new Map(quizContentRows(db, row.chatId).map(scene => [scene.id, scene]));
  const quiz = { refs: Object.fromEntries(material.scenes.map(scene => [scene.ref, scene.memoryId])), sceneCount: material.sceneCount,
    limits: Object.fromEntries(material.scenes.map(scene => [scene.ref, scene.limit ?? 2])),
    targetCount: material.targetCount, fingerprints: Object.fromEntries(material.scenes.map(scene => [scene.ref, sceneFingerprint(current.get(scene.memoryId)!)])) };
  const stored = db.prepare("SELECT payload_json FROM jobs WHERE id=?").get(row.id) as { payload_json: string };
  const sourceMessageIds = [...new Set(material.scenes.flatMap(scene => scene.sourceMessageIds ?? []))];
  db.prepare("UPDATE jobs SET payload_json=? WHERE id=?").run(JSON.stringify({ ...JSON.parse(stored.payload_json), ...quiz, sourceMessageIds, sourceTurns: sourceProgress(db, row.chatId).turns }), row.id);
  const prompts = buildQuizPrompt(material);
  return { id: row.id, chatId: row.chatId, profile: row.profile, memoryLanguage: row.memoryLanguage,
    attempt: row.attempt, kind: "quiz", ...prompts, prompt: prompts.systemPrompt + "\n\n" + prompts.userPrompt,
    sourceMessageIds, sourceTurnCount: 0, quiz };
}

export function completeQuizJob(db: RcmDatabase, jobId: string, workerId: string, result: unknown, random: () => number = Math.random): { chatId: string; accepted: number; warnings: string[] } {
  assertUpgradeJobWritable(db,jobId);
  return db.transaction(() => {
    const row = db.prepare("SELECT chat_id,payload_json FROM jobs WHERE id=? AND lease_owner=? AND status='leased' AND type='quiz'")
      .get(jobId, workerId) as { chat_id: string; payload_json: string } | undefined;
    if (!row) throw new Error("Lease not found");
    const payload = JSON.parse(row.payload_json) as QuizJobMeta;
    const { items, dropped } = acceptQuizItems(result, new Set(Object.keys(payload.refs)));
    const explicitEmpty = Boolean(result && typeof result === "object" && Array.isArray((result as { items?: unknown }).items) && (result as { items: unknown[] }).items.length === 0);
    if (!items.length && !explicitEmpty) throw new Error("QUIZ_EMPTY: no valid quiz items");
    const target = payload.targetCount ?? QUIZ_BATCH_SIZE;
    const remaining = new Map(quizUnits(db, row.chat_id).map(unit => [unit.row.id, unit.remaining]));
    const counts = new Map<string, number>();
    const bounded = items.filter(item => {
      const id = payload.refs[item.memoryRef]!;
      const count = counts.get(id) ?? 0;
      const limit = Math.min(2, payload.limits?.[item.memoryRef] ?? 2, remaining.get(id) ?? 0);
      if (count >= limit) return false;
      counts.set(id, count + 1); return true;
    });
    const accepted = storeQuizBatch(db, row.chat_id, jobId, bounded.slice(0, target).map(item => shuffleQuizOptions(stripQuizGlosses(item), random)), payload.refs, payload.sceneCount, payload.fingerprints);
    db.prepare("UPDATE jobs SET payload_json=? WHERE id=?").run(JSON.stringify({ ...payload, sourceTurns: sourceProgress(db, row.chat_id).turns, exhausted: accepted < target }), jobId);
    db.prepare("UPDATE jobs SET status='done',lease_owner=NULL,leased_until=NULL,last_error=NULL,updated_at=? WHERE id=?").run(Date.now(), jobId);
    return { chatId: row.chat_id, accepted, warnings: dropped ? [`퀴즈 ${dropped}개는 형식이 맞지 않아 제외했어.`] : [] };
  })();
}
