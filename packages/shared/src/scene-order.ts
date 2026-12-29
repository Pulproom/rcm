import { isRecognitionMemory } from "./memory-origin.js";
import { parseStoryTime } from "./story-time.js";

/**
 * Decide precision for the entire day before sorting. Pairwise clock/source
 * fallback is not transitive when a date-only scene sits between timed scenes.
 * Pass the full context when ordering a filtered view so S# stays consistent.
 */
export function orderStoryMemories<T>(memories: T[], context: readonly any[] = memories): T[] {
  if (memories.length && memories.every((memory:any)=>Number.isFinite(memory?.dashboardOrder))) return [...memories].sort((left:any,right:any)=>left.dashboardOrder-right.dashboardOrder);
  if (memories.length && memories.every((memory:any)=>Number.isFinite(memory?.sceneNumber))) return [...memories].sort((left:any,right:any)=>left.sceneNumber-right.sceneNumber);
  const number = (value: unknown): number => value == null || value === "" || !Number.isFinite(Number(value)) ? Number.MAX_SAFE_INTEGER : Number(value);
  const describe = (memory: any) => {
    const raw = String(memory?.story_time ?? memory?.storyTime ?? "").trim();
    const time = parseStoryTime(raw || String(memory?.story_time_normalized ?? memory?.storyTimeNormalized ?? ""));
    const date = [number(time.year), number(time.season ?? time.month), number(time.day)];
    const calendar = time.calendar === "unknown" ? "~unknown" : `${time.calendar}:${time.calendarKey ?? ""}`;
    return { memory, time, date, calendar, day: JSON.stringify([calendar, ...date]) };
  };
  const descriptions = context.map(describe);
  // A single fallback for the context keeps the ordering transitive across era changes.
  const calendars = new Set(descriptions.map(item => item.time.calendarKey).filter(Boolean));
  const sourceOnly = calendars.size > 1 && descriptions.some(({ time }) => time.calendar === "era" || time.calendar === "season");
  const precision = (item: ReturnType<typeof describe>) => item.time.minute !== undefined ? "clock" : item.time.daypartRank !== undefined ? "daypart" : "date";
  const dayPrecision = new Map<string, string>();
  for (const item of descriptions) {
    const current = dayPrecision.get(item.day), incoming = precision(item);
    dayPrecision.set(item.day, current && current !== incoming ? "mixed" : incoming);
  }
  return (context === memories ? descriptions : memories.map(describe)).sort((a, b) => {
    const byDate = sourceOnly ? 0 : Number(a.time.calendar === "unknown") - Number(b.time.calendar === "unknown")
      || a.calendar.localeCompare(b.calendar) || a.date[0]! - b.date[0]! || a.date[1]! - b.date[1]! || a.date[2]! - b.date[2]!;
    if (byDate) return byDate;
    const mode = sourceOnly || a.time.day === undefined ? undefined : dayPrecision.get(a.day);
    const byClock = mode === "clock" ? number(a.time.minute) - number(b.time.minute)
      : mode === "daypart" ? number(a.time.daypartRank) - number(b.time.daypartRank) : 0;
    const left: any = a.memory, right: any = b.memory;
    return byClock || number(left?.source_ordinal ?? left?.sourceOrdinal) - number(right?.source_ordinal ?? right?.sourceOrdinal)
      || number(left?.created_revision ?? left?.updated_revision ?? left?.updated_at) - number(right?.created_revision ?? right?.updated_revision ?? right?.updated_at)
      || (sourceOnly ? 0 : String(left?.id ?? "").localeCompare(String(right?.id ?? "")));
  }).map(item => item.memory);
}

/** A scene is an episode memory; capsule children and standalone recognition are not scenes. */
export const isScene = (memory: any): boolean =>
  Boolean(memory) && memory.type === "episode" && !memory.capsule_parent_id && !isRecognitionMemory(memory);

/** Scenes in story order. */
export const storyScenes = (memories: any[]): any[] => orderStoryMemories(memories.filter(isScene));

/** Chronological scene numbers (S#n), stable across screens. */
export function sceneNumbers(memories: any[]): Map<string, number> {
  if(memories.some(memory=>Object.hasOwn(memory,"sceneNumber"))) return new Map(memories.filter(memory=>memory.sceneNumber != null).map(memory=>[String(memory.id),Number(memory.sceneNumber)]));
  return new Map(storyScenes(memories).map((memory, index) => [String(memory.id), index + 1]));
}
