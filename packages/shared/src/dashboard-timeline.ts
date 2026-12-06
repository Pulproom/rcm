import { orderStoryMemories, isScene } from './scene-order.js';
import { isRecognitionMemory } from './memory-origin.js';
import { formatStoryTime } from './story-time.js';
const memoryTypeLabels:Record<string,string>={episode:'장면',event:'사건',promise:'약속',detail:'세부',memory:'기억',belief:'인식',secret:'비밀'};
export const timelineMemoryKindLabel=(memory:any):string=>memory.episode?.resolution==='group' ? '통합 에피소드' : memoryTypeLabels[memory.type] ?? memory.type ?? '기억';
/** The text nodes of the existing row, including display-mode original marks. */
export function timelineRowSearchText(memory:any,number:number|undefined,display:'en'|'ko',translations:ReadonlyMap<string,string>,mixed=false):string {
  const shown=(text:unknown,key:string)=>display==='en' ? String(text ?? '') : translations.get(key) || `${String(text ?? '')}원문`;
  const location=(memory.locations ?? []).map((text:unknown,index:number)=>({text,index})).find((item:{text:unknown})=>String(item.text ?? '').trim());
  const place=location ? shown(location.text,`${memory.id}:location:${location.index}`) : '';
  const slug=number ? [`S#${number}`,place].filter(Boolean).join(' · ') : timelineMemoryKindLabel(memory);
  const time=memory.story_time ?? memory.storyTime;
  const start=memory.source_ordinal,end=memory.source_end_ordinal;
  const range=start==null && end==null ? '' : (()=>{const a=Math.min(start ?? end,end ?? start)+1,b=Math.max(start ?? end,end ?? start)+1;return a===b ? `#${a}` : `#${a}–${b}`;})();
  return `${mixed ? '언어 섞임' : ''}${slug}${time ? formatStoryTime(time) : ''}${range}${shown(memory.title,`${memory.id}:title`)}${shown(memory.content,`${memory.id}:content`)}`.toLocaleLowerCase();
}
export interface TimelineRow {id:string;memoryKey?:unknown;memory_key?:unknown;recognitionOnly?:unknown;active?:boolean;landmark?:boolean;bookmarked?:boolean;pinned?:boolean;alwaysInject?:boolean;story_time?:string|null;storyTime?:string|null;capsule_parent_id?:string|null;[key:string]:any}
export interface TimelineReadView {query?:string;landmarkOnly:boolean;bookmarkedOnly:boolean;pinnedOnly:boolean;alwaysInjectOnly:boolean;includeInactive:boolean;sortOrder?:string}
export function filterTimelineMemories<T extends TimelineRow>(memories: T[], view: Pick<TimelineReadView, "landmarkOnly" | "bookmarkedOnly" | "pinnedOnly" | "alwaysInjectOnly" | "includeInactive">): T[] {
  const filtered = memories.filter((memory) => !isRecognitionMemory(memory)
    && (view.includeInactive || memory.active !== false)
    && (!view.landmarkOnly || Boolean(memory.landmark))
    && (!view.bookmarkedOnly || Boolean(memory.bookmarked))
    && (!view.pinnedOnly || Boolean(memory.pinned))
    && (!view.alwaysInjectOnly || Boolean(memory.alwaysInject)));
  return orderStoryMemories(filtered, memories.filter(isScene));
}

export function timelineMemoryView<T extends TimelineRow>(memories: T[], view: TimelineReadView): { matching: T[]; topLevel: T[] } {
  const sort = view.sortOrder === "ascending" ? 1 : -1;
  const undated = (memory: T): number => Number(!String(memory?.story_time ?? memory?.storyTime ?? "").trim());
  const ordered = (items: T[]) => {
    const sorted = orderStoryMemories(items, memories.filter(isScene));
    return (sort < 0 ? sorted.reverse() : sorted).sort((left, right) => undated(left) - undated(right));
  };
  const matching = ordered(filterTimelineMemories(memories, view));
  const matchingIds = new Set(matching.map((memory) => memory.id));
  const matchingParents = new Set(matching.map((memory) => memory.capsule_parent_id).filter(Boolean));
  const topLevel = ordered(filterTimelineMemories(
    memories.filter((memory) => !memory.capsule_parent_id && (matchingIds.has(memory.id) || matchingParents.has(memory.id))),
    { ...view, landmarkOnly: false, bookmarkedOnly: false, pinnedOnly: false, alwaysInjectOnly: false },
  ));
  return { matching, topLevel };
}

