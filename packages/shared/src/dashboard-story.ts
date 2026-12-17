import { storyReaderGroupKey as storyGroupKey } from "./reference-translation.js";
export const storyStartOrder = (left: any, right: any): number => {
  const ordinal = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : Number.MAX_SAFE_INTEGER;
  return ordinal(left?.startOrdinal) - ordinal(right?.startOrdinal) || ordinal(left?.endOrdinal) - ordinal(right?.endOrdinal);
};

/** Only segments are acts. Number them once across the story, before grouping into parts. */
export function storyGroups(spine: any): Array<{ group: any; key: string; partKey: string | null; number: number }> {
  const nested = (spine?.arcs ?? []).flatMap((arc: any, arcIndex: number) => {
    const partKey = storyGroupKey(arc, `arc-${arcIndex}`);
    return (arc.segments ?? []).map((group: any, index: number) => ({ group, key: storyGroupKey(group, `${partKey}:segment-${index}`), partKey }));
  });
  const current = (spine?.currentProgress ?? []).map((group: any, index: number) => ({ group, key: storyGroupKey(group, `current-${index}`), partKey: null }));
  return [...nested, ...current].sort((left, right) => storyStartOrder(left.group, right.group) || left.key.localeCompare(right.key))
    .map((item, index) => ({ ...item, number: index + 1 }));
}


type StorySeason = { key: string; part: any | null; acts: ReturnType<typeof storyGroups> };

/** A long story reads as a series: parts are seasons in story order, and the acts no part has taken yet form the running season after them. */
export function storySeasons(spine: any): StorySeason[] {
  const groups = storyGroups(spine);
  const parts = [...(spine?.arcs ?? [])].sort(storyStartOrder).map((part) => {
    const key = storyGroupKey(part, `arc-${(spine.arcs ?? []).indexOf(part)}`);
    return { key, part, acts: groups.filter((item) => item.partKey === key) };
  });
  const running = groups.filter((item) => item.partKey === null);
  return [...parts, ...(running.length ? [{ key: "running", part: null, acts: running }] : [])];
}

/** Each act's season and its number inside that season; acts restart at 1 in every season. */
export function storyActPlaces(spine: any): Map<string, { season: number; act: number }> {
  const places = new Map<string, { season: number; act: number }>();
  storySeasons(spine).forEach((season, seasonIndex) => season.acts.forEach((item, act) => places.set(item.key, { season: seasonIndex, act })));
  return places;
}

/** The season and act on screen, always a coherent pair: a chosen season shows its own act (its latest when the chosen act is elsewhere, none when it is empty); otherwise the chosen act brings its season, and the running act is the default. */
export function storySelection(spine: any, view: { selectedGroupId?: string; selectedPart?: string }) {
  const seasons = storySeasons(spine);
  const requested = seasons.findIndex((item) => item.key === view.selectedPart);
  const owner = seasons.findIndex((item) => item.acts.some((act) => act.key === view.selectedGroupId));
  const seasonIndex = requested >= 0 ? requested : owner >= 0 ? owner : seasons.length - 1;
  const season = seasons[seasonIndex];
  const act = season?.acts.find((item) => item.key === view.selectedGroupId) ?? season?.acts.at(-1);
  return { seasons, seasonIndex, season, act };
}


import { orderStoryMemories, isScene, storyScenes, sceneNumbers } from "./scene-order.js";
import { isRecognitionMemory } from "./memory-origin.js";
import { formatStoryTime } from "./story-time.js";
/** An act's linked memories in story order (capsule children and initial calibration excluded). */
export const actScenes = (group: any, memories: any[]): any[] => {
  const ids = new Set((group?.linkedMemoryIds ?? []).map(String));
  return orderStoryMemories(memories.filter((memory) => memory && ids.has(String(memory.id)) && !memory.capsule_parent_id && !isRecognitionMemory(memory)), memories.filter(isScene));
};

/** Up to `count` frames for an act strip: landmarks first, then scenes with dialogue spread across the act, shown in story order. */
export function pickFrames(scenes: any[], count: number): any[] {
  const landmarks = scenes.filter((memory) => memory.landmark);
  const spoken = scenes.filter((memory) => !memory.landmark && Array.isArray(memory.keyDialogues) && memory.keyDialogues.some((line: any) => String(line?.text ?? "").trim()));
  const rest = scenes.filter((memory) => !landmarks.includes(memory) && !spoken.includes(memory));
  const spread = (items: any[], n: number) => n <= 0 ? [] : items.length <= n ? items : Array.from({ length: n }, (_, index) => items[Math.floor(index * items.length / n)]);
  const chosen = [...landmarks.slice(0, count)];
  chosen.push(...spread(spoken, count - chosen.length));
  chosen.push(...spread(rest, count - chosen.length));
  const order = new Map(scenes.map((memory, index) => [memory, index]));
  return chosen.sort((left, right) => (order.get(left) ?? 0) - (order.get(right) ?? 0));
}

export function storySceneSpan(scenes:any[],numbers:ReadonlyMap<string,number>):string {
  const nos=scenes.map(memory=>numbers.get(String(memory.id))).filter((no):no is number=>Number.isFinite(no));
  const dates=scenes.map(memory=>(memory.story_time ?? memory.storyTime) ? formatStoryTime(memory.story_time ?? memory.storyTime,true):null).filter((date):date is string=>Boolean(date));
  const span=(first:string,last:string)=>first===last?first:`${first}–${last}`;
  return [nos.length?`S#${span(String(Math.min(...nos)),String(Math.max(...nos)))}`:'',dates.length?span(dates[0]!,dates[dates.length-1]!):''].filter(Boolean).join(' · ');
}
export function buildStoryScreen(memories:any[],spine:any,view:{selectedGroupId?:string;selectedPart?:string}) {
  const selection=storySelection(spine,view),groups=storyGroups(spine),numbers=sceneNumbers(memories),ids=new Set<string>();
  const acts=Object.fromEntries(groups.map(item=>{
    const scenes=actScenes(item.group,memories);
    const spoken=pickFrames(scenes,3).find(memory=>(memory.keyDialogues ?? []).some((line:any)=>String(line.text ?? '').trim()));
    const poster=spoken ?? scenes[0];
    if(selection.season?.acts.some(act=>act.key===item.key) && poster)ids.add(poster.id);
    if(item.key===selection.act?.key)for(const scene of scenes)ids.add(scene.id);
    return [item.key,{count:scenes.length,span:storySceneSpan(scenes,numbers),date:scenes.map(memory=>memory.story_time?formatStoryTime(memory.story_time,true):null).find(Boolean)}];
  }));
  const seasons=Object.fromEntries(selection.seasons.map(season=>[season.key,storySceneSpan(season.acts.flatMap(act=>actScenes(act.group,memories)),numbers).split(' · ')[0] ?? '']));
  return {ids,summary:{sceneCount:storyScenes(memories).length,acts,seasons}};
}
