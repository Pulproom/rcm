import { z } from 'zod';

// Product-owned prose slots for language validation.
// Identity/name/alias, dialogue, sourceQuote, evidence, date and enum slots are absent.
const slots = (prefix: string, fields: readonly string[]) => fields.map(field => `${prefix}.${field}`);
const detail = ['text'] as const;
const observation = ['value', 'description', 'predicateHint', 'predicate', 'promiseKeyHint', 'content', 'amendment', 'statusReason', 'reason', 'notes', 'socialRelation.label', 'support.*.text'] as const;
const draft = [
  ...slots('entities.*', ['notes']),
  ...slots('memories.*', ['title', 'content', 'details.*.text', 'landmarkKinds.*.label']),
  'momentsToReturn.*.text',
];
const state = [
  ...draft,
  ...slots('detailAdditions.*.detail', detail), 'detailAdditions.*.text',
  ...slots('stateObservations.*', observation),
  'relationshipEvents.*.reason', 'relationshipBaselines.*.reason',
  'physicalIntimacy.*.customLabel', 'physicalIntimacy.*.circumstance',
  'decisions.*.reason', 'pairProgress.*.reason', 'seedResolutions.*.reason', 'seedResolutions.*.support.*.text',
  'notes', 'notes.*.what',
];
export const CANONICAL_PROSE_FIELDS = {
  extraction: draft,
  audit: [
    ...slots('detailAdditions.*.detail', detail),
    ...draft.filter(path => path.startsWith('memories.')).map(path => path.replace('memories.', 'memoryAdditions.')),
    'landmarkPatches.*.landmark.label',
    ...slots('observationAdditions.*', observation), ...slots('observationPatches.*.observation', observation),
    ...state.map(path => `additions.${path}`),
  ],
  state: [...state, ...state.map(path => `state.${path}`)],
} as const;
export type CanonicalProseStage = keyof typeof CANONICAL_PROSE_FIELDS;
export const CANONICAL_LANGUAGE_NAMES = { en: 'English', ko: 'Korean', ja: 'Japanese', zh: 'Chinese' } as const;
const CANONICAL_QUOTED_SPANS = /“[^”]*”|‘[^’]*’|「[^」]*」|『[^』]*』|«[^»]*»|"[^"]*"|(?<![\p{L}\p{N}])'[^'\n]+'(?![\p{L}\p{N}])/gu;

export function canonicalProseEntries(value: unknown, stage: CanonicalProseStage): Array<{ path: string; text: string }> {
  if (stage === 'audit' && value && typeof value === 'object' && 'patch' in value) value = value.patch;
  const entries = new Map<string, string>();
  const visit = (current: unknown, segments: string[], path: string) => {
    if (!segments.length) {
      if (typeof current === 'string') entries.set(path, current);
      else if (Array.isArray(current)) current.forEach((item, index) => visit(item, [], `${path}[${index}]`));
      return;
    }
    const [segment, ...rest] = segments;
    if (segment === '*') {
      if (Array.isArray(current)) current.forEach((item, index) => visit(item, rest, `${path}[${index}]`));
    } else if (current && typeof current === 'object' && !Array.isArray(current)) {
      visit((current as Record<string, unknown>)[segment!], rest, path ? `${path}.${segment}` : segment!);
    }
  };
  for (const field of CANONICAL_PROSE_FIELDS[stage]) visit(value, field.split('.'), '');
  return [...entries].map(([path, text]) => ({ path, text }));
}

/** Unicode script membership, not language detection. */
export function canonicalForeignScriptCount(text: string): number {
  return [...text.matchAll(/[\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu)].length;
}

/** Exclude exact registered names and owned punctuation shapes, never infer meaning.
 * Names are matched longest first; parentheses are non-nested and single-line. */
export function maskCanonicalProseSpans(text: string, names: readonly string[] = []): string {
  const registered = [...new Set(names)].filter(Boolean).sort((a, b) => b.length - a.length)
    .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = [...registered, CANONICAL_QUOTED_SPANS.source, /\([^()（）\r\n]*\)|（[^()（）\r\n]*）/.source].join('|');
  return text.replace(new RegExp(pattern, 'gu'), ' ');
}

export const CanonicalScriptIssueSchema = z.object({ path: z.string(), count: z.number().int().positive() });
export type CanonicalScriptIssue = z.infer<typeof CanonicalScriptIssueSchema>;
export const CanonicalLanguageDiagnosticSchema = z.object({
  stage: z.enum(['extraction', 'audit', 'state']), phase: z.enum(['initial', 'retained']),
  fields: z.array(CanonicalScriptIssueSchema),
  reason: z.enum(['repair_structure_changed']).optional(),
});
export type CanonicalLanguageDiagnostic = z.infer<typeof CanonicalLanguageDiagnosticSchema>;

/** Script membership in owned fields only; never a natural-language meaning test.
 * Counts Unicode code points, including supplementary Han ideographs. */
export function inspectCanonicalProse(value: unknown, language: string, stage: CanonicalProseStage, options?: { names?: readonly string[] }): CanonicalScriptIssue[] {
  if (language !== 'en') return [];
  return canonicalProseEntries(value, stage).flatMap(({ path, text }) => {
    const count = canonicalForeignScriptCount(maskCanonicalProseSpans(text, options?.names));
    return count ? [{ path, count }] : [];
  });
}
