import { formatStoryTime, parseStoryTime, storyWeekday } from "@rcm/shared";
import { lex } from "../lexicon.js";
import { escapeHtml } from "./ui.js";

export function slugline(no: number, place: string | null): string {
  return lex().slug(no, place);
}

/** Date-only credits use the same formatter as all other dashboard story times. */
export function sceneDate(storyTime: string | null): string | null {
  return storyTime ? formatStoryTime(storyTime, true) : null;
}

/** "6월 16일"; a story time without a calendar date keeps its own wording. */
export function storyDayText(time: string | null, fallback = time ? formatStoryTime(time, true) : "시간 미상"): string {
  const date = parseStoryTime(time);
  return ["numeric", "partial"].includes(date.calendar) && date.month !== undefined && date.day !== undefined ? `${date.month}월 ${date.day}일` : fallback;
}

export function storyDayHeading(time: string | null, fallback: string): string {
  const weekday = storyWeekday(time);
  return `<b>${escapeHtml(storyDayText(time, fallback))}</b>${weekday ? `<span class="day__w">${weekday}요일</span>` : ""}`;
}

/** The clock of a story time under a heading that already names its day. A scene that runs past midnight needs no second date. */
export function storyClock(time: string): string {
  const text = formatStoryTime(time), date = formatStoryTime(time, true);
  if (text === date) return "";
  if (!text.startsWith(`${date} `)) return text;
  const clock = text.slice(date.length + 1);
  const range = clock.match(/^(\d\d:\d\d) – (\d\d\.\d\d) (\d\d:\d\d)$/);
  if (!range) return clock;
  const start = parseStoryTime(time);
  const next = new Date(Date.UTC(start.year ?? 2001, start.month! - 1, start.day! + 1));
  const nextDay = `${String(next.getUTCMonth() + 1).padStart(2, "0")}.${String(next.getUTCDate()).padStart(2, "0")}`;
  return range[2] === nextDay && range[3]! < range[1]! ? `${range[1]}–${range[3]}` : clock;
}
