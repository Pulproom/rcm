import type { MemoryLanguage } from './index.js';
/** Network read limit. SQLite reads and cache writes remain in groups of 500. */
export const TRANSLATION_LOOKUP_LIMIT = 4096;
export interface TranslationSource {
  serverInstanceId: string;
  chatId: string;
  kind: string;
  itemId: string;
  text: string;
  sourceLanguage: MemoryLanguage;
  scene?: {
    memoryId: string;
    participants: string[];
    relationships: string[];
    storyOrder?: number;
  };
  dialogue?: {
    speaker: string;
  };
}
export type TranslationRecord = Pick<TranslationSource, 'kind' | 'itemId' | 'text' | 'scene' | 'dialogue'>;
export interface CachedTranslation {
  key: string;
  translated: string;
  provider?: string;
  model?: string;
}
export interface DashboardTranslations {
  items: CachedTranslation[];
  missingKeys: string[];
}
export function translationCacheKey(record: {
  serverInstanceId: string;
  chatId: string;
  kind: string;
  itemId: string;
  sourceHash: string;
  sourceLanguage: string;
  targetLanguage: string;
  provider?: string;
}): string {
  return [record.serverInstanceId, record.chatId, record.kind, record.itemId, record.sourceHash, record.sourceLanguage, record.targetLanguage].join('\u001f');
}
export async function translationSourceHash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
export async function prepareTranslationSources<T extends TranslationSource>(records: T[]): Promise<Array<{
  source: T;
  sourceHash: string;
  key: string;
}>> {
  return Promise.all(records.map(async (source) => {
    const sourceHash = await translationSourceHash(source.text);
    return { source, sourceHash, key: translationCacheKey({ ...source, sourceHash, targetLanguage: 'ko' }) };
  }));
}
// Source script policy, shared by screen attachments and visible on-demand work.
export const shownAsWritten = (record: Pick<TranslationSource, 'kind' | 'text' | 'sourceLanguage'>): boolean => record.sourceLanguage === 'ko' || ['evidence', 'dialogue'].includes(record.kind) && /\p{Script=Hangul}/u.test(record.text);
