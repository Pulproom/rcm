import { createHash, randomUUID } from "node:crypto";
import {
  MAX_MERGEABLE_SCENES,
  normalizeStoryTime,
  sceneMergeSystemPrompt,
  validateContiguousSceneMerge,
  type MemoryLanguage,
  type MergeableSceneCandidate,
  type SceneMergeSynthesis,
} from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { now } from "./db.js";
import { renewMemoryEpoch } from "./derived-state.js";
import { refreshMemoryParticipantCounts } from "./entities.js";
import {
  EVERYONE_HOLDER,
  NARRATOR_ARCHIVE_HOLDER,
  PENDING_ACCESS_HOLDER,
  memoryDetailAccess,
  readDetailAccessEdits,
  readDialogueAccessIdentities,
  writeDetailAccessEdits,
  writeDialogueAccessIdentities,
} from "./item-access.js";
type MemoryDetailAccess = ReturnType<typeof memoryDetailAccess>;
import { readMemoryBookmarks, readMemoryPreferenceFields, writeMemoryPreferenceFields } from "./memory-bookmarks.js";
import { recognitionOnlyMemorySql } from "./memory-group-search.js";
import { refreshMemoryFts } from "./memory-search-document.js";
import { preserveMergedSceneQuizzes, snapshotMergedSceneQuizzes } from "./quiz.js";
import { repointMergedStorySupports } from "./story-spine.js";
import { translationCacheKey } from "./translation-cache.js";
import { assertChatUnlocked } from "./upgrade-lock.js";

export interface PreparedSceneMerge {
  chatId: string;
  orderedIds: string[];
  memoryLanguage: MemoryLanguage;
  snapshotFingerprint: string;
  systemPrompt: string;
  userPrompt: string;
}

export interface AppliedSceneMerge {
  memoryId: string;
  mergedIds: string[];
  title: string;
  content: string;
  detailCount: number;
  dialogueCount: number;
}

const RETENTION_RANK: Record<string, number> = { scene: 0, arc: 1, durable: 2 };
const RECALL_ACTIONS = ["mentioned", "recalled", "reexperienced"] as const;

function mergeError(message: string, code: string, status = 400): Error & { code: string; status: number } {
  return Object.assign(new Error(message), { code, status });
}

function parseJsonArray<T = unknown>(raw: string | null | undefined): T[] {
  try {
    const parsed = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function uniqueStrings(values: Iterable<string>): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const trimmed = String(value ?? "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function accessScopeSignature(access: MemoryDetailAccess): string {
  if (access.everyone) return "*";
  if (access.narratorOnly) return "__narrator__";
  return access.holders.map((holder) => holder.name.trim().toLocaleLowerCase()).filter(Boolean).sort().join("\u001f");
}

export function knownByFromScope(access: MemoryDetailAccess): string[] {
  if (access.everyone) return [EVERYONE_HOLDER];
  if (access.narratorOnly) return [];
  return uniqueStrings(access.holders.map((holder) => holder.name));
}

function isItemVisibleToSceneScope(itemAccess: MemoryDetailAccess, sceneAccess: MemoryDetailAccess): boolean {
  if (sceneAccess.narratorOnly) return true;
  if (itemAccess.everyone) return true;
  if (itemAccess.narratorOnly) return false;
  if (sceneAccess.everyone) return false;
  const itemHolders = new Set(itemAccess.holders.map((holder) => holder.name.trim().toLocaleLowerCase()).filter(Boolean));
  return sceneAccess.holders.every((holder) => itemHolders.has(holder.name.trim().toLocaleLowerCase()));
}

function mergeStoryTimes(values: Array<string | null | undefined>): { raw: string | null; normalized: string | null } {
  const present = values.map((v) => String(v ?? "").trim()).filter(Boolean);
  if (!present.length) return { raw: null, normalized: null };
  const first = present[0]!;
  const last = present[present.length - 1]!;
  if (first === last) return { raw: first, normalized: normalizeStoryTime(first) ?? null };
  // Collapse `YYYY-MM-DD HH:mm` + `YYYY-MM-DD HH:mm` on the same calendar date into a compact span.
  const firstDateTime = /^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})(?:\s*~\s*(?:\d{4}-\d{2}-\d{2}\s+)?\d{2}:\d{2})?$/.exec(first);
  const lastDateTime = /^(\d{4}-\d{2}-\d{2})\s+(?:\d{2}:\d{2}\s*~\s*(?:(\d{4}-\d{2}-\d{2})\s+)?)?(\d{2}:\d{2})$/.exec(last);
  if (firstDateTime && lastDateTime) {
    const startDate = firstDateTime[1]!;
    const startTime = firstDateTime[2]!;
    const endDate = lastDateTime[2] ?? lastDateTime[1]!;
    const endTime = lastDateTime[3]!;
    const merged = startDate === endDate
      ? (startTime === endTime ? `${startDate} ${startTime}` : `${startDate} ${startTime} ~ ${endTime}`)
      : `${startDate} ${startTime} ~ ${endDate} ${endTime}`;
    return { raw: merged, normalized: normalizeStoryTime(merged) ?? null };
  }
  return { raw: first, normalized: normalizeStoryTime(first) ?? null };
}

export function mergeEvidenceLists(lists: Array<Array<Record<string, unknown>>>): Array<Record<string, unknown>> {
  const seen = new Set<string>();
  const out: Array<Record<string, unknown>> = [];
  for (const list of lists) {
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const key = JSON.stringify([item.messageId ?? "", item.canonicalHash ?? "", item.startOffset ?? null, item.endOffset ?? null, item.quote ?? ""]);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

function mergeLandmarkKinds(lists: Array<Array<Record<string, unknown>>>): Array<Record<string, unknown>> {
  const byKey = new Map<string, Record<string, unknown>>();
  for (const list of lists) {
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const pair = Array.isArray(item.pair) ? [...item.pair].map((v) => String(v ?? "").trim().toLocaleLowerCase()).sort() : null;
      const key = JSON.stringify([item.kind ?? "", pair, String(item.label ?? "").trim().toLocaleLowerCase(), item.storyTime ?? ""]);
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, { ...item });
      } else {
        const mergedEvidence = mergeEvidenceLists([
          Array.isArray(existing.evidence) ? (existing.evidence as Array<Record<string, unknown>>) : [],
          Array.isArray(item.evidence) ? (item.evidence as Array<Record<string, unknown>>) : [],
        ]);
        byKey.set(key, {
          ...existing,
          ...(mergedEvidence.length ? { evidence: mergedEvidence } : {}),
          ...(existing.alwaysInject || item.alwaysInject ? { alwaysInject: true } : {}),
          ...(existing.userDefined || item.userDefined ? { userDefined: true } : {}),
        });
      }
    }
  }
  return [...byKey.values()];
}

function writeBookmarks(db: RcmDatabase, chatId: string, bookmarks: Set<string>): void {
  const key = `memory_bookmarks:${chatId}`;
  if (!bookmarks.size) db.prepare("DELETE FROM server_meta WHERE key=?").run(key);
  else db.prepare("INSERT INTO server_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key, JSON.stringify([...bookmarks].sort()));
}

function loadChatSceneCandidates(db: RcmDatabase, chatId: string): Array<MergeableSceneCandidate & Record<string, any>> {
  return db.prepare(`SELECT m.*,
      ${recognitionOnlyMemorySql("m")} AS recognition_only,
      EXISTS(SELECT 1 FROM memories c WHERE c.chat_id=m.chat_id AND c.capsule_parent_id=m.id) AS has_capsule_children,
      (SELECT MIN(msg.ordinal) FROM evidence_spans e JOIN messages msg ON msg.chat_id=e.chat_id AND msg.message_id=e.message_id WHERE e.memory_id=m.id) AS source_ordinal,
      (SELECT e.resolution FROM episodes e WHERE e.memory_id=m.id LIMIT 1) AS episode_resolution
    FROM memories m WHERE m.chat_id=?`).all(chatId) as Array<MergeableSceneCandidate & Record<string, any>>;
}

function assertCompatibleAccessScopes(db: RcmDatabase, chatId: string, orderedRows: Array<Record<string, any>>): MemoryDetailAccess {
  const scopes = orderedRows.map((row) => memoryDetailAccess(db, chatId, String(row.id), "memory"));
  const expected = accessScopeSignature(scopes[0]!);
  for (let i = 1; i < scopes.length; i += 1) {
    if (accessScopeSignature(scopes[i]!) !== expected) {
      throw mergeError("알고 있는 인물 범위가 서로 다른 장면은 합칠 수 없어요.", "INCOMPATIBLE_ACCESS_SCOPE", 400);
    }
  }
  return scopes[0]!;
}

function snapshotFingerprintFor(db: RcmDatabase, chatId: string, orderedRows: Array<Record<string, any>>): string {
  const hash = createHash("sha256");
  for (const row of orderedRows) {
    const scopeSig = accessScopeSignature(memoryDetailAccess(db, chatId, String(row.id), "memory"));
    const memoryAccess = db.prepare("SELECT holder,basis,confidence,active FROM item_access WHERE chat_id=? AND item_kind='memory' AND item_id=? ORDER BY holder").all(chatId, row.id);
    const detailStamp = db.prepare(`SELECT d.id,d.detail_key,d.text,d.updated_at,d.active,d.user_hidden,
        (SELECT json_group_array(json_array(a.holder,a.active)) FROM item_access a WHERE a.chat_id=d.chat_id AND a.item_kind='detail' AND a.item_id=d.id ORDER BY a.holder) AS access_sig
      FROM memory_details d WHERE d.chat_id=? AND d.memory_id=? ORDER BY d.id`).all(chatId, row.id);
    const dialogueStamp = db.prepare(`SELECT d.id,d.ordinal,d.speaker,d.text,d.user_hidden,
        (SELECT json_group_array(json_array(a.holder,a.active)) FROM item_access a WHERE a.chat_id=d.chat_id AND a.item_kind='dialogue' AND a.item_id=d.id ORDER BY a.holder) AS access_sig
      FROM memory_dialogues d WHERE d.chat_id=? AND d.memory_id=? ORDER BY d.id`).all(chatId, row.id);
    hash.update(JSON.stringify([
      row.id, row.active, row.title, row.content, row.known_by_json, row.updated_at, row.capsule_parent_id,
      scopeSig, memoryAccess, detailStamp, dialogueStamp,
    ]));
  }
  return hash.digest("hex");
}

function validationErrorMessage(reason: "need_two" | "too_many" | "unsupported_item" | "not_contiguous" | "mixed_dated_undated"): string {
  if (reason === "need_two") return "합칠 장면을 2개 이상 선택해 주세요.";
  if (reason === "too_many") return `한 번에 최대 ${MAX_MERGEABLE_SCENES}개 장면까지 합칠 수 있어요.`;
  if (reason === "not_contiguous") return "타임라인에서 연속된 장면만 합칠 수 있어요.";
  if (reason === "mixed_dated_undated") return "날짜가 있는 장면과 없는 장면은 따로 합칠 수 있어요.";
  return "활성 상태의 일반 장면만 합칠 수 있어요.";
}

export function prepareSceneMerge(db: RcmDatabase, chatId: string, memoryIds: string[]): PreparedSceneMerge {
  assertChatUnlocked(db, chatId);
  const chat = db.prepare("SELECT memory_language FROM chats WHERE id=?").get(chatId) as { memory_language: MemoryLanguage } | undefined;
  if (!chat) throw mergeError("채팅을 찾지 못했어요.", "CHAT_NOT_FOUND", 404);
  const all = loadChatSceneCandidates(db, chatId);
  const check = validateContiguousSceneMerge(all, memoryIds);
  if (!check.ok) throw mergeError(validationErrorMessage(check.reason), "INVALID_MERGE_SELECTION", 400);
  const byId = new Map(all.map((row) => [String(row.id), row]));
  const orderedRows = check.orderedIds.map((id) => byId.get(id)!);
  const sharedScope = assertCompatibleAccessScopes(db, chatId, orderedRows);

  const scenesPayload = orderedRows.map((row, index) => {
    const rawDetails = db.prepare("SELECT id,kind,text FROM visible_memory_details WHERE chat_id=? AND memory_id=? AND active=1 ORDER BY COALESCE(source_start_ordinal,2147483647),created_at,id")
      .all(chatId, row.id) as Array<{ id: string; kind: string; text: string }>;
    const details = rawDetails.filter((detail) => isItemVisibleToSceneScope(memoryDetailAccess(db, chatId, detail.id, "detail"), sharedScope));
    const rawDialogues = db.prepare("SELECT id,speaker,text FROM memory_dialogues WHERE chat_id=? AND memory_id=? AND user_hidden=0 ORDER BY ordinal,id LIMIT 12")
      .all(chatId, row.id) as Array<{ id: string; speaker: string; text: string }>;
    const dialogues = rawDialogues.filter((dialogue) => isItemVisibleToSceneScope(memoryDetailAccess(db, chatId, dialogue.id, "dialogue"), sharedScope));
    return {
      order: index + 1,
      title: String(row.title ?? ""),
      content: String(row.content ?? ""),
      storyTime: row.story_time ?? undefined,
      locations: parseJsonArray<string>(row.locations_json),
      participants: parseJsonArray<string>(row.participants_json),
      details: details.map((detail) => `${detail.kind}: ${detail.text}`),
      keyDialogues: dialogues.map((dialogue) => `${dialogue.speaker}: ${dialogue.text}`),
    };
  });
  return {
    chatId,
    orderedIds: check.orderedIds,
    memoryLanguage: chat.memory_language,
    snapshotFingerprint: snapshotFingerprintFor(db, chatId, orderedRows),
    systemPrompt: sceneMergeSystemPrompt(chat.memory_language),
    userPrompt: JSON.stringify({ scenes: scenesPayload }),
  };
}

export function applySceneMerge(
  db: RcmDatabase,
  prepared: PreparedSceneMerge,
  synthesized: SceneMergeSynthesis,
): AppliedSceneMerge {
  const { chatId, orderedIds } = prepared;
  const targetId = orderedIds[0]!;
  const absorbedIds = orderedIds.slice(1);
  return db.transaction(() => {
    assertChatUnlocked(db, chatId);
    const all = loadChatSceneCandidates(db, chatId);
    const recheck = validateContiguousSceneMerge(all, orderedIds);
    if (!recheck.ok || JSON.stringify(recheck.orderedIds) !== JSON.stringify(orderedIds)) {
      throw mergeError("합치는 동안 타임라인 순서가 바뀌었어요. 다시 시도해 주세요.", "MERGE_SNAPSHOT_CHANGED", 409);
    }
    const byId = new Map(all.map((row) => [String(row.id), row]));
    const orderedRows = orderedIds.map((id) => byId.get(id)!);
    const sharedScope = assertCompatibleAccessScopes(db, chatId, orderedRows);
    if (snapshotFingerprintFor(db, chatId, orderedRows) !== prepared.snapshotFingerprint) {
      throw mergeError("합치는 동안 선택한 장면이 수정되었어요. 다시 시도해 주세요.", "MERGE_SNAPSHOT_CHANGED", 409);
    }

    const timestamp = now();
    const quizBefore = snapshotMergedSceneQuizzes(db, chatId, orderedIds);
    const placeholders = absorbedIds.map(() => "?").join(",");

    // Capture pre-merge dialogue and location translation item_ids before renumbering/deduping.
    const oldDialogueItemIdById = new Map<string, string>();
    for (const memId of orderedIds) {
      const visible = db.prepare("SELECT id FROM memory_dialogues WHERE chat_id=? AND memory_id=? AND user_hidden=0 ORDER BY ordinal,id")
        .all(chatId, memId) as Array<{ id: string }>;
      visible.forEach((row, index) => {
        oldDialogueItemIdById.set(row.id, `${memId}:dialogue:${index}`);
      });
    }
    const oldLocationItemIdsByLower = new Map<string, string[]>();
    for (const row of orderedRows) {
      const locs = parseJsonArray<string>(row.locations_json);
      locs.forEach((loc, index) => {
        const lower = String(loc ?? "").trim().toLocaleLowerCase();
        if (!lower) return;
        const list = oldLocationItemIdsByLower.get(lower) ?? [];
        list.push(`${row.id}:location:${index}`);
        oldLocationItemIdsByLower.set(lower, list);
      });
    }

    // 1. Move memory_details preserving every detail.id (and all item_access / linked_detail_ids_json / atom_relations links).
    const existingDetailKeys = new Set(
      (db.prepare("SELECT detail_key FROM memory_details WHERE chat_id=? AND memory_id=?").all(chatId, targetId) as Array<{ detail_key: string }>)
        .map((row) => row.detail_key),
    );
    const absorbedDetails = db.prepare(`SELECT id,detail_key FROM memory_details WHERE chat_id=? AND memory_id IN (${placeholders}) ORDER BY COALESCE(source_start_ordinal,2147483647),created_at,id`)
      .all(chatId, ...absorbedIds) as Array<{ id: string; detail_key: string }>;
    const moveDetail = db.prepare("UPDATE memory_details SET memory_id=?,detail_key=?,updated_at=? WHERE id=? AND chat_id=?");
    const moveDetailFts = db.prepare("UPDATE memory_detail_fts SET memory_id=? WHERE detail_id=? AND chat_id=?");
    let suffixSeq = 1;
    for (const detail of absorbedDetails) {
      let nextKey = detail.detail_key;
      while (existingDetailKeys.has(nextKey)) {
        nextKey = `${detail.detail_key}__m${suffixSeq++}`;
      }
      existingDetailKeys.add(nextKey);
      moveDetail.run(targetId, nextKey, timestamp, detail.id, chatId);
      moveDetailFts.run(targetId, detail.id, chatId);
    }

    // 2. Move memory_dialogues preserving every dialogue.id and renumbering ordinals chronologically.
    const allDialogues = db.prepare(`SELECT d.id,d.memory_id,d.ordinal,d.created_at,d.user_hidden,
        COALESCE((SELECT m.ordinal FROM messages m WHERE m.chat_id=d.chat_id AND m.message_id=d.message_id), 2147483647) AS message_ordinal
      FROM memory_dialogues d WHERE d.chat_id=? AND d.memory_id IN (${orderedIds.map(() => "?").join(",")})`)
      .all(chatId, ...orderedIds) as Array<{ id: string; memory_id: string; ordinal: number; created_at: number; user_hidden: number; message_ordinal: number }>;
    const orderRank = new Map(orderedIds.map((id, index) => [id, index]));
    allDialogues.sort((a, b) =>
      a.message_ordinal - b.message_ordinal
      || (orderRank.get(a.memory_id) ?? 0) - (orderRank.get(b.memory_id) ?? 0)
      || a.ordinal - b.ordinal
      || a.created_at - b.created_at
      || a.id.localeCompare(b.id),
    );
    const moveDialogue = db.prepare("UPDATE memory_dialogues SET memory_id=?,ordinal=? WHERE id=? AND chat_id=?");
    const newDialogueItemIdByOldItemId = new Map<string, string>();
    let visibleDialogueIndex = 0;
    allDialogues.forEach((dialogue, index) => {
      moveDialogue.run(targetId, index, dialogue.id, chatId);
      if (Number(dialogue.user_hidden) === 0) {
        const oldItemId = oldDialogueItemIdById.get(dialogue.id);
        if (oldItemId) newDialogueItemIdByOldItemId.set(oldItemId, `${targetId}:dialogue:${visibleDialogueIndex}`);
        visibleDialogueIndex += 1;
      }
    });

    // 3. Re-point evidence_spans, state/relationship/intimacy/social links, and non-group episode pointers.
    db.prepare(`UPDATE evidence_spans SET memory_id=? WHERE chat_id=? AND memory_id IN (${placeholders})`).run(targetId, chatId, ...absorbedIds);
    for (const table of ["assertions", "social_knowledge_events", "promises", "promise_events", "relationship_events", "physical_intimacy_milestones"] as const) {
      db.prepare(`UPDATE ${table} SET source_memory_id=? WHERE chat_id=? AND source_memory_id IN (${placeholders})`).run(targetId, chatId, ...absorbedIds);
    }
    db.prepare(`UPDATE episodes SET memory_id=NULL WHERE chat_id=? AND memory_id IN (${placeholders})`).run(chatId, ...absorbedIds);

    // 4. Preserve shared memory-level item_access grants (never widening scope), then delete absorbed memory_access rows.
    const allowedHolders = new Set(
      sharedScope.everyone
        ? [EVERYONE_HOLDER]
        : sharedScope.narratorOnly
          ? [NARRATOR_ARCHIVE_HOLDER]
          : sharedScope.holders.map((holder) => holder.name.trim().toLocaleLowerCase()),
    );
    const absorbedMemoryAccess = db.prepare(`SELECT holder,basis,evidence_json,confidence,source_revision,created_at
      FROM item_access WHERE chat_id=? AND item_kind='memory' AND active=1 AND item_id IN (${placeholders})`)
      .all(chatId, ...absorbedIds) as Array<{ holder: string; basis: string; evidence_json: string; confidence: number; source_revision: number; created_at: number }>;
    const upsertMemoryAccess = db.prepare(`INSERT INTO item_access(id,chat_id,item_kind,item_id,holder,basis,evidence_json,confidence,active,source_revision,created_at)
      VALUES(?,?, 'memory', ?,?,?,?,?,1,?,?)
      ON CONFLICT(chat_id,item_kind,item_id,holder) DO UPDATE SET active=1,confidence=MAX(item_access.confidence,excluded.confidence)`);
    for (const grant of absorbedMemoryAccess) {
      if (grant.holder === PENDING_ACCESS_HOLDER) continue;
      const normalizedHolder = grant.holder === EVERYONE_HOLDER || grant.holder === NARRATOR_ARCHIVE_HOLDER
        ? grant.holder
        : grant.holder.trim().toLocaleLowerCase();
      if (!allowedHolders.has(normalizedHolder)) continue;
      upsertMemoryAccess.run(randomUUID(), chatId, targetId, grant.holder, grant.basis, grant.evidence_json, grant.confidence, grant.source_revision, grant.created_at);
    }
    db.prepare(`DELETE FROM item_access WHERE chat_id=? AND item_kind='memory' AND item_id IN (${placeholders})`).run(chatId, ...absorbedIds);

    // 5. Re-point memory_edges, memory_traces, memory_activation_state, and memory_recall_events.
    const absorbedSet = new Set(absorbedIds);
    const affectedEdges = db.prepare(`SELECT source_id,target_id,weight,kind,reinforced_at FROM memory_edges
      WHERE chat_id=? AND (source_id IN (${placeholders}) OR target_id IN (${placeholders}))`)
      .all(chatId, ...absorbedIds, ...absorbedIds) as Array<{ source_id: string; target_id: string; weight: number; kind: string; reinforced_at: number | null }>;
    const upsertEdge = db.prepare(`INSERT INTO memory_edges(chat_id,source_id,target_id,weight,kind,reinforced_at)
      VALUES(?,?,?,?,?,?)
      ON CONFLICT(chat_id,source_id,target_id) DO UPDATE SET weight=MAX(memory_edges.weight,excluded.weight),reinforced_at=MAX(COALESCE(memory_edges.reinforced_at,0),COALESCE(excluded.reinforced_at,0))`);
    for (const edge of affectedEdges) {
      const nextSource = absorbedSet.has(edge.source_id) ? targetId : edge.source_id;
      const nextTarget = absorbedSet.has(edge.target_id) ? targetId : edge.target_id;
      if (nextSource === nextTarget) continue;
      upsertEdge.run(chatId, nextSource, nextTarget, edge.weight, edge.kind, edge.reinforced_at);
    }
    const absorbedTraces = db.prepare(`SELECT character_name,strength,salience,recall_count,last_recalled_revision,last_recalled_turn_seq,detail_level,distortion_type
      FROM memory_traces WHERE memory_id IN (${placeholders})`).all(...absorbedIds) as Array<{
      character_name: string; strength: number; salience: number; recall_count: number;
      last_recalled_revision: number | null; last_recalled_turn_seq: number | null; detail_level: string; distortion_type: string | null;
    }>;
    const upsertTrace = db.prepare(`INSERT INTO memory_traces(memory_id,character_name,strength,salience,recall_count,last_recalled_revision,last_recalled_turn_seq,detail_level,distortion_type)
      VALUES(?,?,?,?,?,?,?,?,?)
      ON CONFLICT(memory_id,character_name) DO UPDATE SET
        strength=MAX(memory_traces.strength,excluded.strength),
        salience=MAX(memory_traces.salience,excluded.salience),
        recall_count=memory_traces.recall_count+excluded.recall_count,
        last_recalled_revision=MAX(COALESCE(memory_traces.last_recalled_revision,0),COALESCE(excluded.last_recalled_revision,0)),
        last_recalled_turn_seq=MAX(COALESCE(memory_traces.last_recalled_turn_seq,0),COALESCE(excluded.last_recalled_turn_seq,0))`);
    for (const trace of absorbedTraces) {
      upsertTrace.run(targetId, trace.character_name, trace.strength, trace.salience, trace.recall_count, trace.last_recalled_revision, trace.last_recalled_turn_seq, trace.detail_level, trace.distortion_type);
    }
    const absorbedActivations = db.prepare(`SELECT perspective,activation,via_memory_id,last_turn_seq,path_expires_turn,updated_at
      FROM memory_activation_state WHERE chat_id=? AND memory_id IN (${placeholders})`).all(chatId, ...absorbedIds) as Array<{
      perspective: string; activation: number; via_memory_id: string | null; last_turn_seq: number; path_expires_turn: number | null; updated_at: number;
    }>;
    const upsertActivation = db.prepare(`INSERT INTO memory_activation_state(chat_id,perspective,memory_id,activation,via_memory_id,last_turn_seq,path_expires_turn,updated_at)
      VALUES(?,?,?,?,?,?,?,?)
      ON CONFLICT(chat_id,perspective,memory_id) DO UPDATE SET
        activation=MAX(memory_activation_state.activation,excluded.activation),
        last_turn_seq=MAX(memory_activation_state.last_turn_seq,excluded.last_turn_seq),
        updated_at=MAX(memory_activation_state.updated_at,excluded.updated_at)`);
    for (const act of absorbedActivations) {
      const nextVia = act.via_memory_id && (absorbedSet.has(act.via_memory_id) || act.via_memory_id === targetId) ? null : act.via_memory_id;
      upsertActivation.run(chatId, act.perspective, targetId, act.activation, nextVia, act.last_turn_seq, act.path_expires_turn, act.updated_at);
    }
    db.prepare(`UPDATE memory_activation_state SET via_memory_id=CASE WHEN memory_id=? THEN NULL ELSE ? END WHERE chat_id=? AND via_memory_id IN (${placeholders})`)
      .run(targetId, targetId, chatId, ...absorbedIds);

    // Merge memory_recall_events on (source_batch_id, memory_id, holder) conflict, preserving stronger action & combined evidence.
    const absorbedRecalls = db.prepare(`SELECT id,source_batch_id,holder,action,confidence,evidence_json,created_revision,completed_turn_seq
      FROM memory_recall_events WHERE chat_id=? AND memory_id IN (${placeholders})`).all(chatId, ...absorbedIds) as Array<{
      id: string; source_batch_id: string | null; holder: string; action: string; confidence: number;
      evidence_json: string; created_revision: number; completed_turn_seq: number;
    }>;
    const findExistingRecall = db.prepare("SELECT * FROM memory_recall_events WHERE chat_id=? AND source_batch_id IS ? AND memory_id=? AND holder=?");
    const updateExistingRecall = db.prepare("UPDATE memory_recall_events SET action=?,confidence=?,evidence_json=?,created_revision=?,completed_turn_seq=? WHERE id=?");
    const moveRecall = db.prepare("UPDATE memory_recall_events SET memory_id=? WHERE id=?");
    const deleteRecall = db.prepare("DELETE FROM memory_recall_events WHERE id=?");
    for (const recall of absorbedRecalls) {
      const existing = recall.source_batch_id !== null
        ? (findExistingRecall.get(chatId, recall.source_batch_id, targetId, recall.holder) as typeof recall | undefined)
        : undefined;
      if (existing) {
        const mergedAction = RECALL_ACTIONS[Math.max(
          RECALL_ACTIONS.indexOf(existing.action as (typeof RECALL_ACTIONS)[number]),
          RECALL_ACTIONS.indexOf(recall.action as (typeof RECALL_ACTIONS)[number]),
        )] ?? existing.action;
        const mergedRecallEvidence = mergeEvidenceLists([
          parseJsonArray<Record<string, unknown>>(existing.evidence_json),
          parseJsonArray<Record<string, unknown>>(recall.evidence_json),
        ]);
        updateExistingRecall.run(
          mergedAction,
          Math.max(existing.confidence, recall.confidence),
          JSON.stringify(mergedRecallEvidence),
          Math.max(existing.created_revision, recall.created_revision),
          Math.max(existing.completed_turn_seq, recall.completed_turn_seq),
          existing.id,
        );
        deleteRecall.run(recall.id);
      } else {
        moveRecall.run(targetId, recall.id);
      }
    }

    // 6. Merge metadata onto targetId.
    const mergedParticipants = uniqueStrings(orderedRows.flatMap((row) => parseJsonArray<string>(row.participants_json)));
    const mergedKnownBy = knownByFromScope(sharedScope);
    const mergedLocations = uniqueStrings(orderedRows.flatMap((row) => parseJsonArray<string>(row.locations_json)));
    const mergedEvidence = mergeEvidenceLists(orderedRows.map((row) => parseJsonArray<Record<string, unknown>>(row.evidence_json)));
    const mergedLandmarks = mergeLandmarkKinds(orderedRows.map((row) => parseJsonArray<Record<string, unknown>>(row.landmark_kinds_json)));
    const mergedTime = mergeStoryTimes(orderedRows.map((row) => row.story_time));
    const maxSalience = Math.max(...orderedRows.map((row) => Number(row.salience ?? 0.5)));
    const bestRetention = orderedRows.reduce((best, row) => {
      const current = String(row.retention_class ?? "arc");
      return (RETENTION_RANK[current] ?? 1) > (RETENTION_RANK[best] ?? 1) ? current : best;
    }, "scene");
    const landmark = orderedRows.some((row) => Number(row.landmark) === 1) ? 1 : 0;
    const pinned = orderedRows.some((row) => Number(row.pinned) === 1) ? 1 : 0;
    const alwaysInject = orderedRows.some((row) => Number(row.always_inject) === 1) ? 1 : 0;
    const cardShape = orderedRows.some((row) => Number(row.card_shape) === 1) ? 1 : 0;
    const userManaged = orderedRows.some((row) => Number(row.user_managed) === 1) ? 1 : 0;

    db.prepare(`UPDATE memories SET
        title=?, content=?, participants_json=?, known_by_json=?, locations_json=?, evidence_json=?,
        story_time=?, story_time_normalized=?, salience=?, retention_class=?,
        landmark=?, landmark_kinds_json=?, pinned=?, always_inject=?, card_shape=?, user_managed=?, updated_at=?
      WHERE id=? AND chat_id=?`).run(
      synthesized.title,
      synthesized.content,
      JSON.stringify(mergedParticipants),
      JSON.stringify(mergedKnownBy),
      JSON.stringify(mergedLocations),
      JSON.stringify(mergedEvidence),
      mergedTime.raw,
      mergedTime.normalized,
      maxSalience,
      bestRetention,
      landmark,
      JSON.stringify(mergedLandmarks),
      pinned,
      alwaysInject,
      cardShape,
      userManaged,
      timestamp,
      targetId,
      chatId,
    );

    // Re-point & refresh quiz_items fingerprints so valid quizzes do not auto-retire after merge.
    preserveMergedSceneQuizzes(db, chatId, targetId, quizBefore);

    // 7. Transfer bookmarks, dialogue/memory access edit metadata, preferences, and remap translation cache.
    const bookmarks = readMemoryBookmarks(db, chatId);
    if (orderedIds.some((id) => bookmarks.has(id))) {
      for (const id of absorbedIds) bookmarks.delete(id);
      bookmarks.add(targetId);
      writeBookmarks(db, chatId, bookmarks);
    }
    const dialogueIdentities = readDialogueAccessIdentities(db, chatId);
    let dialogueIdentitiesChanged = false;
    for (const [id, identity] of dialogueIdentities) {
      if (absorbedSet.has(identity.memoryId)) {
        dialogueIdentities.set(id, { ...identity, memoryId: targetId });
        dialogueIdentitiesChanged = true;
      }
    }
    if (dialogueIdentitiesChanged) writeDialogueAccessIdentities(db, chatId, dialogueIdentities);

    const detailAccessEdits = readDetailAccessEdits(db, chatId);
    if (absorbedIds.some((id) => detailAccessEdits.has(id))) {
      for (const id of absorbedIds) detailAccessEdits.delete(id);
      if (!detailAccessEdits.has(targetId)) {
        detailAccessEdits.set(targetId, sharedScope.everyone ? [EVERYONE_HOLDER] : sharedScope.narratorOnly ? [NARRATOR_ARCHIVE_HOLDER] : mergedKnownBy);
      }
      writeDetailAccessEdits(db, chatId, detailAccessEdits);
    }

    const preferenceFields = readMemoryPreferenceFields(db, chatId);
    if (absorbedIds.some((id) => preferenceFields.has(id))) {
      const combined = new Set(preferenceFields.get(targetId) ?? []);
      for (const id of absorbedIds) {
        for (const col of preferenceFields.get(id) ?? []) combined.add(col);
        preferenceFields.delete(id);
      }
      if (combined.size) preferenceFields.set(targetId, [...combined]);
      writeMemoryPreferenceFields(db, chatId, preferenceFields);
    }

    // Clear stale title/content cache and remap detail, dialogue, and location translations onto targetId.
    const staleTranslationIds = orderedIds.flatMap((id) => [`${id}:title`, `${id}:content`]);
    db.prepare(`DELETE FROM translation_cache WHERE chat_id=? AND item_id IN (${staleTranslationIds.map(() => "?").join(",")})`)
      .run(chatId, ...staleTranslationIds);

    const newLocationItemIdByOldItemId = new Map<string, string>();
    mergedLocations.forEach((loc, newIndex) => {
      const oldKeys = oldLocationItemIdsByLower.get(loc.trim().toLocaleLowerCase()) ?? [];
      for (const oldKey of oldKeys) newLocationItemIdByOldItemId.set(oldKey, `${targetId}:location:${newIndex}`);
    });

    const selectTranslationsLike = db.prepare("SELECT * FROM translation_cache WHERE chat_id=? AND item_id LIKE ?");
    const remappedTranslations: Array<{ row: Record<string, any>; nextItemId: string }> = [];
    for (const memId of orderedIds) {
      if (memId !== targetId) {
        for (const row of selectTranslationsLike.all(chatId, `${memId}:detail:%`) as Array<Record<string, any>>) {
          remappedTranslations.push({ row, nextItemId: `${targetId}${String(row.item_id).slice(memId.length)}` });
        }
      }
      for (const row of selectTranslationsLike.all(chatId, `${memId}:dialogue:%`) as Array<Record<string, any>>) {
        const nextItemId = newDialogueItemIdByOldItemId.get(String(row.item_id));
        if (nextItemId) remappedTranslations.push({ row, nextItemId });
      }
      for (const row of selectTranslationsLike.all(chatId, `${memId}:location:%`) as Array<Record<string, any>>) {
        const nextItemId = newLocationItemIdByOldItemId.get(String(row.item_id));
        if (nextItemId) remappedTranslations.push({ row, nextItemId });
      }
    }
    db.prepare("DELETE FROM translation_cache WHERE chat_id=? AND (item_id LIKE ? OR item_id LIKE ?)")
      .run(chatId, `${targetId}:dialogue:%`, `${targetId}:location:%`);
    for (const absorbedId of absorbedIds) {
      db.prepare("DELETE FROM translation_cache WHERE chat_id=? AND item_id LIKE ?").run(chatId, `${absorbedId}:%`);
    }
    const insertTranslation = db.prepare(`INSERT OR IGNORE INTO translation_cache(
        model,cache_key,server_instance_id,chat_id,item_kind,item_id,source_hash,provider,source_language,target_language,translated,used_at,created_at
      ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    for (const { row, nextItemId } of remappedTranslations) {
      const nextKey = translationCacheKey({
        serverInstanceId: String(row.server_instance_id),
        chatId,
        kind: String(row.item_kind),
        itemId: nextItemId,
        sourceHash: String(row.source_hash),
        provider: String(row.provider),
        sourceLanguage: String(row.source_language),
        targetLanguage: String(row.target_language),
      });
      insertTranslation.run(
        row.model ?? "",
        nextKey,
        row.server_instance_id,
        chatId,
        row.item_kind,
        nextItemId,
        row.source_hash,
        row.provider,
        row.source_language,
        row.target_language,
        row.translated,
        row.used_at,
        row.created_at,
      );
    }

    // 8. Delete absorbed memories & their FTS entries (memory_references tombstones remain intact).
    db.prepare(`DELETE FROM memory_fts WHERE chat_id=? AND memory_id IN (${placeholders})`).run(chatId, ...absorbedIds);
    db.prepare(`DELETE FROM memories WHERE chat_id=? AND id IN (${placeholders})`).run(chatId, ...absorbedIds);

    refreshMemoryFts(db, targetId);
    refreshMemoryParticipantCounts(db, chatId, targetId);
    repointMergedStorySupports(db, chatId, targetId, absorbedIds);
    renewMemoryEpoch(db, chatId);
    db.prepare("UPDATE chats SET revision=revision+1,updated_at=? WHERE id=?").run(timestamp, chatId);

    const detailCount = (db.prepare("SELECT count(*) n FROM visible_memory_details WHERE chat_id=? AND memory_id=? AND active=1").get(chatId, targetId) as { n: number }).n;
    const dialogueCount = (db.prepare("SELECT count(*) n FROM memory_dialogues WHERE chat_id=? AND memory_id=? AND user_hidden=0").get(chatId, targetId) as { n: number }).n;
    return {
      memoryId: targetId,
      mergedIds: orderedIds,
      title: synthesized.title,
      content: synthesized.content,
      detailCount,
      dialogueCount,
    };
  })();
}
