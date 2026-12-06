import { randomUUID } from "node:crypto";
import {
  clipDisplayText, includesPerson, scopeOf, escapeMemoryText, estimateTokens, memoryCompressionSystemPrompt, orderStoryMemories, parseStoryTime, storedStoryTimeEnd, storedStoryTimeHasClock,
  type CompressedMemoryChild, type CompressedMemoryItem, type MemoryCompressionPreview,
  type MemoryCompressionPreviewItem, type MemoryCompressionPreviewRequest, type MemoryCompressionVividReason,
  type MemoryLanguage
} from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { renewMemoryEpoch } from "./derived-state.js";
import { availableMemoryKey } from "./extraction-memory-keys.js";
import { deletedMemoryKeys } from "./user-deletions.js";
import { EVERYONE_HOLDER, loadDashboardItemAccess, memoryDetailAccess } from "./item-access.js";
import { recognitionOnlyMemorySql } from "./memory-group-search.js";
import { readMemoryBookmarks } from "./memory-bookmarks.js";
import { refreshMemoryFts } from "./memory-search-document.js";
import { accessScopeSignature, knownByFromScope, mergeEvidenceLists, uniqueStrings } from "./scene-merge.js";
import { assertChatUnlocked, withChatWrite } from "./upgrade-lock.js";

interface Scene {
  id: string; title: string; content: string; story_time: string | null; story_time_normalized: string | null;
  participants_json: string; locations_json: string; known_by_json: string; evidence_json: string;
  resolution: string | null; capsule_parent_id: string | null; legacy_children: number; source_ordinal: number | null; turn: number | null;
  pinned: number; always_inject: number; landmark: number; landmark_kinds_json: string; salience: number; recall_count: number;
}
export function compressionStoryScenes(db: RcmDatabase, chatId: string): Scene[] {
  return orderStoryMemories(db.prepare(`SELECT m.*, ep.resolution, m.id IN (SELECT capsule_parent_id FROM memories WHERE chat_id=? AND capsule_parent_id IS NOT NULL) AS legacy_children,
    (SELECT MIN(msg.ordinal) FROM evidence_spans s JOIN messages msg USING(chat_id,message_id) WHERE s.memory_id=m.id) source_ordinal,
    (SELECT MAX(msg.completed_turn_seq) FROM evidence_spans s JOIN messages msg USING(chat_id,message_id) WHERE s.memory_id=m.id) turn
    FROM memories m LEFT JOIN episodes ep ON ep.memory_id=m.id AND ep.chat_id=m.chat_id AND ep.status='capsuled'
    WHERE m.chat_id=? AND m.active=1 AND m.type='episode' AND m.capsule_parent_id IS NULL AND NOT ${recognitionOnlyMemorySql("m")}`).all(chatId, chatId) as Scene[]);
}
function sceneInput(m: Scene, knownBy?: string[]) {
  return {
    title: m.title, story_time: m.story_time ?? m.story_time_normalized, participants: JSON.parse(m.participants_json),
    locations: JSON.parse(m.locations_json),
    ...(knownBy ? { known_by: knownBy } : {}),
    content: m.content
  };
}
function promptKnownBy(scope: ReturnType<typeof memoryDetailAccess>): string[] {
  if (scope.everyone) return ["everyone"];
  if (scope.narratorOnly) return ["narrator_only"];
  return knownByFromScope(scope);
}
function unionKnownBy(scopes: Array<ReturnType<typeof memoryDetailAccess>>): string[] {
  if (scopes.some((s) => s.everyone)) return [EVERYONE_HOLDER];
  return uniqueStrings(scopes.flatMap((s) => (s.narratorOnly ? [] : knownByFromScope(s))));
}
function dateOf(value: string | null) {
  const day = parseStoryTime(value).normalized?.slice(0, 10);
  return day ? Date.parse(day + "T00:00:00Z") : NaN;
}
function bucket(unit: MemoryCompressionPreviewRequest["unit"], date: number) {
  if (unit === "scene" || !Number.isFinite(date)) return "";
  if (unit === "month") return new Date(date).toISOString().slice(0, 7);
  // Monday identifying the ISO week, including weeks spanning two calendar years.
  return String(date - (new Date(date).getUTCDay() + 6) % 7 * 86400000);
}
export function previewMemoryCompression(db: RcmDatabase, chatId: string, settings: MemoryCompressionPreviewRequest): MemoryCompressionPreview {
  const rows = compressionStoryScenes(db, chatId);
  const access = loadDashboardItemAccess(db, chatId);
  const dates = rows.map(m => dateOf(m.story_time_normalized ?? m.story_time));
  function endDay(m: Pick<Scene, "story_time" | "story_time_normalized">) {
    const end = storedStoryTimeEnd(m.story_time ?? undefined) ?? storedStoryTimeEnd(m.story_time_normalized ?? undefined);
    return end === undefined ? dateOf(m.story_time_normalized ?? m.story_time) : Math.floor(end / 86400000) * 86400000;
  }
  // The story clock includes dated records outside the selectable episode lane.
  const latest = settings.cutoffMode === "story_days"
    ? (db.prepare("SELECT story_time,story_time_normalized FROM memories WHERE chat_id=? AND active=1 AND (story_time IS NOT NULL OR story_time_normalized IS NOT NULL)")
      .all(chatId) as Scene[]).reduce((max, m) => { const day = endDay(m); return Number.isFinite(day) ? Math.max(max, day) : max; }, -Infinity)
    : -Infinity;
  const turn = settings.cutoffMode === "turns"
    ? (db.prepare("SELECT MAX(completed_turn_seq) turn FROM messages WHERE chat_id=?").get(chatId) as { turn: number | null }).turn
    : null;
  const bookmarks = readMemoryBookmarks(db, chatId);
  const ids = (sql: string) => new Set((db.prepare(sql).all(chatId) as { id: string }[]).map(row => row.id));
  const promises = ids(`SELECT DISTINCT e.value ->> '$.messageId' id FROM promises p JOIN promise_events v
    ON v.chat_id=p.chat_id AND v.promise_key=p.promise_key AND v.active=1, json_each(v.evidence_json) e
    WHERE p.chat_id=? AND p.status IN ('open','active')`);
  const relations = ids("SELECT source_memory_id id FROM relationship_events WHERE chat_id=? AND active=1 AND user_hidden=0");
  const milestones = ids("SELECT source_memory_id id FROM physical_intimacy_milestones WHERE chat_id=? AND active=1 AND deleted_by_user=0");
  const keep = new Set(settings.forceKeepIds), compress = new Set(settings.forceCompressIds);
  const items: MemoryCompressionPreviewItem[] = [], groups: MemoryCompressionPreview["groups"] = [];
  let run: Array<{ item: MemoryCompressionPreviewItem; tokens: number }> = [];
  let lastBucket = "";
  function flush() {
    for (let start = 0; start < run.length;) {
      const remaining = run.length - start;
      let size = Math.min(remaining, 8);
      if (settings.unit === "scene" && remaining > 5) size = remaining === 6 ? 3 : 4;
      else if (remaining === 9) size = 7;
      let tokens = 0, end = start;
      while (end < start + size && (end === start || tokens + run[end]!.tokens <= 5000)) tokens += run[end++]!.tokens;
      if (run.length - end === 1 && end - start > 2 && run[end - 1]!.tokens + run[end]!.tokens <= 5000) tokens -= run[--end]!.tokens;
      const members = run.slice(start, end).map(entry => entry.item);
      if (members.length >= 2) {
        members.forEach(m => { m.state = "compress"; });
        const mixedAccess = new Set(members.map(m => m.scope)).size > 1;
        groups.push({ id: JSON.stringify(members.map(m => m.id)), memoryIds: members.map(m => m.id), estimatedTokens: tokens, ...(mixedAccess ? { mixedAccess: true } : {}) });
      }
      start = end;
    }
    run = [];
  }
  rows.forEach((m, position) => {
    const scope = access("memory", m.id, JSON.parse(m.known_by_json));
    const reasons: MemoryCompressionVividReason[] = [];
    if (m.pinned) reasons.push("pinned");
    if (m.always_inject) reasons.push("always_inject");
    if (bookmarks.has(m.id)) reasons.push("bookmarked");
    if (m.landmark || JSON.parse(m.landmark_kinds_json).length) reasons.push("landmark");
    if ((JSON.parse(m.evidence_json) as { messageId: string }[]).some(e => promises.has(e.messageId))) reasons.push("open_promise");
    if (relations.has(m.id)) reasons.push("relationship_event");
    if (milestones.has(m.id)) reasons.push("intimacy_milestone");
    if (m.salience >= .85) reasons.push("high_salience");
    if (m.recall_count >= 5) reasons.push("high_recall");
    if (keep.has(m.id)) reasons.push("user_keep");
    const older = settings.cutoffMode === "recent_count" ? position < rows.length - settings.recentKeepCount
      : settings.cutoffMode === "story_days" ? latest - endDay(m) >= settings.olderThanDays * 86400000
        : turn !== null && m.turn !== null && turn - m.turn >= settings.olderThanTurns;
    const compressed = m.resolution === "compression";
    if (m.resolution === "group" || (m.legacy_children && !compressed) || (compressed && !settings.includeAlreadyCompressed)) { flush(); return; }
    const eligible = older;
    const vivid = keep.has(m.id) || reasons.length > 0 && !compress.has(m.id);
    const item: MemoryCompressionPreviewItem = {
      id: m.id, title: m.title, storyTime: m.story_time, position,
      knownBy: knownByFromScope(scope), scope: accessScopeSignature(scope), reasons, eligible, compressed, state: vivid ? "vivid" : "standalone"
    };
    items.push(item);
    const period = bucket(settings.unit, dates[position]!);
    const scopeSplit = !settings.allowMixedAccess && run.length > 0 && item.scope !== run[0]!.item.scope;
    if (!eligible || vivid || period !== lastBucket || scopeSplit) flush();
    if (eligible && !vivid) run.push({ item, tokens: estimateTokens(JSON.stringify(sceneInput(m, promptKnownBy(scope)))) });
    lastBucket = period;
  });
  flush();
  return { items, groups };
}
function invalid(message: string) { return Object.assign(new Error(message), { status: 400 }); }
export function validateManualCompressionSelection(db: RcmDatabase, chatId: string, memoryIds: string[], allowMixedAccess = true) {
  const selected = new Set(memoryIds);
  const rows = compressionStoryScenes(db, chatId);
  const start = rows.findIndex(m => selected.has(m.id));
  const ordered = rows.slice(start, start + selected.size);
  if (selected.size < 2 || selected.size > 16 || selected.size !== memoryIds.length || ordered.length !== selected.size ||
    ordered.some(m => !selected.has(m.id) || m.resolution === "group" || (m.legacy_children && m.resolution !== "compression"))) throw invalid("연속된 활성 장면 2~16개를 골라 주세요.");
  const scopes = ordered.map(m => memoryDetailAccess(db, chatId, m.id, "memory"));
  const mixedAccess = new Set(scopes.map(accessScopeSignature)).size > 1;
  if (!allowMixedAccess && mixedAccess) throw invalid("아는 인물 범위가 다른 장면은 함께 압축할 수 없어요.");
  return { ordered, scopes, scope: scopes[0]!, mixedAccess };
}
export function prepareCompression(db: RcmDatabase, chatId: string, memoryIds: string[], allowMixedAccess = true) {
  assertChatUnlocked(db, chatId);
  const { ordered, scopes, mixedAccess } = validateManualCompressionSelection(db, chatId, memoryIds, allowMixedAccess);
  const { memory_language } = db.prepare("SELECT memory_language FROM chats WHERE id=?").get(chatId) as { memory_language: MemoryLanguage };
  const scopeSig = scopes.map(accessScopeSignature).join("|");
  return {
    chatId, memoryIds: ordered.map(m => m.id), allowMixedAccess, mixedAccess, scope: scopeSig,
    systemPrompt: memoryCompressionSystemPrompt(memory_language, mixedAccess),
    userPrompt: JSON.stringify({ scenes: ordered.map((m, i) => sceneInput(m, promptKnownBy(scopes[i]!))) })
  };
}
function removeShell(db: RcmDatabase, chat: string, parent: string, status: "discarded" | "superseded") {
  db.prepare("UPDATE episodes SET status=?, memory_id=NULL, updated_at=? WHERE chat_id=? AND memory_id=? AND resolution='compression' AND status='capsuled'").run(status, Date.now(), chat, parent);
  db.prepare("DELETE FROM memory_fts WHERE chat_id=? AND memory_id=?").run(chat, parent);
  db.prepare("DELETE FROM evidence_spans WHERE chat_id=? AND memory_id=?").run(chat, parent);
  db.prepare("DELETE FROM memories WHERE chat_id=? AND id=?").run(chat, parent);
}
function touchChat(db: RcmDatabase, chat: string) {
  renewMemoryEpoch(db, chat);
  db.prepare("UPDATE chats SET revision=revision+1,updated_at=? WHERE id=?").run(Date.now(), chat);
}
export function applyCompressedGroup(db: RcmDatabase, prepared: ReturnType<typeof prepareCompression>, synthesis: { title: string; content: string }) {
  const { chatId, memoryIds, allowMixedAccess } = prepared;
  return withChatWrite(db, chatId, () => db.transaction(() => {
    assertChatUnlocked(db, chatId);
    const { ordered, scopes } = validateManualCompressionSelection(db, chatId, memoryIds, allowMixedAccess);
    if (JSON.stringify({ scenes: ordered.map((m, i) => sceneInput(m, promptKnownBy(scopes[i]!))) }) !== prepared.userPrompt
      || scopes.map(accessScopeSignature).join("|") !== prepared.scope
      || ordered.some((m, index) => m.id !== memoryIds[index])) throw invalid("압축 중 기억이 바뀌었어요. 다시 선택해 주세요.");
    const obsoleteParentIds = ordered.filter(m => m.resolution === "compression").map(m => m.id);
    const leaves = orderStoryMemories(db.prepare(`SELECT m.*,
      (SELECT MIN(msg.ordinal) FROM evidence_spans e JOIN messages msg USING(chat_id,message_id) WHERE e.memory_id=m.id) source_ordinal
      FROM memories m WHERE m.chat_id=? AND m.active=1 AND (m.capsule_parent_id IN (SELECT value FROM json_each(?))
        OR m.id IN (SELECT value FROM json_each(?)))`).all(chatId, JSON.stringify(obsoleteParentIds),
      JSON.stringify(ordered.filter(m => m.resolution !== "compression").map(m => m.id))) as Scene[]);
    const leafScopes = leaves.map(m => memoryDetailAccess(db, chatId, m.id, "memory"));
    if (leaves.length < 2 || obsoleteParentIds.some(id => !leaves.some(m => m.capsule_parent_id === id))
      || (!allowMixedAccess && new Set(leafScopes.map(accessScopeSignature)).size !== 1))
      throw invalid("원본 기억의 접근 범위가 달라졌어요. 압축을 풀고 다시 골라 주세요.");
    const mergedKnownBy = unionKnownBy(leafScopes);
    const foldedOriginalIds = leaves.map(m => m.id), leafJson = JSON.stringify(foldedOriginalIds);
    const evidence = mergeEvidenceLists(leaves.map(m => JSON.parse(m.evidence_json)));
    const messages = db.prepare(`SELECT message_id,ordinal,COALESCE(NULLIF(canonical_content,''),content,'') content FROM messages WHERE chat_id=?
      AND message_id IN (SELECT message_id FROM evidence_spans WHERE memory_id IN (SELECT value FROM json_each(?))
        UNION SELECT value ->> '$.messageId' FROM json_each(?)) ORDER BY ordinal`).all(chatId, leafJson, JSON.stringify(evidence)) as { message_id: string; ordinal: number; content: string }[];
    const evidenceIds = new Set(evidence.map(e => e.messageId));
    for (const m of messages) if (!evidenceIds.has(m.message_id)) evidence.push({ messageId: m.message_id });
    const dates = leaves.map(m => m.story_time || m.story_time_normalized).filter((s): s is string => !!s);
    const first = dates[0], last = dates.at(-1);
    const firstDate = parseStoryTime(first).normalized;
    const end = dates.reduce<number | undefined>((latest, date) => {
      const value = storedStoryTimeEnd(date);
      return value === undefined ? latest : Math.max(latest ?? value, value);
    }, undefined);
    const lastDate = end === undefined ? undefined : new Date(end).toISOString().slice(0, dates.some(d => storedStoryTimeEnd(d) === end && storedStoryTimeHasClock(d)) ? 16 : 10).replace("T", " ");
    const normalized = firstDate && lastDate ? (firstDate === lastDate ? firstDate : `${firstDate} ~ ${lastDate}`) : null;
    const span = first === last ? first ?? null : normalized ?? `${first} ~ ${last}`;
    const parentId = randomUUID(), episodeId = randomUUID(), stamp = Date.now();
    const union = (key: "participants_json" | "locations_json") => JSON.stringify(uniqueStrings(leaves.flatMap(m => JSON.parse(m[key]) as string[])));
    db.prepare(`INSERT INTO memories(id,chat_id,memory_key,type,title,content,participants_json,locations_json,known_by_json,evidence_json,
      story_time,story_time_normalized,salience,retention_class,card_shape,created_revision,created_at,updated_at)
      VALUES(?,?,?,'episode',?,?,?,?,?,?,?,?,?,'arc',1,(SELECT revision FROM chats WHERE id=?),?,?)`)
      .run(parentId, chatId, availableMemoryKey("compress:" + episodeId, deletedMemoryKeys(db, chatId)), synthesis.title, synthesis.content,
        union("participants_json"), union("locations_json"), JSON.stringify(mergedKnownBy), JSON.stringify(evidence),
        span, normalized, leaves.reduce((max, m) => Math.min(.65, Math.max(max, m.salience ?? .5)), 0), chatId, stamp, stamp);
    const insert = db.prepare("INSERT INTO evidence_spans(id,chat_id,memory_id,message_id,created_at) VALUES(?,?,?,?,?)");
    for (const m of messages) insert.run(randomUUID(), chatId, parentId, m.message_id, stamp);
    db.prepare(`INSERT INTO episodes(id,chat_id,title,summary,status,resolution,memory_id,start_ordinal,end_ordinal,source_tokens,start_revision,created_at,updated_at)
      VALUES(?,?,?,?,'capsuled','compression',?,?,?,?,0,?,?)`).run(episodeId, chatId, synthesis.title, synthesis.content, parentId,
      messages[0]?.ordinal ?? null, messages.at(-1)?.ordinal ?? null, messages.reduce((n, m) => n + estimateTokens(m.content), 0), stamp, stamp);
    db.prepare("UPDATE memories SET capsule_parent_id=? WHERE chat_id=? AND id IN (SELECT value FROM json_each(?))").run(parentId, chatId, leafJson);
    if (obsoleteParentIds.length) {
      // Inactive originals keep their lifecycle status when their previous shell goes away.
      db.prepare("UPDATE memories SET capsule_parent_id=NULL WHERE chat_id=? AND capsule_parent_id IN (SELECT value FROM json_each(?))")
        .run(chatId, JSON.stringify(obsoleteParentIds));
      for (const id of obsoleteParentIds) removeShell(db, chatId, id, "superseded");
    }
    refreshMemoryFts(db, parentId);
    touchChat(db, chatId);
    return { parentId, episodeId, foldedOriginalIds, obsoleteParentIds };
  })());
}
export function unpackCompressedMemory(db: RcmDatabase, chat: string, id: string) {
  return withChatWrite(db, chat, () => db.transaction(() => {
    assertChatUnlocked(db, chat);
    const shell = db.prepare("SELECT memory_id FROM episodes WHERE chat_id=? AND status='capsuled' AND resolution='compression' AND (memory_id=? OR id=?)").get(chat, id, id) as { memory_id: string } | undefined;
    if (!shell) throw invalid("압축된 카드를 찾을 수 없어요.");
    const parentId = shell.memory_id;
    const restored = db.prepare("UPDATE memories SET capsule_parent_id=NULL WHERE chat_id=? AND capsule_parent_id=? RETURNING id").all(chat, parentId) as { id: string }[];
    removeShell(db, chat, parentId, "discarded");
    for (const m of restored) refreshMemoryFts(db, m.id);
    touchChat(db, chat);
    return { parentId, restoredIds: restored.map(m => m.id) };
  })());
}
export function foldedChildren(db: RcmDatabase, chat: string, parent: string): CompressedMemoryChild[] {
  const rows = db.prepare(`SELECT m.id,title,content,story_time storyTime,story_time_normalized storyTimeNormalized,participants_json,
    (SELECT MIN(msg.ordinal) FROM evidence_spans e JOIN messages msg USING(chat_id,message_id) WHERE e.memory_id=m.id) sourceOrdinal,
    (SELECT COUNT(*) FROM visible_memory_details d WHERE d.memory_id=m.id AND d.active=1) detailCount,
    (SELECT COUNT(*) FROM memory_dialogues d WHERE d.memory_id=m.id AND d.user_hidden=0) dialogueCount
    FROM memories m WHERE m.chat_id=? AND active=1 AND capsule_parent_id=? ORDER BY sourceOrdinal,m.created_at,m.id`).all(chat, parent) as Array<Omit<CompressedMemoryChild, "participants"> & { participants_json: string }>;
  return orderStoryMemories(rows.map(({ participants_json, ...row }) => ({ ...row, participants: JSON.parse(participants_json) })));
}
export function listCompressedMemories(db: RcmDatabase, chat: string): CompressedMemoryItem[] {
  const rows = db.prepare(`SELECT ep.id episodeId,m.id memoryId,m.title,m.content,m.story_time storyTime,m.story_time_normalized storyTimeNormalized,
    m.participants_json,m.known_by_json,ep.created_at createdAt FROM episodes ep JOIN memories m ON m.id=ep.memory_id AND m.active=1
    WHERE ep.chat_id=? AND ep.resolution='compression' AND ep.status='capsuled' ORDER BY ep.created_at DESC`).all(chat) as Array<Omit<CompressedMemoryItem, "participants" | "knownBy" | "children"> & { participants_json: string; known_by_json: string }>;
  return rows.map(({ participants_json, known_by_json, ...m }) => ({ ...m, knownBy: JSON.parse(known_by_json), participants: JSON.parse(participants_json), children: foldedChildren(db, chat, m.memoryId) }));
}


/** Folded source material uses the explicit audience for every line, including saved detail exceptions. */
export function appendFoldedScenes(db: RcmDatabase, chat: string, parent: string, packet: string, focus: string, people: string[], budget: number) {
  const parentAccess = memoryDetailAccess(db, chat, parent, "memory");
  const audience = people.filter(p => p.toLowerCase() !== "narrator");
  // Native MCP can omit scene characters. In that case use the card's audience for every folded line.
  const viewers = audience.length ? audience : parentAccess.holders.map(holder => holder.name);
  const visible = (access: ReturnType<typeof memoryDetailAccess>) => {
    if (!access.everyone && !access.narratorOnly && !access.holders.length) return false;
    const scope = scopeOf({ knownBy: access.holders.map(h => h.name), knownByEveryone: access.everyone });
    if (!viewers.length) return access.everyone || parentAccess.narratorOnly && access.narratorOnly;
    return viewers.every(name => includesPerson(scope, name));
  };
  const terms = focus.toLowerCase().split(/\s+/u).filter(Boolean);
  if (!visible(parentAccess)) return packet;
  const entries = foldedChildren(db, chat, parent).flatMap(child => {
    if (!visible(memoryDetailAccess(db, chat, child.id, "memory"))) return [];
    const lines = db.prepare(`SELECT id,'detail' kind,text,hidden_from_json hidden,user_hidden FROM memory_details WHERE chat_id=? AND memory_id=? AND active=1
      UNION ALL SELECT id,'dialogue',speaker || ': ' || text,'[]',user_hidden FROM memory_dialogues WHERE chat_id=? AND memory_id=?`)
      .all(chat, child.id, chat, child.id) as { id: string; kind: "detail" | "dialogue"; text: string; hidden: string; user_hidden: number }[];
    const canRead = (line: typeof lines[number]) => !line.user_hidden && visible(memoryDetailAccess(db, chat, line.id, line.kind)) &&
      !(JSON.parse(line.hidden) as string[]).some(name => viewers.some(v => v.toLowerCase() === name.toLowerCase()));
    // A scene summary can contain a private detail even when its title has a broader grant.
    const accessible = lines.filter(canRead);
    const safePlot = accessible.length === lines.length;
    const heading = [child.storyTime, child.title].filter(Boolean).join(" · ");
    const parts = [...(safePlot ? [clipDisplayText(child.content, 700)] : []), ...accessible.map(line => clipDisplayText(line.text, 300))];
    const haystack = [heading, ...parts].join(" ").toLowerCase();
    return [{ heading, parts, score: terms.filter(term => haystack.includes(term)).length }];
  }).sort((a, b) => b.score - a.score);
  const close = "</rp_memory_result>";
  const prefix = packet.endsWith(close) ? packet.slice(0, -close.length).trimEnd() : packet;
  let result = prefix;
  for (const entry of entries) {
    const head = result + (result === prefix ? "\n\n[Folded Original Scenes]" : "") + "\n" + escapeMemoryText(entry.heading);
    if (estimateTokens(head + "\n" + close) > budget) continue;
    result = head;
    for (const part of entry.parts) {
      const next = result + "\n" + escapeMemoryText(part);
      if (estimateTokens(next + "\n" + close) <= budget) result = next;
    }
  }
  return result === prefix ? packet : result + "\n" + close;
}
