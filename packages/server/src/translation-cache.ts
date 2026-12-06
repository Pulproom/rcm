import type { RcmDatabase } from "./db.js";

export const TRANSLATION_CACHE_MAX_ITEMS = 50_000;
export const TRANSLATION_CACHE_MAX_BYTES = 128 * 1024 * 1024;

export interface TranslationCacheRecord {
  key: string;
  serverInstanceId: string;
  chatId: string;
  kind: string;
  itemId: string;
  sourceHash: string;
  provider: string;
  model?: string;
  sourceLanguage: string;
  targetLanguage: string;
  translated: string;
}

/** Reader keys embed stored memory/detail IDs, location/landmark indexes or story groups. */
export function remapReaderTranslationId(kind: string, itemId: string, ids: Map<string,string>, stories: Map<string,string>): string | undefined {
  if (kind === "memory-location") {
    const match = /^(.+):location:(\d+)$/.exec(itemId);
    if (!match) return undefined;
    const detail = /^(.+):detail:(.+)$/.exec(match[1]!);
    const memory = ids.get(detail ? detail[1]! : match[1]!);
    const detailId = detail && ids.get(detail[2]!);
    return memory && (!detail || detailId) ? `${memory}${detail ? `:detail:${detailId}` : ""}:location:${match[2]}` : undefined;
  }
  if (kind === "landmark-label") {
    const match = /^landmark:(.+)#(\d+):label$/.exec(itemId);
    const id = match && ids.get(match[1]!);
    if (id) return `landmark:${id}#${match![2]}:label`;
  }
  if (kind.startsWith("story-")) {
    const match = /^story:(.+):(title|summary|(?:beat|transition):\d+)$/.exec(itemId);
    const group = match && stories.get(match[1]!);
    if (group) return `story:${group}:${match![2]}`;
  }
  return undefined;
}

export { translationCacheKey } from "@rcm/shared";
import { translationCacheKey } from "@rcm/shared";

export function translationCacheStats(db: RcmDatabase): { items: number; bytes: number; maxItems: number; maxBytes: number } {
  const row = db.prepare("SELECT COUNT(*) AS items,COALESCE(SUM(length(CAST(translated AS BLOB))),0) AS bytes FROM translation_cache").get() as { items: number; bytes: number };
  return { items: row.items, bytes: row.bytes, maxItems: TRANSLATION_CACHE_MAX_ITEMS, maxBytes: TRANSLATION_CACHE_MAX_BYTES };
}

export function pruneTranslationCache(db: RcmDatabase): void {
  const stats = translationCacheStats(db);
  if (stats.items <= TRANSLATION_CACHE_MAX_ITEMS && stats.bytes <= TRANSLATION_CACHE_MAX_BYTES) return;
  const rows = db.prepare("SELECT cache_key,length(CAST(translated AS BLOB)) AS bytes FROM translation_cache ORDER BY used_at ASC,created_at ASC").all() as Array<{ cache_key: string; bytes: number }>;
  let items = stats.items;
  let bytes = stats.bytes;
  const remove = db.prepare("DELETE FROM translation_cache WHERE cache_key=?");
  for (const row of rows) {
    if (items <= TRANSLATION_CACHE_MAX_ITEMS && bytes <= TRANSLATION_CACHE_MAX_BYTES) break;
    remove.run(row.cache_key);
    items -= 1;
    bytes -= row.bytes;
  }
}

export function migrateTranslationKeys(db: RcmDatabase): void {
  const rows = db.prepare("SELECT * FROM translation_cache ORDER BY used_at ASC,created_at ASC").all() as any[];
  db.transaction(() => { for (const row of rows) {
    const key = translationCacheKey({ serverInstanceId: row.server_instance_id, chatId: row.chat_id, kind: row.item_kind, itemId: row.item_id, sourceHash: row.source_hash, provider: row.provider, sourceLanguage: row.source_language, targetLanguage: row.target_language });
    if (key === row.cache_key || row.cache_key.split("\u001f").length !== 8) continue;
    db.prepare("UPDATE OR REPLACE translation_cache SET cache_key=? WHERE cache_key=?").run(key, row.cache_key);
  } })();
}

export function lookupTranslations(db: RcmDatabase, keys: string[], touch = true): Array<{ key: string; translated: string; provider: string; model: string }> {
  const unique = [...new Set(keys)];
  const rows: Array<{ key: string; translated: string; provider: string; model: string }> = [];
  const at = Date.now();
  for (let offset = 0; offset < unique.length; offset += 500) {
    const batch = unique.slice(offset, offset + 500);
    const placeholders = batch.map(() => "?").join(",");
    const found = db.prepare(`SELECT cache_key AS key,translated,provider,model,
      server_instance_id AS serverInstanceId,chat_id AS chatId,item_kind AS kind,item_id AS itemId,
      source_hash AS sourceHash,source_language AS sourceLanguage,target_language AS targetLanguage
      FROM translation_cache WHERE cache_key IN (${placeholders})`).all(...batch) as Array<TranslationCacheRecord & {model:string}>;
    const hits = found.filter(row => touch || translationCacheKey(row) === row.key)
      .map(({key, translated, provider, model}) => ({key, translated, provider, model}));
    if (touch && hits.length) {
      const hitKeys = hits.map((row) => row.key);
      db.prepare(`UPDATE translation_cache SET used_at=? WHERE cache_key IN (${hitKeys.map(() => "?").join(",")})`).run(at, ...hitKeys);
    }
    rows.push(...hits);
  }
  return rows;
}

export function upsertTranslations(db: RcmDatabase, records: TranslationCacheRecord[]): void {
  const insert = db.prepare(`INSERT INTO translation_cache(cache_key,server_instance_id,chat_id,item_kind,item_id,source_hash,provider,source_language,target_language,translated,used_at,created_at,model)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(cache_key) DO UPDATE SET translated=excluded.translated,used_at=excluded.used_at,provider=excluded.provider,model=excluded.model`);
  const at = Date.now();
  db.transaction(() => {
    for (const record of records.slice(0, 500)) insert.run(record.key, record.serverInstanceId, record.chatId, record.kind, record.itemId, record.sourceHash,
      record.provider, record.sourceLanguage, record.targetLanguage, record.translated, at, at, record.model ?? "");
    pruneTranslationCache(db);
  })();
}

export function invalidateTranslations(db: RcmDatabase, match: { serverInstanceId?: string; chatId?: string; kind?: string; itemId?: string; itemIdPrefix?: string }): number {
  const clauses: string[] = [];
  const values: string[] = [];
  for (const [field, column] of [["serverInstanceId", "server_instance_id"], ["chatId", "chat_id"], ["kind", "item_kind"], ["itemId", "item_id"]] as const) {
    const value = match[field];
    if (value !== undefined) { clauses.push(`${column}=?`); values.push(value); }
  }
  if (match.itemIdPrefix !== undefined) { clauses.push("item_id LIKE ? ESCAPE '\\'"); values.push(`${match.itemIdPrefix.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_")}%`); }
  if (!clauses.length) return 0;
  return db.prepare(`DELETE FROM translation_cache WHERE ${clauses.join(" AND ")}`).run(...values).changes;
}
