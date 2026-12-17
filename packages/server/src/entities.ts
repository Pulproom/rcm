import { createEntityIdentityResolver, effectiveEntityType, modelEntityIdentityContext, normalizeEntityName, type EntityBirthday, type ResolvedEntityIdentity } from "@rcm/shared";
export { normalizeEntityName, type ResolvedEntityIdentity } from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { structuredEntityPersonReferences, isSupportedEntityType } from "./entity-cleanup.js";

export function parseEntityJson<T>(value: string, fallback: T): T {
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

export interface EntityItem {
  birthday?: EntityBirthday;
  color: string | null;
  id: string;
  key: string;
  name: string;
  displayName: string;
  type: string;
  aliases: string[];
  origin: string;
  setupProminence: string;
  source: Array<{ sourceIndex: number; quote: string }>;
  userManaged: boolean;
}

export const removedAliasesKey = (chatId: string): string => `removed_aliases:${chatId}`;
export type RemovedAliases = Record<string, string[]>;

export function readRemovedAliases(db: RcmDatabase, chatId: string): RemovedAliases {
  const row = db.prepare("SELECT value FROM server_meta WHERE key=?").get(removedAliasesKey(chatId)) as { value: string } | undefined;
  return row ? JSON.parse(row.value) as RemovedAliases : {};
}

function writeRemovedAliases(db: RcmDatabase, chatId: string, entries: RemovedAliases): void {
  for (const id of Object.keys(entries)) if (!entries[id]?.length) delete entries[id];
  if (!Object.keys(entries).length) db.prepare("DELETE FROM server_meta WHERE key=?").run(removedAliasesKey(chatId));
  else db.prepare("INSERT INTO server_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
    .run(removedAliasesKey(chatId), JSON.stringify(entries));
}

/** Explicit aliases and the user's current display name lift alias removals. */
export function rememberAliasReplacement(db: RcmDatabase, chatId: string, entityId: string, aliases: string[]): void {
  const entries = readRemovedAliases(db, chatId);
  const next = new Set(aliases.map(normalizeEntityName));
  const entity = db.prepare("SELECT display_name,name FROM entities WHERE id=? AND chat_id=?").get(entityId, chatId) as { display_name: string; name: string };
  next.add(normalizeEntityName(entity.display_name || entity.name));
  const previous = (db.prepare("SELECT alias FROM aliases WHERE entity_id=?").all(entityId) as Array<{ alias: string }>).map(row => normalizeEntityName(row.alias));
  entries[entityId] = [...new Set([...(entries[entityId] ?? []), ...previous])].filter(alias => !next.has(alias));
  writeRemovedAliases(db, chatId, entries);
}

export function aliasRemovalGuard(db: RcmDatabase, chatId: string): (entityId: string, alias: string) => boolean {
  const removed = new Map(Object.entries(readRemovedAliases(db, chatId)).map(([id, terms]) => [id, new Set(terms)]));
  return (id, alias) => removed.get(id)?.has(normalizeEntityName(alias)) ?? false;
}

/** A user identity merge transfers removals; it is not an explicit alias re-add. */
export function mergeAliasRemovals(db: RcmDatabase, chatId: string, sourceId: string, targetId: string): void {
  const entries = readRemovedAliases(db, chatId);
  entries[targetId] = [...new Set([...(entries[targetId] ?? []), ...(entries[sourceId] ?? [])])];
  delete entries[sourceId];
  writeRemovedAliases(db, chatId, entries);
}

/** Alias removals never suppress an entity's primary identifiers. */
export function entityIdentityTerms(entity: EntityItem, removed: (entityId: string, alias: string) => boolean): string[] {
  return [...new Set([entity.id, entity.key, entity.name, entity.displayName, ...entity.aliases.filter(alias => !removed(entity.id, alias))])];
}

function storedEntities(db: RcmDatabase, chatId: string): EntityItem[] {
  const rows = db.prepare(`SELECT id,entity_key AS key,name,CASE WHEN display_name='' THEN name ELSE display_name END AS displayName,
    type,color,birthday_json AS birthday,origin,setup_prominence AS setupProminence,source_json AS source,user_managed AS userManaged
    FROM entities WHERE chat_id=? ORDER BY displayName COLLATE NOCASE`).all(chatId) as Array<Omit<EntityItem, "aliases" | "source" | "userManaged" | "birthday"> & { source: string; userManaged: number; birthday: string | null }>;
  const aliases = db.prepare("SELECT alias FROM aliases WHERE entity_id=? ORDER BY alias COLLATE NOCASE");
  return rows.map((row) => ({ ...row, birthday: row.birthday ? parseEntityJson<EntityBirthday | undefined>(row.birthday, undefined) : undefined, source: parseEntityJson(row.source, []), userManaged: row.userManaged === 1,
    aliases: (aliases.all(row.id) as Array<{ alias: string }>).map((item) => item.alias) }));
}

/** Models and the dashboard share the same effective identity classification.
 * Unknown names and aliases shared with a legitimate being/group stay usable. */
export function modelEntityContext(db: RcmDatabase, chatId: string) {
  const removed = aliasRemovalGuard(db, chatId);
  const stored = listEntities(db, chatId).map(entity => ({
    ...entity, aliases: entity.aliases.filter(alias => !removed(entity.id, alias)),
  }));
  const identityEntities = stored.map(({ id, key, name, displayName, type, aliases }) => ({ id, key, name, displayName, type, aliases: [...aliases] }));
  return { ...modelEntityIdentityContext(stored), identityEntities };
}

/** Lookup metadata only. Text, evidence and the stored snapshot are preserved. */
export function modelMemoryLookups(memories: readonly unknown[], allowsName:(name:string)=>boolean): unknown[] {
  return memories.map(value=>{
    if(!value || typeof value!=='object' || Array.isArray(value))return value;
    const row={...value} as Record<string,any>;
    for(const field of ['participants','knownBy'])if(Array.isArray(row[field]))row[field]=row[field].filter((name:unknown)=>typeof name!=='string'||allowsName(name));
    if(typeof row.perspective==='string'&&!allowsName(row.perspective))delete row.perspective;
    if(Array.isArray(row.keyDialogues))row.keyDialogues=row.keyDialogues.map((dialogue:Record<string,unknown>)=>{
      if(typeof dialogue?.speaker!=='string'||allowsName(dialogue.speaker))return dialogue;
      const {speaker:_,...rest}=dialogue;return rest;
    });
    return row;
  });
}

export function listEntities(db: RcmDatabase, chatId: string): EntityItem[] {
  const items = storedEntities(db, chatId);
  const references = items.some(item => !isSupportedEntityType(effectiveEntityType(item))) ? structuredEntityPersonReferences(db, chatId) : undefined;
  // Pending/opaque work only postpones cleanup. Canonical person slots and
  // explicit setup/manual/user authority establish effective personhood.
  return items.map(item=>({...item,type:effectiveEntityType(item,[item.id,item.key,item.name,item.displayName,...item.aliases]
    .some(name=>references?.has(normalizeEntityName(name))))}));
}

export function entityDisplayName(db: RcmDatabase, chatId: string, value: string): string {
  const normalized = normalizeEntityName(value);
  const removed = aliasRemovalGuard(db, chatId);
  const entity = listEntities(db, chatId).find((item) => entityIdentityTerms(item, removed).some((candidate) => normalizeEntityName(candidate) === normalized));
  return entity?.displayName ?? value;
}

export function entityIdentities(entities: EntityItem[], removed: ReturnType<typeof aliasRemovalGuard>) {
  return entities.map(entity => ({ entity, id: entity.id, name: entity.name, terms: entityIdentityTerms(entity, removed) }));
}

/** Resolve identity-bearing ledger fields without guessing ambiguous aliases. */
export function buildEntityIdentityResolver(db: RcmDatabase, chatId: string): (value: string) => ResolvedEntityIdentity {
  return createEntityIdentityResolver(entityIdentities(listEntities(db, chatId), aliasRemovalGuard(db, chatId)));
}
