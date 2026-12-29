import { parseIsoDate, parseStatusDaypart, storyNowTime, parseStatusDate, parseStatusClock, type StatusClockSource, type StatusClockSetting, type StoryNow } from "@rcm/shared";
import type { RuntimeState } from "./types.js";
import { saveSettings } from "./settings.js";
import { cachedSourceReceipt } from "./api-client.js";
import { sha256 } from "./sha256.js";

export type ClockRegex = { in: string; flag: string; origin: string; comment: string; fingerprint: string };
export type ClockMessage = { id: string; content: string };
const INPUT_LIMIT = 32 * 1024;
const encoder = new TextEncoder(), decoder = new TextDecoder();
function boundedInput(value: string): string {
  const bytes = encoder.encode(value.slice(-INPUT_LIMIT));
  return bytes.length <= INPUT_LIMIT ? value.slice(-INPUT_LIMIT) : decoder.decode(bytes.subarray(bytes.length - INPUT_LIMIT)).replace(/^\uFFFD/u, "");
}
const rejected = new Set<string>();
const compiled = new Map<string, RegExp>();
const memoryClocks = new WeakMap<RuntimeState, Map<string, string>>();
const tails = new WeakMap<RuntimeState, Map<string, ClockMessage[]>>();
const activeChats = new WeakMap<RuntimeState, string>();
const background = new WeakMap<RuntimeState, Map<string, { pending?: Promise<void>; checked: boolean; redetect?: boolean }>>();

export function observeMemoryClock(state: RuntimeState, chatId: string, value: unknown): void {
  if (value === null) { memoryClocks.get(state)?.delete(`${state.settings.serverUrl}\0${chatId}`); return; }
  if (typeof value !== "string" || !value) return;
  let clocks = memoryClocks.get(state);
  if (!clocks) memoryClocks.set(state, clocks = new Map());
  clocks.set(`${state.settings.serverUrl}\0${chatId}`, value);
}
function memoryClock(state: RuntimeState, chatId: string): string | undefined {
  const receipt = cachedSourceReceipt(state.settings, chatId);
  return receipt?.memoryClock !== undefined ? receipt.memoryClock ?? undefined : memoryClocks.get(state)?.get(`${state.settings.serverUrl}\0${chatId}`);
}

/** Only a bounded tail is visited; no full transcript projection or source decoding. */
export function clockMessages(chat: any, chatId: string, limit = 10): ClockMessage[] {
  const messages = Array.isArray(chat?.message) ? chat.message : [];
  const result: ClockMessage[] = [];
  for (let index = messages.length - 1; index >= Math.max(0, messages.length - 40) && result.length < limit; index--) {
    const message = messages[index];
    if (message?.disabled === "allBefore") break;
    if (message?.disabled || message?.isComment === true || !["char", "assistant"].includes(message?.role)) continue;
    result.push({ id: String(message.chatId ?? message.id ?? `${chatId}:${index}`), content: boundedInput(String(message.data ?? message.content ?? "")) });
  }
  return result;
}

export async function collectClockRegexes(character: any, chat: any, database: any): Promise<ClockRegex[]> {
  const result: ClockRegex[] = [];
  const add = async (scripts: any, origin: string) => {
    for (const script of Array.isArray(scripts) ? scripts : []) {
      if (typeof script?.in !== "string" || !script.in) continue;
      // Host-only CBS/dynamic syntax cannot be evaluated by this parser.
      if (script.ableFlag && /<cbs>/u.test(script.flag ?? "")) continue;
      const rawFlag = String(script.flag ?? "");
      const flag = [...new Set((script.ableFlag ? rawFlag || "g" : "g").replace(/<[^>]*>/gu, "").replace(/[^dgimsuvy]/gu, ""))].join("") || "u";
      const fingerprint = await sha256(JSON.stringify([script.in, rawFlag]));
      if (result.some(item => item.fingerprint === fingerprint)) continue;
      try { new RegExp(script.in, flag); } catch { continue; }
      result.push({ in: script.in, flag, origin, comment: String(script.comment ?? ""), fingerprint });
    }
  };
  await add(character?.customscript, String(character?.name ?? "캐릭터"));
  const ids = new Set([...(database?.enabledModules ?? []), ...(chat?.modules ?? []), ...(character?.modules ?? []),
    ...String(database?.moduleIntergration ?? "").split(",").map(value => value.trim()).filter(Boolean)]);
  for (const module of database?.modules ?? []) {
    if (ids.has(module?.id) || module?.namespace && ids.has(module.namespace)) await add(module.regex, String(module.name ?? module.id));
  }
  const persona = (database?.personas ?? []).find((item: any) => item.id === chat?.bindedPersona);
  if (persona?.embeddedModule) await add(persona.embeddedModule.regex, String(persona.embeddedModule.name ?? persona.name));
  await add(database?.globalscript, "공통"); // Allowed only if a host actually exposes it.
  return result;
}

function run(source: ClockRegex, content: string): RegExpExecArray | null {
  if (rejected.has(source.fingerprint)) return null;
  try {
    let regex = compiled.get(source.fingerprint);
    if (!regex) {
      regex = new RegExp(source.in, source.flag);
      if (compiled.size >= 100) compiled.delete(compiled.keys().next().value!);
      compiled.set(source.fingerprint, regex);
    }
    regex.lastIndex = 0;
    const start = performance.now();
    const match = regex.exec(boundedInput(content));
    if (performance.now() - start > 50) { rejected.add(source.fingerprint); compiled.delete(source.fingerprint); return null; }
    return match;
  } catch { return null; }
}

export function detectStatusClock(pool: ClockRegex[], messages: ClockMessage[], clock?: string): StatusClockSource[] {
  const recent = messages.slice(0, 10);
  if (recent.length < 2) return [];
  const candidates: StatusClockSource[] = [];
  for (const source of pool) {
    const matches = recent.map(message => run(source, message.content)).filter((match): match is RegExpExecArray => match !== null);
    if (rejected.has(source.fingerprint) || matches.length < Math.max(2, Math.ceil(recent.length / 2))) continue;
    const counts = new Map<number, number>();
    for (const match of matches) for (let group = 1; group < match.length; group++) {
      // A leap year is a shape probe only. Actual reads always require the memory year.
      if (parseStatusDate(match[group], clock ?? "2000-01-01")) counts.set(group, (counts.get(group) ?? 0) + 1);
    }
    const best = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
    if (!best || best[1] < 2) continue;
    const [dateGroup, count] = best;
    const timeGroup = [dateGroup, dateGroup + 1, dateGroup - 1].filter(group => group > 0)
      .map(group => [group, matches.filter(match => parseStatusClock(match[group]) || parseStatusDaypart(match[group])).length] as const)
      .sort((a, b) => b[1] - a[1])[0];
    candidates.push({ ...source, dateGroup, ...(timeGroup && timeGroup[1] > 0 ? { timeGroup: timeGroup[0] } : {}),
      matchRatio: matches.length / recent.length, dateRatio: count / matches.length });
  }
  return candidates.sort((a, b) => b.dateRatio - a.dateRatio || b.matchRatio - a.matchRatio);
}

export function readStatusClock(setting: StatusClockSetting | undefined, messages: ClockMessage[], clock?: string): StoryNow | undefined {
  if (!setting?.source || setting.mode === "memory") return undefined;
  for (const message of messages.slice(0, 5)) {
    const match = run(setting.source, message.content);
    if (!match) continue;
    const date = parseStatusDate(match[setting.source.dateGroup], clock);
    if (!date) continue;
    const adjacent = setting.source.timeGroup ? match[setting.source.timeGroup] : undefined;
    const time = date.time ?? parseStatusClock(adjacent);
    const daypart = date.daypart ?? parseStatusDaypart(adjacent);
    return { date: date.date, ...(time ? { time } : daypart ? { daypart } : {}), messageId: message.id };
  }
}
export function currentStatusClock(state: RuntimeState, chatId: string, chat?: any): StoryNow | undefined {
  let chats = tails.get(state);
  if (!chats) tails.set(state, chats = new Map());
  if (chat) chats.set(chatId, clockMessages(chat, chatId, 5));
  return readStatusClock(state.settings.statusClock[chatId], chats.get(chatId) ?? [], memoryClock(state, chatId));
}

/** Called only by identity/open and committed-response observers, never awaited on send. */
export function scheduleStatusClock(state: RuntimeState, character: any, chat: any, chatId: string, response = false, force = false): void {
  let scopes = background.get(state);
  if (!scopes) background.set(state, scopes = new Map());
  let scope = scopes.get(chatId);
  if (!scope) scopes.set(chatId, scope = { checked: false });
  if (!response && activeChats.get(state) !== chatId) {
    activeChats.set(state, chatId);
    scope.checked = false;
  }
  if (scope.pending || scope.checked && !response && !force) return;
  force ||= scope.redetect === true;
  scope.redetect = false;
  const owner = scope;
  owner.pending = Promise.resolve().then(async () => {
    const saved = state.settings.statusClock[chatId];
    if (saved?.mode === "memory") { owner.checked = true; return; }
    const database = await risuai.getDatabase(["modules", "enabledModules", "moduleIntergration", "personas"]).catch(() => undefined);
    if (state.unloaded) return;
    const pool = await collectClockRegexes(character, chat, database);
    const messages = clockMessages(chat, chatId);
    const source = saved?.source;
    const present = source && pool.some(item => item.fingerprint === source.fingerprint);
    const failed = source && messages.length >= 5 && messages.slice(0, 5).every(message => !run(source, message.content));
    if (!force && present && !failed) { owner.checked = true; return; }
    const candidates = detectStatusClock(pool, messages, memoryClock(state, chatId));
    // A concurrent settings save wins over an older background result.
    if (state.settings.statusClock[chatId] !== saved || state.unloaded) return;
    const selected = saved?.mode === "manual" ? candidates.find(item => item.fingerprint === saved.source?.fingerprint) ?? candidates[0] : candidates[0];
    const next: StatusClockSetting = { mode: saved?.mode ?? "auto", candidates, ...(selected ? { source: selected } : {}) };
    if (JSON.stringify(saved) !== JSON.stringify(next)) {
      state.settings.statusClock[chatId] = next;
      await saveSettings(state.settings);
    }
    owner.checked = true;
    if (state.current?.chatId === chatId) {
      state.current.storyNow = currentStatusClock(state, chatId);
      state.publishActivity?.();
    }
  }).catch(() => {}).finally(() => { owner.pending = undefined; });
}

export function statusClockHint(now: StoryNow | undefined, source?: StatusClockSource): string {
  if (!now || !source) return "상태창 날짜를 찾지 못해서 기억 기준 날짜를 써요.";
  if (!parseIsoDate(now.date)) return `지금 ${storyNowTime(now)} · ${source.dateGroup}번 칸에서 읽었어요.`;
  const date = new Date(`${now.date}T${now.time ?? "00:00"}:00Z`);
  const day = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "short", timeZone: "UTC" }).format(date);
  const time = now.time ? ` ${new Intl.DateTimeFormat("ko-KR", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }).format(date)}` : now.daypart ? " " + now.daypart : "";
  return `지금 ${day}${time} · ${source.dateGroup}번 칸에서 읽었어요.`;
}

export function selectStatusClock(state: RuntimeState, chatId: string, value: string): void {
  const saved = state.settings.statusClock[chatId] ?? { mode: "auto", candidates: [] };
  if (value === "memory") state.settings.statusClock[chatId] = { ...saved, mode: "memory" };
  else if (value === "auto") state.settings.statusClock[chatId] = { ...saved, mode: "auto" };
  else {
    const source = saved.candidates.find(item => item.fingerprint === value);
    if (!source || saved.mode !== "memory" && saved.source?.fingerprint === value) return;
    state.settings.statusClock[chatId] = { ...saved, mode: "manual", source };
  }
  const scope = background.get(state)?.get(chatId);
  if (scope) { scope.checked = false; scope.redetect = true; }
  if (state.current?.chatId === chatId) state.current.storyNow = undefined;
}
