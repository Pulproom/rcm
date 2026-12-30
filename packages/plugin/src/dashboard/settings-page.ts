import { AUXILIARY_CENSORSHIP_RELAXATION, defaultAuxiliaryModelConfig, isMainCharacterEntity, MAX_MEMORY_BUDGET, RCM_PLUGIN_VERSION, RCM_PRODUCT_VERSION,
  SERVER_LLM_PROVIDER_OPTIONS, type CanonicalRemovalRule } from "@rcm/shared";
import type { DashboardData } from "../dashboard.js";
import type { RuntimeState } from "../types.js";
import { isServerConfigured } from "../connection.js";
import { mcpSelectorSettings } from "../mcp-selector-settings.js";
import { providerCapability, serviceTierOptions } from "../provider-settings.js";
import { isChatMemoryEnabled } from "../settings.js";
import { sourcePdfSettings } from "../source-pdf-settings.js";
import { statusClockHint } from "../status-clock.js";
import { translationConnectionSettings, translationNoteSettings } from "../translation-connection-settings.js";
import type { TranslationCacheStats } from "../translation.js";
import { pluginUpdateNeeded } from "../updates.js";
import { dashboardChat, SCOPED_SETTINGS } from "./chat-settings-actions.js";
import { avatar, btn, cells, connectionCheck, errorDetails, escapeHtml, fold, icon, linkRow, modelCard, modelCardBody, notice, secretInput, settingsSheet, sheetHtml, sheetRow } from "./film/ui.js";
import { presentSheet } from "./film/sheet.js";
import { lex } from "./lexicon.js";
import { entityForName } from "./pairs.js";
import { wallpaperPicker } from "./phone/wallpaper.js";
import { snowSeason } from "./snow.js";

/** One page per thing a setting does. `chat` belongs to the open chat, the rest to every chat. */
export const SETTINGS_SECTIONS = ["chat", "make", "send", "extract", "search", "embedding", "translation", "look", "chatui", "server"] as const;
export type SettingsSection = typeof SETTINGS_SECTIONS[number];
type VoyageState = { kind: "success" | "error" | "info"; message: string; errorReport?: string };
type Choices = ReadonlyArray<readonly [string, string]>;

export const SERVER_SETUP_REQUIRED = "먼저 서버 주소와 토큰을 설정하고 연결을 확인해 주세요.";
const NAV: Array<[string, Array<[SettingsSection, string, string, string]>]> = [
  ["모든 채팅", [["make", "기억 만들기", "pencil", "indigo"], ["send", "기억 보내기", "send", "blue"]]],
  ["보조 모델", [["extract", "추출 모델", "sparkle", "orange"], ["search", "검색 모델", "search", "purple"], ["embedding", "임베딩", "layers", "green"], ["translation", "번역", "quote", "brown"]]],
  ["화면과 연결", [["look", "대시보드 모양", "eye", "teal"], ["chatui", "채팅 화면", "bolt", "pink"], ["server", "서버", "cloud", "gray"]]],
];

export function regexRuleSummary(total: number, active: number): string {
  return `<strong>추가 제외 규칙</strong><small>${total ? `${total}개 · ${active}개 사용 중` : "없음"}</small>`;
}

export function regexRuleEditor(rule: CanonicalRemovalRule): string {
  return `<article class="settings-regex-rule" data-regex-rule><label class="settings-regex-enabled" title="규칙 사용"><input name="customRuleEnabled" type="checkbox" aria-label="규칙 사용" ${rule.enabled ? "checked" : ""}><span>규칙 사용</span></label><label class="field settings-regex-name"><span>규칙 이름</span><input name="customRuleName" value="${escapeHtml(rule.name)}" placeholder="예: 상태 패널"></label><label class="field settings-regex-flags"><span>Flags</span><input name="customRuleFlags" value="${escapeHtml(rule.flags || "gis")}" aria-describedby="regex-flags-help"></label><label class="field settings-regex-pattern"><span>정규식 패턴</span><input name="customRulePattern" value="${escapeHtml(rule.pattern)}" placeholder="제거할 문자열 패턴"></label><button class="iconbtn hit settings-regex-remove" type="button" data-action="remove-regex-rule" aria-label="규칙 삭제" title="규칙 삭제">${icon("delete")}</button></article>`;
}

export function quizManagementBusy(state: RuntimeState, data: DashboardData): boolean {
  return Boolean(data.quizStatus?.generating || state.current && (state.currentJob?.kind === "quiz" && state.currentJob.chatId === state.current.chatId
    || state.serverWorker?.quizGenerating?.chatId === state.current.chatId));
}

export const formatTranslationCacheStats = (stats: TranslationCacheStats) => `${stats.items.toLocaleString()}개 · ${(stats.bytes / 1024 / 1024).toFixed(1)} MiB`;

/**
 * The settings screen. Every control keeps its form name in `#settings-form`, so saving reads one form whatever page is open.
 * Values that only repeat a control (list rows, model cards, 이 채팅 rows) are filled by `syncSettingsPage`.
 */
export function settingsV2(
  state: RuntimeState,
  data: DashboardData,
  section: SettingsSection,
  voyageState?: VoyageState,
  voyageBusy = false,
  cacheStats: TranslationCacheStats = { items: 0, bytes: 0, maxItems: 50_000, maxBytes: 128 * 1024 * 1024 },
  sectionOpen = false,
  googleTranslationCount = 0,
): string {
  const settings = state.settings;
  const current = state.current;
  const chatId = current?.chatId ?? "";
  const chatOff = current ? "" : " disabled";
  const characterEnabled = current ? settings.characterEnabled[current.characterId] !== false : true;
  const connected = data.health?.ok === true;
  const embedding = data.health?.embedding;
  const serverLlm = data.health?.serverLlm ?? { maxInputTokens: 80000, maxOutputTokens: 24000, embeddingTimeoutMs: 15000, rerankTimeoutMs: 45000, llmTimeoutMs: 300000, engine: settings.extractionEngine, ...defaultAuxiliaryModelConfig, serviceTier: "standard" as const, keyConfigured: false, configuredProviders: [] };
  const configuredProviders = [...new Set(serverLlm.configuredProviders ?? [])];

  const hint = (text: string) => text ? `<small class="sub">${text}</small>` : "";
  // One group is one card. `foot` is the quiet line under it.
  const group = (title: string, body: string, opts: { attrs?: string; foot?: string } = {}) =>
    `<div class="setting-group"${opts.attrs ? ` ${opts.attrs}` : ""}>${title ? `<h3>${title}</h3>` : ""}<div class="cells">${body}</div>${opts.foot ?? ""}</div>`;
  const pane = (key: SettingsSection, content: string) => {
    const title = key === "chat" ? "이 채팅" : NAV.flatMap(([, rows]) => rows).find(([id]) => id === key)![1];
    return `<section data-settings-pane="${key}"${section === key ? "" : " hidden"}><h2 class="settings-pane__title">${title}</h2>${content}</section>`;
  };
  const check = (name: string, label: string, checked: boolean, note = "", disabled = false) =>
    `<label class="field field--check"><span><input name="${name}" type="checkbox"${checked ? " checked" : ""}${disabled ? " disabled" : ""}> ${label}</span>${hint(note)}</label>`;
  const options = (items: Choices, value: unknown) => items.map(([v, label]) => `<option value="${escapeHtml(v)}"${String(value) === v ? " selected" : ""}>${escapeHtml(label)}</option>`).join("");
  const select = (name: string, label: string, items: Choices, value: unknown, note = "", attrs = "") =>
    `<label class="field"${attrs}><span>${label}</span><select class="select" name="${name}">${options(items, value)}</select>${hint(note)}</label>`;
  const number = (name: string, label: string, value: unknown, range: string, note = "", attrs = "") =>
    `<label class="field"${attrs}><span>${label}</span><input class="input" name="${name}" type="number" ${range} value="${escapeHtml(value ?? "")}">${hint(note)}</label>`;
  const ownNote = (names: string) => `<p class="fcard__foot" data-own-note="${names}" hidden></p>`;
  const engine = (value: "risu" | "server") => ` data-engine-fields="${value}"${settings.extractionEngine === value ? "" : " hidden"}`;

  // 이 채팅: the saved controls stay hidden in the form and each visible row opens a sheet that writes to one of them.
  const serverLanguage = dashboardChat(data, current?.chatId)?.memoryLanguage ?? state.activeMemoryLanguages?.[chatId]
    ?? (state.lastPrepare && current?.chatId === data.chatId ? state.lastPrepare.memoryLanguage : undefined);
  const chatLanguage = settings.memoryLanguages[chatId] ?? (serverLanguage && serverLanguage !== settings.defaultMemoryLanguage ? serverLanguage : undefined);
  const pendingLanguage = dashboardChat(data, current?.chatId)?.pendingMemoryLanguage ?? state.lastPrepare?.pendingMemoryLanguage;
  const languages: Choices = [["en", "English"], ["ko", "한국어"], ["ja", "日本語"], ["zh", "中文"]];
  const profiles: Choices = [["companion", "Companion"], ["simulation", "World Simulation"]];
  const inherit: Choices = [["inherit", "공통과 같게"]], onOff: Choices = [["true", "켬"], ["false", "끔"]];
  const budgets: Choices = [...[4_000, 6_000, 8_000, 12_000].map(preset => [String(preset), preset.toLocaleString()] as const), ["custom", "직접 입력"]];
  const budget = (name: string, value: number | undefined, chat = false) => {
    const custom = value !== undefined && !budgets.some(([preset]) => preset === String(value));
    return `<label class="field" data-memory-budget><span>기억 주입량</span><select name="${name}"${chat ? ` data-scoped-setting${chatOff}` : ""}>${options(chat ? [...inherit, ...budgets] : budgets, custom ? "custom" : value ?? "inherit")}</select><input aria-label="기억 주입량 직접 입력" name="${name}Custom" type="number" min="1" max="${MAX_MEMORY_BUDGET}" step="1" required value="${value ?? settings.defaultMemoryBudget}"${custom ? "" : " hidden"}${chat && !current || !custom ? " disabled" : ""}><small class="sub"${(value ?? settings.defaultMemoryBudget) > 12_000 ? "" : " hidden"}>큰 값은 메인 모델의 문맥을 더 많이 사용해요.</small></label>`;
  };
  const scoped = (name: string, value: unknown, items: Choices) => `<select name="${name}" data-scoped-setting${chatOff}>${options([...inherit, ...items], value ?? "inherit")}</select>`;
  const scopedRow = (name: string) => linkRow({ label: SCOPED_SETTINGS[name]!.label, valueHtml: `<span data-scoped-value="${name}"></span>`, action: "pick-scoped-setting", data: { name }, disabled: !current });
  const viewpointNames = [...new Set((data.entities ?? []).filter(isMainCharacterEntity).map(entity => entity.name))];
  const viewpoint = settings.narrationViewpoint[chatId];
  if (viewpoint && !viewpointNames.includes(viewpoint)) viewpointNames.push(viewpoint);
  const clock = settings.statusClock[chatId];
  const clockOptions = (clock?.candidates ?? []).map(source => `<option value="${escapeHtml(source.fingerprint)}"${clock?.mode !== "memory" && clock?.source?.fingerprint === source.fingerprint ? " selected" : ""}>${escapeHtml(`상태창 「${source.comment || source.origin}」`)}</option>`).join("");
  const chat = pane("chat", `
    <input type="hidden" name="clearPendingMemoryLanguage" value=""><input type="hidden" name="narrationViewpointChanged" value="">
    ${current ? "" : notice("채팅을 열면 이 채팅만 따로 정할 수 있어요.")}
    ${group("", `
      ${check("characterEnabled", "이 캐릭터에서 RCM 사용", characterEnabled, `끄면 ${current?.characterName ? `${escapeHtml(current.characterName)}의` : "이 캐릭터의"} 모든 채팅에서 멈춰요.`, !current)}
      <label class="field field--check"><span><input type="checkbox" data-scoped-switch="chatEnabled"${current ? "" : " disabled"}> 이 채팅에서 RCM 사용</span><small class="sub" data-character-disabled${characterEnabled ? " hidden" : ""}>캐릭터에서 꺼져 있어서 이 채팅도 멈춰 있어요.</small></label>`)}
    ${group("이야기", `
      <label class="field"><span>서술 시점</span><select id="narration-viewpoint" name="narrationViewpoint"${chatOff}><option value="">전지적 (기본)</option>${viewpointNames.map(name => `<option value="${escapeHtml(name)}"${viewpoint === name ? " selected" : ""}>${escapeHtml(entityForName(data, name)?.displayName || name)}의 시점</option>`).join("")}</select>${hint("누가 아는지 표시만 바뀌어요. 메인 모델이 받는 기억은 같아요.")}</label>
      <label class="field"><span>이야기 날짜</span><select name="statusClock"${chatOff}>${clockOptions}${!clock?.candidates.length ? `<option value="auto"${clock?.mode !== "memory" ? " selected" : ""}>자동</option>` : ""}<option value="memory"${clock?.mode === "memory" ? " selected" : ""}>기억 기준만</option></select>${hint(escapeHtml(statusClockHint(current?.storyNow, clock?.source)))}</label>`)}
    ${group("기억 만들기", ["profile", "memoryLanguage", "extractionGroupTurns", "includeUserMessages"].map(scopedRow).join(""),
      { foot: pendingLanguage ? `<p class="fcard__foot">기억을 적는 언어는 다음 재생성부터 ${escapeHtml(languages.find(([id]) => id === pendingLanguage)?.[1] ?? pendingLanguage)}로 바뀌어요.</p>` : "" })}
    ${group("기억 보내기", ["chatMemoryBudget", "memoryOnlyInjection", "pairProgress", "upcomingOccasions"].map(scopedRow).join(""))}
    ${group("", `<button type="button" class="linkrow linkrow--act" data-action="reset-scoped-settings" disabled><span>모두 공통으로 되돌리기</span></button>`)}
    <div hidden>
      ${scoped("chatEnabled", settings.chatEnabled[chatId], onOff)}
      ${scoped("profile", settings.profiles[chatId], profiles)}
      ${scoped("memoryLanguage", chatLanguage, languages)}${settings.memoryLanguages[chatId] === undefined && chatLanguage !== undefined ? `<input type="hidden" name="memoryLanguageServerValue" value="${escapeHtml(chatLanguage)}">` : ""}
      <input name="extractionGroupTurns" type="number" min="1" max="50" step="1" value="${settings.extractionGroupTurns[chatId] ?? ""}" data-scoped-setting${chatOff}>
      ${scoped("includeUserMessages", settings.includeUserMessages[chatId], onOff)}
      ${budget("chatMemoryBudget", settings.memoryBudgets[chatId], true)}
      ${scoped("memoryOnlyInjection", settings.memoryOnlyInjection[chatId], onOff)}
      ${scoped("pairProgress", settings.pairProgress[chatId], onOff)}
      ${scoped("upcomingOccasions", settings.upcomingOccasions[chatId], onOff)}
    </div>`);

  const rules = settings.canonicalizationPolicy.customRules;
  const make = pane("make", `
    ${group("", `
      ${check("defaultChatEnabled", "RCM 사용", settings.defaultChatEnabled, "끄면 따로 켠 채팅에서만 기억을 만들어요.")}
      ${select("defaultProfile", "채팅 유형", profiles, settings.defaultProfile, "무엇을 더 챙겨 기억할지 달라져요.")}
      ${select("defaultMemoryLanguage", "기억을 적는 언어", languages, settings.defaultMemoryLanguage, "새 채팅부터 적용돼요.")}
      ${check("defaultIncludeUserMessages", "유저 메시지도 기억에 포함", settings.defaultIncludeUserMessages)}`,
      { foot: ownNote("chatEnabled profile memoryLanguage extractionGroupTurns includeUserMessages") })}
    ${group("정리하는 때", `
      ${number("defaultExtractionGroupTurns", "한 번에 정리할 턴", settings.defaultExtractionGroupTurns, 'min="1" max="50" step="1" required', "보호가 끝난 턴을 이만큼 모아 기억으로 만들어요.")}
      ${number("editProtectionTurns", "수정 보호 · 턴", settings.editProtectionTurns, 'min="1" max="5" step="1" required', "최근 턴은 수정이 끝날 때까지 기다려요.")}
      ${check("postExtractionReview", "보조 모델로 한 번 더 재검수", settings.postExtractionReview, "정확도가 오르는 대신 호출이 늘어나요.")}`)}
    ${group("원문에서 뺄 것", `
      ${check("useLightboard", "Lightboard 데이터", settings.canonicalizationPolicy.useLightboard, "LBDATA와 lb-lazy 태그를 기억 입력에서 빼요.")}
      <details class="fold" data-regex-disclosure><summary><span class="settings-regex-summary">${regexRuleSummary(rules.length, rules.filter((rule) => rule.enabled).length)}</span><span class="chev" aria-hidden="true">${icon("chevron")}</span></summary><div class="fold__body"><div class="settings-regex-body"><div class="settings-regex-list" data-regex-rules data-saved="${rules.length}">${rules.map(regexRuleEditor).join("")}<div class="settings-regex-empty" data-regex-empty ${rules.length ? "hidden" : ""}>추가한 제외 규칙이 없어요.</div></div><p class="settings-regex-note" id="regex-flags-help">위에서부터 순서대로 적용해요. Flags 기본값은 <code>gis</code>이고, 이미 만든 기억에는 다시 만들 때 적용돼요.</p><button class="btn btn--quiet" type="button" data-action="add-regex-rule">규칙 추가</button></div></div></details>`)}`);

  const send = pane("send", `
    ${group("", `
      ${budget("defaultMemoryBudget", settings.defaultMemoryBudget)}
      ${check("defaultMemoryOnlyInjection", "기억만 보내기", settings.defaultMemoryOnlyInjection, "인물·현재 탭은 계속 기록하지만 상태 장부는 보내지 않아요.")}`,
      { foot: ownNote("chatMemoryBudget memoryOnlyInjection pairProgress upcomingOccasions") })}
    ${group("함께 알리기", `
      ${check("defaultPairProgress", "진도 알리기", settings.defaultPairProgress, "아직 기록되지 않은 두 사람의 경험을 알려 줘요.")}
      ${check("defaultUpcomingOccasions", "다가오는 일정 알리기", settings.defaultUpcomingOccasions, "7일 안의 생일·기념일·달력 일정을 한 줄로 알려 줘요.")}`)}
    ${group("최근 대화", `
      ${number("sourceProtectionTurns", "원문 보호 · 턴", settings.sourceProtectionTurns, 'min="1" max="20" step="1" required', "최근 턴과 겹치는 기억은 덜 넣어요.")}
      ${check("historyCutEnabled", "채팅 자르기 (실험적)", settings.historyCutEnabled, "입력 한도에 가까워지면 기억 정리가 끝난 오래된 대화를 묶어서 요청에서 빼요. 원본 채팅은 그대로예요.")}
      <label class="field"${settings.historyCutEnabled ? "" : " hidden"}><span>자르기 기준 · 토큰</span><input name="historyCutTokens" type="number" min="1000" step="1" placeholder="자동" value="${settings.historyCutTokens ?? ""}"${settings.historyCutEnabled ? "" : " disabled"}>${hint("비우면 Risu 최대 컨텍스트에서 응답 토큰을 빼요. 한도에 맞춰 기억 정리 시점을 조절하고, 최근 3턴과 아직 정리하지 않은 대화는 남겨요.")}</label>`)}`);

  const setup = !isServerConfigured(settings) || !connected ? notice(SERVER_SETUP_REQUIRED, { action: btn("서버 설정으로 이동", { kind: "quiet", action: "settings-section", data: { section: "server" } }) }) : "";
  const capability = providerCapability(serverLlm.provider);
  const extract = pane("extract", `${setup}
    ${group("", `
      ${modelCard("server", engine("server"))}
      ${linkRow({ label: "모델과 연결 바꾸기", action: "settings-sheet-open", data: { sheet: "server-connection" }, attrs: engine("server") })}
      <div${engine("server")}>${connectionCheck("server")}</div>
      ${select("auxiliaryMode", "Risu 모델 슬롯", [["main", "Main"], ["memory", "Memory"], ["otherAx", "Other AX"], ["static", "고정 모델 ID"]], settings.auxiliaryMode, "", engine("risu"))}
      <label class="field" data-engine-fields="risu" data-static-model${settings.extractionEngine === "risu" && settings.auxiliaryMode === "static" ? "" : " hidden"}><span>고정 모델 ID</span><input name="staticModel" value="${escapeHtml(settings.staticModel)}"></label>
      <div${engine("risu")}>${connectionCheck("risu")}</div>`)}
    ${group("보내는 방식", `
      ${select("extractionEngine", "처리 위치", [["risu", "Risu 보조 모델"], ["server", "RCM 서버"]], settings.extractionEngine)}
      ${sourcePdfSettings(serverLlm, settings.extractionEngine)}
      ${check("relaxAuxiliaryCensorship", "추가 검열 완화 (실험적)", serverLlm.relaxAuxiliaryCensorship === true, "모델이 기억 정리를 거절할 때 켜 봐 주세요.")}
      ${fold("추가되는 문구", `<p class="settings-sent-text">${escapeHtml(AUXILIARY_CENSORSHIP_RELAXATION)}</p>`)}`, { attrs: "data-source-pdf" })}
    ${group("한도", `
      ${number("maxInputTokens", "최대 입력 토큰", serverLlm.maxInputTokens ?? 80000, 'min="1024" step="1"', "넘치는 입력은 원문을 보존하며 나누어 처리해요.")}
      ${number("maxOutputTokens", "최대 출력 토큰", serverLlm.maxOutputTokens ?? 24000, 'min="256" step="1"', "", engine("server"))}
      ${number("llmTimeoutSeconds", "대기 시간 · 초", (serverLlm.llmTimeoutMs ?? 300000) / 1000, 'min="30" max="900" step="1"')}`,
      { foot: `<p class="fcard__foot"${engine("risu")}>출력 토큰은 Risu 보조 모델 설정을 따라요.</p>` })}
    ${settingsSheet("server-connection", "추출 모델 연결", [
      `<label class="field"><span>프로바이더</span><select class="select" name="serverLlmProvider" data-previous-provider="${serverLlm.provider}" data-configured-providers="${escapeHtml(configuredProviders.join(","))}">${options(SERVER_LLM_PROVIDER_OPTIONS, serverLlm.provider)}</select></label>
      <label class="field"><span>모델 ID</span><input class="input" name="serverLlmModel" placeholder="${capability.defaultModel || "사용할 모델 ID"}" value="${escapeHtml(serverLlm.model)}"></label>
      <label class="field"><span>${capability.credentialLabel}</span>${secretInput("serverLlmApiKey", capability.credentialLabel, { placeholder: capability.credentialPlaceholder })}</label>`,
      `<label class="field"><span>엔드포인트</span><input class="input" name="serverLlmEndpoint" value="${escapeHtml(serverLlm.endpoint)}"></label>
      ${number("serverLlmTemperature", "Temperature", serverLlm.temperature, 'min="0" max="2" step="0.05"', "", capability.temperature ? "" : " hidden")}
      ${select("serverLlmThinking", "Thinking", [["default", "기본값"], ["off", "Off"], ["low", "Low"], ["medium", "Medium"], ["high", "High"]], serverLlm.thinking, "", capability.thinking ? "" : " hidden")}
      <label class="field"${capability.serviceTier ? "" : " hidden"}><span>처리 등급</span><select class="select" name="serverLlmServiceTier">${serviceTierOptions(serverLlm.provider, serverLlm.serviceTier, true)}</select></label>`,
      connected && configuredProviders.length ? `<button type="button" class="linkrow linkrow--act is-danger" data-action="remove-server-llm-key" data-remove-server-row${serverLlm.keyConfigured ? "" : " hidden"}><span>저장된 인증정보 삭제</span></button>` : ""])}`);

  const search = pane("search", `${setup}
    ${group("기억 도구", `
      ${check("memoryToolsEnabled", "메인 모델에 기억 도구 제공", settings.memoryToolsEnabled, "끄면 자동 주입만 사용해요.")}
      ${number("mcpCap", "도구 호출당 최대 반환량", settings.mcpCap, 'min="1500" max="4000" step="1" required')}`)}
    ${mcpSelectorSettings(data.health?.mcpSelector, configuredProviders)}`);

  const look = pane("look", group("", `
    <div class="field"><span class="label">화면 테마</span><div class="seg" role="radiogroup" aria-label="화면 테마"><label><input class="input" type="radio" name="dashboardTheme" value="dark"${settings.dashboardTheme === "light" ? "" : " checked"}><span>${lex().themeDark}</span></label><label><input class="input" type="radio" name="dashboardTheme" value="light"${settings.dashboardTheme === "light" ? " checked" : ""}><span>${lex().themeLight}</span></label></div></div>
    ${wallpaperPicker(settings)}
    ${/* The switch only appears while it can snow; other months keep the saved value. */ ""}${snowSeason(new Date()) ? check("christmasSnow", "눈 내리기", settings.christmasSnow !== false) : settings.christmasSnow !== false ? '<input type="hidden" name="christmasSnow" value="on">' : ""}`));
  const quizBusy = quizManagementBusy(state, data);
  const chatui = pane("chatui", `
    ${group("", `
      ${check("statusWidgetVisible", "상태 칩 보이기", settings.statusWidgetVisible !== false)}
      ${check("majorAlerts", "주요 알림 띄우기", settings.majorAlerts !== false)}
      ${check("quizEnabled", "퀴즈 사용", settings.quizEnabled === true, "답변을 기다리는 동안 칩에서 풀어요. 보조 모델 호출이 조금 늘어나요.")}`)}
    ${current && data.health?.capabilities?.quizManagement ? group("이 채팅 퀴즈", `
      <button type="button" class="linkrow linkrow--act" data-action="quiz-regenerate"${quizBusy ? " disabled" : ""}><span>남은 퀴즈 새로 만들기</span></button>
      <button type="button" class="linkrow linkrow--act" data-action="quiz-reset-stats"${quizBusy ? " disabled" : ""}><span>점수 초기화</span></button>`, { attrs: "data-quiz-controls" }) : ""}`);

  const issue = data.connectionIssue;
  const connectionKind = issue?.kind === "incompatible" || !data.health?.ok && issue?.kind === "unconfigured" ? "is-pending" : data.health?.ok ? "is-ok" : "is-error";
  const embeddingState = !data.health ? "서버 상태를 확인할 수 없음" : embedding?.ready ? "의미 검색 사용 가능" : embedding?.configured ? "임베딩 준비 중 · 단어 검색으로 대신해요" : "Voyage 키 없음 · 단어 검색으로 대신해요";
  const server = pane("server", `
    <div class="settings-connection ${connectionKind}" role="status"><span class="settings-connection__mark">${icon(connectionKind === "is-ok" ? "check" : connectionKind === "is-pending" ? "clock" : "error")}</span><div><strong>${issue?.title ?? (data.health?.ok ? "RCM 서버 연결됨" : "RCM 서버 연결 안 됨")}</strong><small>${data.health?.version ? `버전 ${escapeHtml(data.health.version)} · ` : ""}${embeddingState}</small></div></div>
    ${group("연결", `
      <label class="field"><span>서버 주소</span><input name="serverUrl" value="${escapeHtml(settings.serverUrl)}"></label>
      <label class="field"><span>서버 토큰</span>${secretInput("serverToken", "서버 토큰", { value: settings.serverToken })}</label>`)}
    ${serverUpdates(state, data, group)}`);

  // Voyage saves through its own form, and translation controls join the settings form by id.
  const voyage = pane("embedding", `
    <form id="voyage-form">${group("", `
      ${modelCard("voyage", "", { name: embedding?.model || "Voyage", provider: "Voyage", key: embedding?.configured === true })}
      <label class="field"><span>Voyage API 키</span>${secretInput("voyageApiKey", "Voyage API 키", { placeholder: embedding?.configured ? "저장된 키 유지" : "키 입력", disabled: voyageBusy })}</label>
      <div>${connectionCheck("voyage")}</div>
      ${embedding?.configured ? `<button type="button" class="linkrow linkrow--act is-danger" data-action="remove-voyage-key"><span>저장된 키 삭제</span></button>` : ""}`,
      { foot: embedding?.configured ? "" : '<p class="fcard__foot">키가 없으면 뜻이 비슷한 기억 대신 같은 단어가 있는 기억을 찾아요.</p>' })}
      ${voyageState ? `<div class="notice" role="${voyageState.kind === "success" ? "status" : "alert"}">${icon(voyageState.kind === "success" ? "check" : "error")}<div>${escapeHtml(voyageState.message)}${errorDetails(voyageState.errorReport)}</div></div>` : ""}</form>
    ${group("대기 시간", `
      <label class="field"><span>임베딩 · 초</span><input form="settings-form" name="embeddingTimeoutSeconds" type="number" min="0.25" max="60" step="0.25" value="${(serverLlm.embeddingTimeoutMs ?? 15000) / 1000}"></label>
      <label class="field"><span>재정렬 · 초</span><input form="settings-form" name="rerankTimeoutSeconds" type="number" min="1" max="90" step="1" value="${(serverLlm.rerankTimeoutMs ?? 45000) / 1000}"></label>`)}`);
  const showGoogle = section === "translation" && googleTranslationCount > 0 && settings.translationProvider !== "google"
    && current && isChatMemoryEnabled(settings, current.chatId, current.characterId);
  const mode = (value: "risu" | "server") => ` data-translation-mode="${value}"${settings.translationProvider === value ? "" : " hidden"}`;
  const llm = ` data-translation-llm${settings.translationProvider === "google" ? " hidden" : ""}`;
  const translation = pane("translation", `
    ${group("", `
      <label class="field"><span>기억 표시</span><select form="settings-form" name="translationDisplay">${options([["ko", "한국어 참고"], ["en", "원문"]], settings.translationDisplay)}</select></label>
      <label class="field"><span>번역 방식</span><select form="settings-form" name="translationProvider">${options([["google", "Google 번역 (무료)"], ["risu", "Risu 보조 모델"], ["server", "RCM 서버 모델"]], settings.translationProvider)}</select></label>
      <label class="field field--check"><span><input form="settings-form" name="translationBackground" type="checkbox"${settings.translationBackground ? " checked" : ""}> 백그라운드 자동 번역</span><small class="sub">꺼두면 보고 있는 항목만 번역해요.</small></label>`)}
    ${group("번역 모델", `
      ${modelCard("translation", mode("server"))}
      ${linkRow({ label: "모델과 연결 바꾸기", action: "settings-sheet-open", data: { sheet: "translation-connection" }, attrs: mode("server") })}
      <label class="field"${mode("risu")}><span>모델 슬롯</span><select form="settings-form" name="translationSlot">${options([["translate", "Risu 번역 슬롯"], ["main", "Main"], ["memory", "Memory"], ["otherAx", "Other AX"], ["static", "고정 모델 ID"]], settings.translationSlot)}</select></label>
      <label class="field" data-translation-static${settings.translationProvider === "risu" && settings.translationSlot === "static" ? "" : " hidden"}><span>고정 모델 ID</span><input form="settings-form" name="translationModel" value="${escapeHtml(settings.translationModel)}"></label>
      <label class="field"${mode("risu")}><span>최대 출력 토큰</span><input form="settings-form" name="translationMaxOutput" type="number" min="256" max="128000" step="1" value="${settings.translationMaxOutput}"></label>
      <div${llm}>${connectionCheck("translation")}</div>`, { attrs: llm.trim() })}
    ${group("번역할 때 참고", translationNoteSettings(settings), { attrs: llm.trim() })}
    ${group("번역 캐시", `
      <div class="field"><span>저장된 번역</span><div class="settings-cache-row"><span class="sub">${formatTranslationCacheStats(cacheStats)}</span></div></div>
      <div class="field" data-google-retranslation-row ${showGoogle ? "" : "hidden"}><span>Google 번역</span><div class="settings-cache-row"><span class="sub" data-google-retranslation-count>현재 채팅 ${googleTranslationCount}개 남음</span></div></div>
      <button type="button" class="linkrow linkrow--act" data-action="retranslate-google" data-google-retranslation-row ${showGoogle ? "" : "hidden"}><span>보조 모델로 다시 번역</span></button>
      <button type="button" class="linkrow linkrow--act" data-action="clear-chat-translation-cache"${chatOff}><span>이 채팅 비우기</span></button>
      <button type="button" class="linkrow linkrow--act" data-action="clear-translation-cache"><span>전체 비우기</span></button>`)}
    ${translationConnectionSettings(settings, serverLlm, data.health?.translationConnection)}`);

  const fixedValue: Partial<Record<SettingsSection, string>> = {
    embedding: embedding?.configured ? "Voyage" : "키 없음",
    server: `<span class="settings-nav__dot ${connectionKind}"></span>${connectionKind === "is-ok" ? "연결됨" : issue?.kind === "incompatible" ? "업데이트 필요" : "연결 안 됨"}`,
  };
  const navRow = (key: SettingsSection, lead: string, title: string, className = "") => `<button type="button" class="settings-nav__row${className}" data-action="settings-section" data-section="${key}"${section === key ? ' aria-current="true"' : ""}>${lead}<span class="settings-nav__t">${title}</span><em${fixedValue[key] === undefined ? ` data-nav-value="${key}"` : ""}>${fixedValue[key] ?? ""}</em>${icon("chevron")}</button>`;
  const nav = `<nav class="settings-nav" aria-label="설정 구간">
    <div class="cells">${navRow("chat", avatar(current?.characterName || current?.chatTitle || "?"), `이 채팅<small>${current ? escapeHtml([current.chatTitle, current.characterName].filter(Boolean).join(" · ")) : "열린 채팅 없음"}</small>`, " settings-nav__row--chat")}</div>
    ${NAV.map(([title, rows]) => `<h3 class="sec">${title}</h3><div class="cells">${rows.map(([key, label, name, color]) => navRow(key, `<span class="settings-nav__ic settings-nav__ic--${color}">${icon(name)}</span>`, label)).join("")}</div>`).join("")}</nav>`;
  return `<div class="settingspage${sectionOpen ? " is-open" : ""}"${connected ? "" : " data-offline"}><div class="intro"><h2 class="sr-only">설정</h2></div>${nav}<div class="settings-panel"><button type="button" class="back hit settings-back" data-action="settings-back">${icon("back")}<span>설정</span></button><form id="settings-form">${chat}${make}${send}${extract}${search}${look}${chatui}${server}</form>${voyage}${translation}</div>
    <div class="settings-bar" role="status" hidden><span data-change-count></span>${btn(voyageBusy ? "저장 중…" : "저장", { kind: "primary", action: "submit-form", data: { formId: "settings-form" }, disabled: voyageBusy })}</div></div>`;
}

function serverUpdates(state: RuntimeState, data: DashboardData, group: (title: string, body: string) => string): string {
  const status = state.updateStatus;
  const pluginOutdated = pluginUpdateNeeded(status);
  const serverVersion = data.health?.ok ? data.health.version || status?.currentServerVersion : undefined;
  const needsAction = Boolean(status?.available || status?.restartRequired || pluginOutdated);
  const mismatch = data.connectionIssue?.kind === "incompatible";
  const serverOlder = mismatch && data.connectionIssue?.requiredUpdate !== "plugin";
  const managed = status?.configured && status.canApplyAutomatically;
  const manual = serverOlder && !managed
    ? `<p class="fcard__foot">${!status ? "자동 업데이트 정보를 확인하지 못했어요." : !status.configured ? "이 서버에는 자동 업데이트가 설정되어 있지 않아요." : "이 설치는 자동 재시작을 지원하지 않아요."} 서버 설치 패키지를 내려받아 수동으로 업데이트해 주세요. 사용자 설정과 기억 데이터는 유지돼요.</p><a class="btn btn--primary" href="https://github.com/Pulproom/rcm/releases/latest" target="_blank" rel="noopener noreferrer">서버 패키지 받기</a>` : "";
  const pending = needsAction || serverOlder;
  const update = status?.configured && (!mismatch || serverOlder && managed) ? group("업데이트", `<div class="settings-connection ${status.error ? "is-error" : pending ? "is-pending" : "is-ok"}" role="status"><span class="settings-connection__mark">${icon(status.error ? "error" : pending ? "clock" : "check")}</span><div><strong>${status.error ? "업데이트 확인 필요" : status.restartRequired ? status.canApplyAutomatically ? "서버 업데이트 설치 가능" : "서버 재시작 필요" : status.available ? `${escapeHtml(status.latestVersion ?? "새 버전")} 설치 가능` : serverOlder ? "서버 업데이트 필요" : pluginOutdated ? "플러그인 업데이트 필요" : "최신 버전 사용 중"}</strong><small>서버 ${escapeHtml(status.currentServerVersion)}${pluginOutdated ? ` · 플러그인 ${escapeHtml(status.latestPluginVersion ?? "새 버전")}` : ""}</small></div></div>
    ${status.restartRequired && status.canApplyAutomatically || status.available && status.canStageServer ? `<button type="button" class="linkrow linkrow--act" data-action="stage-server-update"><span>${status.canApplyAutomatically ? "서버 업데이트 설치" : "서버 업데이트 준비"}</span></button>` : ""}
    <button type="button" class="linkrow linkrow--act" data-action="check-update"><span>다시 확인</span></button>`)
    + [serverOlder ? "서버를 먼저 업데이트해 주세요. 설치 후 다시 연결돼요." : "", status.error ? escapeHtml(status.error) : "", pluginOutdated ? "Risu 플러그인 메뉴의 + 버튼으로 새 플러그인을 설치해 주세요." : ""].filter(Boolean).map(text => `<p class="fcard__foot">${text}</p>`).join("") : "";
  return `${mismatch ? `<p class="fcard__foot">${escapeHtml(data.connectionIssue!.detail)}</p>` : ""}${manual}${update}
    <p class="fcard__foot">RCM ${escapeHtml(RCM_PRODUCT_VERSION)} · 플러그인 ${escapeHtml(RCM_PLUGIN_VERSION)}${serverVersion ? ` · 서버 ${escapeHtml(serverVersion)}` : ""} · <button type="button" class="linkbtn" data-action="release-notes">업데이트 내역</button></p>`;
}

type Control = HTMLInputElement | HTMLSelectElement;
const controlOf = (root: ParentNode, name: string) => root.querySelector<Control>(`[name="${name}"]`);
const optionText = (control: Control | null) => control instanceof HTMLSelectElement ? control.selectedOptions[0]?.textContent ?? "" : "";
/** What a control says in a row: 켬/끔, the chosen option, or the number with its unit. */
function controlText(root: ParentNode, control: Control | null, unit = ""): string {
  if (!control) return "";
  if (control instanceof HTMLInputElement) return control.type === "checkbox" ? control.checked ? "켬" : "끔" : control.value + unit;
  if (control.value === "true" || control.value === "false") return control.value === "true" ? "켬" : "끔";
  return control.value === "custom" ? Number(controlOf(root, `${control.name}Custom`)?.value).toLocaleString() : optionText(control);
}
const isOwn = (control: Control | null) => Boolean(control && !control.disabled && control.value !== "" && control.value !== "inherit");
const commonText = (root: ParentNode, name: string) => controlText(root, controlOf(root, SCOPED_SETTINGS[name]!.common), SCOPED_SETTINGS[name]!.unit);

/** Settings that differ from the saved screen. A connection sheet or the rule list counts once. */
export function changedSettings(root: ParentNode, photoChanged = false): number {
  const changed = new Set<string>(photoChanged ? ["home-photo"] : []);
  root.querySelectorAll<Control>(".settingspage :is(input, select)[name]").forEach(control => {
    const edited = control instanceof HTMLSelectElement
      ? control.value !== ([...control.options].find(option => option.defaultSelected) ?? control.options[0])?.value
      : control.type === "hidden" ? false
        // A chosen photo clears the colour radios; only a newly picked radio is a change.
        : control.type === "radio" ? control.checked && !control.defaultChecked
          : control.type === "checkbox" ? control.checked !== control.defaultChecked : !control.disabled && control.value !== control.defaultValue;
    if (!edited) return;
    changed.add(control.closest("[data-regex-rules]") ? "rules" : control.closest("dialog")?.id ?? control.name.replace(/Custom$/, ""));
  });
  const rules = root.querySelector<HTMLElement>("[data-regex-rules]");
  if (rules && (rules.querySelector("[data-new]") || rules.querySelectorAll("[data-regex-rule]").length !== Number(rules.dataset.saved))) changed.add("rules");
  return changed.size;
}

/** Fills every value that repeats a control. Runs after a render and after each edit, so unsaved choices show everywhere. */
export function syncSettingsPage(root: HTMLElement, photoChanged = false): number {
  const page = root.querySelector<HTMLElement>(".settingspage");
  if (!page) return 0;
  const get = (name: string) => controlOf(page, name);
  const names = Object.keys(SCOPED_SETTINGS), own = names.filter(name => isOwn(get(name)));
  page.querySelectorAll<HTMLElement>("[data-scoped-value]").forEach(cell => {
    const name = cell.dataset.scopedValue!, mine = own.includes(name);
    cell.classList.toggle("is-own", mine);
    cell.innerHTML = `${mine ? "" : "<i>공통</i>"}${escapeHtml(mine ? controlText(page, get(name), SCOPED_SETTINGS[name]!.unit) : commonText(page, name))}`;
  });
  const chatSwitch = page.querySelector<HTMLInputElement>('[data-scoped-switch="chatEnabled"]'), chatEnabled = get("chatEnabled");
  if (chatSwitch) chatSwitch.checked = isOwn(chatEnabled) ? chatEnabled!.value === "true" : (get("defaultChatEnabled") as HTMLInputElement).checked;
  const reset = page.querySelector<HTMLButtonElement>('[data-action="reset-scoped-settings"]');
  if (reset) reset.disabled = !own.length;
  page.querySelectorAll<HTMLElement>("[data-own-note]").forEach(note => {
    const labels = note.dataset.ownNote!.split(" ").filter(name => own.includes(name)).map(name => SCOPED_SETTINGS[name]!.label);
    note.hidden = !labels.length;
    note.innerHTML = `<b>이 채팅</b>에서 따로 정한 것: ${labels.map(escapeHtml).join(", ")}`;
  });
  const modelName = (prefix: string) => { const input = get(`${prefix}Model`) as HTMLInputElement | null; return input?.value.trim() || input?.placeholder || "모델 없음"; };
  for (const [card, prefix, group] of [["server", "serverLlm", ""], ["mcp", "mcp", "[data-mcp-selector]"], ["translation", "translationServer", "[data-translation-dedicated]"]] as const) {
    const box = page.querySelector<HTMLElement>(`[data-model-card="${card}"]`);
    if (!box) continue;
    const provider = get(`${prefix}Provider`), saved = group ? page.querySelector<HTMLElement>(group)?.dataset : undefined;
    const configured = (page.querySelector<HTMLElement>('[name="serverLlmProvider"]')?.dataset.configuredProviders ?? "").split(",");
    const shared = !group || get(`${prefix}CredentialSource`)?.value !== "dedicated";
    const typed = Boolean(get(`${prefix}ApiKey`)?.value) && (!group || !shared);
    const ready = shared ? configured.includes(provider?.value ?? "") : saved?.keySaved === "true" && saved.keyProvider === provider?.value && saved.keyEndpoint === get(`${prefix}Endpoint`)?.value;
    box.innerHTML = modelCardBody({ name: modelName(prefix), provider: optionText(provider), key: typed || ready, keyText: typed ? "새 키" : undefined });
  }
  const on = (name: string) => (get(name) as HTMLInputElement | null)?.checked === true;
  const offline = page.hasAttribute("data-offline") ? "연결 안 됨" : "";
  const translate = get("translationProvider")?.value;
  const values: Partial<Record<SettingsSection, string>> = {
    chat: own.length ? `따로 정한 것 ${own.length}개` : "",
    make: on("defaultChatEnabled") ? `${get("defaultExtractionGroupTurns")?.value || "–"}턴마다` : "꺼짐",
    send: `${controlText(page, get("defaultMemoryBudget"))} 토큰`,
    extract: get("extractionEngine")?.value === "server" ? offline || modelName("serverLlm") : "Risu 보조 모델",
    search: !on("memoryToolsEnabled") ? "꺼짐" : offline || (!on("mcpEnabled") ? "모델 없이" : get("mcpEngine")?.value === "risu" ? "Risu 보조 모델" : modelName("mcp")),
    translation: translate === "google" ? "Google 번역" : translate === "risu" ? "Risu 보조 모델" : offline || modelName("translationServer"),
    look: page.querySelector<HTMLInputElement>('[name="dashboardTheme"]:checked')?.closest("label")?.textContent ?? "",
    chatui: [["statusWidgetVisible", "칩"], ["majorAlerts", "알림"], ["quizEnabled", "퀴즈"]].filter(([name]) => on(name!)).map(([, label]) => label).join(" · ") || "모두 꺼짐",
  };
  page.querySelectorAll<HTMLElement>("[data-nav-value]").forEach(cell => { cell.textContent = values[cell.dataset.navValue as SettingsSection] ?? ""; });
  const count = changedSettings(root, photoChanged), bar = page.querySelector<HTMLElement>(".settings-bar");
  if (bar) { bar.hidden = !count; bar.querySelector("[data-change-count]")!.textContent = `바꾼 것 ${count}개`; }
  return count;
}

const PROFILE_NOTES: Record<string, string> = { companion: "관계 장면, 감정, 약속을 더 챙겨요", simulation: "발견, 세계 변화, 갈등을 더 챙겨요" };

/** Asks how this chat should treat one setting and writes the answer to its hidden control. Nothing is saved yet. */
export async function chooseScopedSetting(root: HTMLElement, name: string): Promise<void> {
  const control = controlOf(root, name), setting = SCOPED_SETTINGS[name];
  if (!control || !setting || control.disabled) return;
  const id = "rcm-scoped-setting", select = control instanceof HTMLSelectElement ? control : undefined;
  const typed = select ? controlOf(root, `${name}Custom`) as HTMLInputElement | null : control as HTMLInputElement;
  const picked = select ? select.value : control.value ? "custom" : "inherit";
  const radio = (value: string) => `<input type="radio" name="pick" value="${value}"${picked === value ? " checked" : ""}>`;
  const row = (value: string, title: string, sub = "") => sheetRow({ tag: "label", title, sub, endHtml: radio(value) });
  const choices = select ? [...select.options].filter(option => option.value !== "inherit").map(option => row(option.value, option.text, name === "profile" ? PROFILE_NOTES[option.value] : "")) : [row("custom", "직접 정하기")];
  const input = typed ? `<label class="field" data-typed><span class="label">${escapeHtml(setting.label)}</span><input class="input" type="number" name="typed" min="${typed.min}" max="${typed.max}" step="1" required value="${escapeHtml(typed.value || controlOf(root, setting.common)?.value || "")}"></label>` : "";
  const body = cells([row("inherit", "공통과 같게", commonText(root, name))]) + cells(choices) + (input ? `<div class="cells form-rows" data-typed-card>${input}</div>` : "");
  const choice = await presentSheet({ id, html: sheetHtml({ id, title: setting.label, body, foot: '<button type="button" class="btn btn--primary" data-apply>적용</button>' }),
    ready: dialog => {
      const number = dialog.querySelector<HTMLInputElement>('[name="typed"]'), card = dialog.querySelector<HTMLElement>("[data-typed-card]");
      const value = () => dialog.querySelector<HTMLInputElement>('[name="pick"]:checked')!.value;
      const sync = () => { if (card && number) { card.hidden = value() !== "custom"; number.disabled = card.hidden; } };
      const apply = () => { if (!number || number.disabled || number.reportValidity()) dialog.close("confirm"); };
      sync();
      dialog.addEventListener("change", event => { sync(); if ((event.target as HTMLInputElement).value === "custom") number?.focus(); });
      dialog.querySelector("[data-apply]")!.addEventListener("click", apply);
      dialog.addEventListener("keydown", event => { if (event.key === "Enter" && event.target === number && !event.isComposing) { event.preventDefault(); apply(); } });
    } }, (value, dialog) => value === "confirm" ? { pick: dialog.querySelector<HTMLInputElement>('[name="pick"]:checked')!.value, typed: dialog.querySelector<HTMLInputElement>('[name="typed"]')?.value ?? "" } : undefined);
  if (!choice || !control.isConnected) return;
  if (choice.pick === "custom" && typed) typed.value = choice.typed;
  if (select) select.value = choice.pick; else if (choice.pick === "inherit") control.value = "";
  control.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Brings a control that needs attention on screen: its page, then its sheet. */
export function revealSettingsControl(control: HTMLElement, openSection: (section: SettingsSection) => void, openSheet: (dialog: HTMLDialogElement) => void): void {
  const pane = control.closest<HTMLElement>("[data-settings-pane]");
  if (pane?.hidden) openSection(pane.dataset.settingsPane as SettingsSection);
  const dialog = control.closest("dialog");
  if (dialog && !dialog.open) openSheet(dialog);
}
