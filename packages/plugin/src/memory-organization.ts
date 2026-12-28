import { createCompressionState, compressionPanel, segments } from "./dashboard/compression-view.js";
import { parseStoryTime, sceneNumbers, contiguousSourceRangeSelection, type MemoryGroupingResult } from '@rcm/shared';
import { displayText } from './translation.js';
import type { TranslationDisplay } from './types.js';
import { btn, cells, empty, escapeHtml, fold, icon, menu, notice, row } from './dashboard/film/ui.js';

export interface OrganizationRange {
  id: string; startOrdinal: number; endOrdinal: number; sourceMessageIds: string[]; eligible: boolean;
  sourceOrdinals?: number[];
  reason: string | null; excerpt: string; rawTokens: number; memoryIds: string[]; groupIds: string[];
  memoryExcluded?: boolean; canExclude?: boolean; exclusionReason?: string | null;
  selectable?: boolean;
  additionEligible?: boolean;
}
export interface OrganizationData { ranges: OrganizationRange[]; groups: any[]; regenerations: any[]; additions?: any[]; legacyHolds?: Array<{ id: string }> }
export interface AdditionSource { id: string; role: string; content: string | null; ordinal: number; additionReason?: string | null; translatedContent?: string }
export interface AdditionView { rangeIds: string[]; startOrdinal: number; endOrdinal: number; messages: AdditionSource[]; selectedIds: string[]; request: string;
  submission?: {key:string;body:string};
  estimate?: { rawTokens: number; initialCalls: number; note: string }; estimating?: boolean; origin?: 'detail' | 'selection' }
export interface OrganizationView {
  tab: "organize"|"compress";
  compressSubTab: "auto"|"manual"|"list";
  compression: ReturnType<typeof createCompressionState>;
  open: boolean; selection: string[]; focusedId: string; highlightedIds: string[]; mobileDetail: boolean;
  candidateId: string; detail?: { id: string; memories?: any[]; messages: Array<{ id: string; role: string; content: string | null; ordinal: number; translatedContent?:string }> };
  data: OrganizationData; error?: string; errorReport?: string; busy?: boolean;
  addition?: AdditionView; search?: string; searchStatus?: string; jump?: string;
  keepLostItemIds: Record<string, string[]>;
}
export type OrganizationTranslations = ReadonlyMap<string, string>;
export const createOrganizationView = (): OrganizationView => ({ open: false, tab:"organize", compressSubTab:"auto", compression:createCompressionState(), selection: [], focusedId: '', highlightedIds: [], mobileDetail: false,
  candidateId: '', keepLostItemIds: {}, data: { ranges: [], groups: [], regenerations: [] } });
const html = escapeHtml;
const number = (value: number): string => Math.round(value).toLocaleString('ko-KR');
const action = (name: string, label: string, id = '', disabled = false, primary = false) => btn(label, { kind: primary ? 'primary' : 'secondary', action: name, data: { id }, disabled });
const rangeLabel = (range: OrganizationRange) => range.startOrdinal === range.endOrdinal ? `메시지 ${range.startOrdinal + 1}` : `메시지 ${range.startOrdinal + 1}–${range.endOrdinal + 1}`;

export function toggleOrganizationRange(ranges: OrganizationRange[], selected: string[], id: string): string[] {
  const range = ranges.find((row) => row.id === id);
  if (!range || !(range.selectable ?? range.eligible)) throw new Error(range?.reason ?? '선택할 수 없는 구간이에요.');
  const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
  if (!contiguousSourceRangeSelection(ranges, next)) throw new Error('연속된 구간을 선택해 주세요. 중간 구간은 건너뛸 수 없어요.');
  return ranges.filter((row) => next.includes(row.id)).map((row) => row.id);
}

/** Include intermediate visible ranges when a memory has evidence in several batches. */
export function organizationMemoryRanges(ranges: OrganizationRange[], memoryId: string): string[] {
  const positions = ranges.flatMap((range, index) => range.memoryIds.includes(memoryId) ? [index] : []);
  return positions.length ? ranges.slice(positions[0], positions.at(-1)! + 1).filter(range => !range.memoryExcluded).map(range => range.id) : [];
}

export function organizationJumpRange(ranges: OrganizationRange[], number: number): string | undefined {
  return ranges.find(range => range.startOrdinal <= number - 1 && range.endOrdinal >= number - 1)?.id;
}

export function compareOrganizationMemories(before: any[], after: any[]) {
  const identity = (memory: any) => memory.key ?? memory.id;
  const left = new Map(before.map((memory) => [identity(memory), memory]));
  const right = new Map(after.map((memory) => [identity(memory), memory]));
  const summary = (memory: any) => JSON.stringify([memory.title, memory.content, memory.details ?? [], memory.keyDialogues ?? memory.dialogues ?? [], memory.knownBy ?? memory.known_by_json]);
  return {
    before: before.map((memory) => ({ ...memory, comparison: !right.has(identity(memory)) ? '제외' : summary(memory) === summary(right.get(identity(memory))) ? '유지' : '변경 전' })),
    after: after.map((memory) => ({ ...memory, comparison: !left.has(identity(memory)) ? '추가' : summary(memory) === summary(left.get(identity(memory))) ? '유지' : '변경 후' })),
  };
}

function memoryList(memories: any[], translations: OrganizationTranslations = new Map(), display: TranslationDisplay = 'en'): string {
  const copy = (memory: any, field: 'title' | 'content') => displayText(String(memory[field] ?? ''), translations.get(`${memory.id}:${field}`), display);
  if (!memories.length) return '<p class="sub">기억이 없어요.</p>';
  return `<div class="org-mems">${memories.map((memory) => {
    const details = (memory.details ?? []).filter((detail:any)=>!detail.hidden);
    const lines = memory.keyDialogues ?? memory.dialogues ?? [];
    const detailFold = details.length ? fold('세부', details.map((detail: any) => `<p>${displayText(String(detail.text ?? ''), detail.userEdited ? undefined : translations.get(`${memory.id}:detail:${detail.id}`), display)}${detail.sourceNumbers?.length ? `<span class="sub"> · 메시지 ${detail.sourceNumbers.join(', ')}</span>` : ''}</p>`).join(''), { count: details.length }) : '';
    const lineFold = lines.length ? fold('보존된 대사', lines.map((quote: any, index: number) => `<p class="quote"><b>${html(quote.speaker)}</b> ${displayText(String(quote.text ?? ''), translations.get(`${memory.id}:dialogue:${index}`), display)}</p>`).join(''), { count: lines.length }) : '';
    return `<article class="org-mem">${memory.comparison ? `<div class="lab">${html(memory.comparison)}</div>` : ''}<h4>${copy(memory, 'title')}</h4>${memory.sourceNumbers?.length ? `<p class="sub">근거 · 메시지 ${memory.sourceNumbers.join(', ')}</p>` : ''}<p>${copy(memory, 'content')}</p>${detailFold}${lineFold}</article>`;
  }).join('')}</div>`;
}
function groupingResult(result: MemoryGroupingResult): string {
  const review = result.reviewItems.length
    ? `<div class="msg msg--warning"><span class="msg__icon">${icon('alert')}</span><div><strong>함께 확인할 내용</strong><ul>${result.reviewItems.map((item) => `<li>${html(item.reason)}</li>`).join('')}</ul></div></div>`
    : '';
  return `<h4>${html(result.title)}</h4>${result.sections.map((section) => `<article class="org-mem"><h4>${html(section.title)}</h4><p>${html(section.summary)}</p></article>`).join('')}${review}`;
}
function canonicalStates(values: any[], sourceNumbers?: Map<string, number>, hideEmpty = false): string {
  const fields = [['relationshipEvents','관계 변화'],['assertions','사실'],['beliefs','믿음'],['promises','약속'],['physicalIntimacy','친밀 기록'],['socialKnowledge','인식'],['relationshipBaselines','관계 기준']] as const;
  return fields.map(([key, label]) => {
    const entries = values.flatMap((value) => value[key] ?? []);
    if (hideEmpty && !entries.length) return '';
    const items = entries.map((item: any) => `<li>${html([item.holder, item.subject, item.predicate, item.value, item.polarity, item.promisor, item.promisee, item.from, item.to, item.participantA, item.participantB, item.act, item.customLabel, item.reason, item.content, item.status, item.level, ...(item.participants ?? []), ...(item.knownAs ?? []), ...(item.addressTerms ?? []), ...(item.changes ?? []).map((change: any) => `${change.axis}: ${change.effect} (${change.impact})`)].filter(Boolean).join(' · '))}${sourceNumbers ? `<span class="sub"> · 메시지 ${[...new Set((item.evidence ?? []).map((e: any) => sourceNumbers.get(e.messageId)).filter(Boolean))].join(', ')}</span>` : ''}</li>`).join('');
    return fold(label, `<ul class="org-states">${items}</ul>`, { count: entries.length });
  }).join('');
}
const ITEM_KIND: Record<string, string> = {
  memory: '장면', detail: '세부', dialogue: '대사', assertion: '사실', belief: '믿음', promise: '약속',
  relationship_event: '관계 변화', social_knowledge: '인지', physical_milestone: '스킨십', landmark: '기념일', pair_progress: '진도',
};

/** One grounded item: kind, its own words, and where it came from. Ranges arrive 0-based. */
function diffItemBody(item: any, view: any): string {
  const kind = ITEM_KIND[item.kind] ?? item.kind;
  const start = view?.source?.startOrdinal, end = view?.source?.endOrdinal;
  const where = Number.isInteger(start) ? (start === end || !Number.isInteger(end) ? `메시지 ${start + 1}` : `메시지 ${start + 1}–${end + 1}`) : '';
  const meta = [where, item.reason === 'new_card_shape' ? '새 카드 형식' : '', view?.manualEdited ? '직접 고친 기록' : '', item.accessChanged ? '아는 사람이 달라짐' : ''].filter(Boolean);
  return `<span class="rdiff__kind">${html(kind)}</span><span class="rdiff__text">${html(view?.text ?? '')}</span>${meta.length ? `<span class="rdiff__meta">${meta.map(html).join(' · ')}</span>` : ''}`;
}

/** Item-level view of a canonical regeneration: what survives, what changes, and which grounded losses the owner can keep. */
function regenerationItemDiff(run: any, selected: string[]): string {
  const items: any[] = Array.isArray(run?.preview?.itemDiff) ? run.preview.itemDiff : [];
  if (!items.length) return '';
  const by = (status: string) => items.filter((item) => item.status === status);
  const lost = by('lost'), changed = by('changed'), review = by('review'), added = by('new'), kept = by('kept');
  const tally = [['사라짐', lost.length, 'lost'], ['바뀜', changed.length, 'changed'], ['확인 필요', review.length, 'review'], ['새로 생김', added.length, 'new'], ['그대로', kept.length, 'kept']]
    .filter(([, n]) => Number(n) > 0).map(([label, n, tone]) => `<span class="rdiff__tally rdiff__tally--${tone}"><b>${n}</b>${label}</span>`).join('');
  const lostList = lost.length ? `<p class="rdiff__lead">새 결과에는 없는 기록이에요. 남길 것을 고르면 원래 근거 그대로 지켜요.</p><ul class="rdiff__list">${lost.map((item) => `<li><label class="rdiff__item${item.canKeep ? '' : ' is-locked'}"><input type="checkbox" name="keep-lost" value="${html(item.id)}"${item.canKeep && selected.includes(item.id) ? ' checked' : ''}${item.canKeep ? '' : ' disabled'}><span class="rdiff__body">${diffItemBody(item, item.before)}${item.canKeep ? '' : '<span class="rdiff__meta">원문이 바뀌어 남길 수 없어요</span>'}</span></label></li>`).join('')}</ul>` : '';
  const pair = (item: any) => `<li class="rdiff__pair"><div class="rdiff__body">${diffItemBody(item, item.before)}</div>${item.after ? `<div class="rdiff__body rdiff__after">${icon('arrow-right')}<span class="rdiff__text">${html(item.after.text ?? '')}</span></div>` : ''}${item.changes?.length ? fold('카드 안의 변경', regenerationItemDiff({id:`${run.id}:${item.id}`,preview:{itemDiff:item.changes}}, selected), {count:item.changes.length,preserveKey:`rdiff-shape:${run.id}:${item.id}`}) : ''}</li>`;
  const changedFold = changed.length ? fold('바뀌는 기록', `<ul class="rdiff__list">${changed.map(pair).join('')}</ul>`, { count: changed.length, preserveKey: `rdiff-changed:${run.id}` }) : '';
  const reviewFold = review.length ? fold('짝을 찾지 못한 기록', `<p class="rdiff__lead">새 결과와 하나로 이어지지 않아 자동으로 판단하지 않았어요.</p><ul class="rdiff__list">${review.map((item) => `<li><div class="rdiff__body">${diffItemBody(item, item.before)}</div></li>`).join('')}</ul>`, { count: review.length, preserveKey: `rdiff-review:${run.id}` }) : '';
  return `<section class="rdiff" aria-label="달라지는 기록"><h3 class="org-h">달라지는 기록</h3><div class="rdiff__tallies">${tally}</div>${lostList}${changedFold}${reviewFold}</section>`;
}

const back = (name: string, label: string) => `<button type="button" class="back hit" data-action="${name}">${icon('back')}<span>${label}</span></button>`;
const cutNotice = (text: string) => `<div class="notice notice--cut" role="alert">${icon('alert')}<span>${html(text)}</span></div>`;

function candidateDetail(view: OrganizationView, memories: any[], translations: OrganizationTranslations, display: TranslationDisplay): string {
  const addition = view.data.additions?.find(row => `addition:${row.id}` === view.candidateId);
  if (addition) {
    const candidate = addition.candidate;
    const sourceNumbers = new Map<string, number>(addition.sourceFingerprint.map((item: any) => [item.messageId, item.ordinal + 1]));
    const withNumbers = (items: any[]) => items.map(item => ({ ...item, sourceNumbers: [...new Set((item.evidence ?? []).map((e: any) => sourceNumbers.get(e.messageId)).filter(Boolean))],
      details: item.details?.map((detail: any) => ({ ...detail, sourceNumbers: [...new Set((detail.evidence ?? []).map((e: any) => sourceNumbers.get(e.messageId)).filter(Boolean))] })) }));
    const noMemories = addition.status === 'empty' || (addition.status === 'ready' && !candidate?.memories?.length);
    const ready = addition.status === 'ready' && !noMemories;
    return `<article class="reader"><div class="reader__bar">${back('organization-back-detail', '구간 상세')}</div><h2 class="reader__title">기억 추가 결과</h2><p class="sub">기존 기억은 바뀌지 않아요</p>${addition.request ? `<p class="add__req"><b>요청</b>${html(addition.request)}</p>` : ''}${addition.error ? cutNotice(addition.error) : ''}${ready
      ? `${memoryList(withNumbers(candidate.memories), translations, display)}${canonicalStates([candidate], sourceNumbers, true)}`
      : noMemories ? `<h3 class="org-h">새 기억을 찾지 못했어요</h3><p class="sub">${html(addition.requestOutcome?.reason ?? '선택한 원문에서 추가할 기억이 반환되지 않았어요.')}</p>`
      : `<p class="sub">${addition.status === 'stale' ? '원문이나 연결된 기억이 바뀌어 사용할 수 없는 후보예요.' : addition.status === 'failed' ? '작업을 끝내지 못했어요. 처리 상태에서 호출 상세도 확인할 수 있어요.' : '선택한 원문에서 기억을 찾고 있어요. 화면을 닫아도 작업은 유지돼요.'}</p>`}<div class="form__bar">${action('organization-discard-addition', '후보 버리기', addition.id)}${addition.canRetry ? action('organization-retry-addition', '실패 단계 다시 시도', addition.id) : ''}${ready ? action('organization-apply-addition', '적용', addition.id, Boolean(view.busy), true) : ''}</div></article>`;
  }
  const group = view.data.groups.find((row) => `group:${row.id}` === view.candidateId);
  const run = view.data.regenerations.find((row) => `regeneration:${row.id}` === view.candidateId);
  if (!group && !run) return empty('확인할 후보를 선택해 주세요', '목록의 확인할 작업에서 결과를 고를 수 있어요.');
  const item = group ?? run, ready = item.status === 'ready';
  const kind = group ? 'group' : 'regeneration';
  const before = group ? memories.filter((memory) => group.memberIds.includes(memory.id)) : run.preview?.beforeCurrentMemories ?? (Array.isArray(run.preview?.before)
    ? run.preview.before.flatMap((value: any) => value.memories) : run.preview?.before?.memories ?? []);
  const after = group ? [] : run.preview?.afterCurrentMemories ?? (Array.isArray(run.preview?.after) ? run.preview.after.flatMap((value: any) => value.memories) : run.preview?.after?.memories ?? []);
  const compared = compareOrganizationMemories(before, after);
  const title = group ? '묶기 결과' : run.mode === 'episode' ? '구간 재생성 결과' : '이후 기억 재생성 결과';
  const status = item.status === 'failed' ? '작업을 끝내지 못했어요.' : item.status === 'stale' ? '원문이나 기억이 바뀌어 이 결과를 사용할 수 없어요.' : '후보를 만드는 중이에요.';
  const beforeColumn = () => `<div><div class="lab">현재 기억 ${before.length}개</div>${memoryList(group ? before : compared.before, translations, display)}${run?.mode === 'canonical_suffix' ? canonicalStates([run.preview.beforeStates]) : ''}</div>`;
  const afterColumn = () => `<div class="new"><div class="lab">${group ? '새 통합 에피소드' : `새 기억 ${after.length}개`}</div>${group ? groupingResult(group.candidate) : memoryList(compared.after, translations, display)}${run?.mode === 'canonical_suffix' ? canonicalStates([run.preview.afterStates]) : ''}</div>`;
  const compare = ready
    ? `${run ? regenerationItemDiff(run, view.keepLostItemIds[view.candidateId] ?? []) : ''}<div class="cmp org-cmp">${beforeColumn()}${afterColumn()}</div>${group ? notice('기존 세부·대사·접근 권한과 관계·사실·믿음·약속은 보존돼요. 묶기는 표시 방식과 통합 요약을 바꿔요.') : ''}`
    : `<p class="sub">${status}</p>`;
  const lead = ready ? '현재 기억은 아직 변경되지 않았어요. 결과를 확인한 뒤 적용해 주세요.' : '기존 기억을 계속 사용해요. 화면을 닫아도 작업은 유지돼요.';
  const actions = `${action(`organization-discard-${kind}`, '후보 버리기', item.id)}${group && item.canRetry ? action('organization-retry-group', '실패 단계 다시 시도', item.id) : ''}${ready ? action(`organization-apply-${kind}`, '적용', item.id, false, true) : ''}`;
  return `<article class="reader"><div class="reader__bar">${back('organization-back-detail', '구간 상세')}</div><h2 class="reader__title">${title}</h2><p class="sub">${lead}</p>${item.error ? cutNotice(item.error) : ''}${compare}<div class="form__bar">${actions}</div></article>`;
}

export function memoryOrganization(view: OrganizationView, memories: any[], translations: OrganizationTranslations = new Map(), display: TranslationDisplay = 'en', sourceDisplay: TranslationDisplay = display): string {
  const header = `<div class="intro org-intro">${back('organization-close','타임라인')}<h1 class="pagetitle">기억 정리·압축</h1></div>
    ${segments("정리 모드","organization-tab",view.tab,{organize:"원문 정리",compress:"기억 압축"},"org-tabs-main")}`;
  const error = view.error ? notice(view.error,{tone:"cut",errorReport:view.errorReport}) : "";
  if (view.tab === "compress") return `<div class="organization${view.compressSubTab === "list" && view.mobileDetail ? " is-detail" : ""}">${header}${error}${compressionPanel(view,memories,translations,display)}</div>`;
  const focused = view.data.ranges.find((row) => row.id === view.focusedId);
  const candidates = [...view.data.groups.filter((row) => row.status !== 'capsuled').map((row) => ({ ...row, key: `group:${row.id}`, label: '묶기' })),
    ...view.data.regenerations.map((row) => ({ ...row, key: `regeneration:${row.id}`, label: row.mode === 'episode' ? '구간 재생성' : '이후 기억 재생성' })),
    ...(view.data.additions ?? []).map(row => ({ ...row, key: `addition:${row.id}`, label: '기억 추가' }))];
  const activeGroups = view.data.groups.filter((row) => row.status === 'capsuled');
  const candidateState = (status: string) => status === 'ready' || status === 'empty' ? '결과 확인' : status === 'failed' ? '확인 필요' : status === 'stale' ? '원문 변경됨' : '생성 중';
  const canToggleExclusion = (range: OrganizationRange) => Boolean(range.canExclude || range.memoryExcluded) && range.sourceMessageIds.length === 1;
  const exclusionLabel = (range: OrganizationRange) => range.memoryExcluded ? '제외 해제' : '원문 제외';
  const exclusionAction = (range: OrganizationRange) => canToggleExclusion(range) ? action('organization-memory-exclusion', exclusionLabel(range), range.id, Boolean(view.busy)) : '';
  const rowExclusion = (range: OrganizationRange) => canToggleExclusion(range) ? `<div class="org-range__action">${btn(exclusionLabel(range), { kind: 'quiet', action: 'organization-memory-exclusion', data: { id: range.id }, disabled: Boolean(view.busy) })}</div>` : '';
  const numbers = sceneNumbers(memories), byId = new Map(memories.map(m => [m.id,m]));
  const rows = view.data.ranges.map(range => {
    const linked = range.memoryIds.map(id => byId.get(id)).filter(Boolean);
    const dates = [...new Set(linked.flatMap(m => String(m.story_time || m.story_time_normalized || "").split(" ~ "))
      .filter(Boolean).map(date => parseStoryTime(date).normalized?.slice(0,10) ?? date))].sort();
    const scenes = linked.map(m => numbers.get(m.id)).filter((n): n is number => n!==undefined).sort((a,b)=>a-b);
    const ends = (values:string[]) => [...new Set([values[0],values.at(-1)])].filter(Boolean).join("–");
    const meta = [rangeLabel(range),ends(dates),ends(scenes.map(n=>"S#"+n))].filter(Boolean).join(" · ");
    const title = range.memoryIds.length ? linked.map(m => (display === "ko" && translations.get(m.id+":title")) || m.title).join(" · ") || "연결된 기억" : range.excerpt;
    return `<div data-range-id="${html(range.id)}" class="org-range${view.highlightedIds.includes(range.id) ? ' is-hl' : ''}${range.memoryExcluded ? ' is-excluded' : ''}">
      ${row({slug:meta,slugEnd:`기억 ${range.memoryIds.length}개`,title,sub:range.memoryExcluded?"원문 제외됨":range.reason ?? undefined,
        action:"organization-detail",data:{id:range.id},current:range.id===view.focusedId})}${rowExclusion(range)}</div>`;
  });
  const role = (value: string) => value === 'user' ? '사용자' : value === 'assistant' ? '캐릭터' : '시스템';
  const roleKind = (value: string) => value === 'user' ? 'user' : value === 'assistant' ? 'char' : 'sys';
  const preview = (value: string | null) => (value ?? '').replace(/\s+/g, ' ').trim().slice(0, 220) || '원문을 사용할 수 없어요';
  const sources = focused && view.detail?.id === focused.id
    ? `<div class="org-sources">${view.detail.messages.map((message) => `<details class="fold" data-preserve-open="organization-source:${html(focused.id)}:${html(message.id)}"><summary><span class="org-src__top"><span class="org-role org-role--${roleKind(message.role)}">${role(message.role)}</span><span class="org-src__no">#${message.ordinal + 1}${sourceDisplay==="ko" && !message.translatedContent ? " · 원문" : ""}</span><span class="chev" aria-hidden="true">${icon('chevron')}</span></span><span class="org-src__pv">${html(preview(sourceDisplay==="ko" && message.translatedContent || message.content))}</span></summary><p class="rec">${html((sourceDisplay==='ko' && message.translatedContent || message.content) ?? '원문을 사용할 수 없어요')}</p></details>`).join('')}</div>`
    : '<p class="sub">원문을 불러오는 중…</p>';
  const sourceCount = focused && view.detail?.id === focused.id ? view.detail.messages.length : focused?.sourceMessageIds.length ?? 0;
  const sourceHeader = `<div class="org-h-row"><h3 class="org-h">원문 <span class="n">${sourceCount}</span></h3>${focused && view.detail?.id === focused.id && view.detail.messages.length ? btn('모두 펼치기', { kind: 'quiet', action: 'organization-toggle-sources' }) : ''}</div>`;
  const linkedMemories = focused
    ? (view.detail?.id === focused.id && view.detail.memories?.length
      ? view.detail.memories
      : memories.filter((memory) => focused.memoryIds.includes(memory.id)))
    : [];
  const details = focused
    ? `<article class="reader"><div class="reader__bar">${back('organization-list', '구간 목록')}</div><h2 class="reader__title">${rangeLabel(focused)}</h2>${focused.reason ? notice(focused.reason) : ''}<div class="org-detail__action">${action('organization-add-memory', '빠진 기억 추가', focused.id, Boolean(view.busy || !focused.additionEligible))}${action('regenerate-episode','이 구간 다시 만들기',focused.id,!!view.busy || !focused.eligible)}${exclusionAction(focused)}${menu({ label: '구간 더보기', items: [{ label: '여기부터 다시 만들기', icon: 'refresh', action: 'regenerate-canonical', data: { id: focused.id }, disabled: Boolean(view.busy || !focused.eligible) }] })}</div><h3 class="org-h">연결된 기억 <span class="n">${linkedMemories.length}</span></h3>${memoryList(linkedMemories, translations, display)}${sourceHeader}${sources}</article>`
    : empty('원문 구간을 선택해 주세요', '목록에서 연결된 기억과 원문을 확인할 수 있어요.');
  const holds = (view.data.legacyHolds ?? []).map((hold) => `<div class="msg msg--warning"><span class="msg__icon">${icon('alert')}</span><div><strong>이전 수동 보류가 남아 있어요</strong><p>이미 처리된 기억은 유지하고, 미처리 원문만 다시 준비해요.</p>${action('organization-release-hold', '수동 보류 해제', hold.id)}</div></div>`).join('');
  const pending = candidates.length ? `<section class="org-work"><h3 class="org-h">확인할 작업 <span class="n">${candidates.length}</span></h3>${cells(candidates.map((item) => row({ title: item.label, end: `<span class="org-state">${candidateState(item.status)}</span>`, action: 'organization-candidate', data: { id: item.key }, current: item.key === view.candidateId })))}</section>` : '';
  const applied = activeGroups.length ? fold('적용된 묶기', activeGroups.map((group) => `<div class="org-applied"><span>${html(group.title)}</span>${btn('묶기 해제', { kind: 'quiet', action: 'organization-ungroup', data: { id: group.id } })}</div>`).join(''), { count: activeGroups.length }) : '';
  const search = `<div class="org-find"><form id="organization-search-form" class="org-find__q"><label class="org-find__field">${icon('search')}<input name="query" type="search" enterkeyhint="search" value="${html(view.search ?? '')}" placeholder="원문 검색" maxlength="500" aria-label="원문 검색"></label>${view.search ? btn('지우기', { kind: 'quiet', action: 'organization-clear-search', data: { id: '' } }) : ''}</form><form id="organization-jump-form" class="org-find__n"><label class="org-find__field"><span aria-hidden="true">#</span><input name="ordinal" type="number" inputmode="numeric" enterkeyhint="go" min="1" step="1" value="${html(view.jump ?? '')}" placeholder="메시지" aria-label="메시지 번호로 이동"></label></form></div>${view.searchStatus ? `<p class="sub org-find__status" role="status">${html(view.searchStatus)}</p>` : ''}`;
  const list = `<div class="listcol">${search}${holds}${pending}${applied}<div class="tl-rows" data-preserve-scroll="organization-list">${cells(rows) || empty('아직 원문 구간이 없어요', '원문이 동기화되면 여기에 구간이 나타나요.')}</div></div>`;
  const busy = view.busy ? `<div class="notice" role="status">${icon('clock')}<span>처리 예상량을 확인하고 있어요…</span></div>` : '';
  return `<div class="organization${view.mobileDetail ? ' is-detail' : ''}">${header}${busy}${error}<div class="split">${list}<div class="readercol" data-preserve-scroll="reader:organization:${escapeHtml(view.candidateId)}">${view.candidateId ? candidateDetail(view, memories, translations, display) : view.addition ? additionForm(view, sourceDisplay) : details}</div></div></div>`;
}

function additionForm(view: OrganizationView, display: TranslationDisplay): string {
  const addition = view.addition!;
  const selectable = addition.messages.filter(message => !message.additionReason);
  const chosen = selectable.filter(message => addition.selectedIds.includes(message.id)).length;
  const allSelected = selectable.length > 0 && chosen === selectable.length;
  const roleLabel = (value: string) => value === 'user' ? '사용자' : value === 'assistant' ? '캐릭터' : '시스템';
  const firstLine = (value: string | null) => (value ?? '').split('\n').map(line => line.trim()).find(Boolean) ?? '원문을 사용할 수 없어요';
  const messages = addition.messages.map(message => {
    const on = addition.selectedIds.includes(message.id) && !message.additionReason;
    const content = display === 'ko' ? message.translatedContent || message.content : message.content;
    const missing = display === 'ko' && !message.translatedContent && message.content !== null;
    return `<div class="add-msg${on ? '' : ' is-off'}"><label class="add-msg__ck"><input type="checkbox" data-action="organization-addition-message" data-id="${html(message.id)}" ${on ? 'checked' : ''} ${message.additionReason || view.busy ? 'disabled' : ''} aria-label="메시지 ${message.ordinal+1} 사용"></label><details class="add-msg__body" data-preserve-open="organization-source:addition:${html(message.id)}"><summary><span class="add-msg__who">메시지 ${message.ordinal+1} · ${roleLabel(message.role)}${message.additionReason ? ` · ${html(message.additionReason)}` : ''}${missing ? ' · <small class="sub">번역 없음</small>' : ''}</span><span class="add-msg__pv">${html(firstLine(content))}</span><span class="chev" aria-hidden="true">${icon('chevron')}</span></summary><p class="rec">${html(content ?? '원문을 사용할 수 없어요')}</p></details></div>`;
  }).join('');
  const estimate = addition.estimating ? '예상량을 확인하고 있어요…'
    : addition.estimate ? `원문 약 ${number(addition.estimate.rawTokens)}토큰 · 보조 모델 약 ${addition.estimate.initialCalls}회${addition.estimate.note ? `<br>${html(addition.estimate.note)}` : ''}` : '사용할 메시지를 선택해 주세요.';
  return `<article class="reader add"><div class="reader__bar">${addition.origin === 'detail' ? back('organization-back-detail', '구간 상세') : back('organization-list', '구간 목록')}</div><h2 class="reader__title">메시지 ${addition.startOrdinal+1}–${addition.endOrdinal+1}에서 기억 추가</h2><p class="sub">지금 기억은 그대로 두고, 고른 원문에서 빠진 내용만 찾아요.</p><div class="add__head"><h3 class="org-h">원문 · ${addition.messages.length}개 중 ${chosen}개 선택</h3>${selectable.length ? btn(allSelected ? '전체 선택 해제' : '전체 선택', { kind: 'quiet', action: 'organization-addition-toggle-all', data: { id: '' }, disabled: Boolean(view.busy) }) : ''}</div><div class="add__msgs">${messages}</div><form id="organization-addition-form" class="add__form"><label class="add__field"><span class="org-h">모델에게 요청 <small>(선택)</small></span><textarea name="request" rows="3" ${view.busy ? 'disabled' : ''} placeholder="예: 이 장면에서 건넨 물건과 그 의미를 꼭 넣어 줘">${html(addition.request)}</textarea></label><p class="add__note">원문에 근거가 있는 것만 기억이 돼요. 모델에게는 원문이 전달돼요.</p><div class="add__foot"><p class="add__est" role="status" data-addition-estimate>${estimate}</p>${btn('기억 찾기', { kind: 'primary', action: 'submit-form', data: { formId: 'organization-addition-form' }, disabled: Boolean(view.busy || addition.estimating || !addition.estimate || !addition.selectedIds.length) })}</div></form></article>`;
}
