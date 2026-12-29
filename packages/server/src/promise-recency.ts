import type { RcmDatabase } from "./db.js";
import { memoryStoryTime, structuredStoryTimeEnd, storedStoryTimeEnd, parseStoryTime, formatPromiseTime, storedTimeOccasion, type PromiseFirstMade, type StoredLandmarkKind } from '@rcm/shared';
import { buildEntityIdentityResolver, normalizeEntityName } from './entities.js';
import { parseLandmarkKinds } from './memory-search-document.js';
import { loadPlotKnowers } from './item-access.js';

export type { PromiseFirstMade } from '@rcm/shared';

/** Count story midnights, even when the two clocks are minutes apart. */
export function promiseDaysAgo(firstTime: number | undefined, cutoff: number | string | undefined): number | undefined {
  if (firstTime === undefined || typeof cutoff !== "number") return undefined;
  const days = Math.floor(cutoff / 86_400_000) - Math.floor(firstTime / 86_400_000);
  return days >= 0 ? days : undefined;
}

/** Source order chooses the origin, never ingestion time or the latest repeat.
 * Unknown time on the first valid evidence stays unknown. Only explicit numeric
 * story dates permit elapsed days; relative prose is never interpreted here. */
export function promiseFirstMade(db: RcmDatabase, chatId: string): Map<string, PromiseFirstMade> {
  const rows=db.prepare("SELECT promise_id,promisor,promisee,source_memory_id,evidence_json FROM promise_events WHERE chat_id=? AND active=1 AND status='open'").all(chatId) as Array<{promise_id:string;promisor:string;promisee:string;source_memory_id:string|null;evidence_json:string}>;
  if(!rows.length)return new Map();
  const sources=new Map((db.prepare("SELECT message_id,ordinal,canonical_hash,canonical_content FROM messages WHERE chat_id=? AND lifecycle IN ('committed','client_pruned') AND host_visibility IN ('active','all_before') AND memory_excluded=0").all(chatId) as any[]).map(row=>[row.message_id,row]));
  const memories=new Map((db.prepare('SELECT id,card_shape,title,landmark,landmark_kinds_json,known_by_json,participants_json,story_time,story_time_normalized,evidence_json FROM memories WHERE chat_id=? AND active=1').all(chatId) as any[]).map(row=>[row.id,row]));
  const plotHolders=loadPlotKnowers(db,chatId,[...memories.values()]);
  const evidence=(value:string):any[]=>{try{return JSON.parse(value);}catch{return [];}};
  const valid=(item:any)=>{const source=sources.get(item.messageId);return source && (!item.canonicalHash || item.canonicalHash===source.canonical_hash) && (!item.quote || source.canonical_content.includes(item.quote));};
  const dated=[...memories.values()].map(memory=>({memory,refs:evidence(memory.evidence_json)}))
    .filter(({refs})=>refs.length && refs.every(valid))
    .map(item=>({...item,first:Math.min(...item.refs.map(e=>sources.get(e.messageId).ordinal)),last:Math.max(...item.refs.map(e=>sources.get(e.messageId).ordinal))}))
    .sort((a,b)=>b.last-a.last);
  const current=dated[0]?.memory;
  const currentTime=storedStoryTimeEnd(current?.story_time) ?? storedStoryTimeEnd(memoryStoryTime(current) ?? undefined);
  const resolve=buildEntityIdentityResolver(db,chatId);
  const identities=new Map<string,string|undefined>();
  const identity=(name:string)=>{
    if (!identities.has(name)) {const result=resolve(name);identities.set(name,result.ambiguous?undefined:normalizeEntityName(result.canonical));}
    return identities.get(name);
  };
  const pair=(names:string[])=>{const values=names.map(identity);return values.length===2 && values.every(Boolean) ? values.sort().join('\0') : undefined;};
  // Keep strict span detection here: the tolerant normalizer drops span ends
  // and could mistake an older multi-day span for an exact landmark day.
  const dayKey=(raw:unknown):string|undefined=>{
    const parsed=parseStoryTime(raw);
    if (parsed.calendarKey===undefined || parsed.year===undefined || parsed.month===undefined || parsed.day===undefined) return undefined;
    const end=structuredStoryTimeEnd(typeof raw==='string'?raw:undefined);
    const oneDay=end!==undefined && parsed.normalized
      ? new Date(end).toISOString().slice(0,10)===parsed.normalized.slice(0,10)
      : typeof raw==='string' && !/[~–—]|\s+to\s+/iu.test(raw);
    return oneDay ? JSON.stringify([parsed.calendarKey,parsed.year,parsed.month,parsed.day]) : undefined;
  };
  const landmarks=new Map<string,{byMemory:Map<string,StoredLandmarkKind>;byDay:Map<string,StoredLandmarkKind>}>();
  // Stable source ordering is identical to dated.slice().sort in the old loop.
  for (const {memory} of [...dated].sort((a,b)=>a.first-b.first)) {
    const marks=parseLandmarkKinds(memory.landmark_kinds_json) as StoredLandmarkKind[];
    if (!marks.length) continue;
    const known=(plotHolders.get(memory.id) ?? JSON.parse(memory.known_by_json) as string[]).map(identity);
    for (const mark of marks) {
      const key=mark.pair && pair(mark.pair);
      if (!key || !mark.pair!.every(name=>known.includes(identity(name))) || mark.evidence?.length && !mark.evidence.every(valid)) continue;
      const index=landmarks.get(key) ?? {byMemory:new Map<string,StoredLandmarkKind>(),byDay:new Map<string,StoredLandmarkKind>()};
      if (!index.byMemory.has(memory.id)) index.byMemory.set(memory.id,mark);
      const day=dayKey(mark.storyTime || memoryStoryTime(memory));
      if (day!==undefined && !index.byDay.has(day)) index.byDay.set(day,mark);
      landmarks.set(key,index);
    }
  }
  const events=rows
    .map(row=>{
      const direct=evidence(row.evidence_json), memory=memories.get(row.source_memory_id);
      return {...row,refs:direct.length ? direct : evidence(memory?.evidence_json ?? '[]')};
    })
    .filter(row=>row.refs.length && row.refs.every(valid))
    .sort((a,b)=>Math.min(...a.refs.map((e:any)=>sources.get(e.messageId).ordinal))-Math.min(...b.refs.map((e:any)=>sources.get(e.messageId).ordinal)));
  const seen=new Set<string>(), result=new Map<string,PromiseFirstMade>();
  for(const event of events) {
    if(seen.has(event.promise_id))continue;
    seen.add(event.promise_id);
    const memory=memories.get(event.source_memory_id);
    const storyTime=memory?.story_time || memory?.story_time_normalized;
    const eventPair=pair([event.promisor,event.promisee]);
    const index=eventPair ? landmarks.get(eventPair) : undefined;
    const day=dayKey(storyTime);
    const landmark=index?.byMemory.get(memory?.id) ?? (day===undefined ? undefined : index?.byDay.get(day));
    if(!storyTime && !landmark)continue;
    const firstTime=storedStoryTimeEnd(memory?.story_time) ?? storedStoryTimeEnd(memoryStoryTime(memory) ?? undefined);
    const daysAgo=promiseDaysAgo(firstTime,currentTime);
    const occasion=storyTime?storedTimeOccasion(storyTime,memoryStoryTime(current) ?? undefined):undefined;
    result.set(event.promise_id,{...(storyTime?{storyTime}:{}),...(daysAgo!==undefined?{daysAgo}:{}),
      ...(landmark?{landmark:{kind:landmark.kind,...(landmark.label?{label:landmark.label}:{}),...(landmark.userDefined?{userDefined:true}:{})}}:{}),...(occasion?{occasion}:{})});
  }
  return result;
}

export function promiseMadeLabel(origin: PromiseFirstMade): string {
  return `made ${formatPromiseTime(origin,'en')}`;
}

export const isEndedPromiseStatus = (status: unknown): boolean => ["kept", "broken", "released", "offscreen"].includes(String(status));

/** Completion is recorded against the chat clock, never the delayed evidence clock.
 * Replaying the same status must not renew a completed promise's window. */
export function recordPromiseRecency(db: RcmDatabase, chatId: string, id: string, previousStatus: unknown,
  status: string, timing: "automatic" | "already_past" | "recent"): void {
  if (status === previousStatus) return;
  const recent = isEndedPromiseStatus(status) && timing !== "already_past" && (timing === "recent" || previousStatus === "open");
  const clock = db.prepare("SELECT completed_turn_count,extraction_group_turns FROM chats WHERE id=?").get(chatId) as {
    completed_turn_count: number; extraction_group_turns: number;
  };
  const anchor = recent ? clock.completed_turn_count : null;
  const until = anchor === null ? null : anchor + clock.extraction_group_turns * (status === "broken" ? 2 : 1);
  db.prepare("UPDATE promises SET ended_at_turn=?,recency_until_turn=? WHERE chat_id=? AND id=?").run(anchor, until, chatId, id);
}

/** Every effective transition carries its window so source rollback restores it too. */
export function snapshotPromiseRecency(db: RcmDatabase, eventId: string, promiseId: string): void {
  db.prepare(`UPDATE promise_events SET
    ended_at_turn=(SELECT ended_at_turn FROM promises WHERE id=?),
    recency_until_turn=(SELECT recency_until_turn FROM promises WHERE id=?) WHERE id=?`).run(promiseId, promiseId, eventId);
}
