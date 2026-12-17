import type { DashboardModel as DashboardData } from './dashboard-model.js';
import { buildAnniversaries, daysSinceFirstMet } from './occasions.js';
import { currentStoryTime } from './dashboard-calendar.js';
import { storyScenes } from './scene-order.js';
import { buildPairs, normalizeName, type PairSummary } from './dashboard-pairs.js';
export type HomePair = {key:string;a:string;b:string;label:string|null;days:number|null;scenes:number;lastScene:string|null};
const text = (value:unknown) => String(value ?? '').trim();
const involves = (memory: any, pair: PairSummary): boolean => {
  const names = (Array.isArray(memory?.participants) ? memory.participants : []).map(text);
  return names.includes(pair.a) && names.includes(pair.b);
};

/** Main relationships for the call sheet: the persona-centred (tier 1) pairs only, persona named first. */
export function buildHomePairs(data: DashboardData): HomePair[] {
  const now = currentStoryTime(data);
  const scenes = storyScenes(data.memories ?? []).filter((memory) => memory.active !== false);
  const persona = normalizeName(data.personaEntity);
  return buildPairs(data, data.personaEntity).filter((pair) => pair.tier === 1).map((pair) => {
    const anniversaries = buildAnniversaries(data, pair, data.viewPreferences?.hiddenAnniversaries ?? []);
    const shared = scenes.filter((memory) => involves(memory, pair));
    const last: any = shared.at(-1);
    const [a, b] = persona && normalizeName(pair.b) === persona ? [pair.b, pair.a] : [pair.a, pair.b];
    return {
      key: pair.key, a, b, label: pair.label,
      days: daysSinceFirstMet(anniversaries, now),
      scenes: shared.length,
      lastScene: last ? text(last.story_time ?? last.storyTime) || null : null,
    };
  });
}

