import { isPersonEntityType } from "@rcm/shared";
import { escapeMemoryText, estimateTokens } from "@rcm/shared";
import { deletedMemoryKeys } from './user-deletions.js';
import { availableMemoryKey } from './extraction-memory-keys.js';
import { refreshMemoryFts } from "./memory-search-document.js";
import { EVERYONE_HOLDER } from "./item-access.js";
import { randomUUID } from "node:crypto";
import type { ExtractionResult, SocialKnowledge } from "@rcm/shared";
import { chatPacketPricing, type PacketPricing, chargedSectionTokens } from "./charged-cost.js";
import type { RcmDatabase } from "./db.js";
import { buildEntityIdentityResolver, listEntities, modelEntityContext, normalizeEntityName } from "./entities.js";
import { canAutomaticallyChange, committedEditOrdinal, correctionView } from "./user-corrections.js";
import { UNCORRECTED_SQL } from "./user-correction-sql.js";
import { invalidateStorySupports, storyMemorySupportIds } from "./story-spine.js";
import { memoryAtomKey } from "./memory-atoms.js";
import { sourceFingerprint } from "./source-fingerprint.js";

export type SocialKnowledgeLevel = "aware_of" | "interacted";
export const socialKnowledgeLevelLabel: Record<SocialKnowledgeLevel, string> = {
  aware_of: "Knows of them.", interacted: "Has interacted.",
};
/** Joins rendered phrases as sentences; only checks the final character for terminal punctuation, never meaning. */
export function joinSentences(parts: Array<string | undefined>): string {
  return parts.map(part => part?.trim()).filter((part): part is string => !!part)
    .map(part => /[.!?。！？…]["'”’)\]]*$/u.test(part) ? part : `${part}.`).join(" ");
}
type SocialEvidence = { messageId: string; quote?: string } | { sourceKind: "setup"; setupFingerprint: string; sourceIndex: number; quote: string };
type IngestedSocialKnowledge = Omit<SocialKnowledge, "addressTerms"> & { addressTerms?: string[] };

interface EventRow {
  id: string;
  holder: string;
  subject: string;
  action: "establish" | "retract";
  level: SocialKnowledgeLevel | null;
  known_as_json: string;
  address_terms_json: string;
  cognition_detail_ids_json: string;
  evidence_json: string;
  manual: number;
  user_edit_ordinal: number | null;
  auto_locked: number;
  created_revision: number;
  created_at: number;
}

export interface SocialKnowledgeItem {
  id: string;
  holder: string;
  subject: string;
  level: SocialKnowledgeLevel;
  knownAs: string[];
  addressTerms: string[];
  cognition: Array<{ id: string; text: string; userEdited?:boolean }>;
  evidence: SocialEvidence[];
  manual: boolean;
  userEdited: boolean;
  userEditOrdinal: number | null;
  locked: boolean;
  updatedAt: number;
  derived?: "mutual_interaction";
  derivedFrom?: string;
}

const levelRank = (value: SocialKnowledgeLevel): number => value === "interacted" ? 2 : 1;
const nextEventTime = (db: RcmDatabase, chatId: string): number => Math.max(
  Date.now(),
  Number((db.prepare("SELECT MAX(created_at) value FROM social_knowledge_events WHERE chat_id=?").get(chatId) as { value: number | null }).value ?? 0) + 1,
);
const parseArray = <T>(value: string): T[] => {
  try { return JSON.parse(value) as T[]; }
  catch { return []; }
};

// Resolve event references before checking atom activity: activity is derived from
// this view, so using the filtered public list here would prevent reactivation.
const currentEventsSql = `FROM social_knowledge_events WHERE chat_id=? AND active=1
  ORDER BY COALESCE(user_edit_ordinal,source_end_ordinal,source_start_ordinal,-1),created_revision,created_at,id`;
function cognitionReferences(row: Pick<EventRow,'cognition_detail_ids_json'|'manual'>, previous: string[] = []): string[] {
  const ids = parseArray<string>(row.cognition_detail_ids_json);
  return ids.length || row.manual ? ids : previous;
}

function socialKnowledgeView(db: RcmDatabase, chatId: string, pair?: readonly [string, string], refs?: readonly string[]): Array<SocialKnowledgeItem & { detailIds: string[] }> {
  const current = new Map<string, Omit<SocialKnowledgeItem,'knownAs'|'addressTerms'|'evidence'> & {
    detailIds: string[]; knownAs: Set<string>; addressTerms: Set<string>; evidence: Map<string,SocialEvidence>;
  }>();
  let selectedIds: string[] | undefined;
  if (refs) {
    if (!refs.length) return [];
    const wanted = new Set(refs.map(normalizeEntityName));
    const names = db.prepare('SELECT id,holder,subject FROM social_knowledge_events WHERE chat_id=? AND active=1').all(chatId) as Array<{id:string;holder:string;subject:string}>;
    selectedIds = names.filter(row => wanted.has(normalizeEntityName(`recognition:${row.holder}:${row.subject}`))
      || wanted.has(normalizeEntityName(`recognition:${row.subject}:${row.holder}`))).map(row => row.id);
    if (!selectedIds.length) return [];
  }
  const rows = selectedIds
    ? db.prepare(`SELECT * FROM (SELECT * ${currentEventsSql}) WHERE id IN (SELECT value FROM json_each(?))`).all(chatId, JSON.stringify(selectedIds)) as EventRow[]
    : db.prepare(`SELECT * ${currentEventsSql}`).all(chatId) as EventRow[];
  for (const row of rows) {
    // A scoped reader must filter exact stored names before the general view merges aliases.
    if (pair && !(row.holder === pair[0] && row.subject === pair[1] || row.holder === pair[1] && row.subject === pair[0])) continue;
    const key = `${normalizeEntityName(row.holder)}\0${normalizeEntityName(row.subject)}`;
    if (row.action === "retract") { current.delete(key); continue; }
    if (!row.level) continue;
    const previous = current.get(key);
    const knownAs = previous?.knownAs ?? new Set<string>();
    const addressTerms = previous?.addressTerms ?? new Set<string>();
    const evidence = previous?.evidence ?? new Map<string,SocialEvidence>();
    for (const value of parseArray<string>(row.known_as_json)) knownAs.add(value);
    // Event order is story/source order, then revision/time. Re-evidence moves
    // a typed term to the end; no meaning or clock is inferred from its prose.
    const userOrdered = row.user_edit_ordinal != null || previous?.userEdited;
    for (const value of parseArray<string>(row.address_terms_json)) {
      if (!userOrdered) addressTerms.delete(value);
      addressTerms.add(value);
    }
    for (const item of parseArray<SocialEvidence>(row.evidence_json)) {
      const identity=JSON.stringify(item);
      if (!evidence.has(identity)) evidence.set(identity,item);
    }
    current.set(key, {
      id: row.id,
      holder: row.holder,
      subject: row.subject,
      level: previous && levelRank(previous.level) > levelRank(row.level) ? previous.level : row.level,
      knownAs,
      addressTerms,
      cognition: [],
      detailIds: cognitionReferences(row,previous?.detailIds),
      evidence,
      manual: Boolean(row.manual || previous?.manual),
      ...(row.user_edit_ordinal != null ? correctionView(row) : {userEdited:previous?.userEdited ?? false,userEditOrdinal:previous?.userEditOrdinal ?? null,locked:previous?.locked ?? false}),
      updatedAt: row.created_at,
    });
  }
  return [...current.values()].map(item=>({...item,knownAs:[...item.knownAs],addressTerms:[...item.addressTerms],evidence:[...item.evidence.values()]}))
    .sort((left, right) => left.holder.localeCompare(right.holder) || left.subject.localeCompare(right.subject));
}

/** Compare typed address terms only; never classify natural-language pet names. */
export function addressTermAliasGuard(db: RcmDatabase, chatId: string, incoming: Array<{ subject: string; addressTerms?: string[]; knownAs?: string[] }> = []): (subject: string, alias: string, displayName?: string) => boolean {
  const resolve = buildEntityIdentityResolver(db, chatId);
  const terms = new Map<string, Set<string>>();
  const names = new Map<string, Set<string>>();
  for (const entity of listEntities(db, chatId)) {
    names.set(normalizeEntityName(entity.name), new Set([entity.name, entity.displayName,
      ...(entity.userManaged ? entity.aliases : [])].map(normalizeEntityName)));
  }
  for (const item of [...socialKnowledgeView(db, chatId), ...incoming]) {
    const subject = normalizeEntityName(resolve(item.subject).canonical);
    const values = terms.get(subject) ?? new Set<string>();
    for (const term of item.addressTerms ?? []) values.add(normalizeEntityName(term));
    terms.set(subject, values);
    const identities = names.get(subject) ?? new Set<string>();
    for (const name of item.knownAs ?? []) identities.add(normalizeEntityName(name));
    names.set(subject, identities);
  }
  return (subject, alias, displayName = subject) => {
    const canonical = normalizeEntityName(resolve(subject).canonical);
    const candidate = normalizeEntityName(alias);
    return candidate !== normalizeEntityName(subject) && candidate !== normalizeEntityName(displayName)
      && !names.get(canonical)?.has(candidate) && (terms.get(canonical)?.has(candidate) ?? false);
  };
}

export function listRecordedSocialKnowledge(db: RcmDatabase, chatId: string, pair?: readonly [string, string], refs?: readonly string[]): SocialKnowledgeItem[] {
  return socialKnowledgeView(db, chatId, pair, refs).map(({detailIds,...item}) => ({...item, cognition: detailIds.flatMap(id => {
    const detail = db.prepare(`SELECT d.id,d.text,d.user_edited FROM visible_memory_details d JOIN memories m ON m.id=d.memory_id
      WHERE d.id=? AND d.chat_id=? AND d.active=1 AND m.active=1 AND EXISTS
      (SELECT 1 FROM item_access a WHERE a.chat_id=d.chat_id AND a.item_kind='detail'
       AND a.item_id=d.id AND a.active=1 AND (a.holder=? COLLATE NOCASE OR a.holder=?))`)
      .get(id, chatId, item.holder, EVERYONE_HOLDER) as { id: string; text: string; user_edited:number } | undefined;
    return detail ? [{id:detail.id,text:detail.text,...(detail.user_edited ? {userEdited:true} : {})}] : [];
  })}));
}

/** Direct interaction is mutual; names, cognition and edit protection remain directional.
 * Derive only from recorded items so a reverse view can never sustain its source. */
export function listSocialKnowledge(db: RcmDatabase, chatId: string, refs?: readonly string[]): SocialKnowledgeItem[] {
  const recorded = listRecordedSocialKnowledge(db, chatId, undefined, refs);
  const key = (holder: string, subject: string) => JSON.stringify([normalizeEntityName(holder), normalizeEntityName(subject)]);
  const effective = new Map(recorded.map(item => [key(item.holder, item.subject), item]));
  for (const source of recorded) {
    if (source.level !== "interacted") continue;
    const reverseKey = key(source.subject, source.holder);
    const reverse = effective.get(reverseKey);
    if (reverse?.level === "interacted") continue;
    effective.set(reverseKey, {
      ...(reverse ?? {
        id: `mutual:${source.id}`, holder: source.subject, subject: source.holder,
        knownAs: [], addressTerms: [], cognition: [], evidence: [],
        manual: false, userEdited: false, userEditOrdinal: null, locked: false, updatedAt: source.updatedAt,
      }),
      level: "interacted", derived: "mutual_interaction", derivedFrom: source.id,
    });
  }
  return [...effective.values()].filter(item => !refs || refs.includes(`recognition:${item.holder}:${item.subject}`));
}

/** User-owned recognition atoms are deliverable only while the current pair
 * view references them. Grants retain their independent permission lifecycle. */
export function syncManualCognition(db: RcmDatabase, chatId: string, invalidatedSupports?: Set<string>): void {
  const supports=invalidatedSupports ?? new Set<string>();
  const memories = db.prepare(`SELECT m.id,m.active FROM memories m WHERE m.chat_id=? AND m.user_managed=1
    AND m.memory_key LIKE 'manual:%' AND EXISTS (SELECT 1 FROM memory_details d
      WHERE d.memory_id=m.id AND (d.detail_key='recognition' OR d.detail_key LIKE 'recognition:%'))`)
    .all(chatId) as Array<{id:string;active:number}>;
  if (!memories.length) return;
  // Activation needs only the final pair references, never merged prose/evidence.
  const current = new Map<string,string[]>();
  const rows=db.prepare(`SELECT holder,subject,action,level,manual,cognition_detail_ids_json ${currentEventsSql}`)
    .all(chatId) as Array<Pick<EventRow,'holder'|'subject'|'action'|'level'|'manual'|'cognition_detail_ids_json'>>;
  for (const row of rows) {
    const key = `${normalizeEntityName(row.holder)}\0${normalizeEntityName(row.subject)}`;
    if (row.action === 'retract') current.delete(key);
    else if (row.level) current.set(key,cognitionReferences(row,current.get(key)));
  }
  const referenced = new Set([...current.values()].flat());
  for (const memory of memories) {
    const details = db.prepare("SELECT id,active FROM memory_details WHERE chat_id=? AND memory_id=?").all(chatId,memory.id) as Array<{id:string;active:number}>;
    const active = Number(details.some(detail => referenced.has(detail.id)));
    for (const detail of details) {
      const detailActive = Number(referenced.has(detail.id));
      if (detail.active && !detailActive) supports.add(`detail:${detail.id}`);
      if (detail.active !== detailActive) db.prepare("UPDATE memory_details SET active=? WHERE id=?").run(detailActive,detail.id);
    }
    if (memory.active && !active) storyMemorySupportIds(db,chatId,[memory.id]).forEach(id=>supports.add(id));
    if (memory.active !== active) db.prepare("UPDATE memories SET active=? WHERE id=?").run(active,memory.id);
  }
  // Source sync and compound mutations collect into their existing set and
  // invalidate once after all changes; direct edits finish at this boundary.
  if (!invalidatedSupports) invalidateStorySupports(db,chatId,supports);
}

export function canAutomaticallyChangeSocialKnowledge(db: RcmDatabase, chatId: string, holder: string, subject: string, evidence: readonly {messageId?: string}[]): boolean {
  const correction = db.prepare(`SELECT * FROM social_knowledge_events WHERE chat_id=? AND holder=? COLLATE NOCASE
    AND subject=? COLLATE NOCASE AND active=1 AND (user_edit_ordinal IS NOT NULL OR auto_locked=1)
    ORDER BY created_at DESC,rowid DESC LIMIT 1`).get(chatId,holder,subject) as EventRow | undefined;
  return !correction || canAutomaticallyChange(db,chatId,correction,evidence);
}

function evidenceOrdinals(db: RcmDatabase, chatId: string, evidence: SocialKnowledge["evidence"]): { start: number | null; end: number | null } {
  if (evidence.length === 0) return { start: null, end: null };
  const ids = [...new Set(evidence.map((item) => item.messageId))];
  const row = db.prepare(`SELECT MIN(ordinal) start,MAX(ordinal) end FROM messages WHERE chat_id=? AND message_id IN (${ids.map(() => "?").join(",")})`)
    .get(chatId, ...ids) as { start: number | null; end: number | null };
  return row ?? { start: null, end: null };
}

function currentPair(db: RcmDatabase, chatId: string, holder: string, subject: string) {
  return socialKnowledgeView(db, chatId).find(row =>
    normalizeEntityName(row.holder) === normalizeEntityName(holder)
    && normalizeEntityName(row.subject) === normalizeEntityName(subject));
}

function nameAdditions(current: Pick<SocialKnowledgeItem, "knownAs" | "addressTerms"> | undefined,
  knownAs: string[], addressTerms: string[] = []) {
  const missing = (values: string[], existing: string[], normalize: (value: string) => string) => {
    const seen = new Set(existing.map(normalize));
    return values.map(value => value.trim()).filter(value => {
      if (!value || seen.has(normalize(value))) return false;
      seen.add(normalize(value));
      return true;
    });
  };
  return { knownAs: missing(knownAs, current?.knownAs ?? [], normalizeEntityName),
    addressTerms: missing(addressTerms, current?.addressTerms ?? [], value => value) };
}

/** Shared by conflict presentation and approval; names and typed terms use the ingest comparison. */
export function protectedRecognitionChanges(incoming: SocialKnowledge, ledger: SocialKnowledgeItem[]) {
  const current = ledger.find(item =>
    normalizeEntityName(item.holder) === normalizeEntityName(incoming.holder)
    && normalizeEntityName(item.subject) === normalizeEntityName(incoming.subject));
  const additions = nameAdditions(current, incoming.knownAs, incoming.addressTerms);
  const higherLevel = current && levelRank(incoming.level) > levelRank(current.level) ? incoming.level : undefined;
  return { current, additions, higherLevel };
}

/** Names can survive withheld cognition, but never identity ambiguity or user protection. */
export function recognitionNameAdditions(db: RcmDatabase, chatId: string,
  recognition: Pick<SocialKnowledge, "holder" | "subject" | "knownAs" | "addressTerms" | "evidence">) {
  const resolveIdentity = buildEntityIdentityResolver(db, chatId);
  const holder = resolveIdentity(recognition.holder);
  if (normalizeEntityName(holder.canonical) === normalizeEntityName(resolveIdentity(recognition.subject).canonical)
    || holder.ambiguous
    || !canAutomaticallyChangeSocialKnowledge(db, chatId, recognition.holder, recognition.subject, recognition.evidence)) return;
  return nameAdditions(currentPair(db, chatId, recognition.holder, recognition.subject), recognition.knownAs, recognition.addressTerms);
}

function recognitionDetailIds(db: RcmDatabase, chatId: string, item: IngestedSocialKnowledge,
  memoryByKey: ReadonlyMap<string,string>, detailByKey: ReadonlyMap<string,string>) {
  return (item.cognitionDetailKeys ?? []).map(key => {
    const memoryId = item.memoryKey && memoryByKey.get(item.memoryKey);
    const detailId = detailByKey.get(JSON.stringify([item.memoryKey,key]));
    const detail = db.prepare(`SELECT d.id FROM memory_details d WHERE d.chat_id=?
      AND (d.id=? OR (? IS NULL AND d.memory_id=? AND d.detail_key=?)) AND d.active=1 AND EXISTS (SELECT 1 FROM item_access a WHERE a.chat_id=d.chat_id
      AND a.item_kind='detail' AND a.item_id=d.id AND a.active=1 AND a.holder=? COLLATE NOCASE)`)
      .get(chatId, detailId ?? null, detailId ?? null, memoryId ?? null, key, item.holder) as { id: string } | undefined;
    return detail?.id;
  });
}

export function ingestSocialKnowledge(
  db: RcmDatabase,
  chatId: string,
  items: IngestedSocialKnowledge[],
  memoryByKey: Map<string, string> = new Map(),
  sourceBatchId?: string,
  additionsOnly = false,
  detailByKey: ReadonlyMap<string,string> = new Map(),
): number {
  const chat = db.prepare("SELECT revision FROM chats WHERE id=?").get(chatId) as { revision: number } | undefined;
  if (!chat) return 0;
  const resolveIdentity=buildEntityIdentityResolver(db,chatId);
  let inserted = 0;
  for (const item of items) {
    if (normalizeEntityName(item.holder) === normalizeEntityName(item.subject)) continue;
    const current = currentPair(db, chatId, item.holder, item.subject);
    const knownAs = [...new Set(item.knownAs.map((value) => value.trim()).filter(Boolean))];
    const addressTerms = [...new Set((item.addressTerms ?? []).map((value) => value.trim()).filter(Boolean))];
    const additions = nameAdditions(current, knownAs, addressTerms);
    const holder = resolveIdentity(item.holder);
    if (current && !holder.ambiguous && !item.cognitionDetailKeys?.length
      && levelRank(current.level) >= levelRank(item.level)
      && !additions.knownAs.length && !additions.addressTerms.length) continue;
    if (!canAutomaticallyChangeSocialKnowledge(db,chatId,item.holder,item.subject,item.evidence)) {
      if (!additions.knownAs.length && !additions.addressTerms.length
        && (!current || levelRank(current.level) >= levelRank(item.level))) continue;
      const sourceMemoryId = item.memoryKey ? memoryByKey.get(item.memoryKey) : undefined;
      const cognitionDetailIds = recognitionDetailIds(db,chatId,item,memoryByKey,detailByKey).filter(id => id !== undefined);
      db.prepare("INSERT INTO conflicts(id,chat_id,kind,existing_json,incoming_json,created_revision,created_at) VALUES(?,?,?,?,?,?,?)")
        .run(randomUUID(),chatId,"recognition_auto_protected",JSON.stringify({point:"recognition_auto_protected",reason:"User-controlled recognition cannot change automatically",current,
          sourceFingerprint:sourceFingerprint(db,chatId,[...new Set(item.evidence.map(e => e.messageId))]),sourceMemoryId,cognitionDetailIds}),JSON.stringify(item),chat.revision,Date.now());
      continue;
    }
    const cognitionIds = recognitionDetailIds(db,chatId,item,memoryByKey,detailByKey);
    if(holder.ambiguous || cognitionIds.some(id=>id===undefined)) {
      db.prepare("INSERT INTO conflicts(id,chat_id,kind,existing_json,incoming_json,created_revision,created_at) VALUES(?,?,?,?,?,?,?)")
        .run(randomUUID(),chatId,"C9:persisted_recognition_access",JSON.stringify({reason:"Cognition detail requires live evidence and access for its holder"}),JSON.stringify(item),chat.revision,Date.now());
      continue;
    }
    const range = evidenceOrdinals(db, chatId, item.evidence);
    db.prepare(`
      INSERT INTO social_knowledge_events(
        id,chat_id,holder,subject,action,level,known_as_json,address_terms_json,evidence_json,source_memory_id,
        source_batch_id,source_start_ordinal,source_end_ordinal,manual,active,created_revision,created_at,cognition_detail_ids_json
      ) VALUES(?,?,?,?,'establish',?,?,?,?,?,?,?,?,0,1,?,?,?)
    `).run(
      randomUUID(), chatId, item.holder, item.subject, item.level, JSON.stringify(knownAs), JSON.stringify(addressTerms), JSON.stringify(item.evidence),
      item.memoryKey ? memoryByKey.get(item.memoryKey) ?? null : null, sourceBatchId ?? null, range.start, range.end, chat.revision, Date.now(), JSON.stringify(cognitionIds),
    );
    inserted += 1;
  }
  if (!additionsOnly) syncManualCognition(db,chatId);
  return inserted;
}

export function setManualSocialKnowledge(
  db: RcmDatabase,
  chatId: string,
  input: { holder: string; subject: string; level: SocialKnowledgeLevel; knownAs: string[]; addressTerms?: string[]; previousHolder?: string; previousSubject?: string; description?: string; locked?: boolean; cognitionDetailIds?: string[] },
): SocialKnowledgeItem[] {
  const chat = db.prepare("SELECT revision FROM chats WHERE id=?").get(chatId) as { revision: number } | undefined;
  if (!chat) throw new Error("Chat not found");
  if (normalizeEntityName(input.holder) === normalizeEntityName(input.subject)) throw new Error("Holder and subject must differ");
  if ((input.description?.length ?? 0) > 20_000) throw new Error("Recognition description is too long");
  const ordinal = committedEditOrdinal(db,chatId);
  const timestamp = nextEventTime(db, chatId);
  const previousHolder = input.previousHolder?.trim() || input.holder.trim();
  const previousSubject = input.previousSubject?.trim() || input.subject.trim();
  const previous = listRecordedSocialKnowledge(db, chatId).find((item) =>
    normalizeEntityName(item.holder) === normalizeEntityName(previousHolder)
    && normalizeEntityName(item.subject) === normalizeEntityName(previousSubject));
  const samePair = normalizeEntityName(input.holder) === normalizeEntityName(previousHolder)
    && normalizeEntityName(input.subject) === normalizeEntityName(previousSubject);
  const addressTerms = input.addressTerms ?? (samePair ? previous?.addressTerms ?? [] : []);
  const evidence = samePair ? previous?.evidence ?? [] : [];
  db.transaction(() => {
    let detailIds: string[] = [];
    const description = input.description?.trim();
    const texts = description ? [description] : input.description === undefined && samePair
      ? previous?.cognition.map(item => item.text) ?? [] : [];
    const previousTexts = previous?.cognition.map(item => item.text) ?? [];
    const unchanged = samePair && new Set(texts).size === new Set(previousTexts).size
      && texts.every(text => previousTexts.includes(text));
    if (texts.length && unchanged && previous!.cognition.every(item => db.prepare(`SELECT 1 FROM memory_details d JOIN memories m ON m.id=d.memory_id
      WHERE d.id=? AND d.chat_id=? AND m.user_managed=1 AND m.memory_key LIKE 'manual:%'`).get(item.id,chatId))) {
      detailIds = previous!.cognition.map(item => item.id);
    } else if (texts.length) {
      const memoryId = randomUUID();
      db.prepare(`INSERT INTO memories(id,chat_id,memory_key,type,title,content,participants_json,known_by_json,retention_class,atom_access_version,user_managed,created_revision,created_at,updated_at)
        VALUES(?,?,?,'belief',?,?,?,?,'durable',1,1,?,?,?)`).run(memoryId, chatId, availableMemoryKey(`manual:${memoryId}`,deletedMemoryKeys(db,chatId)), `${input.holder} → ${input.subject}`, texts.join('\n'),
          JSON.stringify([input.holder,input.subject]), JSON.stringify([input.holder]), chat.revision, timestamp, timestamp);
      for (const [index,text] of texts.entries()) {
        const detailId = randomUUID();
        db.prepare(`INSERT INTO memory_details(id,chat_id,memory_id,detail_key,role,kind,text,known_by_json,epistemic,retention_class,created_revision,created_at,updated_at)
          VALUES(?,?,?,?,'core','character_state',?,?,'stated','durable',?,?,?)`).run(detailId, chatId, memoryId, `recognition:${index}`, text, JSON.stringify([input.holder]), chat.revision, timestamp, timestamp);
        db.prepare(`INSERT INTO item_access(id,chat_id,item_kind,item_id,holder,basis,evidence_json,confidence,active,source_revision,created_at)
          VALUES(?,?,'detail',?,?,'internal','[]',1,1,?,?)`).run(randomUUID(), chatId, detailId, input.holder, chat.revision, timestamp);
        detailIds.push(detailId);
      }
      refreshMemoryFts(db, memoryId);
    }
    detailIds = [...new Set([...detailIds, ...(input.cognitionDetailIds ?? [])])];

    // A moved pair must also retract a pending setup recognition, which is not
    // in the active view yet; confirmation must not resurrect the old pair.
    if (!samePair || socialKnowledgeView(db, chatId).some((item) => normalizeEntityName(item.holder) === normalizeEntityName(previousHolder) && normalizeEntityName(item.subject) === normalizeEntityName(previousSubject))) {
      db.prepare(`INSERT INTO social_knowledge_events(id,chat_id,holder,subject,action,level,known_as_json,evidence_json,source_start_ordinal,source_end_ordinal,manual,active,created_revision,created_at)
        VALUES(?,?,?,?,'retract',NULL,'[]','[]',?,?,1,1,?,?)`)
        .run(randomUUID(), chatId, previousHolder, previousSubject, ordinal, ordinal, chat.revision, timestamp);
    }
    db.prepare(`
      INSERT INTO social_knowledge_events(id,chat_id,holder,subject,action,level,known_as_json,address_terms_json,evidence_json,source_start_ordinal,source_end_ordinal,manual,active,created_revision,created_at,cognition_detail_ids_json)
      VALUES(?,?,?,?,'establish',?,?,?,?,?,?,1,1,?,?,?)
    `).run(randomUUID(), chatId, input.holder.trim(), input.subject.trim(), input.level, JSON.stringify([...new Set(input.knownAs.map((value) => value.trim()).filter(Boolean))]),
      JSON.stringify(addressTerms), JSON.stringify(evidence), ordinal, ordinal, chat.revision, timestamp + 1, JSON.stringify(detailIds));
    db.prepare("UPDATE social_knowledge_events SET user_edit_ordinal=?,auto_locked=? WHERE chat_id=? AND created_at IN (?,?) AND manual=1")
      .run(ordinal,Number(input.locked ?? previous?.locked ?? false),chatId,timestamp,timestamp+1);
    syncManualCognition(db,chatId);
  })();
  return listSocialKnowledge(db, chatId);
}

export function retractSocialKnowledge(db: RcmDatabase, chatId: string, holder: string, subject: string): SocialKnowledgeItem[] {
  const chat = db.prepare("SELECT revision FROM chats WHERE id=?").get(chatId) as { revision: number } | undefined;
  if (!chat) throw new Error("Chat not found");
  const ordinal = committedEditOrdinal(db,chatId);
  const timestamp=nextEventTime(db,chatId);
  db.prepare(`
    INSERT INTO social_knowledge_events(id,chat_id,holder,subject,action,level,known_as_json,evidence_json,source_start_ordinal,source_end_ordinal,manual,active,created_revision,created_at)
    VALUES(?,?,?,?,'retract',NULL,'[]','[]',?,?,1,1,?,?)
  `).run(randomUUID(), chatId, holder, subject, ordinal, ordinal, chat.revision, timestamp);
  db.prepare("UPDATE social_knowledge_events SET user_edit_ordinal=? WHERE chat_id=? AND created_at=? AND manual=1").run(ordinal,chatId,timestamp);
  syncManualCognition(db,chatId);
  return listSocialKnowledge(db, chatId);
}

export function socialOnlyResult(result: ExtractionResult): ExtractionResult {
  return {
    language: result.language,
    entities: result.entities,
    memories: result.memories.filter(memory => result.socialKnowledge?.some(social => social.memoryKey === memory.key)), assertions: [], beliefs: [], relationshipEvents: [], promises: [],
    socialKnowledge: result.socialKnowledge,
  };
}

export function invalidateSocialKnowledgeEvidence(db: RcmDatabase, chatId: string, messageIds: Iterable<string>): number {
  const targets = new Set(messageIds);
  if (targets.size === 0) return 0;
  const rows = db.prepare(`SELECT id,evidence_json FROM social_knowledge_events WHERE chat_id=? AND active=1 AND ${UNCORRECTED_SQL}`).all(chatId) as Array<{ id: string; evidence_json: string }>;
  let changed = 0;
  for (const row of rows) {
    const evidence = parseArray<{ messageId: string }>(row.evidence_json);
    if (!evidence.some((item) => targets.has(item.messageId))) continue;
    changed += db.prepare("UPDATE social_knowledge_events SET active=0 WHERE id=? AND active=1").run(row.id).changes;
  }
  return changed;
}

/** Exact registered identifier lookup, not interpretation of RP prose. */
export function mentionedCharacters(db: RcmDatabase, chatId: string, text: string): string[] {
  const resolve = buildEntityIdentityResolver(db, chatId);
  const normalized = normalizeEntityName(text);
  return modelEntityContext(db, chatId).entities.filter(entity => isPersonEntityType(entity.type)
    && [entity.name, entity.key, ...entity.aliases].some(term => {
      const identity = resolve(term);
      if (identity.ambiguous || normalizeEntityName(identity.canonical) !== normalizeEntityName(entity.name)) return false;
      const name = normalizeEntityName(term);
      if (!name) return false;
      let offset = normalized.indexOf(name);
      while (offset >= 0) {
        const before = Array.from(normalized.slice(0, offset)).at(-1) ?? "";
        const after = Array.from(normalized.slice(offset + name.length))[0] ?? "";
        if (!/[\p{L}\p{N}_]/u.test(before) && !/[\p{L}\p{N}_]/u.test(after)) return true;
        offset = normalized.indexOf(name, offset + 1);
      }
      return false;
    })).map(entity => entity.name);
}

export interface SceneNames {
  text: string; pairCount: number; omittedCount: number; recognitionIds: string[]; atomKeys: string[];
  /** Subject is present or mentioned, before holder access, name availability and output caps. */
  sceneRecognitionIds: string[];
}

/** Canonical identity is visible to the author; this field limits the holder's naming knowledge. */
export function hasRecognitionContent(display: {body?:string;knownAs?:readonly string[];addressTerms?:readonly string[]}): boolean {
  return Boolean(display.body?.trim() || display.knownAs?.length || display.addressTerms?.length);
}

export function recognitionNaming(subject: string, knownAs: readonly string[], omitCanonical = false): string {
  if (!knownAs.length) return "knows no name for them";
  const names = omitCanonical ? knownAs.filter(name=>name!==subject) : knownAs;
  return names.length ? (knownAs.includes(subject) ? "knows as " : "knows only as ")
    + names.map(name => JSON.stringify(name)).join(", ") : "";
}

const sceneNamesHeading = "Names (who knows whom, by what name; terms used so far, new ones may come)";
const sceneNamesText = (lines: string[]): string => lines.length ? sceneNamesHeading + "\n" + lines.join("\n") : "";

/** Model lists use newest stored evidence; manual directional snapshots keep order.
 * There is no per-term timestamp. The event projection supplies last-evidenced
 * order; entries in the same event use their supplied order as the tie-break. */
export function recentAddressTerms(terms: readonly string[], userEdited = false): string[] {
  const unique = [...new Set(terms)];
  // One usable term is more useful than an empty field. The enclosing packet's
  // budget still applies; this exception is only to the per-row 40-token cap.
  if (unique.length === 1) return unique;
  const selected: string[] = [];
  for (const term of userEdited ? unique : unique.reverse()) {
    const candidate = [...selected, term];
    if (estimateTokens(escapeMemoryText(candidate.map(value => JSON.stringify(value)).join(", "))) <= 40) selected.push(term);
  }
  return selected;
}

/** Direction describes whose naming knowledge this is, not who can know the row. */
export function renderSceneNames(db: RcmDatabase, chatId: string, holders: string[], present: string[], mentioned: string[], tokenBudget = 200, pricing: PacketPricing = chatPacketPricing(db, chatId), excludedRecognitionIds: ReadonlySet<string> = new Set(), supplied: ReadonlySet<string> = new Set()): SceneNames {
  const resolve = buildEntityIdentityResolver(db, chatId);
  const characters = new Set(modelEntityContext(db, chatId).entities.filter(entity => isPersonEntityType(entity.type)).map(entity => normalizeEntityName(entity.name)));
  const canonical = (value: string): string => {
    const identity = resolve(value);
    return identity.ambiguous ? "" : normalizeEntityName(identity.canonical);
  };
  const holderSet = new Set(holders.map(canonical).filter(name => characters.has(name)));
  const presentSet = new Set(present.map(canonical));
  const subjectSet = new Set([...present, ...mentioned].map(canonical));
  const visible = new Map(listSocialKnowledge(db, chatId).map(item => [item.id, item]));
  const sceneRecognitions = socialKnowledgeView(db, chatId).filter(item => subjectSet.has(canonical(item.subject))
    && characters.has(canonical(item.subject)));
  const pairs = sceneRecognitions.filter(item => !excludedRecognitionIds.has(`recognition:${item.holder}:${item.subject}`)
    && hasRecognitionContent({...item,body:visible.get(item.id)?.cognition.map(detail=>detail.text).join(" ")} ) && holderSet.has(canonical(item.holder))
    && canonical(item.holder) !== canonical(item.subject)
    // A referenced recognition atom must still be accessible to its holder.
    && (!item.detailIds.length || visible.get(item.id)!.cognition.length > 0))
    .sort((a, b) => Number(presentSet.has(canonical(b.subject))) - Number(presentSet.has(canonical(a.subject)))
      || b.updatedAt - a.updatedAt
      || a.holder.localeCompare(b.holder) || a.subject.localeCompare(b.subject));
  const quote = (value: string) => JSON.stringify(value);
  const lines: string[] = [];
  const recognitionIds: string[] = [];
  const atomKeys: string[] = [];
  const render = () => escapeMemoryText(sceneNamesText(lines));
  for (const item of pairs) {
    if (lines.length >= 8) break;
    // The author sees canonical identity; "knows only as" limits the holder's naming knowledge.
    const label = item.subject;
    const addressTerms = recentAddressTerms(item.addressTerms, item.userEdited);
    const line = () => "- " + item.holder + " → " + label + ": " + [recognitionNaming(item.subject,item.knownAs),
      addressTerms.length ? "has called them " + addressTerms.map(quote).join(", ") : ""].filter(Boolean).join("; ")
      + (item.level === "aware_of" ? ` (${socialKnowledgeLevelLabel[item.level]})` : "");
    const key = () => memoryAtomKey("names", JSON.stringify([canonical(item.holder),canonical(item.subject)]), escapeMemoryText(line()));
    // Skip a delivered full line before it can consume budget or be shortened.
    if(supplied.has(key()))continue;
    lines.push(line());
    // Extra address terms must not evict an otherwise fitting full knownAs row.
    while (addressTerms.length && chargedSectionTokens(render(), pricing) > Math.min(200, tokenBudget)) {
      addressTerms.pop(); lines[lines.length - 1] = line();
    }
    if (chargedSectionTokens(render(), pricing) > Math.min(200, tokenBudget)) { lines.pop(); continue; }
    if(supplied.has(key())){lines.pop();continue;}
    recognitionIds.push(`recognition:${item.holder}:${item.subject}`);
    atomKeys.push(key());
  }
  return { text: render(),
    pairCount: lines.length, omittedCount: pairs.length - lines.length, recognitionIds, atomKeys,
    sceneRecognitionIds: sceneRecognitions.map(item => `recognition:${item.holder}:${item.subject}`) };
}

/** Insert inside the product-owned MCP envelope consumed by all adapters. */
export function appendSceneNames(packet: string, names: SceneNames): string {
  return names.text ? packet.replace("</rp_memory_result>", "\n" + names.text + "\n</rp_memory_result>") : packet;
}
