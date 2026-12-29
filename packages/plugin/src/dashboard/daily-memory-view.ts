import { quoteDialogue } from "../dialogue-quotes.js";
import { memoryLocationTranslationRecords } from "../translation.js";
import { holidayForStoryDate } from "./holidays.js";
import { birthdayMark, holidayMark } from "./holiday-view.js";
import { memoryStoryTime, parseStoryTime, formatStoryTime } from "@rcm/shared";
import { escapeHtml, btn, icon } from "./film/ui.js";
import { relativePlayTime, type DailyMemory } from "./daily-memory.js";

/** The copy callback shares the timeline's title/dialogue/landmark translation keys. */
export function renderDailyMemory(pick: DailyMemory | null, sceneNo: number,
  copy: (text: string, key: string, format?: (text: string) => string) => string, now: Date): string {
  if (!pick) return "";
  const memory = pick.memory;
  const index = (memory.keyDialogues ?? []).findIndex((line: any) => String(line.text ?? "").trim());
  const dialogue = index < 0 ? null : memory.keyDialogues[index];
  const speaker = String(dialogue?.speaker ?? "");
  const line = dialogue ? copy(String(dialogue.text), `${memory.id}:dialogue:${index}`, quoteDialogue) : copy(String(memory.title), `${memory.id}:title`);
  const location = memoryLocationTranslationRecords(memory)[0];
  const place = location ? copy(location.text, location.itemId) : "";
  const storyTime = memoryStoryTime(memory);
  // Real play time only when the reason is a real-date anniversary; otherwise speak in the story's own clock,
  // so "63일 전" never sits next to a smaller story D+ and reads like a contradiction.
  const realDate = pick.reason === "year" || pick.reason === "month" || pick.reason === "week";
  const relative = realDate ? relativePlayTime(pick.playedAt, now) : undefined;
  const storyClock = typeof pick.storyDay === "number" ? (pick.storyDay > 0 ? `처음 만난 지 D+${pick.storyDay}` : pick.storyDay === 0 ? "처음 만난 날" : "")
    : (storyTime ? `이야기 속 ${formatStoryTime(storyTime)}` : "");
  const time = relative || storyClock;
  // A curated card tone per scene (stable for that scene), not the people's colours: those vary too much to always sit well on the home.
  let toneHash = 2166136261;
  for (const char of String(memory.id ?? "")) toneHash = Math.imul(toneHash ^ char.codePointAt(0)!, 16777619) >>> 0;
  const style = ` data-tone="${toneHash % 6}"`;
  const holiday = holidayForStoryDate(parseStoryTime(storyTime));
  // One pill says why this scene is here. An archive pick has no reason of its own, so its day speaks instead.
  const occasion = pick.birthday ? birthdayMark([pick.birthday.person])
    : pick.reason === "holiday" && holiday ? holidayMark({ ...holiday, label: pick.label })
      : pick.reason === "archive" ? birthdayMark(pick.birthdays ?? []) || holidayMark(holiday) : "";
  const reason = occasion || `<div class="daily-memory__reason">${pick.anniversary ? `${escapeHtml(pick.anniversary.label)} 그날` : escapeHtml(pick.label)}</div>`;
  // A line alone rarely says which scene it is; a title standing in for the line is not repeated.
  const scene = dialogue && String(memory.title ?? "").trim() ? `<p class="daily-memory__scene">${copy(String(memory.title), `${memory.id}:title`)}</p>` : "";
  // The whole card opens the scene: one stretched button keeps it a single keyboard stop with a real name.
  const open = `<button type="button" class="daily-memory__hit" data-action="open-timeline-memory" data-memory-id="${escapeHtml(String(memory.id))}" aria-label="${escapeHtml(`장면 열기 · S#${sceneNo}`)}"></button>`;
  return `<section class="daily-memory daily-memory--phone" aria-label="오늘의 추억">
    <div class="daily-memory__heading"><h2>오늘의 추억</h2>${btn("다른 추억 ›", { kind: "quiet", action: "next-daily-memory", hit: true })}</div>
    <article class="daily-memory__card"${style}>
      <div class="daily-memory__top">${reason}${icon("chevron")}</div>
      <div class="daily-memory__body"><blockquote>${line}</blockquote>${speaker ? `<p class="daily-memory__speaker">— ${escapeHtml(speaker)}</p>` : ""}${scene}</div>
      <div class="daily-memory__foot"><span class="daily-memory__meta">${[`S#${sceneNo}`, place].filter(Boolean).join(" · ")}</span><span>${escapeHtml(time)}</span></div>
      ${open}
    </article>
  </section>`;
}
