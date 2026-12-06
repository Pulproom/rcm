import { randomUUID } from "node:crypto";
import {
  CalendarEventInputSchema,
  CalendarEventPatchSchema,
  CalendarEventSchema,
  MAX_CALENDAR_EVENTS_PER_CHAT,
  type CalendarEvent,
} from "@rcm/shared";
import { markChatEngaged } from "./chat-engagement.js";
import type { RcmDatabase } from "./db.js";
import { now } from "./db.js";
import { renewMemoryEpoch } from "./derived-state.js";
import { assertChatUnlocked } from "./upgrade-lock.js";

export const calendarEventsKey = (chatId: string): string => `calendar_events:${chatId}`;

function calendarError(message: string, code: string, status = 400): Error & { code: string; status: number } {
  return Object.assign(new Error(message), { code, status });
}

export function readCalendarEvents(db: RcmDatabase, chatId: string): CalendarEvent[] {
  const row = db.prepare("SELECT value FROM server_meta WHERE key=?").get(calendarEventsKey(chatId)) as { value: string } | undefined;
  if (!row?.value) return [];
  try {
    const parsed = JSON.parse(row.value);
    if (!Array.isArray(parsed)) return [];
    const out: CalendarEvent[] = [];
    for (const item of parsed) {
      const checked = CalendarEventSchema.safeParse(item);
      if (checked.success) out.push(checked.data);
    }
    return out.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "99:99").localeCompare(b.time ?? "99:99") || a.createdAt - b.createdAt);
  } catch {
    return [];
  }
}

function writeCalendarEvents(db: RcmDatabase, chatId: string, events: readonly CalendarEvent[]): void {
  const key = calendarEventsKey(chatId);
  if (!events.length) {
    db.prepare("DELETE FROM server_meta WHERE key=?").run(key);
  } else {
    db.prepare("INSERT INTO server_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(key, JSON.stringify(events));
  }
}

export function createCalendarEvent(db: RcmDatabase, chatId: string, rawInput: unknown): CalendarEvent {
  const parsed = CalendarEventInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw calendarError(parsed.error.issues[0]?.message ?? "일정 입력값을 확인해 주세요.", "INVALID_CALENDAR_EVENT", 400);
  }
  return db.transaction(() => {
    assertChatUnlocked(db, chatId);
    if (!db.prepare("SELECT 1 FROM chats WHERE id=?").get(chatId)) {
      throw calendarError("채팅을 찾지 못했어요.", "CHAT_NOT_FOUND", 404);
    }
    const existing = readCalendarEvents(db, chatId);
    if (existing.length >= MAX_CALENDAR_EVENTS_PER_CHAT) {
      throw calendarError(`한 채팅에 최대 ${MAX_CALENDAR_EVENTS_PER_CHAT}개 일정까지 저장할 수 있어요.`, "CALENDAR_EVENT_LIMIT", 400);
    }
    const timestamp = now();
    const maxOrd = (db.prepare("SELECT MAX(ordinal) AS ord FROM messages WHERE chat_id=?").get(chatId) as { ord: number | null } | undefined)?.ord;
    const item: CalendarEvent = {
      id: randomUUID(),
      ...parsed.data,
      createdAt: timestamp,
      updatedAt: timestamp,
      createdAtOrdinal: maxOrd ?? 0,
    };
    writeCalendarEvents(db, chatId, [...existing, item]);
    markChatEngaged(db, chatId);
    db.prepare("UPDATE chats SET revision=revision+1,updated_at=? WHERE id=?").run(timestamp, chatId);
    renewMemoryEpoch(db, chatId);
    return item;
  })();
}

export function cloneCalendarEventsForLineage(
  db: RcmDatabase,
  parentChatId: string,
  childChatId: string,
  forkOrdinal: number,
  parentEndOrdinal: number | null | undefined,
): number {
  const parentEvents = readCalendarEvents(db, parentChatId);
  if (!parentEvents.length) return 0;
  const fullCopy = parentEndOrdinal == null || forkOrdinal >= parentEndOrdinal;
  const eligible = parentEvents.filter((ev) => (ev.createdAtOrdinal != null ? ev.createdAtOrdinal <= forkOrdinal : fullCopy));
  if (!eligible.length) return 0;
  const timestamp = now();
  const cloned: CalendarEvent[] = eligible.map((ev) => ({
    ...ev,
    id: randomUUID(),
    participants: [...ev.participants],
    updatedAt: timestamp,
  }));
  writeCalendarEvents(db, childChatId, cloned);
  return cloned.length;
}

export function updateCalendarEvent(db: RcmDatabase, chatId: string, eventId: string, rawPatch: unknown): CalendarEvent | undefined {
  const parsedPatch = CalendarEventPatchSchema.safeParse(rawPatch);
  if (!parsedPatch.success) {
    throw calendarError(parsedPatch.error.issues[0]?.message ?? "일정 수정값을 확인해 주세요.", "INVALID_CALENDAR_EVENT", 400);
  }
  return db.transaction(() => {
    assertChatUnlocked(db, chatId);
    const existing = readCalendarEvents(db, chatId);
    const index = existing.findIndex((item) => item.id === eventId);
    if (index < 0) return undefined;
    const current = existing[index]!;
    const mergedInput = CalendarEventInputSchema.safeParse({
      title: parsedPatch.data.title ?? current.title,
      date: parsedPatch.data.date ?? current.date,
      allDay: parsedPatch.data.allDay ?? current.allDay,
      time: parsedPatch.data.time !== undefined ? parsedPatch.data.time : current.time,
      recurrence: parsedPatch.data.recurrence ?? current.recurrence,
      participants: parsedPatch.data.participants ?? current.participants,
      privateToParticipants: parsedPatch.data.privateToParticipants ?? current.privateToParticipants,
      note: parsedPatch.data.note !== undefined ? parsedPatch.data.note : current.note,
    });
    if (!mergedInput.success) {
      throw calendarError(mergedInput.error.issues[0]?.message ?? "일정 수정값을 확인해 주세요.", "INVALID_CALENDAR_EVENT", 400);
    }
    const timestamp = now();
    const updated: CalendarEvent = {
      ...current,
      ...mergedInput.data,
      updatedAt: timestamp,
    };
    const next = [...existing];
    next[index] = updated;
    writeCalendarEvents(db, chatId, next);
    markChatEngaged(db, chatId);
    db.prepare("UPDATE chats SET revision=revision+1,updated_at=? WHERE id=?").run(timestamp, chatId);
    renewMemoryEpoch(db, chatId);
    return updated;
  })();
}

export function deleteCalendarEvent(db: RcmDatabase, chatId: string, eventId: string): boolean {
  return db.transaction(() => {
    assertChatUnlocked(db, chatId);
    const existing = readCalendarEvents(db, chatId);
    const next = existing.filter((item) => item.id !== eventId);
    if (next.length === existing.length) return false;
    const timestamp = now();
    writeCalendarEvents(db, chatId, next);
    markChatEngaged(db, chatId);
    db.prepare("UPDATE chats SET revision=revision+1,updated_at=? WHERE id=?").run(timestamp, chatId);
    renewMemoryEpoch(db, chatId);
    return true;
  })();
}
