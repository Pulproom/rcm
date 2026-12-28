import type { Hono } from "hono";
import { z } from "zod";
import { createEntityIdentityResolver, estimateTokens, isInitialCalibrationMemory, isMainCharacterEntity, isPersonEntityType, normalizeEntityName,
  LETTER_OCCASIONS, POLARITY_LABELS, type ChristmasLetter, type LetterContext } from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { aliasRemovalGuard, entityIdentities, listEntities } from "./entities.js";
import { EVERYONE_HOLDER, linkedDetailKnowledge, loadItemAccessScopes, loadPlotKnowers, storedItemAccessScope, visibleTo } from "./item-access.js";
import { listRelationshipProjections } from "./relationship-projections.js";

const label = z.string().trim().min(1).max(2048);
const letter = z.object({ id: z.string().uuid(), bot: label, chat: label, sender: label, recipient: label,
  occasion: z.enum(LETTER_OCCASIONS).default("christmas"),
  body: z.string().trim().min(1).max(500_000) });
const prefix = "christmas_letter:";
const detailLabels: Record<string,string> = {stated:"진술", inferred:"추정", unresolved:"미확정"};

// Independent of chat lifetime. Global metadata travels with full backups only.
export function registerChristmasMail(app: Hono, db: RcmDatabase): void {
  app.get("/v1/christmas-mail", c => {
    const rows = db.prepare("SELECT json_remove(value,'$.body') header FROM server_meta WHERE key GLOB 'christmas_letter:*'").all() as {header:string}[];
    return c.json(rows.map(row => JSON.parse(row.header) as ChristmasLetter).sort((a,b) => b.createdAt - a.createdAt));
  });
  app.get("/v1/christmas-mail/:id", c => {
    const row = db.prepare("SELECT value FROM server_meta WHERE key=?").get(prefix + c.req.param("id")) as {value:string} | undefined;
    return row ? c.json(JSON.parse(row.value)) : c.json({ error: "Letter not found" }, 404);
  });
  app.post("/v1/christmas-mail", async c => {
    const input = letter.parse(await c.req.json());
    const key = prefix + input.id;
    const saved = { ...input, createdAt: Date.now() };
    if (!db.prepare("INSERT OR IGNORE INTO server_meta(key,value) VALUES(?,?)").run(key, JSON.stringify(saved)).changes) {
      const row = db.prepare("SELECT value FROM server_meta WHERE key=?").get(key) as {value:string};
      const existing = JSON.parse(row.value) as ChristmasLetter;
      if (JSON.stringify(letter.parse(existing)) !== JSON.stringify(input)) return c.json({ error: "Letter ID conflict" }, 409);
      return c.json(existing);
    }
    return c.json(saved);
  });
  app.delete("/v1/christmas-mail/:id", c => {
    db.prepare("DELETE FROM server_meta WHERE key=?").run(prefix + c.req.param("id"));
    return c.json({ ok: true });
  });
  app.get("/v1/chats/:id/christmas-letter", c => {
    const query = z.object({ sender: label, recipient: label }).parse(c.req.query());
    return c.json(letterContext(db, c.req.param("id"), query.sender, query.recipient));
  });
}

export function letterContext(db: RcmDatabase, chatId: string, sender: string, recipient: string): LetterContext {
  const entities = listEntities(db, chatId);
  const resolve = createEntityIdentityResolver(entityIdentities(entities, aliasRemovalGuard(db, chatId)));
  const author = resolve(sender);
  const same = (name: string, target = author) => {
    const identity = resolve(name);
    return !identity.ambiguous && !target.ambiguous && normalizeEntityName(identity.canonical) === normalizeEntityName(target.canonical);
  };
  const to = resolve(recipient);
  const people = entities.filter(e => isMainCharacterEntity(e) && !same(e.name, to))
    .map(({name, displayName}) => ({name, displayName}));
  const senderName = entities.find(e => isPersonEntityType(e.type) && same(e.name) && !same(e.name, to))?.displayName ?? sender;
  const relationships = listRelationshipProjections(db, chatId)
    .filter(r => same(r.from) && !r.stale && r.summaryReady)
    .sort((a,b) => Number(same(b.to,to)) - Number(same(a.to,to)))
    .flatMap(r => {
      const lines = [r.to + " — " + r.summary];
      if (!same(r.to,to)) return lines;
      // Keep the current voice first. Don't turn every relationship event into another timeline.
      for (const tension of r.activeTensions) lines.push(`${r.to} · 아직 마음에 걸리는 점 — ${tension}`);
      const baseline = db.prepare(`SELECT initial_summary FROM relationship_baselines
        WHERE chat_id=? AND from_entity=? AND to_entity=? AND active=1 AND source='setup'`)
        .get(chatId,r.from,r.to) as {initial_summary:string|null} | undefined;
      const initial = baseline?.initial_summary?.trim();
      if (initial && initial !== r.summary.trim()) lines.push(`${r.to} · 처음의 마음 — ${initial}`);
      return lines;
    });

  const facts = db.prepare(`SELECT id,subject,predicate,value FROM assertions WHERE chat_id=? AND valid_to_revision IS NULL
    ORDER BY valid_from_revision DESC`).all(chatId) as {id:string; subject:string; predicate:string; value:string}[];
  const promises = db.prepare("SELECT id,promisor,promisee,content FROM promises WHERE chat_id=? AND status='open' ORDER BY updated_revision DESC")
    .all(chatId) as {id:string; promisor:string; promisee:string; content:string}[];
  const beliefs = (db.prepare(`SELECT id,holder,subject,predicate,value,polarity,
      CASE WHEN user_edit_ordinal IS NULL THEN linked_detail_ids_json END AS links
    FROM beliefs WHERE chat_id=? AND active=1 AND status='active' ORDER BY always_inject DESC,created_revision DESC`)
    .all(chatId) as {id:string;holder:string;subject:string;predicate:string;value:string;polarity:string;links:string|null}[])
    .filter(b => same(b.holder));
  const access = loadItemAccessScopes(db, chatId, [...facts.map(f => ({kind:"assertion" as const,id:f.id})),
    ...beliefs.map(b => ({kind:"belief" as const,id:b.id})),
    ...promises.map(f => ({kind:"promise" as const,id:f.id}))]);
  const canRead = (kind: "assertion" | "promise" | "detail" | "dialogue", id: string, scopes = access) =>
    !author.ambiguous && author.variants.some(name => visibleTo(storedItemAccessScope(scopes,kind,id),name));
  const current = [
    ...promises.filter(p => canRead("promise",p.id) && (same(p.promisor) || same(p.promisee)))
      .map(p => `약속 · ${p.promisor} → ${p.promisee} · ${p.content}`),
    ...beliefs.filter(b => {
      const scope = storedItemAccessScope(access,"belief",b.id,[b.holder]);
      if (!author.variants.some(name => visibleTo(scope,name))) return false;
      return b.links === null || linkedDetailKnowledge(db,chatId,JSON.parse(b.links))
        ?.some(name => name === EVERYONE_HOLDER || same(name));
    }).map(b => [`내 생각(${POLARITY_LABELS[b.polarity] ?? b.polarity})`,b.subject,b.predicate,b.value].join(" · ")),
    ...facts.filter(f => canRead("assertion",f.id) && (same(f.subject) || same(f.subject,to)))
      .map(f => [f.subject,f.predicate,f.value].join(" · ")),
  ];

  // A backfill can write many scenes at one revision. Use the timeline's source order.
  const rows = db.prepare(`SELECT id,memory_key,card_shape,known_by_json,participants_json,content,story_time,pinned,landmark,salience,
    (SELECT MIN(msg.ordinal) FROM evidence_spans e JOIN messages msg ON msg.chat_id=e.chat_id AND msg.message_id=e.message_id
      WHERE e.memory_id=m.id) AS source_ordinal
    FROM memories m WHERE chat_id=? AND active=1 AND capsule_parent_id IS NULL
    ORDER BY source_ordinal IS NULL DESC,source_ordinal DESC,created_revision DESC,created_at DESC,id DESC`)
    .all(chatId) as {id:string;memory_key:string;card_shape:0|1;known_by_json:string;participants_json:string;content:string;
      story_time:string|null;pinned:number;landmark:number;salience:number}[];
  const plots = loadPlotKnowers(db, chatId, rows);
  // A mixed-access or edited scene may still contain individual lines the writer knows.
  const details = db.prepare(`SELECT 'detail' kind,id,memory_id,text,epistemic,user_hidden,user_edited FROM memory_details
    WHERE chat_id=? AND active=1 ORDER BY source_start_ordinal`).all(chatId) as
    {kind:"detail";id:string;memory_id:string;text:string;epistemic:string;user_hidden:number;user_edited:number}[];
  const dialogue = db.prepare(`SELECT 'dialogue' kind,id,memory_id,speaker,text FROM memory_dialogues
    WHERE chat_id=? AND user_hidden=0 ORDER BY ordinal`).all(chatId) as
    {kind:"dialogue";id:string;memory_id:string;speaker:string;text:string}[];
  const edited = new Set(details.filter(d => d.user_hidden || d.user_edited).map(d => d.memory_id));
  const whole = new Set(rows.filter(r => !edited.has(r.id) && r.content.trim() &&
    (plots.get(r.id) ?? JSON.parse(r.known_by_json) as string[]).some(name => name === EVERYONE_HOLDER || same(name))).map(r => r.id));
  const atoms = [...dialogue, ...details.filter(d => !d.user_hidden)];
  const grants = loadItemAccessScopes(db,chatId,atoms);
  const readable = new Set<string>();
  const fragments = new Map<string,Set<string>>();
  for (const d of atoms) {
    if (!canRead(d.kind,d.id,grants)) continue;
    readable.add(d.kind + ":" + d.id);
    const lines = fragments.get(d.memory_id) ?? new Set<string>();
    if (d.kind === "dialogue") lines.add(`${d.speaker} — “${d.text}”`);
    else {
      const label = detailLabels[d.epistemic];
      lines.add(label ? label + " · " + d.text : d.text);
    }
    fragments.set(d.memory_id,lines);
  }
  const story = letterStory(db,chatId,name => same(name),readable);
  const score = (r: typeof rows[number]) => r.pinned * 4 + r.landmark * 2 + r.salience +
    Number((JSON.parse(r.participants_json) as string[]).some(name => same(name,to)));
  const selected = new Map<string,LetterContext["memories"][number]>();
  // Keep the newest few, then rank across the full history. Bound the bridge payload independently of chat length.
  let remaining = 50_000;
  const candidates = rows.filter(r => !isInitialCalibrationMemory(r) && (whole.has(r.id) || fragments.has(r.id)))
    .map((row,i) => ({row,order:rows.length-i,score:score(row)}));
  const ranked = candidates.slice(5).sort((a,b) => b.score - a.score);
  for (const {row,order} of [...candidates.slice(0,5), ...ranked]) {
    const text = whole.has(row.id) ? [row.story_time,row.content].filter(Boolean).join(" · ") : [...fragments.get(row.id)!].join("\n");
    const cost = estimateTokens(text);
    if (!text || cost > remaining) continue;
    remaining -= cost;
    selected.set(row.id,{order,text});
    if (remaining < 10) break;
  }
  for (const [id,memory] of selected) {
    if (!whole.has(id)) continue;
    for (const line of fragments.get(id) ?? []) {
      const cost = estimateTokens(line);
      if (!line || cost > remaining || memory.text.includes(line)) continue;
      (memory.details ??= []).push(line);
      remaining -= cost;
    }
  }
  return {people, sender: senderName, relationships, current, story, memories:[...selected.values()]};
}

/** Common and personal summaries can end on the same turn. Expand only beats whose sources the writer knows. */
function letterStory(db: RcmDatabase, chatId: string, isSender: (name:string) => boolean, readable: Set<string>): string[] {
  const nodes = db.prepare(`SELECT scope,holder,summary,beats_json FROM story_spine_nodes
    WHERE chat_id=? AND generation_id='active' AND status='active' AND hidden=0
    ORDER BY level='overview' DESC,end_ordinal DESC,scope='perspective' DESC,level`).all(chatId) as
    {scope:string;holder:string|null;summary:string;beats_json:string}[];
  const summaries: string[] = [], beats: string[] = [];
  const seen = new Set<string>();
  for (const node of nodes) {
    if (node.scope === "perspective" && !isSender(node.holder ?? "")) continue;
    const prefix = node.scope === "perspective" ? "내 시점 · " : "작품 배경 · ";
    if (node.summary && !seen.has(node.summary)) {
      summaries.push(prefix + node.summary);
      seen.add(node.summary);
    }
    for (const beat of JSON.parse(node.beats_json) as {text:string;supportItemIds?:string[]}[]) {
      if (!beat.text || seen.has(beat.text) || !beat.supportItemIds?.length || !beat.supportItemIds.every(id => readable.has(id))) continue;
      beats.push(prefix + beat.text);
      seen.add(beat.text);
    }
  }
  let remaining = 50_000;
  return [...summaries,...beats].filter(line => {
    const cost = estimateTokens(line);
    if (cost > remaining) return false;
    remaining -= cost;
    return true;
  });
}
