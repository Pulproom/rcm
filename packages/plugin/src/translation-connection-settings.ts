import { estimateTokens, initialTranslationConnection, TranslationConnectionConfigSchema, SERVER_LLM_PROVIDER_OPTIONS,
  defaultAuxiliaryModelConfig, SERVER_LLM_DEFAULT_MODELS, type TranslationConnectionConfig, type ServerLlmPublicConfig, type TranslationConnectionPublicConfig } from "@rcm/shared";
import type { PluginSettings } from "./types.js";
import { providerCapability, updateProviderFields } from "./provider-settings.js";
import { secretInput, maskSecretInputs, settingsSheet } from "./dashboard/film/ui.js";
import { readTranslatorLore } from "./setup-sources.js";

const escape=(value:unknown)=>String(value).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
type TranslationSettingsContext = {
  settings: PluginSettings;
  extraction?: Pick<ServerLlmPublicConfig, "provider" | "endpoint" | "serviceTier" | "model">;
  connection?: TranslationConnectionConfig | TranslationConnectionPublicConfig;
};

/** Use the same saved-or-local source and schema defaults as the connection form. */
export function displayedTranslationConnection({ settings, extraction, connection }: TranslationSettingsContext): TranslationConnectionConfig {
  const config = connection ?? initialTranslationConnection(extraction ?? { ...defaultAuxiliaryModelConfig, serviceTier: "standard" }, {
    model: settings.translationServerModel, temperature: settings.translationTemperature,
    thinking: settings.translationThinking, maxOutput: settings.translationServerMaxOutput,
  });
  return TranslationConnectionConfigSchema.parse({ ...config, temperature: Number(config.temperature), maxOutputTokens: Number(config.maxOutputTokens ?? 16000) });
}

/** Translation content only: scheduling, budgets and extraction-only controls do not invalidate prose. */
export function translationOutputSettingsChanged(previous: TranslationSettingsContext, next: TranslationSettingsContext): boolean {
  const output = (context: TranslationSettingsContext) => {
    const settings = context.settings;
    if (settings.translationProvider === "google") return ["google"];
    const notes = [settings.translationUseCardNote, settings.translationUseLoreNote ? settings.translationLoreNoteName : ""];
    if (settings.translationProvider === "risu") return ["risu", ...notes, settings.translationSlot, settings.translationSlot === "static" ? settings.translationModel : ""];
    const config = displayedTranslationConnection(context);
    const endpoint = config.endpoint.replace(/\/+$/, "");
    const extraction = context.extraction ?? defaultAuxiliaryModelConfig;
    const shared = config.credentialSource === "shared" && config.provider === extraction.provider && endpoint === extraction.endpoint.replace(/\/+$/, "");
    const model = config.model || (shared ? extraction.model : SERVER_LLM_DEFAULT_MODELS[config.provider]);
    return ["server", ...notes, config.provider, endpoint, config.credentialSource, model, config.temperature, config.thinking];
  };
  return JSON.stringify(output(previous)) !== JSON.stringify(output(next));
}

export function translationConnectionSettings(settings:PluginSettings, extraction:ServerLlmPublicConfig, saved?:TranslationConnectionPublicConfig):string {
  const c={...displayedTranslationConnection({settings,extraction,connection:saved}),keyConfigured:saved?.keyConfigured??extraction.keyConfigured,dedicatedKeyConfigured:saved?.dedicatedKeyConfigured??false};
  const capability=providerCapability(c.provider);
  const options=(values:ReadonlyArray<readonly [string,string]>,selected:string)=>values.map(([value,label])=>`<option value="${value}" ${value===selected?"selected":""}>${label}</option>`).join("");
  const field=(body:string,extra="",shown=true)=>`<label class="field" ${extra} ${shown?"":"hidden"}>${body}</label>`;
  const shared=c.credentialSource==="shared"&&c.provider===extraction.provider&&c.endpoint===extraction.endpoint;
  return settingsSheet("translation-connection","번역 모델 연결",[
    field(`<span>프로바이더</span><select class="select" form="settings-form" name="translationServerProvider" data-previous-provider="${c.provider}">${options(SERVER_LLM_PROVIDER_OPTIONS,c.provider)}</select>`)
    +field(`<span>모델 ID</span><input class="input" form="settings-form" name="translationServerModel" placeholder="${shared?extraction.model||"추출 모델과 같게":capability.defaultModel||"사용할 모델 ID"}" value="${escape(c.model)}" data-extraction-provider="${extraction.provider}" data-extraction-endpoint="${escape(extraction.endpoint)}" data-extraction-model="${escape(extraction.model)}">`)
    +field(`<span>인증정보</span><select class="select" form="settings-form" name="translationServerCredentialSource">${options([["shared","추출 모델과 같게"],["dedicated","이 연결 전용"]],c.credentialSource)}</select><small class="sub" data-translation-key-status data-configured-providers="${escape((extraction.configuredProviders??[]).join(','))}">${c.keyConfigured?"인증정보가 저장되어 있어요.":"선택한 연결의 인증정보가 없어요."}</small>`)
    +field(`<span>${capability.credentialLabel}</span>${secretInput("translationServerApiKey",capability.credentialLabel,{placeholder:capability.credentialPlaceholder,form:"settings-form"})}`,`data-translation-dedicated data-key-provider="${c.provider}" data-key-endpoint="${escape(c.endpoint)}" data-key-saved="${c.dedicatedKeyConfigured}"`,c.credentialSource==="dedicated"),
    field(`<span>엔드포인트</span><input class="input" form="settings-form" name="translationServerEndpoint" value="${escape(c.endpoint)}">`)
    +field(`<span>Temperature</span><input class="input" form="settings-form" name="translationServerTemperature" type="number" min="0" max="2" step="0.05" value="${c.temperature}">`,'',capability.temperature)
    +field(`<span>Thinking</span><select class="select" form="settings-form" name="translationServerThinking">${options([["default","기본값"],["off","Off"],["low","Low"],["medium","Medium"],["high","High"]],c.thinking)}</select>`,'',capability.thinking)
    +field(`<span>처리 등급</span><select class="select" form="settings-form" name="translationServerServiceTier">${options([["standard","Standard"],["flex","Flex"],["priority","Priority"]],c.serviceTier)}</select>`,'',capability.serviceTier)
    +field(`<span>최대 출력 토큰</span><input class="input" form="settings-form" name="translationServerMaxOutput" type="number" min="256" max="128000" step="1" value="${c.maxOutputTokens}">`),
    `<button type="button" class="linkrow linkrow--act is-danger" data-action="remove-translation-key" data-remove-translation-row${c.credentialSource==="dedicated"&&c.dedicatedKeyConfigured?"":" hidden"}><span>저장된 키 삭제</span></button>`]);
}
export function readTranslationConnectionSettings(form:FormData) {
  const provider=String(form.get("translationServerProvider"));
  return TranslationConnectionConfigSchema.parse({provider,endpoint:form.get("translationServerEndpoint"),model:form.get("translationServerModel"),
    credentialSource:form.get("translationServerCredentialSource"),temperature:Number(form.get("translationServerTemperature")),thinking:form.get("translationServerThinking"),
    serviceTier:providerCapability(provider).serviceTier?form.get("translationServerServiceTier"):"standard",maxOutputTokens:Number(form.get("translationServerMaxOutput")),
    ...(form.get("translationServerCredentialSource")==="dedicated"&&String(form.get("translationServerApiKey")??"").trim()?{apiKey:String(form.get("translationServerApiKey")).trim()}:{}),
  });
}
export function translationNoteSettings(settings: PluginSettings): string {
  const hidden = settings.translationProvider === "google" ? "hidden" : "";
  return `<label class="field field--check"><span><input form="settings-form" name="translationUseCardNote" type="checkbox" ${settings.translationUseCardNote ? "checked" : ""}> 봇 카드의 번역가의 노트 사용</span>
    <small class="sub">선택한 노트는 대사 번역 모델에 말투·호칭 참고용으로 보내고, 우체통에서도 미리 선택해요.</small></label>
    <label class="field field--check"><span><input form="settings-form" name="translationUseLoreNote" type="checkbox" ${settings.translationUseLoreNote ? "checked" : ""}> 지정한 로어북 사용</span></label>
    <label class="field" data-note-title ${hidden || !settings.translationUseLoreNote ? "hidden" : ""}><span>로어북 제목</span>
      <input form="settings-form" name="translationLoreNoteName" value="${escape(settings.translationLoreNoteName)}" placeholder="예) 번역가의 노트2">
      <small class="sub" role="status"></small></label>`;
}

export function updateNoteStatus(root: HTMLElement) {
  const row = root.querySelector<HTMLElement>("[data-note-title]");
  if (!row) return;
  row.hidden = root.querySelector<HTMLSelectElement>('[name="translationProvider"]')?.value === "google"
    || !root.querySelector<HTMLInputElement>('[name="translationUseLoreNote"]')?.checked;
  const status = row.querySelector("small")!;
  const input = row.querySelector("input")!;
  const name = input.value.trim();
  status.textContent = "현재 채팅에서 제목이 정확히 일치하는 항목 하나만 사용해요.";
  if (row.hidden || !name || row.closest("[hidden]")) return;
  const current = () => row.isConnected && !row.hidden && input.value.trim() === name;
  window.setTimeout(async () => {
    if (!current()) return;
    try {
      const item = await readTranslatorLore(name);
      if (!current()) return;
      status.textContent = item === "duplicate" ? "같은 제목이 여러 개라 자동으로 사용하지 않아요."
        : item?.raw.trim() ? `현재 채팅에서 찾았어요 · 약 ${estimateTokens(item.raw).toLocaleString()}토큰`
        : "현재 채팅에서는 사용할 노트를 찾지 못했어요.";
    } catch {
      if (current()) status.textContent = "현재 채팅의 로어북을 확인할 수 없어요.";
    }
  }, 250);
}

export function updateTranslationConnectionControls(root:HTMLElement,changed:string):void {
  maskSecretInputs(root);
  if(changed==="translationServerProvider")updateProviderFields(root,"translationServer");
  const value=(name:string)=>root.querySelector<HTMLInputElement>(`[name="${name}"]`)?.value;
  const mode=value("translationProvider"),provider=value("translationServerProvider")??"",source=value("translationServerCredentialSource"),endpoint=value("translationServerEndpoint");
  const capability=providerCapability(provider);
  root.querySelectorAll<HTMLElement>("[data-translation-mode]").forEach(el=>{el.hidden=el.dataset.translationMode!==mode;});
  root.querySelectorAll<HTMLElement>("[data-translation-llm]").forEach(el=>{el.hidden=mode==="google";});
  const fixed=root.querySelector<HTMLElement>("[data-translation-static]");if(fixed)fixed.hidden=mode!=="risu"||value("translationSlot")!=="static";
  const key=root.querySelector<HTMLInputElement>('[name="translationServerApiKey"]');
  if(key&&["translationServerProvider","translationServerEndpoint"].includes(changed))key.value="";
  const dedicated=root.querySelector<HTMLElement>('[data-translation-dedicated]');
  if(dedicated)dedicated.hidden=source!=="dedicated";
  const remove=root.querySelector<HTMLElement>('[data-remove-translation-row]');
  if(remove)remove.hidden=!(source==="dedicated"&&dedicated?.dataset.keySaved==="true"&&dedicated.dataset.keyProvider===provider&&dedicated.dataset.keyEndpoint===endpoint);
  const status=root.querySelector<HTMLElement>('[data-translation-key-status]');
  if(status)status.textContent=source==="shared"?(status.dataset.configuredProviders?.split(',').includes(provider)?"저장된 프로바이더 인증정보를 사용해요.":"선택한 프로바이더의 저장된 인증정보가 없어요."):"이 연결의 전용 인증정보를 사용해요. 새 연결이면 입력해 주세요.";
  const model=root.querySelector<HTMLInputElement>('[name="translationServerModel"]');
  if(model)model.placeholder=source==="shared"&&provider===model.dataset.extractionProvider&&endpoint===model.dataset.extractionEndpoint?model.dataset.extractionModel||"추출 모델과 같게":capability.defaultModel||"사용할 모델 ID";
}
