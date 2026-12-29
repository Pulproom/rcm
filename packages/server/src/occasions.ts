import {
  birthdayPeople,
  calculateOccasions,
  escapeMemoryAttribute as escapeXml,
  escapeMemoryText,
  extractDatedScheduleFromText,
  isFutureAssertionSchedule,
  isPersonEntityType,
  isoDateDiffDays,
  latestStoryTime,
  memoryStoryTime,
  storyNowTime,
  type StoryNow,
  occasionPacketLabel,
  parseIsoDate,
  scopeOf,
  standaloneScopeText,
  storyTimeToIsoDate,
  upcomingCalendarEvents,
  type KnowledgeScope,
  type Occasion,
  type RpProfile,
} from "@rcm/shared";
import { readCalendarEvents } from "./calendar-events.js";
import { type PacketPricing, chargedSectionTokens } from "./charged-cost.js";
import type { RcmDatabase } from "./db.js";
import { buildEntityIdentityResolver, modelEntityContext, normalizeEntityName } from "./entities.js";
import { loadPlotKnowers, publicKnowledgeScope } from "./item-access.js";
import { searchableMemoryParentSql } from "./memory-group-search.js";
import { parseLandmarkKinds } from "./memory-search-document.js";
import { allowedByPerspective, type RetrievalAudience } from "./retrieval.js";
import { listRecordedSocialKnowledge } from "./social-knowledge.js";
import { canAccessStateEvidence, collectStateEvidence, stateEvidenceScope } from "./state-evidence.js";
import { readViewPreferences } from "./view-preferences.js";

export type ScopedOccasion = (Omit<Occasion, "kind"> & {
  kind: Occasion["kind"] | "calendar" | "schedule";
  time?: string | null;
  customText?: string;
  stateItemId?: string;
}) & { scope?: KnowledgeScope; mayKnow?: string[] };

const CALENDAR_LOOKAHEAD_DAYS = 7;

/** Calendar metadata only. Access is decided from stored identities, recognition and parent grants. */
export function prepareOccasions(db: RcmDatabase, chatId: string, profile: RpProfile, perspectives: string[], personaHint?: string, audience?: RetrievalAudience, storyNow?: StoryNow) {
  const rows = db.prepare(`SELECT id,type,card_shape,known_by_json,story_time_normalized,story_time,landmark_kinds_json,created_revision AS source_ordinal
    FROM memories WHERE chat_id=? AND active=1 AND ${searchableMemoryParentSql()}`).all(chatId) as Array<{
    id: string; type: string; card_shape: 0 | 1; known_by_json: string; story_time_normalized: string | null;
    story_time: string | null; landmark_kinds_json: string; source_ordinal: number;
  }>;
  const plotHolders = loadPlotKnowers(db, chatId, rows);
  const memories = rows.map(row => ({ ...row, landmarkKinds: parseLandmarkKinds(row.landmark_kinds_json) }));
  const allActiveMemoryTimes = db.prepare("SELECT id,story_time_normalized,story_time,created_revision FROM memories WHERE chat_id=? AND active=1").all(chatId) as Array<{ id: string; story_time_normalized: string | null; story_time: string | null }>;
  const asOf = storyNowTime(storyNow) ?? latestStoryTime({ memories: allActiveMemoryTimes });
  const asOfIso = storyTimeToIsoDate(asOf);
  const memoryIsoById = new Map<string, string>();
  for (const m of allActiveMemoryTimes) {
    const iso = storyTimeToIsoDate(memoryStoryTime(m));
    if (iso) memoryIsoById.set(m.id, iso);
  }
  const preferences = readViewPreferences(db, chatId);
  const entities = modelEntityContext(db, chatId).entities;
  // No inferred reverse interaction: option B requires the holder's own stored record.
  const recognition = listRecordedSocialKnowledge(db, chatId);
  const resolve = buildEntityIdentityResolver(db, chatId);
  const identity = (value: string) => {
    const resolved = resolve(value);
    return resolved.ambiguous ? null : normalizeEntityName(resolved.canonical);
  };
  const samePerson = (left: string, right: string) => identity(left) !== null && identity(left) === identity(right);
  const eligible = new Set(birthdayPeople({ entities, personaEntity: preferences.personaEntity ?? personaHint }).map(person => person.key));
  const author = audience?.kind === "author";
  const viewers = author ? entities.filter(entity => isPersonEntityType(entity.type)).map(entity=>entity.name) : perspectives;
  const narrator = perspectives.includes("narrator");
  const birthdayScopes = new Map<string, { scope: KnowledgeScope; mayKnow: string[] }>();
  const birthdays = entities.flatMap(entity => {
    if (!entity.birthday || !eligible.has(entity.id)) return [];
    const self = viewers.filter(holder => samePerson(holder, entity.name));
    const interacted = viewers.filter(holder => !self.includes(holder) && recognition.some(record =>
      record.level === "interacted" && samePerson(record.holder, holder) && samePerson(record.subject, entity.name)));
    if (!author && !narrator && !self.length && !interacted.length) return [];
    birthdayScopes.set(`birthday:${entity.id}`, { scope: scopeOf({ knownBy: self }), mayKnow: interacted });
    return [{ key: entity.id, name: entity.displayName, birthday: entity.birthday }];
  });
  // Authority/termination are chosen before access filtering, so an inaccessible
  // or hidden user basis cannot revive a superseded automatic basis.
  // Delivery uses one lead time for every kind; the dashboard keeps its own wider view.
  const candidates = calculateOccasions({ asOf, memories, birthdays, hidden: preferences.hiddenAnniversaries, maxOffset: CALENDAR_LOOKAHEAD_DAYS });
  const byId = new Map(rows.map(row => [row.id, row]));
  const items: ScopedOccasion[] = candidates.flatMap(item => {
    if (item.kind === "birthday") return [{ ...item, ...birthdayScopes.get(item.key)! }];
    const row = byId.get(item.memoryId!);
    const holders = row ? perspectives.filter(holder => allowedByPerspective(row, profile, holder, plotHolders.get(row.id))) : [];
    if (author && row) {
      const knownBy = plotHolders.get(row.id) ?? JSON.parse(row.known_by_json) as string[];
      return [{ ...item, scope: scopeOf(publicKnowledgeScope(knownBy)) }];
    }
    return holders.length && row ? [{ ...item, scope: scopeOf(publicKnowledgeScope(plotHolders.get(row.id) ?? JSON.parse(row.known_by_json))) }] : [];
  });

  if (asOfIso) {
    const seenCalendarKeys = new Set<string>();
    const userEvents = readCalendarEvents(db, chatId);
    for (const occ of upcomingCalendarEvents(userEvents, asOfIso, CALENDAR_LOOKAHEAD_DAYS)) {
      const ev = occ.event;
      const restricted = ev.privateToParticipants && ev.participants.length > 0;
      if (restricted && !author && !narrator) {
        const visible = perspectives.some(holder => ev.participants.some(p => samePerson(holder, p)));
        if (!visible) continue;
      }
      const scope = restricted
        ? scopeOf({ knownBy: ev.participants })
        : scopeOf({ knownBy: [], knownByEveryone: true });
      const who = ev.participants.length ? `${ev.participants.join(", ")}: ` : "";
      const note = ev.note ? ` (${ev.note})` : "";
      const customText = `${who}${ev.title}${note}`;
      const occParts = parseIsoDate(occ.date)!;
      seenCalendarKeys.add(`${occ.date}|${ev.title.trim().toLocaleLowerCase()}`);
      items.push({
        key: `calendar:${ev.id}:${occ.date}`,
        kind: "calendar",
        label: ev.title,
        date: occ.date,
        month: occParts.month,
        day: occParts.day,
        time: ev.allDay ? null : ev.time,
        remaining: occ.remaining ?? 0,
        customText,
        scope,
      });
    }

    // Dated open promises & future-dated active assertions within 7 days,
    // sourced strictly from canonical state evidence so access & provenance rules are never bypassed.
    const stateEvidence = collectStateEvidence(db, chatId);
    for (const item of stateEvidence) {
      if (!item.current) continue;
      if (item.automatic?.scope === null) continue;
      const scope = stateEvidenceScope(item);

      if (item.kind === "promise" && item.due) {
        const parsed = extractDatedScheduleFromText(item.due, { referenceDate: asOfIso, allowYearless: true });
        if (!parsed) continue;
        const remaining = isoDateDiffDays(asOfIso, parsed.date);
        if (remaining === null || remaining < 0 || remaining > CALENDAR_LOOKAHEAD_DAYS) continue;
        const body = (item.automatic?.body ?? item.text).trim();
        if (!body || seenCalendarKeys.has(`${parsed.date}|${body.toLocaleLowerCase()}`)) continue;
        if (!author && !narrator) {
          if (scope?.kind === "narrator") continue;
          const visible = scope?.kind === "set"
            ? perspectives.some(p => scope.names.some(h => samePerson(p, h)))
            : perspectives.some(p => canAccessStateEvidence(item, p) || item.holders.some(h => samePerson(p, h)));
          if (!visible) continue;
        }
        const who = item.automatic?.subject ?? item.subjects.join(" → ");
        const parsedParts = parseIsoDate(parsed.date)!;
        items.push({
          key: `schedule:${item.id}`,
          kind: "schedule",
          label: body,
          date: parsed.date,
          month: parsedParts.month,
          day: parsedParts.day,
          time: parsed.time,
          remaining,
          customText: `${who ? `${who}: ` : ""}${body}`,
          stateItemId: item.id,
          scope,
        });
        continue;
      }

      if (item.kind === "world_fact") {
        const body = (item.automatic?.body ?? "").trim();
        if (!body) continue;
        const parsed = extractDatedScheduleFromText(body);
        const originDate = item.recordedStoryTime
          ? storyTimeToIsoDate(item.recordedStoryTime)
          : (item.memoryId ? (memoryIsoById.get(item.memoryId) ?? null) : null);
        if (!isFutureAssertionSchedule(parsed, originDate, asOfIso)) continue;
        const remaining = isoDateDiffDays(asOfIso, parsed!.date);
        if (remaining === null || remaining < 0 || remaining > CALENDAR_LOOKAHEAD_DAYS) continue;
        if (seenCalendarKeys.has(`${parsed!.date}|${body.toLocaleLowerCase()}`)) continue;
        if (!author && !narrator) {
          if (scope?.kind === "narrator") continue;
          const visible = scope?.kind === "set"
            ? perspectives.some(p => scope.names.some(h => samePerson(p, h)))
            : perspectives.some(p => canAccessStateEvidence(item, p));
          if (!visible) continue;
        }
        const subject = item.automatic?.subject ?? item.subjects[0] ?? "";
        const assertionParts = parseIsoDate(parsed!.date)!;
        items.push({
          key: `schedule:${item.id}`,
          kind: "schedule",
          label: body,
          date: parsed!.date,
          month: assertionParts.month,
          day: assertionParts.day,
          time: parsed!.time,
          remaining,
          customText: `${subject ? `${subject}: ` : ""}${body}`,
          stateItemId: item.id,
          scope,
        });
      }
    }
  }

  items.sort((a, b) => a.remaining - b.remaining || (a.time ?? "99:99").localeCompare(b.time ?? "99:99") || a.key.localeCompare(b.key));
  return { asOf, items };
}

function wrapOccasions(asOf: string, lines: string[]): string {
  return `<occasions as_of="${escapeXml(asOf)}">Upcoming story dates; offset = days after as_of (trust the chat if it differs). Mention only if it fits; never force a celebration. ${lines.join(" ")}</occasions>`;
}

function renderOccasionLine(item: ScopedOccasion, pov?: string): string {
  const uncertain = item.mayKnow?.length ? `; ${item.mayKnow.join(", ")} might know (unconfirmed: hedge or ask, never recall it for certain)` : "";
  const text = item.customText ?? occasionPacketLabel(item as Occasion);
  const timeAttr = item.time ? ` time="${escapeXml(item.time)}"` : "";
  const scopeTag = item.scope ? standaloneScopeText(item.scope, pov) : "";
  return `<occasion date="${escapeXml(item.date)}"${timeAttr} offset="${item.remaining}">${scopeTag ? `[${escapeMemoryText(scopeTag)}] ` : ""}${escapeMemoryText(text + uncertain)}</occasion>`;
}

/** Select the exact upcoming occasions that fit inside the token budget. */
export function selectOccasions(asOf: string | null, items: ScopedOccasion[], budget = 160, pricing?: PacketPricing): ScopedOccasion[] {
  if (!asOf || !items.length) return [];
  const kept: ScopedOccasion[] = [];
  for (const item of items) {
    if (chargedSectionTokens(wrapOccasions(asOf, [...kept, item].map(value => renderOccasionLine(value))), pricing) <= budget) kept.push(item);
  }
  return kept;
}

/** A single renderer-owned XML line, with whole nearest items and no memory IDs/counts. */
export function renderOccasions(asOf: string | null, items: ScopedOccasion[], budget = 160, viewpoint?: string, pricing?: PacketPricing): string {
  if (!asOf || !items.length) return "";
  const kept = selectOccasions(asOf, items, budget, pricing);
  return kept.length ? wrapOccasions(asOf, kept.map(item => renderOccasionLine(item, viewpoint))) : "";
}
