import {
  daysInCalendarMonth,
  extractDatedScheduleFromText,
  formatIsoDate,
  promiseScheduledFor,
  isPersonEntityType,
  isoDateDiffDays,
  occasionOffsetLabel,
  parseIsoDate,
  weekdayOfIsoDate,
  type CalendarEvent,
  type CalendarRecurrence,
} from "@rcm/shared";
import type { DashboardData } from "../dashboard.js";
import { displayText } from "../translation.js";
import type { RuntimeState, TranslationDisplay } from "../types.js";
import { btn, escapeHtml, icon, empty } from "./film/ui.js";
import { nameHtml } from "./film/names.js";

export type CalendarItemKind = "event" | "anniversary" | "birthday" | "schedule";

export interface CalendarEntry {
  id: string;
  kind: CalendarItemKind;
  date: string;
  time: string | null;
  title: string;
  titleHtml?: string;
  subtitle?: string;
  participants: string[];
  recurrence?: CalendarRecurrence;
  privateToParticipants?: boolean;
  note?: string | null;
  remaining?: number | null;
  event?: CalendarEvent;
  pairKey?: string;
  memoryId?: string;
  nowKind?: "assertion" | "promise";
  nowId?: string;
  nowKey?: string;
}

export interface CalendarEditorDraft {
  id?: string;
  chatId?: string;
  serverUrl?: string;
  title: string;
  date: string;
  allDay: boolean;
  time: string;
  recurrence: CalendarRecurrence;
  participants: string[];
  privateToParticipants: boolean;
  note: string;
}

export { promiseScheduledFor } from "@rcm/shared";
import { resolveCalendarAnchor as resolveAnchor, buildMonthCalendarModel as monthModel, buildUpcomingCalendarEntries as upcomingModel } from "@rcm/shared";
export function resolveCalendarAnchor(data: Pick<DashboardData,"memories"> & Partial<Pick<DashboardData,"screenCalendar">>, view?: CalendarViewState) {
  const anchor = data.screenCalendar?.anchor;
  return anchor ? {...anchor, year:view?.year ?? anchor.year, month:view?.month ?? anchor.month, selectedDate:view?.selectedDate ?? anchor.selectedDate} : resolveAnchor(data,view);
}
/** The calendar screen's anchor carries the month being viewed, so jumping to the story date reads its asOfIso. */
export function storyDateCalendarView(data: Parameters<typeof resolveCalendarAnchor>[0]): CalendarViewState {
  const anchor = resolveCalendarAnchor(data), parts = parseIsoDate(anchor.asOfIso);
  return parts ? {year:parts.year, month:parts.month, selectedDate:anchor.asOfIso!} : {year:anchor.year, month:anchor.month, selectedDate:anchor.selectedDate};
}
/** The home projection keeps only kind and date per day, so the full calendar reads only its own screen's projection. */
export function buildMonthCalendarModel(data: DashboardData, year:number, month:number, asOfIso:string|null, translations:ReadonlyMap<string,string>, display:TranslationDisplay, fullCalendar = false) {
  const cached = !fullCalendar || (data.screenParameters && JSON.parse(data.screenParameters)[0] === "world") ? data.screenCalendar : undefined;
  if (!cached || cached.anchor.year !== year || cached.anchor.month !== month) return monthModel(data,year,month,asOfIso,translations,display,displayText);
  return { entriesByDate: new Map<string, CalendarEntry[]>(cached.entries.map(([date,items]:[string,CalendarEntry[]]) => [date,items.map(item => ({...item, titleHtml: item.nowId ? displayText(item.title,translations.get(`${item.nowKind}:${item.nowId}`),display) : item.titleHtml}))])),
    scenesByDate: new Map<string, Array<{id:string;no:number;titleHtml:string;time:string}>>(cached.scenes.map(([date,items]:[string,Array<{id:string;no:number;titleHtml:string;time:string}>])=>[date,items.map(item=>({...item,titleHtml:displayText(item.titleHtml,translations.get(`${item.id}:title`),display)}))])) };
}
export function buildUpcomingCalendarEntries(data:DashboardData, asOfIso:string|null, translations:ReadonlyMap<string,string>, display:TranslationDisplay, windowDays=30):CalendarEntry[] {
  return data.screenCalendar?.upcoming?.map((item:CalendarEntry)=>({...item,titleHtml:item.nowId ? displayText(item.title,translations.get(`${item.nowKind}:${item.nowId}`),display) : undefined})) ?? upcomingModel(data,asOfIso,translations,display,windowDays,displayText);
}
export interface CalendarViewState {year?:number;month?:number;selectedDate?:string;editing?:CalendarEditorDraft;busy?:boolean}
const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"] as const;
export const calendarDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export function calendarOnDate(date: string, anchor: CalendarViewState): CalendarViewState {
  const [year, month] = date.split("-").map(Number);
  return { year: year || anchor.year, month: month || anchor.month, selectedDate: date };
}

export function moveCalendarMonth(data: DashboardData, view: CalendarViewState | undefined, delta: number): CalendarViewState {
  let { year, month } = resolveCalendarAnchor(data, view);
  month += delta;
  while (month < 1) { month += 12; year -= 1; }
  while (month > 12) { month -= 12; year += 1; }
  return { ...view, year, month, selectedDate: formatIsoDate(year, month, 1), editing: undefined };
}

export function calendarDraft(data: DashboardData, state: RuntimeState, date: string, event?: CalendarEvent): CalendarEditorDraft {
  return {
    ...(event ? { id: event.id } : {}),
    chatId: data.chatId ?? state.current?.chatId, serverUrl: state.settings.serverUrl,
    title: event?.title ?? "", date, allDay: event?.allDay ?? true, time: event?.time ?? "14:00",
    recurrence: event?.recurrence ?? "once", participants: event ? [...event.participants] : [],
    privateToParticipants: event?.privateToParticipants ?? false, note: event?.note ?? "",
  };
}

export function calendarFromRecord(data: DashboardData, state: RuntimeState, view: CalendarViewState | undefined, target: DOMStringMap): CalendarViewState {
  const anchor = resolveCalendarAnchor(data, view);
  const draft = calendarDraft(data, state, anchor.selectedDate);
  const id = target.id ?? "";
  let schedule;
  if (target.kind === "promise") {
    const row = data.promises.find(item => String(item.id) === id);
    if (row) {
      draft.title = String(row.content ?? "").slice(0, 120);
      draft.participants = [row.promisor, row.promisee].filter(Boolean);
      schedule = extractDatedScheduleFromText(promiseScheduledFor(row), { referenceDate: anchor.asOfIso, allowYearless: true });
    }
  } else if (target.kind === "assertion") {
    const row = data.assertions.find(item => String(item.id) === id);
    if (row) {
      draft.title = String(row.value ?? "").slice(0, 120);
      if (row.subject) draft.participants = [String(row.subject)];
      schedule = extractDatedScheduleFromText(row.value);
    }
  }
  if (schedule) draft.date = schedule.date;
  if (schedule?.time) { draft.time = schedule.time; draft.allDay = false; }
  return { ...calendarOnDate(draft.date, anchor), editing: draft };
}

export function syncCalendarInput(input: HTMLInputElement): void {
  const form = input.closest<HTMLFormElement>("#calendar-event-form");
  if (!form) return;
  if (input.dataset.action === "calendar-allday-toggle") {
    const time = form.querySelector<HTMLInputElement>('input[name="time"]');
    if (time) time.disabled = input.checked;
    form.querySelector(".cal-form__time-field")?.toggleAttribute("data-all-day", input.checked);
  }
  if (input.name === "participant") {
    const privacy = form.querySelector<HTMLInputElement>('input[name="privateToParticipants"]');
    if (!privacy) return;
    privacy.disabled = !form.querySelector('input[name="participant"]:checked');
    if (privacy.disabled) privacy.checked = false;
  }
}

export function calendarEventPayload(form: FormData, values: Record<string, FormDataEntryValue>) {
  const allDay = form.has("allDay");
  const participants = form.getAll("participant").map((value) => String(value).trim()).filter(Boolean);
  const payload = {
    title: String(values.title ?? "").trim(),
    date: String(values.date ?? "").trim(),
    allDay,
    time: allDay ? null : (String(values.time ?? "").trim() || null),
    recurrence: (["once", "monthly", "yearly"].includes(String(values.recurrence)) ? String(values.recurrence) : "once") as CalendarRecurrence,
    participants,
    privateToParticipants: participants.length > 0 && form.has("privateToParticipants"),
    note: String(values.note ?? "").trim() || null,
  };
  if (!payload.title) throw new Error("일정 제목을 입력해 주세요.");
  if (!calendarDatePattern.test(payload.date)) throw new Error("올바른 날짜를 골라 주세요.");
  return payload;
}

const RECURRENCE_LABELS: Record<CalendarRecurrence,string> = {once:"한 번만",monthly:"매월",yearly:"매년"};
function formatOffsetBadge(diff:number|null|undefined) {return diff == null ? "" : diff === 0 ? "기준일" : diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;}
function monthGridCells(year: number, month: number): Array<{ date: string | null; day: number | null; weekday: number }> {
  const firstIso = formatIsoDate(year, month, 1);
  const leading = weekdayOfIsoDate(firstIso) ?? 0;
  const totalDays = daysInCalendarMonth(year, month);
  const cells: Array<{ date: string | null; day: number | null; weekday: number }> = [];
  for (let i = 0; i < leading; i += 1) cells.push({ date: null, day: null, weekday: i });
  for (let day = 1; day <= totalDays; day += 1) {
    const weekday = (leading + day - 1) % 7;
    cells.push({ date: formatIsoDate(year, month, day), day, weekday });
  }
  const trailing = (7 - (cells.length % 7)) % 7;
  for (let i = 0; i < trailing; i += 1) cells.push({ date: null, day: null, weekday: (cells.length) % 7 });
  return cells;
}

function dotSpans(entries: readonly CalendarEntry[], hasScene: boolean): string {
  const kinds = new Set(entries.map((item) => item.kind));
  const dots: string[] = [];
  if (kinds.has("event")) dots.push('<i class="cal-dot cal-dot--event"></i>');
  if (kinds.has("anniversary")) dots.push('<i class="cal-dot cal-dot--ann"></i>');
  if (kinds.has("birthday")) dots.push('<i class="cal-dot cal-dot--bday"></i>');
  if (kinds.has("schedule")) dots.push('<i class="cal-dot cal-dot--sched"></i>');
  if (!dots.length && hasScene) dots.push('<i class="cal-dot cal-dot--scene"></i>');
  return `<span class="cal-dots" aria-hidden="true">${dots.slice(0, 3).join("")}</span>`;
}

/** Compact iOS-style Calendar widget for the home screen (mini month + upcoming list). */
export function renderHomeCalendarWidget(
  data: DashboardData,
  translations: ReadonlyMap<string, string>,
  display: TranslationDisplay,
): string {
  const { asOfIso, year, month, hasStoryDate } = resolveCalendarAnchor(data);
  if (!hasStoryDate && !(data.calendarEvents?.length) && !data.screenCalendar?.hasEvents) {
    return `<section class="wg wg--cal"><div class="wg__head"><h2 class="wg__h">${icon("calendar")}달력</h2><button type="button" class="wg__more" data-action="open-calendar">열기${icon("chevron")}</button></div><p class="wg__empty">작중 날짜가 기록되면 마지막 정리 날짜 기준으로 달력이 열려요.</p></section>`;
  }
  const { entriesByDate, scenesByDate } = buildMonthCalendarModel(data, year, month, asOfIso, translations, display);
  const upcoming = buildUpcomingCalendarEntries(data, asOfIso, translations, display, 30).slice(0, 3);
  const cells = monthGridCells(year, month);
  const asOfParts = parseIsoDate(asOfIso);
  const asOfBadge = asOfParts ? `${asOfParts.month}월 ${asOfParts.day}일 (${WEEKDAYS_KO[weekdayOfIsoDate(asOfIso!) ?? 0]})` : "";

  const miniGrid = `<div class="cal-mini">
    <div class="cal-mini__wd" aria-hidden="true">${WEEKDAYS_KO.map((w, i) => `<span${i === 0 ? ' class="is-sun"' : i === 6 ? ' class="is-sat"' : ""}>${w}</span>`).join("")}</div>
    <div class="cal-mini__grid">${cells.map((cell) => {
      if (!cell.date || !cell.day) return '<span class="cal-mini__empty" aria-hidden="true"></span>';
      const isToday = cell.date === asOfIso;
      const items = entriesByDate.get(cell.date) ?? [];
      const hasScene = (scenesByDate.get(cell.date)?.length ?? 0) > 0;
      const tone = cell.weekday === 0 ? " is-sun" : cell.weekday === 6 ? " is-sat" : "";
      return `<button type="button" class="cal-mini__cell${isToday ? " is-today" : ""}${tone}" data-action="open-calendar" data-date="${escapeHtml(cell.date)}" aria-label="${year}년 ${month}월 ${cell.day}일${(data.screenCalendar?.counts?.[cell.date] ?? items.length) ? `, 일정 ${data.screenCalendar?.counts?.[cell.date] ?? items.length}개` : ""}"><span>${cell.day}</span>${dotSpans(items, hasScene)}</button>`;
    }).join("")}</div>
  </div>`;

  const upcomingList = upcoming.length
    ? `<div class="cal-up__list">${upcoming.map((item) => {
        const badge = item.remaining === 0 ? "오늘" : item.remaining != null ? occasionOffsetLabel(item.remaining) : "";
        const dateParts = parseIsoDate(item.date);
        const dateText = dateParts ? `${dateParts.month}.${dateParts.day}` : item.date;
        const meta = [dateText, item.time ?? "하루종일", item.participants.join(", ")].filter(Boolean).join(" · ");
        return `<button type="button" class="cal-up__row cal-up__row--${item.kind}" data-action="open-calendar" data-date="${escapeHtml(item.date)}"><span class="cal-up__bar" aria-hidden="true"></span><span class="cal-up__main"><b>${item.titleHtml ?? escapeHtml(item.title)}</b><small>${escapeHtml(meta)}</small></span>${badge ? `<span class="cal-up__dd${item.remaining === 0 ? " is-today" : ""}">${escapeHtml(badge)}</span>` : ""}</button>`;
      }).join("")}</div>`
    : `<div class="cal-up__empty"><p>다가오는 일정이 없어요</p><button type="button" class="btn btn--quiet" data-action="open-calendar-new">${icon("add")}일정 추가</button></div>`;

  return `<section class="wg wg--cal">
    <div class="wg__head">
      <h2 class="wg__h">${icon("calendar")}${year}년 ${month}월${asOfBadge ? ` <span class="cal-wg-asof">${escapeHtml(asOfBadge)}</span>` : ""}</h2>
      <button type="button" class="wg__more" data-action="open-calendar">전체${icon("chevron")}</button>
    </div>
    <div class="cal-wg-body">
      ${miniGrid}
      <div class="cal-up">
        <div class="cal-up__hd"><span>다가오는 일정</span><button type="button" class="cal-up__add" data-action="open-calendar-new" aria-label="일정 추가">${icon("add")}</button></div>
        ${upcomingList}
      </div>
    </div>
  </section>`;
}

function renderCalendarForm(draft: CalendarEditorDraft, people: string[], busy: boolean): string {
  const normKey = (name: string) => name.normalize("NFKC").trim().toLocaleLowerCase();
  const selectedSet = new Set(draft.participants.map(normKey));
  // Preserve every stored participant even if renamed or removed from the entity list
  // so editing another field never silently drops participants or un-hides a private event.
  const allPeople = [...people];
  const seenPeople = new Set(people.map(normKey));
  for (const stored of draft.participants) {
    const key = normKey(stored);
    if (!key || seenPeople.has(key)) continue;
    seenPeople.add(key);
    allPeople.push(stored);
  }
  const peopleChips = allPeople.map((name) => {
    const checked = selectedSet.has(normKey(name));
    return `<label class="cal-chip"><input type="checkbox" name="participant" value="${escapeHtml(name)}"${checked ? " checked" : ""}><span>${escapeHtml(name)}</span></label>`;
  }).join("");
  const hasSelected = draft.participants.length > 0;
  return `<form id="calendar-event-form" class="form cal-form" data-event-id="${escapeHtml(draft.id ?? "")}" data-chat-id="${escapeHtml(draft.chatId ?? "")}" data-server-url="${escapeHtml(draft.serverUrl ?? "")}">
    <div class="cal-form__head"><h3>${draft.id ? "일정 수정" : "새 일정 추가"}</h3>${btn("닫기", { kind: "quiet", action: "cancel-calendar-event", disabled: busy })}</div>
    <label class="field"><span class="label">제목</span><input class="input" name="title" maxlength="120" required value="${escapeHtml(draft.title)}" placeholder="예: 치과 예약, 저녁 약속"></label>
    <div class="form__row">
      <label class="field"><span class="label">날짜</span><input class="input" type="date" name="date" required value="${escapeHtml(draft.date)}"></label>
      <label class="field cal-form__time-field"${draft.allDay ? ' data-all-day="true"' : ""}><span class="label">시간</span><input class="input" type="time" name="time" value="${escapeHtml(draft.time || "14:00")}"${draft.allDay ? " disabled" : ""}></label>
    </div>
    <label class="check cal-form__allday"><input type="checkbox" name="allDay" data-action="calendar-allday-toggle"${draft.allDay ? " checked" : ""}><span>하루종일</span></label>
    <fieldset class="field"><legend class="label">반복</legend><div class="seg cal-recur" role="radiogroup">${(["once", "monthly", "yearly"] as const).map((r) => `<label class="cal-recur__opt"><input type="radio" name="recurrence" value="${r}"${draft.recurrence === r ? " checked" : ""}><span>${RECURRENCE_LABELS[r]}</span></label>`).join("")}</div></fieldset>
    <fieldset class="field"><legend class="label">누구의 일정인가요? <small class="sub">선택 안 하면 공통 일정</small></legend><div class="cal-chips">${peopleChips || '<span class="sub">등록된 등장인물이 아직 없어요.</span>'}</div></fieldset>
    <label class="check cal-form__private"><input type="checkbox" name="privateToParticipants"${draft.privateToParticipants && hasSelected ? " checked" : ""}${hasSelected ? "" : " disabled"}><span>선택한 인물만 아는 일정<small>체크하면 다른 인물은 모르는 비밀 일정으로 전달돼요.</small></span></label>
    <label class="field"><span class="label">메모 (선택)</span><input class="input" name="note" maxlength="500" value="${escapeHtml(draft.note)}" placeholder="장소나 간단한 메모"></label>
    <p class="sub cal-form__hint">${icon("calendar")}작중 마지막 정리 날짜 기준 7일 전부터 메인 모델에게 자연스럽게 전달돼요.</p>
    <div class="form__bar">${btn("취소", { kind: "quiet", action: "cancel-calendar-event", disabled: busy })}${btn(draft.id ? "저장" : "추가", { kind: "primary", action: "submit-form", data: { formId: "calendar-event-form" }, disabled: busy })}</div>
  </form>`;
}

/** Full iOS-style Calendar screen inside the 현재 tab (`현재 | 지난 기록 | 달력`). */
export function renderCalendarTab(
  data: DashboardData,
  view: CalendarViewState,
  translations: ReadonlyMap<string, string>,
  display: TranslationDisplay,
  modeBarHtml: string,
): string {
  const { asOfIso, year, month, selectedDate } = resolveCalendarAnchor(data, view);
  const { entriesByDate, scenesByDate } = buildMonthCalendarModel(data, year, month, asOfIso, translations, display, true);
  const cells = monthGridCells(year, month);
  const selectedEntries = entriesByDate.get(selectedDate) ?? [];
  const selectedScenes = scenesByDate.get(selectedDate) ?? [];
  const selectedParts = parseIsoDate(selectedDate);
  const selectedWeekday = weekdayOfIsoDate(selectedDate);
  const selectedDiff = asOfIso ? isoDateDiffDays(asOfIso, selectedDate) : null;
  const selectedHeading = selectedParts
    ? `${selectedParts.month}월 ${selectedParts.day}일${selectedWeekday !== null ? ` (${WEEKDAYS_KO[selectedWeekday]})` : ""}`
    : selectedDate;
  const diffLabel = formatOffsetBadge(selectedDiff);
  const canEdit = data.health?.capabilities?.calendarEvents === true;
  const people = [...new Set(
    (data.entities ?? [])
      .filter((entity: any) => isPersonEntityType(entity.type))
      .map((entity: any) => String(entity.displayName ?? entity.name ?? "").trim())
      .filter(Boolean),
  )];

  const monthHeader = `<div class="cal-nav">
    <div class="cal-nav__ym">
      <button type="button" class="iconbtn" data-action="calendar-month" data-delta="-1" aria-label="이전 달">${icon("back")}</button>
      <h2 class="cal-nav__title">${year}년 ${month}월</h2>
      <button type="button" class="iconbtn cal-nav__next" data-action="calendar-month" data-delta="1" aria-label="다음 달">${icon("chevron")}</button>
    </div>
    <div class="cal-nav__acts">
      ${asOfIso ? btn("기준일", { kind: "quiet", action: "calendar-today" }) : ""}
      ${canEdit ? btn("일정 추가", { kind: "primary", icon: "add", action: "new-calendar-event", data: { date: selectedDate } }) : ""}
    </div>
  </div>`;

  const legend = `<div class="cal-legend" aria-label="범례">
    <span><i class="cal-dot cal-dot--event"></i>내 일정</span>
    <span><i class="cal-dot cal-dot--ann"></i>기념일</span>
    <span><i class="cal-dot cal-dot--bday"></i>생일</span>
    <span><i class="cal-dot cal-dot--sched"></i>약속·예정</span>
  </div>`;

  const grid = `<div class="cal-grid-wrap">
    <div class="cal-wd" aria-hidden="true">${WEEKDAYS_KO.map((w, i) => `<span${i === 0 ? ' class="is-sun"' : i === 6 ? ' class="is-sat"' : ""}>${w}</span>`).join("")}</div>
    <div class="cal-grid" role="grid" aria-label="${year}년 ${month}월 달력">${cells.map((cell) => {
      if (!cell.date || !cell.day) return '<span class="cal-cell is-empty" aria-hidden="true"></span>';
      const isSelected = cell.date === selectedDate;
      const isToday = cell.date === asOfIso;
      const items = entriesByDate.get(cell.date) ?? [];
      const hasScene = (scenesByDate.get(cell.date)?.length ?? 0) > 0;
      const tone = cell.weekday === 0 ? " is-sun" : cell.weekday === 6 ? " is-sat" : "";
      return `<button type="button" class="cal-cell${isSelected ? " is-selected" : ""}${isToday ? " is-today" : ""}${tone}" data-action="calendar-select-day" data-date="${escapeHtml(cell.date)}" aria-pressed="${isSelected}"><span class="cal-cell__num">${cell.day}</span>${dotSpans(items, hasScene)}</button>`;
    }).join("")}</div>
  </div>`;

  const renderAgendaCard = (item: CalendarEntry): string => {
    const kindBadge = item.kind === "event"
      ? (item.recurrence && item.recurrence !== "once" ? `내 일정 · ${RECURRENCE_LABELS[item.recurrence]}` : "내 일정")
      : item.kind === "anniversary" ? "기념일"
      : item.kind === "birthday" ? "생일"
      : (item.subtitle ?? "약속·예정");
    const timeLabel = item.time ?? "하루종일";
    const whoHtml = item.participants.length
      ? `<span class="cal-card__who">${item.participants.map((p) => nameHtml(p)).join(" · ")}</span>`
      : item.kind === "event" ? '<span class="cal-card__who">공통</span>' : "";
    const privTag = item.privateToParticipants ? '<span class="tag">비밀</span>' : "";
    let actionsHtml = "";
    if (item.kind === "event" && item.event && canEdit) {
      actionsHtml = `<div class="cal-card__acts">${btn("수정", { kind: "quiet", action: "edit-calendar-event", data: { id: item.event.id }, disabled: view.busy })}${btn("삭제", { kind: "quiet", action: "delete-calendar-event", data: { id: item.event.id }, disabled: view.busy })}</div>`;
    } else if (item.kind === "anniversary" && item.pairKey) {
      actionsHtml = `<div class="cal-card__acts">${btn("관계 보기", { kind: "quiet", action: "open-relationship", data: { key: item.pairKey } })}</div>`;
    } else if (item.kind === "schedule" && item.nowKind && item.nowId) {
      actionsHtml = `<div class="cal-card__acts">${btn("원본 보기", { kind: "quiet", action: "open-calendar-source", data: { nowKind: item.nowKind, nowId: item.nowId } })}</div>`;
    }
    return `<article class="cal-card cal-card--${item.kind}">
      <span class="cal-card__bar" aria-hidden="true"></span>
      <div class="cal-card__body">
        <div class="cal-card__meta"><span class="cal-card__kind">${escapeHtml(kindBadge)}</span><span>${escapeHtml(timeLabel)}</span>${privTag}</div>
        <h4 class="cal-card__title">${item.titleHtml ?? escapeHtml(item.title)}</h4>
        ${whoHtml}
        ${item.note ? `<p class="cal-card__note">${escapeHtml(item.note)}</p>` : ""}
        ${actionsHtml}
      </div>
    </article>`;
  };

  const agendaBody = view.editing
    ? renderCalendarForm(view.editing, people, Boolean(view.busy))
    : `<div class="cal-day__head">
        <div><h3 class="cal-day__title">${escapeHtml(selectedHeading)}</h3>${diffLabel ? `<span class="cal-day__diff${selectedDiff === 0 ? " is-today" : ""}">${escapeHtml(diffLabel)}</span>` : ""}</div>
        ${canEdit ? btn("이 날에 추가", { kind: "quiet", icon: "add", action: "new-calendar-event", data: { date: selectedDate } }) : ""}
      </div>
      ${selectedEntries.length
        ? `<div class="cal-cards">${selectedEntries.map(renderAgendaCard).join("")}</div>`
        : empty("이 날의 일정이 없어요", "위의 ‘이 날에 추가’ 버튼으로 일정을 기록할 수 있어요.")}
      ${selectedScenes.length
        ? `<section class="cal-scenes"><h4 class="sec">이 날의 기억 <span class="n">${selectedScenes.length}</span></h4><div class="cal-scenes__list">${selectedScenes.map((scene) => `<button type="button" class="cal-scene-row" data-action="open-timeline-memory" data-memory-id="${escapeHtml(scene.id)}"><span class="cal-scene-row__no">${scene.no > 0 ? `S#${scene.no}` : "기억"}</span><span class="cal-scene-row__t">${scene.titleHtml}</span>${scene.time ? `<span class="cal-scene-row__tm">${escapeHtml(scene.time)}</span>` : ""}${icon("chevron")}</button>`).join("")}</div></section>`
        : ""}`;

  return `<div class="worldbook nowbook calbook"><h1 class="pagetitle">현재</h1><div class="now-bar">${modeBarHtml}</div><div class="cal-layout"><section class="cal-pane">${monthHeader}${legend}${grid}</section><section class="cal-agenda">${agendaBody}</section></div></div>`;
}
