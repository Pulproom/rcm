import { estimateTokens } from "@rcm/shared";
import Database from "better-sqlite3";
import { statSync } from "node:fs";
import type { RcmDatabase } from "./db.js";
import { collectStateEvidence, stateEvidenceFingerprintMigration, type StateEvidence } from "./state-evidence.js";
import { snapshotBeforeMigration } from "./db-snapshot.js";
import type { StateOutcomeCapture } from "./state-outcomes.js";
import { stateCorpusVersionQuery } from "./state-corpus-revision.js";

const MAX_CACHED_CHATS = 16;
const MAX_CACHED_BYTES = 32 * 1024 * 1024;
const STATE_SEARCH_SCHEMA_VERSION = 2;

interface CachedStateVector {
  id: string;
  fingerprint: string;
  vector: Float32Array;
  norm: number;
}

function vectorNorm(vector: Float32Array | readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < vector.length; i++) sum += vector[i]! * vector[i]!;
  return Math.sqrt(sum);
}

function encodeStateVector(vector: readonly number[]): Buffer {
  const f32 = Float32Array.from(vector);
  return Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength);
}

function decodeStateVector(raw: unknown): Float32Array {
  if (raw instanceof Uint8Array) {
    if (raw.byteLength === 0 || raw.byteLength % 4 !== 0) throw new Error("Invalid binary state vector length");
    const copy = new Uint8Array(raw.byteLength);
    copy.set(raw);
    const f32 = new Float32Array(copy.buffer);
    for (let i = 0; i < f32.length; i++) if (!Number.isFinite(f32[i]!)) throw new Error("Invalid binary state vector value");
    return f32;
  }
  if (typeof raw === "string") {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) throw new Error("Invalid JSON state vector");
    const f32 = new Float32Array(parsed.length);
    for (let i = 0; i < parsed.length; i++) {
      const value = Number(parsed[i]);
      if (!Number.isFinite(value)) throw new Error("Invalid JSON state vector value");
      f32[i] = value;
    }
    return f32;
  }
  throw new Error("Unsupported state vector encoding");
}

/** Request-local collection. Re-read after intervening writes, including writes
 * from another connection; collection itself may backfill legacy access rows.
 * Perspective labels affect diagnostic rejections only, never the corpus.
 */
export function stateEvidenceReader(db: RcmDatabase, chatId: string, trace?: StateOutcomeCapture, perspective = ""): (() => StateEvidence[]) & { collections: number } {
  const revision = stateCorpusVersionQuery(db);
  const version = () => JSON.stringify(revision.get(chatId));
  let collected: StateEvidence[] | undefined, at: string | undefined;
  const read = () => {
    const before = version();
    if (!collected || at !== before) {
      read.collections++;
      collected = collectStateEvidence(db, chatId, trace, perspective);
      const after = version();
      // A relevant write during collection (including its own lazy backfill)
      // makes the snapshot speculative. Never label old rows with a new token.
      at = before === after ? after : undefined;
    }
    return collected;
  };
  read.collections = 0;
  return read;
}

/** Disposable sidecar: it never changes the canonical DB's schema or facts. */
export class StateSearchIndex {
  private path: string;
  private cache = new Map<string, { stamp: string; bytes: number; rows: CachedStateVector[] }>();
  private cachedBytes = 0;
  readonly status = { chatId: "", available: true, canonical: 0, indexed: 0, oversized: 0, lastError: "" };
  constructor(private canonical: RcmDatabase, private model: string) {
    this.path = canonical.name && canonical.name !== ":memory:" ? `${canonical.name}.state-search.db` : ":memory:";
  }
  private sidecarStamp(): string | null {
    if (this.path === ":memory:") return null;
    const fileToken = (filePath: string, required: boolean): string | null => {
      try {
        const st = statSync(filePath);
        return `${st.size}:${st.mtimeMs}:${st.ctimeMs}:${st.ino}`;
      } catch (error) {
        if (!required && (error as NodeJS.ErrnoException)?.code === "ENOENT") return "absent";
        return null;
      }
    };
    const main = fileToken(this.path, true);
    if (!main) return null;
    const wal = fileToken(`${this.path}-wal`, false);
    const shm = fileToken(`${this.path}-shm`, false);
    if (!wal || !shm) return null;
    return `${main}|${wal}|${shm}`;
  }
  private deleteCachedChat(chatId: string): void {
    const prior = this.cache.get(chatId);
    if (!prior) return;
    this.cachedBytes = Math.max(0, this.cachedBytes - prior.bytes);
    this.cache.delete(chatId);
  }
  private setCachedRows(chatId: string, stamp: string | null, rows: CachedStateVector[]): void {
    this.deleteCachedChat(chatId);
    if (!stamp) return;
    const bytes = rows.reduce((sum, row) => sum + row.vector.byteLength, 0);
    if (bytes > MAX_CACHED_BYTES) return;
    this.cache.set(chatId, { stamp, bytes, rows });
    this.cachedBytes += bytes;
    while (this.cache.size > MAX_CACHED_CHATS || this.cachedBytes > MAX_CACHED_BYTES) {
      const oldest = this.cache.keys().next().value;
      if (oldest === undefined) break;
      this.deleteCachedChat(oldest);
    }
  }
  private use<T>(run: (cache: Database.Database) => T): T {
    const cache = new Database(this.path);
    try {
      cache.pragma("journal_mode = WAL");
      const version = Number(cache.pragma("user_version", { simple: true }));
      if (version === 1) {
        // In-place upgrade from v1 JSON text rows to v2 mixed JSON/Float32 BLOB rows.
        // Older servers check `user_version !== 1` and safely rebuild if rolled back.
        cache.pragma(`user_version = ${STATE_SEARCH_SCHEMA_VERSION}`);
      } else if (version !== STATE_SEARCH_SCHEMA_VERSION) {
        if (cache.prepare("SELECT 1 FROM sqlite_master WHERE type='table' LIMIT 1").get()) snapshotBeforeMigration(cache, STATE_SEARCH_SCHEMA_VERSION);
        cache.exec(`DROP TABLE IF EXISTS state_vectors; PRAGMA user_version=${STATE_SEARCH_SCHEMA_VERSION}`);
      }
      cache.exec("CREATE TABLE IF NOT EXISTS state_vectors(chat_id TEXT NOT NULL,id TEXT NOT NULL,fingerprint TEXT NOT NULL,model TEXT NOT NULL,vector TEXT NOT NULL,PRIMARY KEY(chat_id,id))");
      cache.exec("CREATE TABLE IF NOT EXISTS state_fingerprint_versions(chat_id TEXT PRIMARY KEY,version INTEGER NOT NULL)");
      return run(cache);
    } finally { cache.close(); }
  }
  /** Preserve valid vectors across the fingerprint formula change. Failure is
   * disposable-cache work only: unmatched rows follow ordinary reindexing. */
  private migrateFingerprints(cache: Database.Database, chatId: string): boolean {
    if (cache.prepare("SELECT 1 FROM state_fingerprint_versions WHERE chat_id=? AND version=2").get(chatId)) return false;
    const mark = () => cache.prepare("INSERT OR REPLACE INTO state_fingerprint_versions VALUES(?,2)").run(chatId);
    try {
      cache.transaction(() => {
        if (cache.prepare("SELECT 1 FROM state_vectors WHERE chat_id=? LIMIT 1").get(chatId)) {
          const update = cache.prepare("UPDATE state_vectors SET fingerprint=? WHERE chat_id=? AND id=? AND fingerprint=?");
          for (const [id, fingerprints] of stateEvidenceFingerprintMigration(this.canonical, chatId))
            update.run(fingerprints.current, chatId, id, fingerprints.legacy);
        }
        mark();
      })();
      return true;
    } catch {
      // Do not retry the expensive legacy scan on every request after failure.
      // If the sidecar itself cannot be written, its existing error path applies.
      try { mark(); return true; } catch { /* Normal cache reads/reindexing remain available. */ return false; }
    }
  }
  /** Synchronous cache cleanup after a user deletion; never calls a provider. */
  prune(chatId: string): void {
    if (this.path === ":memory:") return;
    this.deleteCachedChat(chatId);
    try {
      const valid = new Map(collectStateEvidence(this.canonical, chatId).map(item => [item.id, item.fingerprint]));
      this.use(cache => {
        this.migrateFingerprints(cache, chatId);
        for (const row of cache.prepare("SELECT id,fingerprint FROM state_vectors WHERE chat_id=?").all(chatId) as Array<{ id: string; fingerprint: string }>) {
          if (valid.get(row.id) !== row.fingerprint) cache.prepare("DELETE FROM state_vectors WHERE chat_id=? AND id=?").run(chatId, row.id);
        }
      });
    } catch (error) {
      this.status.available = false;
      this.status.lastError = error instanceof Error ? error.message : String(error);
    }
  }
  async index(chatId: string, embed: (texts: string[]) => Promise<number[][]>, signal?: AbortSignal): Promise<number> {
    signal?.throwIfAborted();
    // In-memory canonical databases intentionally have no persistent sidecar.
    if (this.path === ":memory:") return 0;
    this.status.chatId = chatId;
    const documents = collectStateEvidence(this.canonical, chatId);
    const pending = this.use(cache => {
      this.migrateFingerprints(cache, chatId);
      const chats = new Set((this.canonical.prepare("SELECT id FROM chats").all() as {id:string}[]).map(row => row.id));
      for (const row of cache.prepare("SELECT DISTINCT chat_id FROM state_vectors").all() as {chat_id:string}[]) {
        if (!chats.has(row.chat_id)) {
          cache.prepare("DELETE FROM state_vectors WHERE chat_id=?").run(row.chat_id);
          this.deleteCachedChat(row.chat_id);
        }
      }
      const stored = new Map((cache.prepare("SELECT id,fingerprint,model FROM state_vectors WHERE chat_id=?").all(chatId) as { id: string; fingerprint: string; model: string }[]).map(row => [row.id, row]));
      const valid = new Set(documents.map(item => item.id));
      let pruned = false;
      for (const id of stored.keys()) {
        if (!valid.has(id)) {
          cache.prepare("DELETE FROM state_vectors WHERE chat_id=? AND id=?").run(chatId, id);
          pruned = true;
        }
      }
      if (pruned) this.deleteCachedChat(chatId);
      this.status.canonical = documents.length;
      this.status.indexed = documents.filter(item => stored.get(item.id)?.fingerprint === item.fingerprint && stored.get(item.id)?.model === this.model).length;
      this.status.oversized = documents.filter(item => estimateTokens(item.text) > 4096).length;
      return documents.filter(item => estimateTokens(item.text) <= 4096).filter(item => stored.get(item.id)?.fingerprint !== item.fingerprint || stored.get(item.id)?.model !== this.model);
    });
    let indexed = 0;
    for (let offset = 0; offset < pending.length; offset += 16) {
      const batch = pending.slice(offset, offset + 16);
      const vectors = await embed(batch.map(item => `${item.kind}; ${item.current ? "current" : "historical"}; ${item.text}`));
      signal?.throwIfAborted();
      const current = new Map(collectStateEvidence(this.canonical, chatId).map(item => [item.id, item.fingerprint]));
      this.use(cache => cache.transaction(() => {
        batch.forEach((item, index) => {
          const vector = vectors[index];
          if (current.get(item.id) !== item.fingerprint || !vector?.length || vector.some(value => !Number.isFinite(value))) return;
          cache.prepare("INSERT INTO state_vectors VALUES(?,?,?,?,?) ON CONFLICT(chat_id,id) DO UPDATE SET fingerprint=excluded.fingerprint,model=excluded.model,vector=excluded.vector")
            .run(chatId, item.id, item.fingerprint, this.model, encodeStateVector(vector));
          indexed++;
        });
      })());
      this.deleteCachedChat(chatId);
    }
    this.status.indexed += indexed;
    return indexed;
  }
  /** Completion proof for the existing eligible-document queue. Oversized states
   * retain the index's existing FTS-only policy; invalid/missing vectors do not
   * count as a completed eligible document. Never inspect or clear other chats.
   */
  assertComplete(chatId:string): void {
    if (this.path === ':memory:') return;
    const documents = collectStateEvidence(this.canonical,chatId).filter(item=>estimateTokens(item.text)<=4096);
    this.use(cache=>{
      this.migrateFingerprints(cache, chatId);
      const stored = new Map((cache.prepare('SELECT id,fingerprint,model FROM state_vectors WHERE chat_id=?').all(chatId) as
        {id:string;fingerprint:string;model:string}[]).map(row=>[row.id,row]));
      if (documents.some(item=>stored.get(item.id)?.fingerprint!==item.fingerprint || stored.get(item.id)?.model!==this.model)) throw new Error('STATE_EMBEDDINGS_INCOMPLETE');
    });
  }
  search(chatId: string, query: number[]): Map<string, number> {
    return this.searchMany(chatId, [query])[0]!;
  }
  /** One canonical snapshot and one parsed cache scan for all query views. */
  searchMany(chatId: string, queries: number[][], evidence?: StateEvidence[] | (() => StateEvidence[])): Map<string, number>[] {
    const scores = queries.map(() => new Map<string, number>());
    if (this.path === ":memory:" || queries.length === 0) return scores;
    this.status.chatId = chatId;
    let documents: Map<string, string> | undefined;
    const stored: CachedStateVector[] = [];
    try {
      const corpus = typeof evidence === "function" ? evidence() : evidence ?? collectStateEvidence(this.canonical, chatId);
      documents = new Map(corpus.map(item => [item.id, item.fingerprint]));
      const fingerprints = documents;
      const beforeStamp = this.sidecarStamp();
      const cached = beforeStamp ? this.cache.get(chatId) : undefined;
      let rows: CachedStateVector[];
      if (cached && cached.stamp === beforeStamp) {
        // Refresh LRU position on hit.
        this.cache.delete(chatId);
        this.cache.set(chatId, cached);
        rows = cached.rows;
      } else {
        rows = [];
        let malformedError: unknown;
        let wroteDuringLoad = false;
        this.use(cache => {
          wroteDuringLoad = this.migrateFingerprints(cache, chatId);
          for (const row of cache.prepare("SELECT id,fingerprint,vector FROM state_vectors WHERE chat_id=? AND model=?").iterate(chatId, this.model) as Iterable<{ id: string; fingerprint: string; vector: unknown }>) {
            let vector: Float32Array;
            try { vector = decodeStateVector(row.vector); }
            catch (error) {
              if (fingerprints.get(row.id) === row.fingerprint) { malformedError = error; break; }
              continue;
            }
            rows.push({ id: row.id, fingerprint: row.fingerprint, vector, norm: vectorNorm(vector) });
          }
        });
        if (malformedError) {
          this.deleteCachedChat(chatId);
          for (const row of rows) if (fingerprints.get(row.id) === row.fingerprint) stored.push(row);
          throw malformedError;
        }
        const afterStamp = this.sidecarStamp();
        // Only cache when the sidecar did not change under an unrelated concurrent writer during load.
        if (afterStamp && (beforeStamp === afterStamp || beforeStamp === null || wroteDuringLoad)) {
          this.setCachedRows(chatId, afterStamp, rows);
        } else {
          this.deleteCachedChat(chatId);
        }
      }
      for (const row of rows) {
        if (fingerprints.get(row.id) === row.fingerprint) stored.push(row);
      }
      this.status.available = true; this.status.lastError = "";
    } catch (error) {
      // State collection/cache failures leave primary vector retrieval usable.
      // Keep the valid prefix on a corrupt disposable cache, as single search did.
      this.deleteCachedChat(chatId);
      this.status.available = false;
      this.status.lastError = error instanceof Error ? error.message : String(error);
    }
    queries.forEach((query, index) => {
      try {
        const queryNorm = vectorNorm(query);
        if (!queryNorm) return;
        for (const { id, vector, norm } of stored) {
          if (vector.length !== query.length || !norm) continue;
          let dot = 0;
          for (let i = 0; i < vector.length; i++) dot += vector[i]! * query[i]!;
          scores[index]!.set(id, dot / (norm * queryNorm));
        }
      } catch (error) {
        this.status.available = false;
        this.status.lastError = error instanceof Error ? error.message : String(error);
      }
    });
    this.status.canonical = documents?.size ?? this.status.canonical; this.status.indexed = scores.at(-1)!.size;
    return scores;
  }
}
