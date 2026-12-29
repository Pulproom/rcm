import { z } from "zod";
import { expandCompactStoryTime, parseStoryTime, parseStatusDaypart, parseWorldDate } from "./story-time.js";

export const MAX_CALENDAR_EVENTS_PER_CHAT = 200;
export const CALENDAR_RECURRENCE_VALUES = ["once", "monthly", "yearly"] as const;
export type CalendarRecurrence = (typeof CALENDAR_RECURRENCE_VALUES)[number];

export interface IsoDateParts {
  year: number;
  month: number;
  day: number;
}

function utcDate(year: number, monthIndex: number, day: number): Date {
  const dt = new Date(0);
  dt.setUTCFullYear(year, monthIndex, day);
  dt.setUTCHours(0, 0, 0, 0);
  return dt;
}

export function daysInCalendarMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return 0;
  return utcDate(year, month, 0).getUTCDate();
}

export function parseIsoDate(value: unknown): IsoDateParts | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12) return null;
  const maxDay = daysInCalendarMonth(year, month);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function isoDateDiffDays(fromIso: string, toIso: string): number | null {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  if (!from || !to) return null;
  const ms = utcDate(to.year, to.month - 1, to.day).getTime() - utcDate(from.year, from.month - 1, from.day).getTime();
  return Math.round(ms / 86_400_000);
}

export function addDaysToIsoDate(iso: string, days: number): string | null {
  const parts = parseIsoDate(iso);
  if (!parts) return null;
  const dt = utcDate(parts.year, parts.month - 1, parts.day + days);
  const nextYear = dt.getUTCFullYear();
  if (nextYear < 1 || nextYear > 9999) return null;
  return formatIsoDate(nextYear, dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function weekdayOfIsoDate(iso: string): number | null {
  const parts = parseIsoDate(iso);
  if (!parts) return null;
  return utcDate(parts.year, parts.month - 1, parts.day).getUTCDay();
}

export function storyTimeToIsoDate(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const parsed = parseStoryTime(raw);
  if (parsed.calendar !== "numeric" || parsed.year == null || parsed.month == null || parsed.day == null) return null;
  if (parsed.year < 1 || parsed.year > 9999) return null;
  const iso = formatIsoDate(parsed.year, parsed.month, parsed.day);
  return parseIsoDate(iso) ? iso : null;
}

/** Read only the product-owned status date shapes; calendar arithmetic stays shared. */
export function parseStatusDate(value: unknown, memoryClock?: string | null): Omit<StoryNow, "messageId"> | undefined {
  if (typeof value !== "string") return undefined;
  const raw = expandCompactStoryTime(value.trim());
  if (raw.length > 256) return undefined;
  const parsed = parseStoryTime(raw);
  const time = parseStatusClock(raw);
  const clock = time ? { time } : parsed.daypart ? { daypart: parsed.daypart } : {};
  if (parsed.dateLabel) return { date: parsed.dateLabel, ...clock };
  if (parsed.calendar !== "numeric" && parsed.calendar !== "partial") return undefined;
  // Shape gating excludes relative prose and numeric month/day ambiguity.
  if (!/(?:^|\s)\d{4}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*\d{1,2}(?!\d)|(?:^|\s)(?:\d{4}년\s*)?\d{1,2}월\s*\d{1,2}일|(?:^|\s)(?:[A-Za-z]{3,9}\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\.?\s+\d{4})(?!\d)/u.test(raw)) return undefined;
  const memory = parseStoryTime(memoryClock);
  const year = parsed.year ?? (memory.calendar === "numeric" ? memory.year : undefined);
  if (year == null || parsed.month == null || parsed.day == null) return undefined;
  const date = formatIsoDate(year, parsed.month, parsed.day);
  if (!parseIsoDate(date)) return undefined;
  return { date, ...clock };
}

/** Clock syntax only: no daypart labels or natural-language inference. */
export function parseStatusClock(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const match = /(?:^|[^\d:])(?:(오전|오후)\s*)?(\d{1,2}):([0-5]\d)(?:\s*(AM|PM)\b)?(?![\d:])/iu.exec(raw);
  if (!match) return undefined;
  const hour = Number(match[2]);
  const marker = match[1] ?? match[4];
  if (hour > 23 || marker && (hour < 1 || hour > 12)) return undefined;
  const minute = parseStoryTime(match[0]).minute;
  return minute === undefined ? undefined : `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

export const StoryNowSchema = z.object({
  date: z.string().max(80).refine(value => parseIsoDate(value) !== null || parseStoryTime(value).dateLabel === value),
  daypart: z.string().max(12).refine(value => parseStatusDaypart(value) === value).optional(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  messageId: z.string().min(1),
});
export type StoryNow = z.infer<typeof StoryNowSchema>;
/** Optional additive inputs fail back to the memory clock, never persisted. */
export function storyNowTime(value: unknown): string | undefined {
  const result = StoryNowSchema.safeParse(value);
  if (!result.success) return undefined;
  return [result.data.date, result.data.time ?? result.data.daypart].filter(Boolean).join(" ");
}

const Time24Schema = z.string().trim().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "HH:mm 형식의 시간을 입력해 주세요.");
const IsoDateSchema = z.string().trim().refine((value) => parseIsoDate(value) !== null, "올바른 날짜(YYYY-MM-DD)를 입력해 주세요.");

function uniqueNames(names: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of names) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.normalize("NFKC").toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export const CalendarEventInputSchema = z.object({
  title: z.string().trim().min(1, "일정 제목을 입력해 주세요.").max(120),
  date: IsoDateSchema,
  allDay: z.boolean().default(true),
  time: Time24Schema.nullable().optional(),
  recurrence: z.enum(CALENDAR_RECURRENCE_VALUES).default("once"),
  participants: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  privateToParticipants: z.boolean().default(false),
  note: z.string().trim().max(500).nullable().optional(),
}).transform((data) => {
  const participants = uniqueNames(data.participants);
  const allDay = data.allDay || !data.time;
  return {
    title: data.title,
    date: data.date,
    allDay,
    time: allDay ? null : (data.time ?? null),
    recurrence: data.recurrence,
    participants,
    privateToParticipants: participants.length > 0 ? data.privateToParticipants : false,
    note: data.note?.trim() ? data.note.trim() : null,
  };
});

export const CalendarEventPatchSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  date: IsoDateSchema.optional(),
  allDay: z.boolean().optional(),
  time: Time24Schema.nullable().optional(),
  recurrence: z.enum(CALENDAR_RECURRENCE_VALUES).optional(),
  participants: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  privateToParticipants: z.boolean().optional(),
  note: z.string().trim().max(500).nullable().optional(),
}).strict();

export const CalendarEventSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(120),
  date: IsoDateSchema,
  allDay: z.boolean().default(true),
  time: Time24Schema.nullable().default(null),
  recurrence: z.enum(CALENDAR_RECURRENCE_VALUES).default("once"),
  participants: z.array(z.string().trim().min(1).max(80)).default([]),
  privateToParticipants: z.boolean().default(false),
  note: z.string().trim().max(500).nullable().default(null),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
  createdAtOrdinal: z.number().int().nonnegative().nullable().optional(),
});

export type CalendarEvent = z.infer<typeof CalendarEventSchema>;
export type CalendarEventInput = z.input<typeof CalendarEventInputSchema>;
export type CalendarEventPatch = z.infer<typeof CalendarEventPatchSchema>;

export interface CalendarOccurrence {
  event: CalendarEvent;
  date: string;
  remaining: number | null;
}

/** Return the occurrence date (YYYY-MM-DD) of a calendar event within (year, month), or null if it does not occur. */
export function eventOccurrenceInMonth(event: CalendarEvent, year: number, month: number): string | null {
  const start = parseIsoDate(event.date);
  if (!start || month < 1 || month > 12) return null;
  if (event.recurrence === "once") {
    return start.year === year && start.month === month ? event.date : null;
  }
  if (event.recurrence === "monthly") {
    if (year < start.year || (year === start.year && month < start.month)) return null;
    const clampedDay = Math.min(start.day, daysInCalendarMonth(year, month));
    return formatIsoDate(year, month, clampedDay);
  }
  // yearly
  if (year < start.year || start.month !== month) return null;
  const clampedDay = Math.min(start.day, daysInCalendarMonth(year, month));
  return formatIsoDate(year, month, clampedDay);
}

/** Expand upcoming occurrences of user calendar events in [asOfIso, asOfIso + windowDays]. */
export function upcomingCalendarEvents(
  events: readonly CalendarEvent[],
  asOfIso: string | null,
  windowDays = 7,
): CalendarOccurrence[] {
  const asOf = parseIsoDate(asOfIso);
  if (!asOf || windowDays < 0) return [];
  const endIso = addDaysToIsoDate(asOfIso!, windowDays);
  const end = parseIsoDate(endIso);
  if (!end) return [];

  // Enumerate all (year, month) pairs overlapping [asOf, end].
  const months: Array<{ year: number; month: number }> = [];
  let cy = asOf.year;
  let cm = asOf.month;
  while (cy < end.year || (cy === end.year && cm <= end.month)) {
    months.push({ year: cy, month: cm });
    cm += 1;
    if (cm > 12) { cm = 1; cy += 1; }
  }

  const out: CalendarOccurrence[] = [];
  for (const event of events) {
    for (const { year, month } of months) {
      const occ = eventOccurrenceInMonth(event, year, month);
      if (!occ) continue;
      const remaining = isoDateDiffDays(asOfIso!, occ);
      if (remaining === null || remaining < 0 || remaining > windowDays) continue;
      out.push({ event, date: occ, remaining });
    }
  }
  return out.sort((a, b) =>
    (a.remaining ?? 0) - (b.remaining ?? 0)
    || Number(a.event.allDay) - Number(b.event.allDay)
    || (a.event.time ?? "99:99").localeCompare(b.event.time ?? "99:99")
    || a.event.title.localeCompare(b.event.title),
  );
}

const ENGLISH_MONTHS: Record<string, number> = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4,
  may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8,
  september: 9, sep: 9, sept: 9, october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
};

function parseTimeNear(tail: string): string | null {
  const segment = tail.slice(0, 48);
  // Korean / Japanese: 오전/오후 2시 30분, 14시, 14時30分
  const cjk = /(?:(오전|오후|午前|午後)\s*)?(\d{1,2})\s*(?:시|時)(?:\s*(\d{1,2})\s*(?:분|分))?/.exec(segment);
  if (cjk) {
    let hour = Number(cjk[2]);
    const minute = cjk[3] ? Number(cjk[3]) : 0;
    const meridiem = cjk[1];
    if ((meridiem === "오후" || meridiem === "午後") && hour >= 1 && hour <= 11) hour += 12;
    else if ((meridiem === "오전" || meridiem === "午前") && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    }
  }
  // 12-hour AM/PM: 2:30 PM, 2 PM
  const ampm = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(segment);
  if (ampm) {
    let hour = Number(ampm[1]);
    const minute = ampm[2] ? Number(ampm[2]) : 0;
    const isPm = ampm[3]!.toLowerCase() === "pm";
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute <= 59) {
      if (isPm && hour < 12) hour += 12;
      if (!isPm && hour === 12) hour = 0;
      return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    }
  }
  // 24-hour HH:mm
  const hhmm = /\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(segment);
  if (hhmm) {
    return `${String(Number(hhmm[1])).padStart(2, "0")}:${hhmm[2]}`;
  }
  return null;
}

export interface ExtractedDateSchedule {
  date: string;
  time: string | null;
  hasExplicitYear: boolean;
}

/**
 * Extracts a concrete calendar date (and optional time) from Korean, Japanese,
 * English, or ISO text without invoking an LLM.
 * When `allowYearlessWithRef` is set (for promise `scheduledFor`), month/day
 * expressions without a year resolve to the nearest upcoming year from `refIso`.
 */
export function extractDatedScheduleFromText(
  text: unknown,
  options: { referenceDate?: string | null; allowYearless?: boolean } = {},
): ExtractedDateSchedule | null {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed || parseWorldDate(trimmed)) return null;

  // 1. ISO / numeric full date: YYYY-MM-DD, YYYY/M/D, YYYY.M.D
  const isoRe = /\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/g;
  for (const m of trimmed.matchAll(isoRe)) {
    const iso = formatIsoDate(Number(m[1]), Number(m[2]), Number(m[3]));
    if (parseIsoDate(iso)) {
      const tail = trimmed.slice((m.index ?? 0) + m[0].length);
      return { date: iso, time: parseTimeNear(tail), hasExplicitYear: true };
    }
  }

  // 2. Korean / Japanese full date: 2026년 9월 18일, 2026年9月18日
  const cjkFullRe = /(\d{4})\s*[년年]\s*(\d{1,2})\s*[월月]\s*(\d{1,2})\s*[일日]/g;
  for (const m of trimmed.matchAll(cjkFullRe)) {
    const iso = formatIsoDate(Number(m[1]), Number(m[2]), Number(m[3]));
    if (parseIsoDate(iso)) {
      const tail = trimmed.slice((m.index ?? 0) + m[0].length);
      return { date: iso, time: parseTimeNear(tail), hasExplicitYear: true };
    }
  }

  // 3. English Month D, YYYY or D Month YYYY
  const monthNames = Object.keys(ENGLISH_MONTHS).join("|");
  const enA = new RegExp(`\\b(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "gi");
  for (const m of trimmed.matchAll(enA)) {
    const month = ENGLISH_MONTHS[m[1]!.toLowerCase()];
    if (!month) continue;
    const iso = formatIsoDate(Number(m[3]), month, Number(m[2]));
    if (parseIsoDate(iso)) {
      const tail = trimmed.slice((m.index ?? 0) + m[0].length);
      return { date: iso, time: parseTimeNear(tail), hasExplicitYear: true };
    }
  }
  const enB = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})\\.?,?\\s+(\\d{4})\\b`, "gi");
  for (const m of trimmed.matchAll(enB)) {
    const month = ENGLISH_MONTHS[m[2]!.toLowerCase()];
    if (!month) continue;
    const iso = formatIsoDate(Number(m[3]), month, Number(m[1]));
    if (parseIsoDate(iso)) {
      const tail = trimmed.slice((m.index ?? 0) + m[0].length);
      return { date: iso, time: parseTimeNear(tail), hasExplicitYear: true };
    }
  }

  // 4. Optional yearless month/day (only for explicit scheduledFor fields, anchored to referenceDate).
  if (options.allowYearless && options.referenceDate) {
    const ref = parseIsoDate(options.referenceDate);
    if (!ref) return null;
    const resolveYearless = (month: number, day: number, tail: string): ExtractedDateSchedule | null => {
      const candidateThisYear = formatIsoDate(ref.year, month, day);
      if (parseIsoDate(candidateThisYear)) {
        const diff = isoDateDiffDays(options.referenceDate!, candidateThisYear);
        if (diff !== null && diff >= -7) return { date: candidateThisYear, time: parseTimeNear(tail), hasExplicitYear: false };
      }
      const nextYear = formatIsoDate(ref.year + 1, month, day);
      if (parseIsoDate(nextYear)) return { date: nextYear, time: parseTimeNear(tail), hasExplicitYear: false };
      return null;
    };
    const cjkMd = /(\d{1,2})\s*[월月]\s*(\d{1,2})\s*[일日]/.exec(trimmed);
    if (cjkMd) {
      const tail = trimmed.slice(cjkMd.index + cjkMd[0].length);
      const resolved = resolveYearless(Number(cjkMd[1]), Number(cjkMd[2]), tail);
      if (resolved) return resolved;
    }
    const enMd = new RegExp(`\\b(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "i").exec(trimmed);
    if (enMd) {
      const month = ENGLISH_MONTHS[enMd[1]!.toLowerCase()];
      if (month) {
        const tail = trimmed.slice(enMd.index + enMd[0].length);
        const resolved = resolveYearless(month, Number(enMd[2]), tail);
        if (resolved) return resolved;
      }
    }
  }
  return null;
}

/**
 * Checks whether an extracted date from an active assertion represents a future/upcoming
 * scheduled date rather than a historical fact (e.g., "enrolled on 2024-04-01").
 */
export function isFutureAssertionSchedule(
  extracted: ExtractedDateSchedule | null,
  originStoryDate: string | null,
  asOfDate: string | null,
): boolean {
  if (!extracted || !extracted.hasExplicitYear) return false;
  if (originStoryDate) {
    const afterOrigin = isoDateDiffDays(originStoryDate, extracted.date);
    if (afterOrigin !== null) return afterOrigin > 0;
  }
  if (asOfDate) {
    const fromAsOf = isoDateDiffDays(asOfDate, extracted.date);
    if (fromAsOf !== null) return fromAsOf >= 0;
  }
  return false;
}
