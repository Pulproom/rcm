import { providerCapability, updateProviderFields } from "./provider-settings.js";
import { SERVER_LLM_PROVIDER_OPTIONS } from "@rcm/shared";
import { defaultMcpSelectorConfig, McpSelectorConfigSchema, type McpSelectorPublicConfig } from "@rcm/shared";
import { secretInput, maskSecretInputs, connectionCheck, linkRow, modelCard, settingsSheet } from "./dashboard/film/ui.js";

const escape=(value:unknown)=>String(value).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
export function mcpSelectorSettings(config?:McpSelectorPublicConfig,configuredProviders:string[]=[]):string {
  const c=config??{...defaultMcpSelectorConfig,keyConfigured:false,dedicatedKeyConfigured:false};
  const capability = providerCapability(c.provider);
  const options=(values:ReadonlyArray<readonly [string,string]>,selected:string)=>values.map(([value,label])=>`<option value="${value}" ${value===selected?"selected":""}>${label}</option>`).join("");
  const server = ` data-mcp-server${c.engine === "risu" ? " hidden" : ""}`;
  return `<div data-mcp-selector data-key-provider="${escape(c.provider)}" data-key-endpoint="${escape(c.endpoint)}" data-key-saved="${c.dedicatedKeyConfigured}">
    <div class="setting-group"><h3>검색한 기억 정리</h3><div class="cells">
      <label class="field field--check"><span><input type="checkbox" name="mcpEnabled" ${c.enabled?"checked":""}> 검색 보조 모델 사용</span><small class="sub">찾은 기억을 읽고 질문에 맞게 정리해요. 꺼도 찾은 기억은 그대로 전달해요.</small></label>
      ${c.engine ? `<label class="field"><span>처리 위치</span><select name="mcpEngine">${options([["server","RCM 서버"],["risu","Risu 보조 모델"]],c.engine)}</select></label>` : ""}
      ${modelCard("mcp", server)}
      ${linkRow({ label: "모델과 연결 바꾸기", action: "settings-sheet-open", data: { sheet: "mcp-connection" }, attrs: server })}
      <div${server}>${connectionCheck("mcp")}</div>
    </div>
    <p class="fcard__foot" data-mcp-risu ${c.engine==="risu"?"":"hidden"}>현재 Risu에 지정한 보조 모델로 질문과 검색한 기억을 보내요. Provider Manager 등 외부 플러그인을 쓰면 보조 모델의 도구 사용을 꺼주세요. 도구를 다시 호출해 비용이 늘 수 있어요.</p></div>
    <div class="setting-group"><h3>한도</h3><div class="cells">
      <label class="field"><span>최대 입력 토큰</span><input name="mcpMaxInputTokens" type="number" min="1024" max="128000" value="${c.maxInputTokens}"></label>
      <label class="field"${server}><span>최대 출력 토큰</span><input name="mcpMaxOutputTokens" type="number" min="256" max="32000" value="${c.maxOutputTokens}"></label>
      <label class="field"><span>대기 시간 · 초</span><input name="mcpTimeoutSeconds" type="number" min="5" max="300" value="${c.llmTimeoutMs/1000}"></label>
      <label class="field"${server}><span>재시도 횟수</span><input name="mcpRetries" type="number" min="0" max="2" value="${c.retries}"><small class="sub">시간 초과·인증 오류는 재시도하지 않아요.</small></label>
    </div></div>
    ${settingsSheet("mcp-connection", "검색 모델 연결", [
      `<label class="field"><span>프로바이더</span><select class="select" name="mcpProvider" data-previous-provider="${c.provider}">${options(SERVER_LLM_PROVIDER_OPTIONS,c.provider)}</select></label>
      <label class="field"><span>모델 ID</span><input class="input" name="mcpModel" placeholder="${capability.defaultModel || "사용할 모델 ID"}" value="${escape(c.model)}"></label>
      <label class="field"><span>인증정보</span><select class="select" name="mcpCredentialSource">${options([["shared","저장된 프로바이더 인증정보"],["dedicated","이 연결 전용"]],c.credentialSource)}</select><small class="sub" data-mcp-key-status data-configured-providers="${escape(configuredProviders.join(','))}">${c.credentialSource==="shared"?(c.keyConfigured?"저장된 공용 키를 사용해요.":"선택한 프로바이더의 저장된 키가 없어요."):(c.dedicatedKeyConfigured?"이 연결의 전용 키가 저장되어 있어요.":"이 연결에 사용할 키를 입력해 주세요.")}</small></label>
      <label class="field" data-mcp-dedicated ${c.credentialSource==="dedicated"?"":"hidden"}><span>${capability.credentialLabel}</span>${secretInput("mcpApiKey", capability.credentialLabel, { placeholder: capability.credentialPlaceholder })}</label>`,
      `<label class="field"><span>엔드포인트</span><input class="input" name="mcpEndpoint" value="${escape(c.endpoint)}"></label>
      <label class="field" ${capability.temperature ? "" : "hidden"}><span>Temperature</span><input class="input" name="mcpTemperature" type="number" min="0" max="2" step="0.05" value="${c.temperature}"></label>
      <label class="field" ${capability.thinking ? "" : "hidden"}><span>Thinking</span><select class="select" name="mcpThinking">${options([["default","기본값"],["off","Off"],["low","Low"],["medium","Medium"],["high","High"]],c.thinking)}</select></label>
      <label class="field" ${capability.serviceTier ? "" : "hidden"}><span>처리 등급</span><select class="select" name="mcpServiceTier">${options([["standard","Standard"],["flex","Flex"],["priority","Priority"]],c.serviceTier)}</select></label>`,
      `<button type="button" class="linkrow linkrow--act is-danger" data-action="remove-mcp-key" data-remove-mcp-row${c.dedicatedKeyConfigured&&c.credentialSource==="dedicated"?"":" hidden"}><span>저장된 키 삭제</span></button>`])}
  </div>`;
}

export function readMcpSelectorSettings(form:FormData, current?:McpSelectorPublicConfig) {
  const limits={enabled:form.has("mcpEnabled"),engine:form.get("mcpEngine")??"server",
    maxInputTokens:Number(form.get("mcpMaxInputTokens")),llmTimeoutMs:Number(form.get("mcpTimeoutSeconds"))*1000};
  if(limits.engine==="risu") return McpSelectorConfigSchema.parse({...(current??defaultMcpSelectorConfig),...limits});
  return McpSelectorConfigSchema.parse({...limits,provider:form.get("mcpProvider"),endpoint:form.get("mcpEndpoint"),
    model:form.get("mcpModel"),credentialSource:form.get("mcpCredentialSource"),temperature:Number(form.get("mcpTemperature")),
    thinking:form.get("mcpThinking"),serviceTier:providerCapability(String(form.get("mcpProvider"))).serviceTier?form.get("mcpServiceTier"):"standard",
    maxOutputTokens:Number(form.get("mcpMaxOutputTokens")),retries:Number(form.get("mcpRetries")),
    ...(form.get("mcpCredentialSource")==="dedicated"&&String(form.get("mcpApiKey")??"").trim()?{apiKey:String(form.get("mcpApiKey")).trim()}:{}),
  });
}

export function updateMcpSelectorControls(root:HTMLElement,changed:string):void {
  maskSecretInputs(root);
  if(changed==="mcpEngine"){
    const risu=root.querySelector<HTMLSelectElement>('[name="mcpEngine"]')?.value==="risu";
    root.querySelectorAll<HTMLElement>('[data-mcp-server]').forEach(el=>el.hidden=risu);
    const note=root.querySelector<HTMLElement>('[data-mcp-risu]');
    if(note)note.hidden=!risu;
    return;
  }
  const provider=root.querySelector<HTMLSelectElement>('[name="mcpProvider"]')?.value;
  const mode=root.querySelector<HTMLSelectElement>('[name="mcpCredentialSource"]')?.value;
  const status=root.querySelector<HTMLElement>('[data-mcp-key-status]');
  const key=root.querySelector<HTMLInputElement>('[name="mcpApiKey"]');
  const dedicated=root.querySelector<HTMLElement>('[data-mcp-dedicated]');
  const remove=root.querySelector<HTMLElement>('[data-remove-mcp-row]');
  if(dedicated)dedicated.hidden=mode!=="dedicated";
  if(changed==="mcpProvider") updateProviderFields(root,"mcp");
  if(changed==="mcpProvider"||changed==="mcpEndpoint"){if(key)key.value="";if(remove)remove.hidden=true;}
  if(status)status.textContent=mode==="shared"?(status.dataset.configuredProviders?.split(',').includes(provider??"")?"저장된 공용 키를 사용해요.":"선택한 프로바이더의 저장된 키가 없어요."):"선택한 연결의 전용 키를 사용해요. 새 연결이면 키를 입력해 주세요.";
  const group=root.querySelector<HTMLElement>('[data-mcp-selector]');
  if(remove)remove.hidden=!(mode==="dedicated"&&group?.dataset.keySaved==="true"&&group.dataset.keyProvider===provider&&group.dataset.keyEndpoint===root.querySelector<HTMLInputElement>('[name="mcpEndpoint"]')?.value);
}
