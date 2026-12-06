import { buildHomePairs } from './dashboard-home-pairs.js';
import { buildNowPage, overduePromiseEntries } from './dashboard-now.js';
import { dailyMemoryCandidates, dailyMemoryKey } from './daily-memory.js';
import { resolveCalendarAnchor, buildMonthCalendarModel, buildUpcomingCalendarEntries } from './dashboard-calendar.js';
import { sceneNumbers, storyScenes } from './scene-order.js';
import { dashboardHomeMemory } from './dashboard-home.js';
import type { DashboardModel } from './dashboard-model.js';

/** Only the displayed pick crosses the wire. Other picks remain available by offset. */
export function buildDashboardHomeView(data: DashboardModel, times: Array<{id:string;ordinal:number;time:number}>, chatId:string,
  now:Date, timeZone:string, offset=0, requestedIds:readonly string[]=[]) {
  const scenes = storyScenes(data.memories);
  const numbers = sceneNumbers(data.memories);
  const candidates = dailyMemoryCandidates(data,times,chatId,now,timeZone);
  const daily = candidates.length ? candidates[offset % candidates.length]! : null;
  const recent = scenes.filter(memory=>memory.active !== false).slice(-4).reverse();
  const anchor = resolveCalendarAnchor(data);
  const calendar = buildMonthCalendarModel(data,anchor.year,anchor.month,anchor.asOfIso,new Map(),'en');
  const upcoming = buildUpcomingCalendarEntries(data,anchor.asOfIso,new Map(),'en').slice(0,3);
  const nowPage = buildNowPage(data,data.personaEntity,'promise','recent');
  const due = overduePromiseEntries(nowPage).map(entry=>entry.row);
  const ids = new Set([...recent.map(memory=>String(memory.id)),...(daily ? [String(daily.memory.id)] : []),...requestedIds]);
  const memories: any[] = data.memories.filter(memory=>ids.has(String(memory.id)))
    .map(memory=>({...dashboardHomeMemory(memory),sceneNumber:numbers.get(String(memory.id))}));
  return {
    memories,
    homeView: {
      daily: daily ? {...daily,memory:memories.find(memory=>memory.id === daily.memory.id)} : null,
      dailyKey:dailyMemoryKey(chatId,now),candidateCount:candidates.length, recentIds:recent.map(memory=>memory.id), sceneCount:scenes.length,
      stateCount:data.assertions.length+data.promises.filter(item=>item.status === 'open').length,
      pairs:buildHomePairs(data), dueCount:due.length,dueRows:due.slice(0,1),
      attention:nowPage.pendingAttention,
    },
    // The home mini calendar renders dots and counts, not every scene title.
    screenCalendar: {anchor,hasEvents:Boolean(data.calendarEvents?.length), entries:[...calendar.entriesByDate].map(([date,entries])=>[date,
      [...new Map(entries.map(entry=>[entry.kind,{kind:entry.kind,date}])).values()]]),
      counts:Object.fromEntries([...calendar.entriesByDate].map(([date,entries])=>[date,entries.length])),
      scenes:[...calendar.scenesByDate.keys()].map(date=>[date,[{id:'',no:0,titleHtml:'',time:''}]]),upcoming},
  };
}
