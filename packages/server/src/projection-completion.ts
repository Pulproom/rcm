import { createHash, randomUUID } from "node:crypto";
import {
  StorySpineConsolidationResultSchema, validateStorySpineConsolidation,
  type LeasedJob, type MemoryLanguage, type RelationshipProjectionResult, type RpProfile, type StorySpineConsolidationResult,
} from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { assertUpgradeJobWritable } from "./upgrade-lock.js";
import { refreshChatUpgrade } from "./upgrade-run.js";
import { canAutomaticallyChange } from "./user-corrections.js";
import {
  RELATIONSHIP_PROJECTION_AXES, RELATIONSHIP_LEVELS, RELATIONSHIP_LEVEL_DEFINITION_VERSION,
  parseProjectionObject, recordRelationshipInputs, relationshipInputFingerprint, flushRelationshipProjectionQueue,
  type ProjectionPairInput, type ProjectionCursor,
} from "./relationship-projections.js";
import {
  buildStoryConsolidationJob, maybeEnqueueStorySpine, storyInputSnapshot, previousOwnerSummary, USER_OVERVIEW_PREFIX,
  type SpinePayload,
} from "./story-spine.js";

export function completeRelationshipProjectionJob(db: RcmDatabase, jobId: string, workerId: string, result: RelationshipProjectionResult): { chatId: string; warnings: string[]; pendingReconciliations: number } {
  assertUpgradeJobWritable(db,jobId);
  const job = db.prepare("SELECT chat_id,payload_json FROM jobs WHERE id=? AND lease_owner=? AND status='leased' AND type='relationship_projection'").get(jobId, workerId) as { chat_id: string; payload_json: string } | undefined;
  if (!job) throw Object.assign(new Error("Lease not found"), { code: "LEASE_NOT_FOUND" });
  const payload = JSON.parse(job.payload_json) as { pairs?: ProjectionPairInput[]; projectionCursors?: Record<string, ProjectionCursor>; allowedBasisIds?: Record<string, string[]>; projectionRemainingPairs?: ProjectionPairInput[]; [key: string]: any };
  const allowed = new Set((payload.pairs ?? []).map((pair) => `${pair.from}\0${pair.to}`));
  const returned = new Set<string>();
  const issues: string[] = [];
  for (const item of result.items) {
    const pairKey = `${item.from}\0${item.to}`;
    if (!allowed.has(pairKey)) issues.push(`Unexpected relationship pair ${item.from}->${item.to}`);
    if (returned.has(pairKey)) issues.push(`Duplicate relationship pair ${item.from}->${item.to}`);
    returned.add(pairKey);
    for (const axis of RELATIONSHIP_PROJECTION_AXES) if (!RELATIONSHIP_LEVELS[axis].includes(item.axes[axis].level)) issues.push(`Unsupported ${axis} level: ${item.axes[axis].level}`);
  }
  for (const pairKey of allowed) if (!returned.has(pairKey)) issues.push(`Missing relationship pair ${pairKey.replace("\0", "->")}`);
  if (issues.length) throw new Error(`Relationship projection validation failed: ${issues.join("; ")}`);
  const revision = (db.prepare("SELECT revision FROM chats WHERE id=?").get(job.chat_id) as { revision: number }).revision;
  const timestamp = Date.now();
  db.transaction(() => {
    for (const item of result.items) {
      const current = db.prepare("SELECT * FROM relationship_projections WHERE chat_id=? AND from_entity=? AND to_entity=?").get(job.chat_id, item.from, item.to) as Record<string,any> | undefined;
      const overrides = parseProjectionObject(current?.overrides_json);
      const axes = structuredClone(item.axes) as Record<string, any>;
      const summary = item.summary;
      const tensions = item.activeTensions;
      const pairKey = `${item.from}\0${item.to}`;
      const allowedBasis = new Set(payload.allowedBasisIds?.[pairKey] ?? []);
      const validBasis = item.basisEventIds.filter((id) => allowedBasis.has(id)
        && db.prepare("SELECT 1 FROM relationship_events WHERE id=? AND chat_id=? AND active=1").get(id, job.chat_id));
      const evidence=validBasis.flatMap(id => JSON.parse((db.prepare("SELECT evidence_json FROM relationship_events WHERE id=? AND chat_id=?").get(id,job.chat_id) as {evidence_json:string}).evidence_json));
      if(current && !canAutomaticallyChange(db,job.chat_id,current,evidence)) continue;
      const cursor = payload.projectionCursors?.[pairKey] ?? { revision: -1, eventIds: [] };
      const dirty = db.prepare('SELECT 1 FROM relationship_projection_queue WHERE chat_id=? AND from_entity=? AND to_entity=?').get(job.chat_id,item.from,item.to);
      db.prepare(`INSERT INTO relationship_projections(chat_id,from_entity,to_entity,axes_json,summary,active_tensions_json,basis_event_ids_json,
        overrides_json,event_cursor_json,projection_origin,level_definition_version,stale,updated_revision,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,'llm',?,?,?,?) ON CONFLICT(chat_id,from_entity,to_entity) DO UPDATE SET
          axes_json=excluded.axes_json,summary=excluded.summary,active_tensions_json=excluded.active_tensions_json,
          basis_event_ids_json=excluded.basis_event_ids_json,event_cursor_json=excluded.event_cursor_json,projection_origin='llm',
          level_definition_version=excluded.level_definition_version,stale=excluded.stale,updated_revision=excluded.updated_revision,updated_at=excluded.updated_at`)
        .run(job.chat_id, item.from, item.to, JSON.stringify(axes), summary, JSON.stringify(tensions), JSON.stringify(validBasis), JSON.stringify(overrides), JSON.stringify(cursor), RELATIONSHIP_LEVEL_DEFINITION_VERSION, Number(Boolean(dirty)), revision, timestamp);
    }
    recordRelationshipInputs(db,job.chat_id,payload,'succeeded');
    for(const pair of payload.pairs ?? []) {
      const key=payload.projectionInputFingerprints?.[`${pair.from}\0${pair.to}`];
      if(key && key===relationshipInputFingerprint(db,job.chat_id,pair.from,pair.to)) {
        db.prepare('DELETE FROM relationship_projection_queue WHERE chat_id=? AND from_entity=? AND to_entity=?').run(job.chat_id,pair.from,pair.to);
        db.prepare('UPDATE relationship_projections SET stale=0 WHERE chat_id=? AND from_entity=? AND to_entity=?').run(job.chat_id,pair.from,pair.to);
      }
    }
    if (payload.projectionRemainingPairs?.length) {
      const next: Record<string, any> = { ...payload, pairs: payload.projectionRemainingPairs, projectionRemainingPairs: [], projectionCursors: {}, allowedBasisIds: {}, projectionCompletedParts: Number(payload.projectionCompletedParts ?? 0) + 1, pipelineStage: "queued" };
      delete next.stagedModelOutput;
      db.prepare("UPDATE jobs SET status='queued',payload_json=?,attempts=0,lease_owner=NULL,leased_until=NULL,last_error=NULL,updated_at=? WHERE id=?").run(JSON.stringify(next), timestamp, jobId);
    } else db.prepare("UPDATE jobs SET status='done',lease_owner=NULL,leased_until=NULL,last_error=NULL,updated_at=? WHERE id=?").run(timestamp, jobId);
  })();
  flushRelationshipProjectionQueue(db,job.chat_id,payload.backfillRunId);
  refreshChatUpgrade(db,job.chat_id);
  return { chatId: job.chat_id, warnings: [], pendingReconciliations: 0 };
}

export function completeStoryConsolidationJob(
  db: RcmDatabase,
  job: LeasedJob,
  workerId: string,
  rawResult: StorySpineConsolidationResult,
): { chatId: string; warnings: string[]; pendingReconciliations: number } {
  assertUpgradeJobWritable(db,job.id);
  const meta = job.storyConsolidation;
  if (!meta) throw new Error("Story consolidation metadata unavailable");
  const result = StorySpineConsolidationResultSchema.parse(rawResult);
  validateStorySpineConsolidation(result, meta);
  const chronologicalBeats = (beats: typeof result.nodes[number]["beats"]): typeof beats => {
    const ordered: typeof beats = [];
    let knownRun: Array<{ beat: typeof beats[number]; index: number; sourceOrdinal: number }> = [];
    const flush = () => {
      knownRun.sort((left, right) => left.sourceOrdinal - right.sourceOrdinal || left.index - right.index);
      ordered.push(...knownRun.map(({ beat }) => beat));
      knownRun = [];
    };
    beats.forEach((beat, index) => {
      const ordinals = beat.supportItemIds
        .map((id) => meta.supportAccess[id]?.sourceOrdinal)
        .filter((value): value is number => Number.isFinite(value));
      const ends = beat.supportItemIds.map(id => meta.supportAccess[id]?.sourceEndOrdinal ?? meta.supportAccess[id]?.sourceOrdinal).filter((value): value is number => Number.isFinite(value));
      if (ordinals.length !== beat.supportItemIds.length || (ends.length && Math.max(...ends) > Math.min(...ordinals))) {
        flush();
        ordered.push(beat);
      } else {
        knownRun.push({ beat, index, sourceOrdinal: Math.min(...ordinals) });
      }
    });
    flush();
    return ordered;
  };
  const orderedNodes = result.nodes.map((node) => ({ ...node, beats: chronologicalBeats(node.beats) }));
  const jobRow = db.prepare("SELECT payload_json FROM jobs WHERE id=? AND lease_owner=? AND status='leased'").get(job.id, workerId) as { payload_json: string } | undefined;
  if (!jobRow) throw new Error("Lease not found");
  const payload = JSON.parse(jobRow.payload_json) as SpinePayload;
  const timestamp = Date.now();
  const snapshot = payload.inputGuardFingerprint && storyInputSnapshot(db, job.chatId, payload);
  if (!snapshot || snapshot.inputGuardFingerprint !== payload.inputGuardFingerprint) {
    db.prepare("UPDATE jobs SET status='done',lease_owner=NULL,leased_until=NULL,last_error='Story source changed before completion',updated_at=? WHERE id=? AND lease_owner=?")
      .run(timestamp, job.id, workerId);
    maybeEnqueueStorySpine(db, job.chatId, payload.backfillRunId, payload.trigger);
    return { chatId: job.chatId, warnings: ["줄거리 입력이 바뀌어 오래된 생성 결과를 저장하지 않았어요."], pendingReconciliations: 0 };
  }
  const replacements=payload.replaceNodeIds?.length ? db.prepare(`SELECT scope,holder,pinned,hidden FROM story_spine_nodes WHERE id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify(payload.replaceNodeIds)) as Array<{scope:string;holder:string|null;pinned:number;hidden:number}> : [];
  const outputScopes = payload.replaceNodeIds?.length ? replacements : payload.outputScopes;
  if (outputScopes) {
    if (orderedNodes.some(node=>!outputScopes.some(scope=>scope.scope===node.scope && (scope.holder??null)===(node.holder??null)))) {
      throw new Error('Story rewrite produced an unaffected scope');
    }
  }
  if ((payload.storyPageEnd ?? snapshot.atomCount) < snapshot.atomCount) {
    const next = { ...payload, storyAtomOffset: payload.storyPageEnd, storyPartialResult: { nodes: orderedNodes },
      storyCompletedParts: Number(payload.storyCompletedParts ?? 0) + 1, pipelineStage: "queued" };
    db.prepare("UPDATE jobs SET status='queued',payload_json=?,attempts=0,lease_owner=NULL,leased_until=NULL,last_error=NULL,updated_at=? WHERE id=? AND lease_owner=?")
      .run(JSON.stringify(next), timestamp, job.id, workerId);
    return { chatId: job.chatId, warnings: [], pendingReconciliations: 0 };
  }
  const ownerEdited = previousOwnerSummary(db, job.chatId, payload) !== undefined;
  db.transaction(() => {
    // A cumulative overview may cite the active overview it is replacing.
    // Resolve all source beats before retiring that source, in the same transaction.
    const prepared = orderedNodes.map(output => {
      const nodeId = randomUUID();
      const storedBeats = output.beats.map((beat, index) => ({ ...beat, id: `beat:${nodeId}:${index}`,
        version: createHash("sha256").update(JSON.stringify(beat)).digest("hex"),
        ...(() => {
          const ranges = beat.supportItemIds.map(id => meta.supportAccess[id]).filter(item => item?.sourceOrdinal != null);
          return ranges.length === beat.supportItemIds.length && ranges.length ? { sourceOrdinal: Math.min(...ranges.map(item => item!.sourceOrdinal!)),
            sourceEndOrdinal: Math.max(...ranges.map(item => item!.sourceEndOrdinal ?? item!.sourceOrdinal!)) } : {};
        })(),
        supportItemIds: [...new Set(beat.supportItemIds.flatMap(id => {
          if (!id.startsWith("beat:")) return [id];
          const match = /^beat:(.+):(\d+)$/.exec(id);
          if (!match) throw new Error("Invalid lower beat reference");
          const parent = db.prepare("SELECT beats_json FROM story_spine_nodes WHERE id=? AND chat_id=? AND status='active'").get(match[1], job.chatId) as { beats_json: string } | undefined;
          const lower = parent && (JSON.parse(parent.beats_json) as Array<{ supportItemIds: string[] }>)[Number(match[2])];
          if (!lower) throw new Error("Lower beat is no longer active");
          return lower.supportItemIds;
        }))],
      }));
      return { output, nodeId, storedBeats };
    });
    if (meta.level === "overview") db.prepare("UPDATE story_spine_nodes SET status='superseded',updated_at=? WHERE chat_id=? AND generation_id=? AND level='overview' AND status='active'")
      .run(timestamp, job.chatId, meta.generationId);
    if (payload.replaceNodeIds?.length) db.prepare(`UPDATE story_spine_nodes SET status='superseded',updated_at=?
      WHERE id IN (SELECT value FROM json_each(?)) AND status='pending'`).run(timestamp,JSON.stringify(payload.replaceNodeIds));
    for (const { output, nodeId, storedBeats } of prepared) {
      const prior = replacements.find(row => row.scope === output.scope && (row.holder ?? null) === (output.holder ?? null));
      db.prepare(`INSERT INTO story_spine_nodes(
        id,chat_id,generation_id,level,scope,holder,title,summary,beats_json,active_transitions_json,
        start_ordinal,end_ordinal,source_token_count,source_fingerprint,status,pinned,hidden,created_at,updated_at
      ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,'active',?,?,?,?)`).run(
        nodeId, job.chatId, meta.generationId, meta.level, output.scope, output.holder ?? null, output.title, output.summary,
        JSON.stringify(storedBeats), JSON.stringify(output.activeTransitions), meta.startOrdinal, meta.endOrdinal,
        payload.sourceTokens ?? 0, (ownerEdited ? USER_OVERVIEW_PREFIX : "") + payload.sourceFingerprint,
        prior?.pinned ?? 0, prior?.hidden ?? 0,
        timestamp, timestamp,
      );
      const supports = [...new Set(storedBeats.flatMap((beat) => beat.supportItemIds))];
      const insertSupport = db.prepare("INSERT INTO story_spine_support(node_id,item_id,ordinal) VALUES(?,?,?)");
      supports.forEach((id, ordinal) => insertSupport.run(nodeId, id, ordinal));
      const insertSource = db.prepare("INSERT INTO story_spine_sources(node_id,source_node_id,ordinal) VALUES(?,?,?)");
      (meta.sourceNodeIds ?? []).forEach((id, ordinal) => insertSource.run(nodeId, id, ordinal));
    }
    db.prepare("UPDATE jobs SET status='done',lease_owner=NULL,leased_until=NULL,last_error=NULL,updated_at=? WHERE id=? AND lease_owner=?")
      .run(timestamp, job.id, workerId);
  })();
  maybeEnqueueStorySpine(db, job.chatId, payload.backfillRunId, payload.trigger);
  refreshChatUpgrade(db,job.chatId);
  return { chatId: job.chatId, warnings: [], pendingReconciliations: 0 };
}

export function completeStoryConsolidationById(
  db: RcmDatabase,
  jobId: string,
  workerId: string,
  result: StorySpineConsolidationResult,
): { chatId: string; warnings: string[]; pendingReconciliations: number } {
  assertUpgradeJobWritable(db,jobId);
  const row = db.prepare(`SELECT j.id,j.chat_id,j.payload_json,j.attempts,c.profile,c.memory_language
    FROM jobs j JOIN chats c ON c.id=j.chat_id
    WHERE j.id=? AND j.lease_owner=? AND j.status='leased' AND j.type='story_consolidation'`)
    .get(jobId, workerId) as { id: string; chat_id: string; payload_json: string; attempts: number; profile: RpProfile; memory_language: MemoryLanguage } | undefined;
  if (!row) throw new Error("Lease not found");
  const job = buildStoryConsolidationJob(db, {
    id: row.id,
    chatId: row.chat_id,
    profile: row.profile,
    memoryLanguage: row.memory_language,
    attempt: row.attempts,
    payload: JSON.parse(row.payload_json) as SpinePayload,
  });
  return completeStoryConsolidationJob(db, job, workerId, result);
}
