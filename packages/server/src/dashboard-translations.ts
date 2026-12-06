import type { DashboardModel, DashboardTranslations, MemoryLanguage, TranslationRecord } from '@rcm/shared';
import { dashboardStructuredTranslationRecords, memoryListCacheRecords, memoryTranslationRecords, prepareTranslationSources, shownAsWritten } from '@rcm/shared';
import type { RcmDatabase } from './db.js';
import { lookupTranslations } from './translation-cache.js';
/** Build the same visible records as the plugin, from this response alone. */
export async function dashboardTranslations(db: RcmDatabase, serverInstanceId: string, chatId: string, screen: string, response: any, query: Record<string, string | undefined>): Promise<DashboardTranslations> {
  const sourceLanguage = (db.prepare('SELECT memory_language FROM chats WHERE id=?').get(chatId) as {
    memory_language: MemoryLanguage;
  } | undefined)?.memory_language ?? 'en';
  const value = (key: string, fallback: any) => response.datasets?.[key]?.ok ? response.datasets[key].value : fallback;
  const world = value('world', {});
  const relationships = value('relationships', {});
  const prefs = value('viewPreferences', { personaEntity: null, hiddenAnniversaries: [] });
  const model: DashboardModel & {
    messages: any[];
  } = {
    ...world,
    memories: response.memory ? [response.memory] : value('memories', {}).items ?? [],
    messages: response.messages ?? value('messages', {}).items ?? [],
    relationships: relationships.items ?? [],
    relationshipEvents: response.relationshipEvents ?? relationships.events ?? [],
    physicalIntimacy: response.physicalIntimacy ?? value('physicalIntimacy', {}).items ?? [],
    assertions: world.assertions ?? [], beliefs: world.beliefs ?? [], promises: world.promises ?? [],
    endedAssertions: world.endedAssertions ?? [], endedBeliefs: world.endedBeliefs ?? [], promiseHistory: world.promiseHistory ?? [],
    entities: value('entities', {}).items ?? [], viewPreferences: prefs,
    personaEntity: prefs.personaEntity,
    socialKnowledge: value('socialKnowledge', {}).items ?? [],
    initialCalibration: value('initialCalibration', {}), storySpine: value('storySpine', undefined),
    reconciliationReviews: value('reviews', {}).items ?? [],
    homeView: response.homeView, screenCalendar: response.screenCalendar,
    calendarEvents: value('calendarEvents', {}).items ?? [],
  };
  let records: TranslationRecord[];
  if (screen === 'timeline') {
    records = model.memories.flatMap(memoryListCacheRecords);
    const selected = response.memory ?? model.memories.find(memory => memory.id === response.timelinePage?.reader?.id);
    if (selected) {
      records.push(...memoryTranslationRecords(selected, model));
      const messages = new Map<string, any>(model.messages.map((message: any) => [message.message_id, message]));
      for (const [index, evidence] of (selected.dashboardEvidence?.items ?? []).entries()) {
        const message = messages.get(evidence.messageId ?? '');
        records.push({ kind: 'evidence', itemId: `${selected.id}:evidence:${index}`, text: String(evidence.quote ?? message?.canonical_content ?? message?.content ?? '') });
      }
    }
  }
  else {
    const stateIds = (query.stateIds ?? '').split(',').filter(Boolean);
    const ids = (kind: string) => stateIds.filter(id => id.startsWith(kind + ':')).map(id => id.slice(kind.length + 1));
    records = dashboardStructuredTranslationRecords(model, screen, {
      dailyMemory: response.homeView?.daily?.memory,
      manifest: { memoryIds: (query.translationMemoryIds ?? query.memoryIds ?? '').split(',').filter(Boolean), assertionIds: ids('assertion'), beliefIds: ids('belief'), promiseIds: ids('promise'), stateEvidenceIds: stateIds },
      sentOpen: query.sentOpen === 'true', storyView: query,
      selectedRelationship: query.selectedPair,
      nowMode: query.calendar === 'true' ? 'calendar' : query.nowMode === 'past' ? 'past' : 'now',
      selectedRecord: query.selectedRecord,
      calendarView: query.calendar === 'true' ? {
        year: query.year ? Number(query.year) : undefined,
        month: query.month ? Number(query.month) : undefined,
        selectedDate: query.selectedDate,
      } : undefined,
    });
  }
  const sources = records.filter(record => record.text).map(record => ({ ...record, serverInstanceId, chatId, sourceLanguage })).filter(record => !shownAsWritten(record));
  const prepared = await prepareTranslationSources(sources);
  const keys = [...new Set(prepared.map(item => item.key))];
  const items = lookupTranslations(db, keys, false);
  const hits = new Set(items.map(item => item.key));
  return { items, missingKeys: keys.filter(key => !hits.has(key)) };
}
