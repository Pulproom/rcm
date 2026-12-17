import {
  addDaysToIsoDate,
  daysInCalendarMonth,
  eventOccurrenceInMonth,
  extractDatedScheduleFromText,
  formatIsoDate,
  isFutureAssertionSchedule,
  isoDateDiffDays,
  storyNowTime,
  parseIsoDate,
  storyTimeToIsoDate,
  upcomingCalendarEvents,
  weekdayOfIsoDate,
  type CalendarEvent,
  type CalendarRecurrence,
} from "./calendar.js";
import { birthdayPeople, buildAnniversaries, calculateOccasions, latestStoryTime, occasionOffsetLabel } from "./occasions.js";
import { isPersonEntityType } from "./entity-identity.js";
import type { DashboardModel as DashboardData } from "./dashboard-model.js";
type CalendarText = (text: string, translated: string | undefined, display: TranslationDisplay) => string;
const rawText: CalendarText = text => text;
type TranslationDisplay = "en" | "ko";
import { buildPairs } from "./dashboard-pairs.js";
import { sceneNumbers } from "./scene-order.js";

export type CalendarItemKind = "event" | "anniversary" | "birthday" | "schedule";

export interface CalendarEntry {
  id: string;
  kind: CalendarItemKind;
  date: string;
  time: string | null;
  title: string;
  titleHtml?: string;
  subtitle?: string;
  participants: string[];
  recurrence?: CalendarRecurrence;
  privateToParticipants?: boolean;
  note?: string | null;
  remaining?: number | null;
  event?: CalendarEvent;
  pairKey?: string;
  memoryId?: string;
  nowKind?: "assertion" | "promise";
  nowId?: string;
  nowKey?: string;
}

export interface CalendarEditorDraft {
  id?: string;
  chatId?: string;
  serverUrl?: string;
  title: string;
  date: string;
  allDay: boolean;
  time: string;
  recurrence: CalendarRecurrence;
  participants: string[];
  privateToParticipants: boolean;
  note: string;
}

export function promiseScheduledFor(promise: any): string {
  return String(promise?.scheduled_for ?? promise?.scheduledFor ?? "").trim();
}

export interface CalendarViewState {
  year?: number;
  month?: number;
  selectedDate?: string;
  editing?: CalendarEditorDraft;
  busy?: boolean;
}

const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"] as const;
const RECURRENCE_LABELS: Record<CalendarRecurrence, string> = { once: "한 번만", monthly: "매월", yearly: "매년" };

/** The dashboard's "today": the status-window date read this turn, else the latest recorded scene. */
export function currentStoryTime(data: Pick<DashboardData, "memories" | "storyNow">): string | null {
  return storyNowTime(data.storyNow) ?? latestStoryTime({ memories: data.memories as any[] });
}

function defaultStoryIsoDate(data: Pick<DashboardData, "memories" | "storyNow">): string | null {
  return storyTimeToIsoDate(currentStoryTime(data));
}

export function resolveCalendarAnchor(data: Pick<DashboardData, "memories" | "storyNow">, view?: CalendarViewState): {
  asOfIso: string | null;
  year: number;
  month: number;
  selectedDate: string;
  hasStoryDate: boolean;
} {
  const asOfIso = defaultStoryIsoDate(data);
  const asOfParts = parseIsoDate(asOfIso);
  const fallbackNow = new Date();
  const baseYear = asOfParts?.year ?? fallbackNow.getFullYear();
  const baseMonth = asOfParts?.month ?? (fallbackNow.getMonth() + 1);
  const baseDate = asOfIso ?? formatIsoDate(baseYear, baseMonth, fallbackNow.getDate());
  const year = view?.year ?? baseYear;
  const month = view?.month ?? baseMonth;
  const selectedDate = parseIsoDate(view?.selectedDate) ? view!.selectedDate! : baseDate;
  return { asOfIso, year, month, selectedDate, hasStoryDate: asOfIso !== null };
}

function formatOffsetBadge(diff: number | null | undefined): string {
  if (diff === null || diff === undefined) return "";
  if (diff === 0) return "기준일";
  return diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
}

function collectDatedSchedules(
  data: Pick<DashboardData, "memories" | "promises" | "assertions">,
  asOfIso: string | null,
  translations: ReadonlyMap<string, string>,
  display: TranslationDisplay,
  present: CalendarText = rawText,
): CalendarEntry[] {
  const memoryIsoById = new Map<string, string>();
  for (const memory of data.memories ?? []) {
    if (memory.active === false) continue;
    const iso = storyTimeToIsoDate(memory.story_time_normalized ?? memory.storyTime ?? memory.story_time);
    if (iso) memoryIsoById.set(String(memory.id), iso);
  }
  const out: CalendarEntry[] = [];

  for (const promise of data.promises ?? []) {
    const dueRaw = promiseScheduledFor(promise);
    if (promise.status !== "open" || !dueRaw) continue;
    const extracted = extractDatedScheduleFromText(dueRaw, { referenceDate: asOfIso, allowYearless: true });
    if (!extracted) continue;
    const who = [promise.promisor, promise.promisee].filter(Boolean);
    const rawText = String(promise.content ?? "");
    out.push({
      id: `schedule:promise:${promise.id}`,
      kind: "schedule",
      date: extracted.date,
      time: extracted.time,
      title: rawText,
      titleHtml: present(rawText, translations.get(`promise:${promise.id}`), display),
      subtitle: "약속",
      participants: who,
      remaining: asOfIso ? isoDateDiffDays(asOfIso, extracted.date) : null,
      nowKind: "promise",
      nowId: String(promise.id),
    });
  }

  for (const assertion of data.assertions ?? []) {
    if (assertion.validToRevision != null || assertion.valid_to_revision != null) continue;
    const rawText = String(assertion.value ?? "");
    const extracted = extractDatedScheduleFromText(rawText);
    const originId = assertion.sourceMemoryId ?? assertion.source_memory_id ?? null;
    const originIso = originId ? (memoryIsoById.get(String(originId)) ?? null) : null;
    if (!isFutureAssertionSchedule(extracted, originIso, asOfIso)) continue;
    const subject = String(assertion.subject ?? "").trim();
    const rawPred = String(assertion.predicate ?? "").trim();
    const predText = rawPred
      ? (display === "ko" ? (translations.get(`assertion-predicate:${assertion.id}`) ?? rawPred) : rawPred)
      : "";
    out.push({
      id: `schedule:assertion:${assertion.id}`,
      kind: "schedule",
      date: extracted!.date,
      time: extracted!.time,
      title: rawText,
      titleHtml: present(rawText, translations.get(`assertion:${assertion.id}`), display),
      subtitle: predText ? `예정 · ${predText}` : "예정 상태",
      participants: subject ? [subject] : [],
      remaining: asOfIso ? isoDateDiffDays(asOfIso, extracted!.date) : null,
      nowKind: "assertion",
      nowId: String(assertion.id),
    });
  }
  return out;
}

function collectMonthOccasions(data: DashboardData, year: number, month: number, asOfIso: string | null): CalendarEntry[] {
  const hidden = data.viewPreferences?.hiddenAnniversaries ?? [];
  const birthdays = birthdayPeople({
    entities: data.entities as any[],
    personaEntity: data.personaEntity ?? data.viewPreferences?.personaEntity,
  });
  const pairs = buildPairs(data, data.personaEntity);
  const pairKeyByMembers = new Map<string, string>();
  for (const pair of pairs) {
    pairKeyByMembers.set([pair.a, pair.b].map((n) => n.normalize("NFKC").trim().toLocaleLowerCase()).sort().join("\0"), pair.key);
  }
  const monthStartIso = formatIsoDate(year, month, 1);
  const maxDay = daysInCalendarMonth(year, month);
  const occasions = calculateOccasions({
    asOf: monthStartIso,
    memories: data.memories as any[],
    birthdays,
    hidden,
    minOffset: 0,
    maxOffset: Math.max(0, maxDay - 1),
  });
  const out: CalendarEntry[] = [];
  const seen = new Set<string>();

  for (const occ of occasions) {
    const occDate = addDaysToIsoDate(monthStartIso, occ.remaining) ?? occ.date;
    if (!parseIsoDate(occDate)) continue;
    if (occ.kind === "birthday") {
      const dedupeKey = `bday|${occDate}|${occ.key}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      out.push({
        id: `bday:${occ.key}:${occDate}`,
        kind: "birthday",
        date: occDate,
        time: null,
        title: occ.label,
        subtitle: "생일",
        participants: occ.person ? [occ.person] : [],
        remaining: asOfIso ? isoDateDiffDays(asOfIso, occDate) : null,
      });
    } else {
      const pairKey = occ.pair
        ? pairKeyByMembers.get([...occ.pair].map((n) => n.normalize("NFKC").trim().toLocaleLowerCase()).sort().join("\0"))
        : undefined;
      const dedupeKey = `ann|${occDate}|${occ.key}|${occ.days ?? occ.years ?? 0}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      out.push({
        id: `ann:${occ.key}:${occDate}:${occ.days ?? occ.years ?? 0}`,
        kind: "anniversary",
        date: occDate,
        time: null,
        title: occ.label,
        subtitle: occ.pair ? `${occ.pair[0]} & ${occ.pair[1]}` : "기념일",
        participants: occ.pair ? [...occ.pair] : [],
        remaining: asOfIso ? isoDateDiffDays(asOfIso, occDate) : null,
        pairKey,
        memoryId: occ.memoryId,
      });
    }
  }

  // Also show the founding (year-0) date of non-hidden relationship anniversaries when viewing that exact month.
  for (const pair of pairs) {
    const anniversaries = buildAnniversaries({ memories: data.memories as any[] }, { a: pair.a, b: pair.b }, hidden);
    for (const ann of anniversaries) {
      const originIso = storyTimeToIsoDate(ann.storyTime);
      const origin = parseIsoDate(originIso);
      if (!origin || origin.year !== year || origin.month !== month) continue;
      const occDate = formatIsoDate(year, month, Math.min(origin.day, maxDay));
      const dedupeKey = `ann|${occDate}|${ann.hideKey}|0`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      out.push({
        id: `ann:${ann.hideKey}:${occDate}:0`,
        kind: "anniversary",
        date: occDate,
        time: null,
        title: ann.label,
        subtitle: `${pair.a} & ${pair.b}`,
        participants: [pair.a, pair.b],
        remaining: asOfIso ? isoDateDiffDays(asOfIso, occDate) : null,
        pairKey: pair.key,
        memoryId: ann.memoryId,
      });
    }
  }
  return out;
}

export function buildMonthCalendarModel(
  data: DashboardData,
  year: number,
  month: number,
  asOfIso: string | null,
  translations: ReadonlyMap<string, string>,
  display: TranslationDisplay,
  present: CalendarText = rawText,
): {
  entriesByDate: Map<string, CalendarEntry[]>;
  scenesByDate: Map<string, Array<{ id: string; no: number; titleHtml: string; time: string }>>;
} {
  const entriesByDate = new Map<string, CalendarEntry[]>();
  const addEntry = (entry: CalendarEntry) => {
    const list = entriesByDate.get(entry.date) ?? [];
    list.push(entry);
    entriesByDate.set(entry.date, list);
  };

  // 1. User calendar events
  for (const event of data.calendarEvents ?? []) {
    const occDate = eventOccurrenceInMonth(event, year, month);
    if (!occDate) continue;
    addEntry({
      id: `event:${event.id}:${occDate}`,
      kind: "event",
      date: occDate,
      time: event.allDay ? null : event.time,
      title: event.title,
      participants: event.participants,
      recurrence: event.recurrence,
      privateToParticipants: event.privateToParticipants,
      note: event.note,
      remaining: asOfIso ? isoDateDiffDays(asOfIso, occDate) : null,
      event,
    });
  }

  // 2. Anniversaries & Birthdays (shared calculateOccasions rules)
  for (const item of collectMonthOccasions(data, year, month, asOfIso)) addEntry(item);

  // 3. Dated open promises & future active assertions
  const monthPrefix = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-`;
  for (const item of collectDatedSchedules(data, asOfIso, translations, display, present)) {
    if (item.date.startsWith(monthPrefix)) addEntry(item);
  }

  // Sort entries within each day: user events -> anniversaries -> birthdays -> schedules, then by time
  const kindOrder: Record<CalendarItemKind, number> = { event: 0, anniversary: 1, birthday: 2, schedule: 3 };
  for (const list of entriesByDate.values()) {
    list.sort((a, b) =>
      (a.time ?? "99:99").localeCompare(b.time ?? "99:99")
      || kindOrder[a.kind] - kindOrder[b.kind]
      || a.title.localeCompare(b.title),
    );
  }

  // 4. Timeline scenes occurring in this month
  const numbers = sceneNumbers(data.memories ?? []);
  const scenesByDate = new Map<string, Array<{ id: string; no: number; titleHtml: string; time: string }>>();
  for (const memory of data.memories ?? []) {
    if (memory.active === false || memory.capsule_parent_id || memory.recognitionOnly) continue;
    const rawTime = String(memory.story_time ?? memory.storyTime ?? "").trim();
    const iso = storyTimeToIsoDate(memory.story_time_normalized ?? rawTime);
    if (!iso || !iso.startsWith(monthPrefix)) continue;
    const clockMatch = /\b(\d{2}:\d{2}(?:\s*~\s*\d{2}:\d{2})?)\b/.exec(rawTime);
    const list = scenesByDate.get(iso) ?? [];
    list.push({
      id: String(memory.id),
      no: numbers.get(String(memory.id)) ?? 0,
      titleHtml: present(String(memory.title ?? "제목 없는 기억"), translations.get(`${memory.id}:title`), display),
      time: clockMatch ? clockMatch[1]! : "",
    });
    scenesByDate.set(iso, list);
  }

  return { entriesByDate, scenesByDate };
}

export function buildUpcomingCalendarEntries(
  data: DashboardData,
  asOfIso: string | null,
  translations: ReadonlyMap<string, string>,
  display: TranslationDisplay,
  windowDays = 30,
  present: CalendarText = rawText,
): CalendarEntry[] {
  if (!asOfIso) return [];
  const out: CalendarEntry[] = [];

  for (const occ of upcomingCalendarEvents(data.calendarEvents ?? [], asOfIso, windowDays)) {
    const ev = occ.event;
    out.push({
      id: `event:${ev.id}:${occ.date}`,
      kind: "event",
      date: occ.date,
      time: ev.allDay ? null : ev.time,
      title: ev.title,
      participants: ev.participants,
      recurrence: ev.recurrence,
      privateToParticipants: ev.privateToParticipants,
      note: ev.note,
      remaining: occ.remaining ?? 0,
      event: ev,
    });
  }

  const birthdays = birthdayPeople({ entities: data.entities as any[], personaEntity: data.personaEntity ?? data.viewPreferences?.personaEntity });
  const occasions = calculateOccasions({
    asOf: asOfIso,
    memories: data.memories as any[],
    birthdays,
    hidden: data.viewPreferences?.hiddenAnniversaries ?? [],
    minOffset: 0,
    maxOffset: windowDays,
  });
  for (const occ of occasions) {
    if (occ.remaining < 0 || occ.remaining > windowDays) continue;
    const occDate = addDaysToIsoDate(asOfIso, occ.remaining) ?? occ.date;
    out.push({
      id: `occ:${occ.key}`,
      kind: occ.kind === "birthday" ? "birthday" : "anniversary",
      date: occDate,
      time: null,
      title: occ.label,
      participants: occ.pair ? [...occ.pair] : [],
      remaining: occ.remaining,
    });
  }

  for (const item of collectDatedSchedules(data, asOfIso, translations, display, present)) {
    if (item.remaining !== null && item.remaining !== undefined && item.remaining >= 0 && item.remaining <= windowDays) {
      out.push(item);
    }
  }

  return out.sort((a, b) =>
    (a.remaining ?? 999) - (b.remaining ?? 999)
    || (a.time ?? "99:99").localeCompare(b.time ?? "99:99")
    || a.title.localeCompare(b.title),
  );
}

