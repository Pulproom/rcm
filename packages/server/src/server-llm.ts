import { validateCanonicalTranslation, SceneMergeSynthesisSchema, type SceneMergeSynthesis } from '@rcm/shared';
import { inspectCanonicalProse, normalizeAuxiliaryResponse } from "@rcm/shared";
import { recordJobShapeNormalizations } from "./jobs.js";
import { expandEventWritingFormat, extractionDraftSchema } from "@rcm/shared";
import { recoverStateResponse, stateWritingContext, normalizeStateEnvelope, sanitizeStateResponseForStaging, type StateRecoveryReport } from "@rcm/shared";
import { validateRelationshipProjection, validateExactItemSet, validateReconciliationResult, validateAuxiliarySourceIds, applyExtractionAuditPatchToDraft, validateQuizResult } from "@rcm/shared";
import { SETTINGS_FAILURE_GUIDANCE, settingsFailureCode, settingsFailureMessage, auxiliaryRepairTooLargeError } from "@rcm/shared";
import { isStructuredOutputTruncated, MODEL_OUTPUT_TRUNCATED_MESSAGE } from "@rcm/shared";
import { optionalSourceSelectorsOnly } from "@rcm/shared";
import { parseExtractionAuditResponse } from "@rcm/shared";
import { auxiliaryInputBudgetMessage, withAuxiliaryStoryFraming, describeModelResponse, validateMemoryAdditionRequestOutcome } from "@rcm/shared";
import { sanitizeDiagnosticText, auxiliaryUsageMetadata, assertProviderOutputAllowed } from "@rcm/shared";
import { defaultAuxiliaryModelConfig, SERVER_LLM_DEFAULT_ENDPOINTS } from "@rcm/shared";
import { parseReconciliationResult } from "@rcm/shared";
import { prepareAuxiliaryText, rescueDialogueEvidence, auditSourceUnitsForJob, resolveAuditSourceReferences, resolveDirectDialogueEvidence, resolveModelSourceReferences, inspectSourceReferences, sourceRepairMessages, applySourceRepairs } from "@rcm/shared";
import { validateGroupingResult, validateSourceRecoveryPatch, type MemoryGroupingResult } from "@rcm/shared";
import { createHash, randomUUID, sign } from "node:crypto";
import { Agent } from 'undici';
import { planExtractionFieldRepair, applyExtractionFieldRepair } from "@rcm/shared";
import { applySourceAccessRepair, type SourceAccessRepairPlan } from "@rcm/shared";
import {
  EpisodeCapsuleResultSchema,
  EpisodeDraftResultSchema,
  estimateTokens,
  groupEpisodeDrafts,
  normalizeEpisodeCapsuleInput,
  normalizeEpisodeDraftInput,
  normalizeStructuredModelOptionals,
  parseStructuredModelJson,
  buildAuxiliaryRepairMessages,
  isUnchangedStructuredRepair,
  validateStructuredRepairOrRegenerate,
  structuredJsonErrorWindow,
  structuredValidationDiagnostic,
  buildExtractionAuditMessages,
  extractionAuditDraftForJob,
  ExtractionAuditPatchSchema,
  normalizeExtractionDraftInput,
  InitialCalibrationResultSchema,
  mergeInitialCalibrationResults,
  LedgerConsistencyResultSchema,
  ReconciliationResultSchema,
  RelationshipProjectionResultSchema,
  StorySpineConsolidationResultSchema,
  measureAuxiliaryPrompt,
  validateStorySpineConsolidation,
  ServerLlmConfigSchema,
  type EpisodeCapsuleResult,
  type EpisodeDraftResult,
  type ExtractionDraftResult,
  type ExtractionAuditSubmission,
  type InitialCalibrationResult,
  type LeasedJob,
  type LedgerConsistencyResult,
  type ReconciliationResult,
  type RelationshipProjectionResult,
  type ServerLlmConfigInput,
  type ServerLlmProvider,
  type ServerLlmPublicConfig,
  type StorySpineConsolidationResult,
  type ThinkingLevel,
} from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { saveSecret } from "./admin.js";
import { normalizeAndValidateSetupEvidence } from "./initial-calibration.js";
import { recordJobStateRecovery, recordJobLlmCall, repairBudgetSpent, stateRepairBudgetSpent, settleJobLlmCall, stageJobModelOutput } from "./jobs.js";
import { cachedAuxiliaryPage, storeValidatedAuxiliaryPage, type CachedAuxiliaryPurpose } from "./auxiliary-page-cache.js";

import {sourcePdfUnavailable, type SourceTransport} from '@rcm/shared';
import {buildSourcePdf} from './source-pdf.js';
import {canonicalLanguageNames} from './event-prompt.js';
export interface ExtractionSourcePdf {
  sourceText: string;
  part: {inlineData:{mimeType:'application/pdf';data:string}};
  languageLine: string;
  metadata: SourceTransport;
}
export function extractionSourcePdf(job: Pick<LeasedJob,'userPrompt'|'memoryLanguage'>, config: StoredServerLlmConfig): ExtractionSourcePdf | undefined {
  if (!config.sourcePdf?.enabled || sourcePdfUnavailable(config) || !job.userPrompt) return;
  try {
    // Product-owned extraction envelope: header, then one JSON line; additive/continuation text follows.
    const preparedText=prepareAuxiliaryText(job.userPrompt);
    const payload=JSON.parse(preparedText.split('\n')[1] ?? 'null');
    if (!Array.isArray(payload?.messages) || !payload.messages.length) return;
    const sourceText=JSON.stringify(payload.messages);
    if (!preparedText.includes(sourceText)) return;
    const pdf=buildSourcePdf(sourceText, config.sourcePdf.fontPt);
    return {sourceText,part:{inlineData:{mimeType:'application/pdf',data:pdf.bytes.toString('base64')}},
      languageLine:`The attached PDF is the full \`messages\` array of this request, laid out as plain text; the \`messages\` field above is left empty only because its content is in the PDF. Long lines wrap at the page edge: a wrapped line continues the same string, so never treat a wrap as a line break in the source. Its language says nothing about the output: whatever language the source is written in, write every prose field in ${canonicalLanguageNames[job.memoryLanguage]}, exactly as the instructions require.`,
      metadata:{kind:'pdf',pages:pdf.pages,fontPt:pdf.fontPt}};
  } catch { console.warn('[RCM] SOURCE_PDF_BUILD_FAILED: using original text'); }
}

/** Encodes only the 2nd-call `sources` array into a clean plain-text CID PDF while keeping all structured ledger/draft JSON and UUIDs in text. */
export function stateSourcesPdf(userPrompt: string | undefined, config: StoredServerLlmConfig): ExtractionSourcePdf | undefined {
  if (!config.sourcePdf?.enabled || sourcePdfUnavailable(config) || !userPrompt) return;
  try {
    const preparedText=prepareAuxiliaryText(userPrompt);
    const payload=JSON.parse(preparedText);
    if (!Array.isArray(payload?.sources) || !payload.sources.length) return;
    const sourceText=JSON.stringify(payload.sources);
    if (!preparedText.includes(sourceText)) return;
    const plain=payload.sources.map((msg:any)=>
      `=== Message #${msg.number} (${msg.role}) ===\n`
      +(Array.isArray(msg.units) ? msg.units.map((u:any)=>`[${u.ref}] ${u.text}`).join('\n') : ''),
    ).join('\n\n');
    const pdf=buildSourcePdf(plain, config.sourcePdf.fontPt);
    return {sourceText,part:{inlineData:{mimeType:'application/pdf',data:pdf.bytes.toString('base64')}},
      languageLine:'The attached PDF contains the full `sources` (CURRENT SOURCE) messages and unit refs `[s1]`, `[s2]`, ... laid out as plain text. The `sources` field in the JSON below is left empty (`[]`) only because its full content is in the attached PDF. Long lines wrap at the page edge: a wrapped line continues the same unit text, so never treat a wrap as a line break in the source. Cite unit refs like `s12` exactly as shown in brackets `[s12]` in the attached PDF, and cross-check all IDs against the structured text JSON below.',
      metadata:{kind:'pdf',pages:pdf.pages,fontPt:pdf.fontPt}};
  } catch { console.warn('[RCM] STATE_SOURCE_PDF_BUILD_FAILED: using original text'); }
}

/** Encodes the quiz `Scenes` block into a CID PDF while keeping the Korean output reminder in text right after it. */
export function quizSourcePdf(userPrompt: string | undefined, config: StoredServerLlmConfig): ExtractionSourcePdf | undefined {
  if (!config.sourcePdf?.enabled || sourcePdfUnavailable(config) || !userPrompt) return;
  try {
    const preparedText=prepareAuxiliaryText(userPrompt);
    const marker='\n\n[출력 언어 지시]';
    const splitAt=preparedText.lastIndexOf(marker);
    const sourceText=splitAt > 0 ? preparedText.slice(0, splitAt) : preparedText;
    if (!sourceText.trim()) return;
    const pdf=buildSourcePdf(sourceText, config.sourcePdf.fontPt);
    return {sourceText,part:{inlineData:{mimeType:'application/pdf',data:pdf.bytes.toString('base64')}},
      languageLine:'The attached PDF contains the full `Scenes` input laid out as plain text; the placeholder `[]` below stands in for it. Long lines wrap at the page edge: a wrapped line continues the same string. Read every scene, detail, dialogue, and source excerpt from the attached PDF. Regardless of the source language in the PDF, write every question, option, and explanation in natural Korean (해요체); keep only proper names and the optional quote field in the source wording.',
      metadata:{kind:'pdf',pages:pdf.pages,fontPt:pdf.fontPt}};
  } catch { console.warn('[RCM] QUIZ_SOURCE_PDF_BUILD_FAILED: using original text'); }
}
const CONFIG_KEY = "server_llm_config";
const providers: ServerLlmProvider[] = ["gemini_api", "vertex", "llm_gateway", "openai_compatible", "vercel", "ollama_cloud", "copilot"];
const secretName = (provider: ServerLlmProvider) => `RCM_LLM_API_KEY_${provider.toUpperCase()}` as const;
type StoredServerLlmConfig = Omit<ServerLlmPublicConfig, "keyConfigured" | "configuredProviders">;

function extractionCheckpointKey(job: LeasedJob, config: StoredServerLlmConfig, transport?: SourceTransport): string {
  const { provider, endpoint, model, temperature, thinking, serviceTier, relaxAuxiliaryCensorship } = config;
  return createHash("sha256").update(JSON.stringify({
    modelSettings: { provider, endpoint, model, temperature, thinking, serviceTier, relaxAuxiliaryCensorship, ...(transport?.kind === 'pdf' ? {sourcePdf:{enabled:true,fontPt:transport.fontPt}} : {}) },
    promptContract: job.promptContract,
    profile: job.profile,
    memoryLanguage: job.memoryLanguage,
    prompt: job.prompt,
    systemPrompt: job.systemPrompt,
    userPrompt: job.userPrompt,
    sourceMessageIds: job.sourceMessageIds,
    sourceUnits: job.sourceUnits,
  })).digest("hex");
}

const defaults: StoredServerLlmConfig = {
  engine: "risu",
  sourcePdf: {enabled:false,fontPt:6},
  relaxAuxiliaryCensorship: false,
  ...defaultAuxiliaryModelConfig,
  serviceTier: "standard",
  maxInputTokens: 80_000,
  maxOutputTokens: 24_000,
  embeddingTimeoutMs: 15_000,
  rerankTimeoutMs: 45_000,
  llmTimeoutMs: 300_000,
};

/** Gemini 4+ follows the level contract, including future numbered generations.
 * Gemini 3.7+ Flash retains its existing level-based behavior. */
function usesGeminiThinkingLevel(model: string): boolean {
  const generation = /^gemini-(\d+)(?:[.-]|$)/i.exec(model.trim());
  if (generation && Number(generation[1]) >= 4) return true;
  const match = /^gemini-3\.(\d+)-flash(?:$|[-@])/i.exec(model.trim());
  return Boolean(match && Number(match[1]) >= 7);
}

export function normalizeDirectGeminiThinking(provider: ServerLlmProvider, model: string, thinking: ThinkingLevel): ThinkingLevel {
  return (provider === "vertex" || provider === "gemini_api") && usesGeminiThinkingLevel(model) && thinking === "off"
    ? "low"
    : thinking;
}

export function validateEndpoint(provider: ServerLlmConfigInput["provider"], endpoint: string): string {
  const url = new URL(endpoint.trim());
  if (url.protocol !== "https:") throw new Error("Server LLM endpoint must use HTTPS");
  if (url.username || url.password) throw new Error("Credentials must not be embedded in the endpoint URL");
  if (provider === "gemini_api" && url.hostname !== "generativelanguage.googleapis.com") {
    throw new Error("Gemini API endpoint must use generativelanguage.googleapis.com");
  }
  if (provider === "vertex" && url.hostname !== "aiplatform.googleapis.com" && !url.hostname.endsWith("-aiplatform.googleapis.com")) {
    throw new Error("Vertex endpoint must use an aiplatform.googleapis.com host");
  }
  if (provider === "vercel" && url.hostname !== "ai-gateway.vercel.sh") {
    throw new Error("Vercel endpoint must use ai-gateway.vercel.sh");
  }
  if (provider === "copilot" && (!/^api(?:\.(?:individual|business|enterprise))?\.githubcopilot\.com$/.test(url.hostname)
    || url.port || url.pathname !== "/chat/completions" || url.search || url.hash)) {
    throw new Error("Copilot endpoint must use a GitHub Copilot /chat/completions URL");
  }
  if (provider === "ollama_cloud" && (url.hostname !== "ollama.com" || url.pathname !== "/api/chat")) {
    throw new Error("Ollama Cloud endpoint must be https://ollama.com/api/chat");
  }
  return url.toString().replace(/\/$/, "");
}

function parseStoredConfig(db: RcmDatabase): StoredServerLlmConfig {
  const row = db.prepare("SELECT value FROM server_meta WHERE key=?").get(CONFIG_KEY) as { value: string } | undefined;
  if (!row) return { ...defaults };
  try {
    const parsed = ServerLlmConfigSchema.omit({ apiKey: true }).safeParse({ ...defaults, ...JSON.parse(row.value) });
    return parsed.success
      ? { ...parsed.data, thinking: normalizeDirectGeminiThinking(parsed.data.provider, parsed.data.model, parsed.data.thinking) }
      : { ...defaults };
  } catch {
    return { ...defaults };
  }
}

const stores = new WeakMap<RcmDatabase, ServerLlmStore>();

/** Risu owns its credentials; only the server engine can be checked here. */
export function auxiliaryModelReady(db: RcmDatabase): boolean {
  const store = stores.get(db);
  return (store?.config ?? parseStoredConfig(db)).engine === "risu" || store?.modelReady === true;
}

export function diagnoseAuxiliaryModelResponse(db: RcmDatabase, output: string) {
  return stores.get(db)?.responseDiagnostic(output) ?? describeModelResponse(output, [process.env.RCM_TOKEN ?? ""]);
}

export class ServerLlmStore {
  #config: StoredServerLlmConfig;
  #apiKeys: Partial<Record<ServerLlmProvider, string>>;
  #vertexToken: { accessToken: string; expiresAt: number; projectId: string; credentialHash:string } | undefined;
  #copilotToken?: { accessToken: string; expiresAt: number; endpoint: string; credentialHash: string };
  #jobConfigs = new Map<string, StoredServerLlmConfig>();
  #jobApiKeys = new Map<string, string>();
  #timingObserver?: (event: { id: string; jobId: string; purpose: ServerLlmPurpose; startedAt: number; elapsedMs?: number; outcome: "running" | "succeeded" | "failed" }) => void;

  constructor(
    private readonly db: RcmDatabase,
    private readonly secretsPath: string,
    apiKeys: Partial<Record<ServerLlmProvider, string>> = {},
    readonly requestTimeoutMs = 300_000,
  ) {
    this.#config = parseStoredConfig(db);
    const storedRow = db.prepare("SELECT value FROM server_meta WHERE key='server_llm_config'").get() as { value: string } | undefined;
    let hasStoredLlmTimeout = false;
    try { hasStoredLlmTimeout = Object.prototype.hasOwnProperty.call(JSON.parse(storedRow?.value ?? "{}"), "llmTimeoutMs"); } catch { /* malformed stored config is replaced by defaults */ }
    if (!hasStoredLlmTimeout && requestTimeoutMs !== 300_000) this.#config.llmTimeoutMs = requestTimeoutMs;
    this.#apiKeys = { ...apiKeys };
    stores.set(db, this);
  }

  get config(): Readonly<StoredServerLlmConfig> { return this.#config; }
  get modelReady(): boolean {
    if (!this.apiKey.trim() || !ServerLlmConfigSchema.omit({ apiKey: true }).safeParse(this.config).success) return false;
    try {
      validateEndpoint(this.config.provider, this.config.endpoint);
      if (this.config.provider === "vertex") parseVertexServiceAccount(this.apiKey);
      return true;
    } catch { return false; }
  }
  snapshotJob(jobId: string): Readonly<StoredServerLlmConfig> {
    let snapshot = this.#jobConfigs.get(jobId);
    if (!snapshot) {
      const row = this.db.prepare("SELECT payload_json FROM jobs WHERE id=?").get(jobId) as { payload_json: string } | undefined;
      const payload = row ? JSON.parse(row.payload_json || "{}") as Record<string, unknown> : {};
      const stored = ServerLlmConfigSchema.omit({ apiKey: true }).safeParse(payload.serverLlmSnapshot);
      snapshot = stored.success ? stored.data : ServerLlmConfigSchema.omit({ apiKey: true }).parse(this.config);
      if (!stored.success && row) {
        payload.serverLlmSnapshot = snapshot;
        this.db.prepare("UPDATE jobs SET payload_json=?,updated_at=? WHERE id=?").run(JSON.stringify(payload), Date.now(), jobId);
      }
      this.#jobConfigs.set(jobId, snapshot);
      this.#jobApiKeys.set(jobId, this.apiKeyFor(snapshot.provider));
    }
    return snapshot;
  }
  responseDiagnostic(output: string) {
    return describeModelResponse(output, [...Object.values(this.#apiKeys), ...this.#jobApiKeys.values(),
      this.#vertexToken?.accessToken ?? "", this.#copilotToken?.accessToken ?? "", process.env.RCM_TOKEN ?? ""]);
  }
  get apiKey(): string { return this.#apiKeys[this.#config.provider] ?? ""; }
  apiKeyFor(provider: ServerLlmProvider): string { return provider === this.config.provider ? this.apiKey : this.#apiKeys[provider] ?? ""; }
  apiKeyForJob(jobId: string, provider: ServerLlmProvider): string {
    this.snapshotJob(jobId);
    return this.#jobApiKeys.get(jobId) ?? this.apiKeyFor(provider);
  }
  backupApiKeys(): Partial<Record<ServerLlmProvider,string>> { return {...this.#apiKeys}; }
  recordCall(jobId: string, purpose: ServerLlmPurpose, identity = this.config, repairReason?:string, transport:SourceTransport={kind:'text'}, transportRetry=false): void { recordJobLlmCall(this.db, jobId, purpose, undefined, { site: 'server', provider: identity.provider, model: identity.model, transport },repairReason??(purpose.endsWith('_repair')?purpose==='state_field_repair'?'fields':'format':undefined),transportRetry); }
  setTimingObserver(observer: (event: { id: string; jobId: string; purpose: ServerLlmPurpose; startedAt: number; elapsedMs?: number; outcome: "running" | "succeeded" | "failed" }) => void): void { this.#timingObserver = observer; }
  recordTiming(event: { id: string; jobId: string; purpose: ServerLlmPurpose; startedAt: number; elapsedMs?: number; outcome: "running" | "succeeded" | "failed" }): void { this.#timingObserver?.(event); }
  canRepair(jobId: string, purpose: "general" | "state_response" = "general"): boolean {
    const row = this.db.prepare("SELECT payload_json FROM jobs WHERE id=?").get(jobId) as { payload_json: string } | undefined;
    const payload = JSON.parse(row?.payload_json ?? "{}");
    return !(purpose === "state_response" ? stateRepairBudgetSpent(payload) : repairBudgetSpent(payload));
  }
  recordShapeNormalizations(jobId:string,diagnostics:import("@rcm/shared").AuxiliaryShapeDiagnostic[]):void {
    recordJobShapeNormalizations(this.db,jobId,diagnostics);
  }
  recordCanonicalLanguage(jobId: string, diagnostic: import('@rcm/shared').CanonicalLanguageDiagnostic): void {
    const row = this.db.prepare('SELECT payload_json FROM jobs WHERE id=?').get(jobId) as {payload_json:string}|undefined;
    const report = JSON.parse(row?.payload_json ?? '{}').stateRecovery ?? {localFixes:[],fieldRepairCalls:0,correctedFields:0,drops:[],wholeRepair:false,regenerated:false};
    report.canonicalLanguage = [...(report.canonicalLanguage ?? []), diagnostic];
    this.db.prepare("UPDATE jobs SET payload_json=json_set(payload_json,'$.stateRecovery',json(?)) WHERE id=? AND status='leased'").run(JSON.stringify(report),jobId);
  }
  canonicalRegisteredNames(jobId: string): string[] {
    const rows = this.db.prepare(`SELECT e.name, e.display_name, a.alias FROM jobs j
      JOIN entities e ON e.chat_id=j.chat_id LEFT JOIN aliases a ON a.entity_id=e.id WHERE j.id=?`)
      .all(jobId) as Array<{ name: string; display_name: string; alias: string | null }>;
    return [...new Set(rows.flatMap(row => [row.name, row.display_name, ...(row.alias ? [row.alias] : [])]).filter(Boolean))];
  }
  normalizeShape(jobId:string,value:unknown,purpose:string):unknown {
    // State wire adaptation runs in normalizeStateEnvelope, before expansion.
    if(purpose.startsWith("reconciliation")||purpose.startsWith("state_response"))return value;
    const row=this.db.prepare("SELECT payload_json FROM jobs WHERE id=?").get(jobId) as {payload_json:string}|undefined;
    const payload=JSON.parse(row?.payload_json ?? "{}");
    const contract=payload.promptContract;
    const normalized=normalizeAuxiliaryResponse(value,{contract:contract ?? "legacy",purpose});
    if(normalized.diagnostics.length)this.recordShapeNormalizations(jobId,normalized.diagnostics);
    return normalized.value;
  }
  recordStateRecovery(jobId: string, report: StateRecoveryReport): void { recordJobStateRecovery(this.db, jobId, report); }
  stageOutput(jobId: string, output: string, storyValidationReason?: string): void { stageJobModelOutput(this.db, jobId, output, undefined, storyValidationReason); }
  settleCall(jobId: string, purpose: ServerLlmPurpose, outcome: "succeeded" | "failed", details?: { error?: unknown; usage?: Record<string, unknown> }): void { settleJobLlmCall(this.db, jobId, purpose, outcome, details); }
  cachedPage(jobId: string, purpose: CachedAuxiliaryPurpose, systemPrompt: string, userPrompt: string): unknown | undefined {
    const row = this.db.prepare("SELECT payload_json FROM jobs WHERE id=?").get(jobId) as { payload_json: string } | undefined;
    return cachedAuxiliaryPage(JSON.parse(row?.payload_json ?? "{}"), purpose, systemPrompt, userPrompt);
  }
  cachePage(jobId: string, purpose: CachedAuxiliaryPurpose, systemPrompt: string, userPrompt: string, result: unknown): void {
    const row = this.db.prepare("SELECT 1 FROM jobs WHERE id=? AND status='leased' AND lease_owner IS NOT NULL").get(jobId);
    if (row) storeValidatedAuxiliaryPage(this.db, jobId, undefined, { purpose, systemPrompt, userPrompt, result });
  }
  cachedExtraction(job: LeasedJob): ExtractionDraftResult | undefined {
    const row = this.db.prepare("SELECT payload_json FROM jobs WHERE id=?").get(job.id) as { payload_json: string } | undefined;
    if (!row) return undefined;
    const checkpoint = (JSON.parse(row.payload_json || "{}") as Record<string, any>).validatedExtractionCheckpoint;
    const transport=checkpoint?.sourceTransport?.kind==='pdf' && this.config.sourcePdf?.enabled && !sourcePdfUnavailable(this.config)
      ? {kind:'pdf' as const,fontPt:this.config.sourcePdf.fontPt} : undefined;
    if (!checkpoint || checkpoint.inputHash !== extractionCheckpointKey(job, this.config, transport)) return undefined;
    const parsed = extractionDraftSchema(job.promptContract).safeParse(checkpoint.result);
    if (!parsed.success || parsed.data.language !== job.memoryLanguage) return undefined;
    try { return validateMemoryAdditionRequestOutcome(parsed.data, job.memoryAddition?.userRequest); }
    catch { return undefined; }
  }
  cacheExtraction(job: LeasedJob, result: ExtractionDraftResult, transport:SourceTransport={kind:'text'}): ExtractionDraftResult {
    const row = this.db.prepare("SELECT payload_json FROM jobs WHERE id=? AND status='leased' AND lease_owner IS NOT NULL").get(job.id) as { payload_json: string } | undefined;
    if (!row) return result;
    const payload = JSON.parse(row.payload_json || "{}") as Record<string, any>;
    payload.validatedExtractionCheckpoint = { inputHash: extractionCheckpointKey(job, this.config, transport), sourceTransport:transport, result, validatedAt: Date.now() };
    this.db.prepare("UPDATE jobs SET payload_json=?,updated_at=? WHERE id=? AND status='leased' AND lease_owner IS NOT NULL")
      .run(JSON.stringify(payload), Date.now(), job.id);
    return result;
  }
  cachedPreReconciliation(jobId: string, inputHash: string): { result: unknown; audit?: unknown } | undefined {
    const row = this.db.prepare("SELECT payload_json FROM jobs WHERE id=?").get(jobId) as { payload_json: string } | undefined;
    if (!row) return undefined;
    const checkpoint = (JSON.parse(row.payload_json || "{}") as Record<string, any>).validatedPreReconciliationCheckpoint;
    return checkpoint?.inputHash === inputHash ? { result: checkpoint.result, audit: checkpoint.audit } : undefined;
  }
  cachePreReconciliation(jobId: string, inputHash: string, value: { result: ExtractionDraftResult; audit?: ExtractionAuditSubmission }): void {
    const row = this.db.prepare("SELECT payload_json FROM jobs WHERE id=? AND status='leased' AND lease_owner IS NOT NULL").get(jobId) as { payload_json: string } | undefined;
    if (!row) return;
    const payload = JSON.parse(row.payload_json || "{}") as Record<string, any>;
    payload.validatedPreReconciliationCheckpoint = { inputHash, ...value, validatedAt: Date.now() };
    this.db.prepare("UPDATE jobs SET payload_json=?,updated_at=? WHERE id=? AND status='leased' AND lease_owner IS NOT NULL")
      .run(JSON.stringify(payload), Date.now(), jobId);
  }
  planPages(jobId: string, purpose: CachedAuxiliaryPurpose, parts: Array<{ systemPrompt: string; userPrompt: string }>): void {
    const row = this.db.prepare("SELECT payload_json FROM jobs WHERE id=? AND status='leased' AND lease_owner IS NOT NULL").get(jobId) as { payload_json: string } | undefined;
    if (!row) throw new Error("Lease not found while planning auxiliary pages");
    const payload = JSON.parse(row.payload_json || "{}");
    payload.auxiliaryPromptParts = parts.map((part) => ({ purpose, ...part }));
    this.db.prepare("UPDATE jobs SET payload_json=?,updated_at=? WHERE id=?").run(JSON.stringify(payload), Date.now(), jobId);
  }
  get publicConfig(): ServerLlmPublicConfig {
    return { ...this.#config, keyConfigured: Boolean(this.apiKey), configuredProviders: providers.filter((provider) => Boolean(this.#apiKeys[provider])) };
  }

  async vertexCredential(signal: AbortSignal, apiKey = this.apiKey, timeoutMs = this.requestTimeoutMs): Promise<{ accessToken: string; projectId: string }> {
    const account = parseVertexServiceAccount(apiKey);
    const credentialHash = createHash("sha256").update(apiKey).digest("hex");
    if (this.#vertexToken && this.#vertexToken.expiresAt > Date.now() + 60_000 && this.#vertexToken.credentialHash === credentialHash) {
      return this.#vertexToken;
    }
    const issuedAt = Math.floor(Date.now() / 1_000);
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
      iss: account.client_email,
      scope: "https://www.googleapis.com/auth/cloud-platform",
      aud: account.token_uri,
      iat: issuedAt,
      exp: issuedAt + 3_600,
    })}`;
    const assertion = `${unsigned}.${sign("RSA-SHA256", Buffer.from(unsigned), account.private_key).toString("base64url")}`;
    const token = await fetchJson(account.token_uri, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }).toString(),
    }, signal, timeoutMs);
    if (typeof token.access_token !== "string" || !token.access_token) throw new Error("Vertex OAuth response did not contain an access token");
    this.#vertexToken = {
      accessToken: token.access_token,
      expiresAt: Date.now() + Math.max(60, Number(token.expires_in) || 3_600) * 1_000,
      projectId: account.project_id,
      credentialHash,
    };
    return this.#vertexToken;
  }

  async copilotCredential(signal: AbortSignal, apiKey: string, timeoutMs: number) {
    const credentialHash = createHash("sha256").update(apiKey).digest("hex");
    if (this.#copilotToken?.credentialHash === credentialHash && this.#copilotToken.expiresAt > Date.now() + 60_000) return this.#copilotToken;
    const token = await copilotFetchJson("https://api.github.com/copilot_internal/v2/token", {
      method: "GET", redirect: "error",
      headers: { ...copilotHeaders, Accept: "application/json", Authorization: `Bearer ${apiKey}` },
    }, signal, timeoutMs);
    if (typeof token.token !== "string" || !token.token.trim() || /[\r\n]/.test(token.token)
      || !Number.isFinite(token.expires_at) || token.expires_at * 1000 <= Date.now()) {
      throw new ProviderRequestError("json", undefined, "Copilot 인증 응답에 유효한 호출 토큰이 없어요.");
    }
    const endpoint = validateEndpoint("copilot", token.endpoints?.api === undefined
      ? SERVER_LLM_DEFAULT_ENDPOINTS.copilot : `${String(token.endpoints.api).replace(/\/$/, "")}/chat/completions`);
    this.#copilotToken = { accessToken: token.token, endpoint, credentialHash,
      expiresAt: Math.min(token.expires_at * 1000, Number.isFinite(token.refresh_in) && token.refresh_in > 0 ? Date.now() + token.refresh_in * 1000 : Infinity) };
    return this.#copilotToken;
  }

  private prepareConfig(input: ServerLlmConfigInput) {
    const parsed = ServerLlmConfigSchema.parse({ ...this.#config, ...input, endpoint: input.endpoint ?? (input.provider && input.provider !== this.#config.provider ? SERVER_LLM_DEFAULT_ENDPOINTS[input.provider] : this.#config.endpoint) });
    const next = {
      ...parsed,
      endpoint: validateEndpoint(parsed.provider, parsed.endpoint),
      thinking: normalizeDirectGeminiThinking(parsed.provider, parsed.model, parsed.thinking),
    };
    if ((next.provider === "gemini_api" || next.provider === "ollama_cloud" || next.provider === "copilot") && next.serviceTier !== "standard") {
      throw new Error("The selected provider supports only the standard processing tier");
    }
    if (next.provider === "vertex" && next.serviceTier !== "standard" && new URL(next.endpoint).hostname !== "aiplatform.googleapis.com") {
      throw new Error("Vertex Flex and Priority require the global aiplatform.googleapis.com endpoint");
    }
    if (next.engine === "server" && !next.apiKey && !this.#apiKeys[next.provider]) throw Object.assign(new Error("An API key is required for server processing"), { code: "AUTH_FAILED" });
    if (next.apiKey && next.provider !== "vertex" && /\r|\n/.test(next.apiKey)) throw new Error("API key contains unsupported line breaks");
    return next;
  }

  async testConnection(input: ServerLlmConfigInput, signal: AbortSignal): Promise<void> {
    const config = this.prepareConfig(input);
    await testProviderConnection(this, config, config.apiKey || this.apiKeyFor(config.provider), signal);
  }

  update(input: ServerLlmConfigInput): ServerLlmPublicConfig {
    const next = this.prepareConfig(input);
    const { apiKey, ...publicConfig } = next;
    if (apiKey) {
      const normalized = next.provider === "vertex" ? JSON.stringify(parseVertexServiceAccount(apiKey)) : apiKey;
      saveSecret(this.secretsPath, secretName(next.provider), normalized);
      this.#apiKeys[next.provider] = normalized;
      this.#vertexToken = undefined;
      this.#copilotToken = undefined;
    }
    this.#config = publicConfig;
    this.db.prepare("INSERT INTO server_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(
      CONFIG_KEY,
      JSON.stringify(publicConfig),
    );
    return this.publicConfig;
  }

  clearKey(): void {
    delete this.#apiKeys[this.#config.provider];
    saveSecret(this.secretsPath, secretName(this.#config.provider), null);
    this.#vertexToken = undefined;
    this.#copilotToken = undefined;
  }
}

interface VertexServiceAccount {
  type: "service_account";
  project_id: string;
  private_key: string;
  client_email: string;
  token_uri: "https://oauth2.googleapis.com/token";
}

export function parseVertexServiceAccount(value: string): VertexServiceAccount {
  let parsed: any;
  try { parsed = JSON.parse(value); }
  catch { throw new Error("Vertex credential must be a service-account JSON object"); }
  if (parsed?.type !== "service_account" || typeof parsed.project_id !== "string" || !parsed.project_id.trim()
    || typeof parsed.client_email !== "string" || !parsed.client_email.endsWith(".gserviceaccount.com")
    || typeof parsed.private_key !== "string" || !parsed.private_key.includes("BEGIN PRIVATE KEY")
    || parsed.token_uri !== "https://oauth2.googleapis.com/token") {
    throw new Error("Vertex service-account JSON is missing a supported project_id, client_email, private_key, or token_uri");
  }
  return {
    type: "service_account",
    project_id: parsed.project_id.trim(),
    client_email: parsed.client_email.trim(),
    private_key: parsed.private_key,
    token_uri: "https://oauth2.googleapis.com/token",
  };
}

function validationSummary(error: unknown): string {
  return structuredValidationDiagnostic(error);
}

function thinkingBudget(level: ThinkingLevel): number | undefined {
  if (level === "default") return undefined;
  return { off: 0, low: 1_024, medium: 4_096, high: 8_192 }[level];
}

function openAiGenerationTuning(thinking: ThinkingLevel, temperature: number): Record<string, unknown> {
  const reasoningEffort = thinking === "default" ? undefined : thinking === "off" ? "none" : thinking;
  return { temperature, ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}) };
}

function geminiGenerationTuning(model: string, thinking: ThinkingLevel, temperature: number): Record<string, unknown> {
  if (usesGeminiThinkingLevel(model)) {
    const thinkingLevel = thinking === "default" ? undefined : thinking === "high" ? "HIGH" : thinking === "medium" ? "MEDIUM" : "LOW";
    return thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {};
  }
  const budget = thinkingBudget(thinking);
  return {
    temperature,
    ...(budget === undefined ? {} : { thinkingConfig: { thinkingBudget: budget } }),
  };
}

function vertexUrl(endpoint: string, model: string, projectId: string): string {
  if (endpoint.includes("{model}")) return endpoint.replaceAll("{model}", encodeURIComponent(model));
  if (endpoint.endsWith(":generateContent")) return endpoint;
  const base = endpoint.replace(/\/$/, "");
  if (/\/projects\/[^/]+\/locations\/[^/]+$/i.test(base)) {
    return `${base}/publishers/google/models/${encodeURIComponent(model)}:generateContent`;
  }
  const hostname = new URL(endpoint).hostname;
  const location = hostname === "aiplatform.googleapis.com" ? "global" : hostname.replace(/-aiplatform\.googleapis\.com$/, "");
  return `${base}/projects/${encodeURIComponent(projectId)}/locations/${encodeURIComponent(location)}/publishers/google/models/${encodeURIComponent(model)}:generateContent`;
}

function geminiApiUrl(endpoint: string, model: string): string {
  if (endpoint.includes("{model}")) return endpoint.replaceAll("{model}", encodeURIComponent(model));
  if (endpoint.endsWith(":generateContent")) return endpoint;
  return `${endpoint.replace(/\/$/, "")}/models/${encodeURIComponent(model)}:generateContent`;
}

/** Classifies provider protocol rejection only; never generated prose or JSON validation. */
function documentInputRejected(status:number, message:string):boolean {
  if (status<400 || status>=500 || [401,403,404,407,429].includes(status)) return false;
  message=message.replace(/[_-]+/g,' '); // Provider status identifiers use both words and SNAKE_CASE.
  if (/\b(?:quota|rate\s*limit(?:ed|s)?|resource\s*exhausted|auth|unauthenticated|unauthorized|forbidden|permission\s*denied|credentials?|api\s*key|authentication|authorization)\b/i.test(message)) return false;
  const document=/\b(?:pdf|documents?|files?|mime(?:[\s_-]*types?)?|inline[\s_-]*data)\b/i.test(message);
  const rejected=/\b(?:unsupported|not\s+supported|does\s+not\s+support|cannot\s+(?:read|process|accept)|invalid|malformed|corrupt(?:ed)?|too\s+(?:large|big)|exceeds?|not\s+allowed|only\s+supports?|not\s+accepted|rejected)\b/i.test(message);
  return document && rejected || /\bunsupported\s+input(?:\s+type)?\b|\binput\s+type\b.*\bnot\s+supported\b/i.test(message);
}
export class ProviderRequestError extends Error {
  documentRejected = false;
  providerMessage?: string;
  code?: string;
  retryAfterMs?:number;
  constructor(public readonly kind:"timeout"|"transport"|"http"|"json", public readonly status?:number, message?:string) {
    super(message ?? (kind === "http" ? `Provider HTTP ${status}` : `Provider ${kind} failure`));
    this.code = settingsFailureCode({ kind, status, message });
  }
}

const copilotHeaders = {
  "Editor-Version": "vscode/1.105.0", "Editor-Plugin-Version": "copilot-chat/0.32.0",
  "Copilot-Integration-Id": "vscode-chat", "User-Agent": "RCM",
};

// Authentication details stay private; inference details redact both credentials before logging.
async function copilotFetchJson(url: string, init: RequestInit, signal: AbortSignal, timeoutMs: number, inferenceSecrets?: readonly string[]) {
  try { return await fetchJson(url, init, signal, timeoutMs); }
  catch (error) {
    if (error instanceof ProviderRequestError) {
      const detail = settingsFailureMessage(error);
      const failure = new ProviderRequestError(error.kind, error.status,
        error.kind === "http" ? `Copilot HTTP ${error.status} · ${detail || "토큰 권한, 구독 및 모델 사용 가능 여부를 확인해 주세요."}` : `Copilot ${error.kind} failure`);
      failure.code = error.code;
      failure.retryAfterMs = error.retryAfterMs;
      throw failure;
    }
    throw error;
  }
}

// Only provider requests use this dispatcher. The per-call abort deadline covers
// headers AND body; undici's independent 300-second parser timers must not cut first.
const providerDispatcher = new Agent({headersTimeout:0,bodyTimeout:0});

async function fetchJson(url: string, init: RequestInit, signal: AbortSignal, timeoutMs: number): Promise<any> {
  const controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(() => controller.abort(new ProviderRequestError("timeout", undefined, `Server LLM request timed out after ${timeoutMs}ms`)), timeoutMs);
  try {
    let response: Response;
    try {
      const request = { ...init, signal: controller.signal, dispatcher: providerDispatcher };
      response = await fetch(url, request);
    } catch (error) {
      if (controller.signal.aborted && controller.signal.reason instanceof Error) throw controller.signal.reason;
      throw new ProviderRequestError("transport", undefined, providerTransportFailureMessage(error));
    }
    let body: string;
    try {
      body = await response.text();
    } catch (error) {
      if (controller.signal.aborted) throw controller.signal.reason;
      throw new ProviderRequestError("transport", response.status, `응답 수신 중 연결이 끊겼어요 (HTTP ${response.status}) · ${providerTransportFailureMessage(error)}`);
    }
    if (!response.ok) {
      const error = new ProviderRequestError("http", response.status);
      const retryAfter=response.headers.get('Retry-After');
      if(retryAfter) {
        const delay=/^\d+(?:\.\d+)?$/.test(retryAfter.trim()) ? Number(retryAfter)*1000 : Date.parse(retryAfter)-Date.now();
        if(Number.isFinite(delay)) error.retryAfterMs=Math.max(0,delay);
      }
      try { const parsed = JSON.parse(body); error.providerMessage = typeof parsed?.error?.message === "string" ? parsed.error.message : typeof parsed?.message === "string" ? parsed.message : undefined; } catch { /* Unstructured response bodies are not diagnostic messages. */ }
      // Retain only a protocol classification; raw provider errors may contain source material.
      error.documentRejected = documentInputRejected(response.status,error.providerMessage ?? '');
      error.code = settingsFailureCode({ kind: error.kind, status: error.status, providerMessage: error.providerMessage });
      error.message = `${error.code ?? "PROVIDER_HTTP_ERROR"}: ${settingsFailureMessage(error)} · HTTP ${response.status}`;
      error.providerMessage = undefined;
      throw error;
    }
    try { return JSON.parse(body); }
    catch { throw new ProviderRequestError("json"); }
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", abort);
  }
}

type ServerLlmPurpose = import("@rcm/shared").AuxiliaryPurpose;

export async function translateCanonicalWithServerLlm(store: ServerLlmStore, job: LeasedJob, signal: AbortSignal) {
  const messages = [{ role: 'system' as const, content: job.systemPrompt! }, { role: 'user' as const, content: job.userPrompt! }];
  const validate = (output: string, purpose: ServerLlmPurpose) => validateCanonicalTranslation(parseServerJson(store, job.id, output, purpose), job.canonicalTranslation!.items);
  const first = await callProvider(store, job.id, messages, signal, 'canonical_translation');
  try { return validate(first, 'canonical_translation'); }
  catch (error) {
    const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
      originalMessages: messages, invalidOutput: first, validationError: error, request: { kind: 'canonical_translation' },
    }), signal, 'canonical_translation_repair'));
    return validate(repaired, 'canonical_translation_repair');
  }
}

export async function groupMemoriesWithServerLlm(store: ServerLlmStore, job: LeasedJob, signal: AbortSignal): Promise<MemoryGroupingResult> {
  const stage = job.memoryGrouping!;
  const messages = [{ role: 'system' as const, content: stage.systemPrompt }, { role: 'user' as const, content: stage.userPrompt }];
  const first = await callProvider(store, job.id, messages, signal, 'memory_group');
  try { return validateGroupingResult(parseServerJson(store, job.id, first, 'memory_group'), stage); }
  catch (error) {
    const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
      originalMessages: messages, invalidOutput: first, validationError: error, request: { kind: "memory_group" },
    }), signal, 'memory_group_repair'));
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "memory_group",
      regenerate: () => callProvider(store, job.id, messages, signal, "memory_group"),
      validate: (output, phase) => {
        return validateGroupingResult(parseServerJson(store, job.id, output, phase === "repair" ? "memory_group_repair" : "memory_group"), stage);
      },
    });
  }
}

function providerTransportFailureMessage(error: unknown): string {
  const cause = error instanceof Error ? error.cause : undefined;
  const code = String((cause as any)?.code ?? (error as any)?.code ?? "").trim().toUpperCase();
  const suffix = code ? ` (${code})` : "";
  if (["UND_ERR_CONNECT_TIMEOUT", "ETIMEDOUT"].includes(code)) return `연결 시간 초과 · HTTP 상태를 받지 못했어요${suffix}`;
  if (["UND_ERR_HEADERS_TIMEOUT", "UND_ERR_BODY_TIMEOUT"].includes(code)) return `응답 대기 시간 초과 · HTTP 상태를 받지 못했어요${suffix}`;
  if (["UND_ERR_SOCKET", "ECONNRESET", "EPIPE"].includes(code)) return `연결이 중간에 끊겼어요 · HTTP 상태를 받지 못했어요${suffix}`;
  if (["ENOTFOUND", "EAI_AGAIN"].includes(code)) return `모델 서버 주소를 찾지 못했어요${suffix}`;
  if (code === "ECONNREFUSED") return `모델 서버가 연결을 거부했어요${suffix}`;
  if (/CERT|TLS|SSL/.test(code)) return `보안 연결에 실패했어요${suffix}`;
  return `연결 요청에 실패했어요 · HTTP 상태를 받지 못했어요${suffix}`;
}

function parseServerJson(store:ServerLlmStore, jobId:string, text: string, purpose: ServerLlmPurpose, normalStop = false, onFix?: (fixes: string[]) => void): unknown {
  const parsed = parseStructuredModelJson(text, { normalStop });
  onFix?.(parsed.repairs);
  if (parsed.repaired) console.warn(`[RCM] Server LLM local JSON repair purpose=${purpose} repairs=${parsed.repairs.join(",")}${parsed.keyQuoteInsertions === undefined ? "" : ` keyQuoteInsertions=${parsed.keyQuoteInsertions}`}`);
  return normalizeStructuredModelOptionals(store.normalizeShape(jobId,parsed.value,purpose));
}

export class ServerLlmOutputError extends Error {
  get retryable(): boolean { return this.reason !== "max_tokens"; }
  readonly code: string | undefined;
  constructor(readonly reason: "empty_output" | "max_tokens", message: string, readonly finishReason?:string) {
    super(message);
    this.name = "ServerLlmOutputError";
    this.code = reason === "max_tokens" ? "MODEL_OUTPUT_TRUNCATED" : undefined;
  }
}

async function callRepairProvider(call: () => Promise<string>): Promise<string> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof ServerLlmOutputError && error.reason === "empty_output") return "";
    throw error;
  }
}

function ensureCompleteOutput(content: string, finishReason: unknown, stateResponse = false): string {
  assertProviderOutputAllowed(finishReason, false);
  const normalized = String(finishReason ?? "").trim().toUpperCase();
  let locallyComplete = false;
  if (stateResponse && normalized === "STOP") {
    try { parseStructuredModelJson(content, { normalStop: true }); locallyComplete = true; } catch { /* Preserve truncation handling. */ }
  }
  // A normal stop with malformed JSON is a syntax failure, not evidence that
  // the provider exhausted its output allowance. Let structural repair handle it.
  if (["MAX_TOKENS", "MAX_OUTPUT_TOKENS", "LENGTH"].includes(normalized) || (normalized !== "STOP" && !locallyComplete && isStructuredOutputTruncated(content))) {
    throw new ServerLlmOutputError("max_tokens", `MODEL_OUTPUT_TRUNCATED: ${MODEL_OUTPUT_TRUNCATED_MESSAGE}`,normalized || undefined);
  }
  if (!content.trim()) throw new ServerLlmOutputError("empty_output", "Server LLM returned an empty response",normalized || undefined);
  return content;
}

async function callProvider(
  store: ServerLlmStore,
  jobId: string,
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
  signal: AbortSignal,
  purpose: ServerLlmPurpose,
  onNormalStop?: (normalStop: boolean) => void,
  repairReason?:string,
  sourcePdf?: ExtractionSourcePdf,
  onTransportUsed?: (transport:SourceTransport)=>void,
): Promise<string> {
  // Recovery settings are current per call; the job snapshot is history only.
  const config = ServerLlmConfigSchema.omit({ apiKey: true }).parse(store.config);
  const apiKey = store.apiKeyFor(config.provider);
  const startedAt = Date.now(), timingId = randomUUID();
  const limit = config.maxOutputTokens;
  const thinkingConfig = config.provider === "gemini_api" || config.provider === "vertex"
    ? geminiGenerationTuning(config.model, config.thinking, config.temperature).thinkingConfig ?? "provider_default"
    : config.provider === "ollama_cloud" ? (config.thinking === "off" ? false : config.thinking)
      : openAiGenerationTuning(config.thinking, config.temperature).reasoning_effort ?? "provider_default";
  let dispatched = false;
  let metadata: { finishReason?: unknown; usage?: any } = {};
  let usage: Record<string, number> = {};
  const logMetadata = (outcome: "complete" | "failed") => {
    const reason = String(metadata.finishReason ?? "").toUpperCase();
    const line = `[RCM] Server LLM request ${outcome} provider=${config.provider} model=${sanitizeDiagnosticText(config.model, [apiKey], 160)}`
      + ` purpose=${purpose} elapsedMs=${Date.now() - startedAt} sentMaxOutputTokens=${dispatched ? limit : "not_sent"}`
      + ` thinkingConfig=${JSON.stringify(thinkingConfig)} finishReason=${/^[A-Z0-9_]{1,80}$/.test(reason) ? reason : "unknown"}`
      + ` promptTokens=${usage.promptTokens ?? "unknown"} completionTokens=${usage.completionTokens ?? "unknown"}`
      + ` reasoningTokens=${usage.reasoningTokens ?? "unknown"} cachedInputTokens=${usage.cachedInputTokens ?? "unknown"}`;
    if (outcome === "failed") console.warn(line); else console.log(line);
  };
  store.recordTiming({ id: timingId, jobId, purpose, startedAt, outcome: "running" });
  try {
    if (!apiKey) throw Object.assign(new Error(settingsFailureMessage({ code: "AUTH_FAILED" })), { code: "AUTH_FAILED" });
    messages = withAuxiliaryStoryFraming(messages, config.relaxAuxiliaryCensorship === true).map(message => ({ ...message, content: prepareAuxiliaryText(message.content) }));
    const measurement = measureAuxiliaryPrompt(messages, estimateTokens, config);
    if (!measurement.fits) {
      if (purpose === "extraction_repair") throw auxiliaryRepairTooLargeError();
      throw new Error(`AUXILIARY_INPUT_BUDGET_EXCEEDED: ${auxiliaryInputBudgetMessage(measurement.maxInputTokens)}`);
    }
    const promptChars = messages.reduce((sum, message) => sum + message.content.length, 0);
    console.log(`[RCM] Server LLM request start provider=${config.provider} model=${sanitizeDiagnosticText(config.model, [apiKey], 160)} purpose=${purpose} promptChars=${promptChars} jsonBudget=${limit} maxTokens=${limit}`);
    const result = await requestStructuredProvider(store, config, apiKey, messages, signal, limit, (transport, retry) => { onTransportUsed?.(transport ?? {kind:'text'}); store.recordCall(jobId, purpose, config,repairReason,transport,retry); dispatched = true; }, purpose === "quiz" ? "text" : "json", true, {
      sourcePdf: config.sourcePdf?.enabled && !sourcePdfUnavailable(config) ? sourcePdf : undefined,
      onDocumentRejected: () => {store.settleCall(jobId,purpose,'failed',{error:{code:'SOURCE_PDF_REJECTED'}});},
    });
    metadata = result;
    usage = auxiliaryUsageMetadata(result.usage);
    const staged = onNormalStop ? sanitizeStateResponseForStaging(result.content) : result.content;
    if (staged !== undefined) store.stageOutput(jobId, staged);
    assertProviderOutputAllowed(result.finishReason, result.refusal);
    const completed = ensureCompleteOutput(result.content, result.finishReason, !!onNormalStop);
    onNormalStop?.(String(result.finishReason ?? "").trim().toUpperCase() === "STOP");
    store.settleCall(jobId, purpose, "succeeded", { usage });
    store.recordTiming({ id: timingId, jobId, purpose, startedAt, elapsedMs: Date.now() - startedAt, outcome: "succeeded" });
    logMetadata("complete");
    return completed;
  } catch (error) {
    metadata.finishReason ??= (error as { finishReason?: unknown })?.finishReason;
    logMetadata("failed");
    store.settleCall(jobId, purpose, "failed", { error, usage });
    store.recordTiming({ id: timingId, jobId, purpose, startedAt, elapsedMs: Date.now() - startedAt, outcome: "failed" });
    throw error;
  }
}

/** Fixed, unsaved probe: no job, retry, model output log or configuration update. */
export async function testProviderConnection(
  store: Pick<ServerLlmStore, "vertexCredential" | "copilotCredential">,
  config: Parameters<typeof requestStructuredProvider>[1],
  apiKey: string,
  signal: AbortSignal,
): Promise<void> {
  if (!apiKey) throw Object.assign(new Error("CONNECTION_KEY_REQUIRED"), { code: "AUTH_FAILED" });
  // Legacy Gemini counts an explicit thinking budget inside maxOutputTokens.
  // Preserve the selected tuning without making a healthy connection fail on a contradictory cap.
  const limit = (config.provider === "gemini_api" || config.provider === "vertex") && !usesGeminiThinkingLevel(config.model)
    ? 512 + (thinkingBudget(config.thinking) ?? 0) : 512;
  let result;
  try { result = await requestStructuredProvider(store, { ...config, llmTimeoutMs: Math.min(config.llmTimeoutMs, 60_000) }, apiKey,
    [{ role: "user", content: "Connection check. Reply with OK only." }], signal, limit, undefined, "text", false);
  } catch (error) {
    if (error instanceof ProviderRequestError) error.providerMessage = sanitizeDiagnosticText(error.providerMessage ?? "", [apiKey]);
    throw error;
  }
  if (!result.content.trim()) throw Object.assign(new Error("CONNECTION_EMPTY_RESPONSE"), { code: "INVALID_RESPONSE" });
}

/** Shared transport only. Selection and extraction keep independent config,
 * accounting, retry and output validation policies. */
export async function requestStructuredProvider(
  store: Pick<ServerLlmStore,"vertexCredential" | "copilotCredential"> & Partial<Pick<ServerLlmStore,"config">>,
  config: Pick<StoredServerLlmConfig,"provider"|"endpoint"|"model"|"temperature"|"thinking"|"serviceTier"|"llmTimeoutMs">,
  apiKey: string,
  messages: Array<{role:"system"|"user"|"assistant";content:string}>,
  signal: AbortSignal,
  limit: number,
  onRequest: (transport?: SourceTransport, retry?:boolean) => void = () => {},
  outputFormat: "json" | "text" = "json",
  storyContent = true,
  sourceOptions: {sourcePdf?:ExtractionSourcePdf;onDocumentRejected?:()=>void} = {},
): Promise<{content:string;finishReason?:unknown;refusal?:boolean;usage?:any}> {
    if (storyContent) messages = withAuxiliaryStoryFraming(messages, store.config?.relaxAuxiliaryCensorship === true);
    const deadline = Date.now() + config.llmTimeoutMs;
    if (config.provider === "copilot") {
      const configuredEndpoint = validateEndpoint("copilot", config.endpoint);
      const credential = await store.copilotCredential(signal, apiKey, Math.max(1, deadline - Date.now()));
      onRequest();
      const result = await copilotFetchJson(configuredEndpoint === SERVER_LLM_DEFAULT_ENDPOINTS.copilot ? credential.endpoint : configuredEndpoint, {
        method: "POST", redirect: "error",
        headers: { ...copilotHeaders, "Content-Type": "application/json", Authorization: `Bearer ${credential.accessToken}`, "X-Initiator": "agent" },
        // JSON uses the prompt; unsupported tuning fails without a parameter fallback.
        body: JSON.stringify({ model: config.model, messages, ...openAiGenerationTuning(config.thinking, config.temperature), max_tokens: limit, stream: false }),
      }, signal, Math.max(1, deadline - Date.now()), [apiKey, credential.accessToken]);
      return { content: String(result.choices?.[0]?.message?.content ?? ""), finishReason: result.choices?.[0]?.finish_reason, refusal:Boolean(result.choices?.[0]?.message?.refusal), usage: result.usage };
    }
    if (config.provider === "gemini_api" || config.provider === "vertex") {
      const system = messages.filter((message) => message.role === "system").map((message) => message.content).join("\n\n");
      const pdf=sourceOptions.sourcePdf;
      const usePdf=!!pdf && !sourcePdfUnavailable({engine:'server',...config}) && messages.some(m=>m.role==='user'&&m.content.includes(pdf.sourceText));
      const contents = messages.filter((message) => message.role !== "system").map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: usePdf && message.role==='user' && message.content.includes(pdf!.sourceText)
          ? [pdf!.part,{text:pdf!.languageLine},{text:message.content.replace(pdf!.sourceText,'[]')}]
          : [{ text: message.content }],
      }));
      const vertex = config.provider === "vertex" ? await store.vertexCredential(signal, apiKey, Math.max(1, deadline - Date.now())) : undefined;
      const timeoutMs = Math.max(1, deadline - Date.now());
      const url = config.provider === "gemini_api" ? geminiApiUrl(config.endpoint, config.model) : vertexUrl(config.endpoint, config.model, vertex!.projectId);
      const headers: Record<string, string> = config.provider === "gemini_api"
        ? { "Content-Type": "application/json", "x-goog-api-key": apiKey }
        : { "Content-Type": "application/json", Authorization: `Bearer ${vertex!.accessToken}` };
      if (config.provider === "vertex" && config.serviceTier !== "standard") {
        headers["X-Vertex-AI-LLM-Request-Type"] = "shared";
        headers["X-Vertex-AI-LLM-Shared-Request-Type"] = config.serviceTier;
        if (config.serviceTier === "flex") headers["X-Server-Timeout"] = "1800";
      }
      const request: RequestInit = {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          contents,
          generationConfig: {
            maxOutputTokens: limit,
            ...(outputFormat === "json" ? { responseMimeType: "application/json" } : {}),
            ...geminiGenerationTuning(config.model, config.thinking, config.temperature),
          },
        }),
      };
      onRequest(usePdf ? {...pdf!.metadata, estimatedTextInputTokens:estimateTokens(messages.map(message => message.content).join('\n\n'))} : {kind:'text'});
      let result;
      try { result = await fetchJson(url, request, signal, timeoutMs); }
      catch(error) {
        // Match provider protocol errors only, never the model's generated JSON.
        if(!usePdf || !(error instanceof ProviderRequestError) || !error.documentRejected) throw error;
        sourceOptions.onDocumentRejected?.();
        console.warn('[RCM] SOURCE_PDF_REJECTED: retrying once with original text');
        const body=JSON.parse(String(request.body));
        body.contents=messages.filter(m=>m.role!=='system').map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]}));
        onRequest({kind:'text'},true);
        result=await fetchJson(url,{...request,body:JSON.stringify(body)},signal,Math.max(1,deadline-Date.now()));
      }
      const content = (result.candidates?.[0]?.content?.parts ?? []).map((part: any) => typeof part?.text === "string" ? part.text : "").join("");
      return { content, finishReason: result.promptFeedback?.blockReason ?? result.candidates?.[0]?.finishReason, usage: result.usageMetadata };
    }

    if (config.provider === "ollama_cloud") {
      const think = config.thinking === "default" ? undefined : config.thinking === "off" ? false : config.thinking;
      onRequest();
      const result = await fetchJson(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          // Ollama Cloud does not support structured outputs; the prompt asks for JSON and repair covers the rest.
          model: config.model, messages, stream: false,
          options: { temperature: config.temperature, num_predict: limit },
          ...(think === undefined ? {} : { think }),
        }),
      }, signal, config.llmTimeoutMs);
      return { content:String(result.message?.content ?? ""), finishReason:result.done_reason, usage:{prompt_tokens:result.prompt_eval_count,completion_tokens:result.eval_count} };
    }

    // LLM Gateway has no Gemma route that accepts JSON mode and rejects the request outright;
    // the prompt already asks for JSON and structured repair covers malformed output.
    const jsonMode = outputFormat === "json" && !/gemma/i.test(config.model);
    const request = {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: config.model,
        messages,
        ...openAiGenerationTuning(config.thinking, config.temperature),
        max_tokens: limit,
        stream: false,
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        ...(config.serviceTier === "standard" || config.provider === "vercel" ? {} : { service_tier: config.serviceTier }),
      }),
    } satisfies RequestInit;
    onRequest();
    const result = await fetchJson(config.endpoint, request, signal, config.llmTimeoutMs);
    return { content:String(result.choices?.[0]?.message?.content ?? ""), finishReason:result.choices?.[0]?.finish_reason, refusal:Boolean(result.choices?.[0]?.message?.refusal), usage:result.usage };
}

/** A script warning spends only the existing repair allowance. Schema-valid
 * originals survive unavailable, failed or still-mixed repairs. */
async function repairCanonicalProse<T>(args: {
  store: ServerLlmStore; jobId: string; stage: import('@rcm/shared').CanonicalProseStage; language: string;
  value: T; output: string; messages: Array<{role:'system'|'user'|'assistant';content:string}>;
  request: Parameters<typeof buildAuxiliaryRepairMessages>[0]['request'];
  repair: (messages: Array<{role:'system'|'user'|'assistant';content:string}>) => Promise<string>;
  validate: (output: string) => T; signal: AbortSignal; onRepair?: () => void;
}): Promise<T> {
  if (args.language !== 'en') return args.value;
  const registeredNames = args.store.canonicalRegisteredNames(args.jobId);
  // Read identity fields only from the owned extraction/audit/state envelopes.
  const authoredNames = (value: unknown): string[] => {
    if (!value || typeof value !== 'object') return [];
    const root = value as Record<string, any>;
    return [root.entities, root.additions?.entities, root.patch?.additions?.entities, root.state?.entities]
      .flatMap(entities => Array.isArray(entities) ? entities : [])
      .flatMap(entity => [entity?.name, ...(Array.isArray(entity?.aliases) ? entity.aliases : [])])
      .filter((name): name is string => typeof name === 'string' && !!name);
  };
  const inspect = (value: T, output: string) => {
    let authored: unknown;
    try { authored = parseStructuredModelJson(output).value; } catch { /* Existing parser already validated the normalized result. */ }
    const options = { names: [...registeredNames, ...authoredNames(value), ...authoredNames(authored)] };
    const fields = new Map(inspectCanonicalProse(value,args.language,args.stage,options).map(issue=>[issue.path,issue]));
    // Inspect authored slots too: moment text and working notes are consumed by adapters.
    for(const issue of inspectCanonicalProse(authored,args.language,args.stage,options)) fields.set(issue.path,issue);
    return [...fields.values()];
  };
  const initial = inspect(args.value,args.output);
  if (!initial.length) return args.value;
  args.store.recordCanonicalLanguage(args.jobId,{stage:args.stage,phase:'initial',fields:initial});
  let value = args.value, output = args.output;
  let reason: 'repair_structure_changed' | undefined;
  if (args.store.canRepair(args.jobId,args.stage==='state'?'state_response':'general')) {
    args.onRepair?.();
    try {
      const messages = buildAuxiliaryRepairMessages({originalMessages:args.messages,invalidOutput:args.output,
        validationError:new Error(`Write canonical prose in English at these field paths: ${initial.map(issue=>issue.path).join(', ')}. Keep all items, dialogue, evidence quotes and names unchanged.`),request:args.request});
      const repaired = await callRepairProvider(()=>args.repair(messages));
      // No unchanged-output regeneration for a storable script warning.
      const candidate = args.validate(repaired);
      const paths = new Set(initial.map(issue => issue.path));
      // Only owned, flagged string leaves may change. Compare authored JSON too,
      // since adapters can consume fields that are absent from the stored shape.
      const patch = (original: unknown, next: unknown, path = ''): unknown => {
        const flagged=paths.has(path) || args.stage==='audit' && path.startsWith('patch.') && paths.has(path.slice(6));
        if (flagged && typeof original === 'string' && typeof next === 'string' && next.trim()) return next;
        if (Array.isArray(original) && Array.isArray(next) && original.length === next.length)
          return original.map((item,index) => patch(item,next[index],`${path}[${index}]`));
        if (original && next && typeof original === 'object' && typeof next === 'object' && !Array.isArray(original) && !Array.isArray(next)) {
          const left=original as Record<string,unknown>, right=next as Record<string,unknown>;
          if (Object.keys(left).length!==Object.keys(right).length || Object.keys(left).some(key=>!Object.hasOwn(right,key))) throw new Error('structure');
          return Object.fromEntries(Object.keys(left).map(key=>[key,patch(left[key],right[key],path?`${path}.${key}`:key)]));
        }
        if (original !== next) throw new Error('structure');
        return original;
      };
      try {
        const rawOriginal=parseStructuredModelJson(args.output).value as any, rawCandidate=parseStructuredModelJson(repaired).value as any;
        patch(rawOriginal,rawCandidate);
        value = patch(args.value,candidate) as T;
        output = repaired;
      } catch { reason='repair_structure_changed'; }
    } catch { args.signal.throwIfAborted(); }
  }
  const retained = inspect(value,output);
  if (retained.length || reason) args.store.recordCanonicalLanguage(args.jobId,{stage:args.stage,phase:'retained',fields:retained,...(reason?{reason}:{})});
  return value;
}

export async function extractWithServerLlm(store: ServerLlmStore, job: LeasedJob, signal: AbortSignal, onRepair?: () => void): Promise<ExtractionDraftResult> {
  const checkpoint = store.cachedExtraction(job);
  if (checkpoint) return checkpoint;
  const sourceMessages: Array<{ role: "system" | "user" | "assistant"; content: string }> = job.systemPrompt && job.userPrompt
    ? [{ role: "system", content: job.systemPrompt }, { role: "user", content: job.userPrompt }]
    : [{ role: "user", content: job.prompt }];
  const pdf=extractionSourcePdf(job,store.config);
  let actualTransport:SourceTransport={kind:'text'};
  const call=(messages: Parameters<typeof callProvider>[2], purpose:ServerLlmPurpose, reason?:string)=>callProvider(store,job.id,messages,signal,purpose,undefined,reason,pdf,
    transport=>{if(pdf && messages.some(m=>m.role==='user'&&m.content.includes(pdf.sourceText)))actualTransport=transport;});
  const first = await call(sourceMessages, "extraction");
  store.stageOutput(job.id, first);
  const expand = (raw: unknown) => (job.promptContract === 'e1d' || job.promptContract === 'e1e' || job.promptContract === 'e1f') ? expandEventWritingFormat(raw, undefined, undefined, job.sourceUnits, job.promptContract) : raw;
  const validate = (output: string, purpose: "extraction" | "extraction_repair"): ExtractionDraftResult => {
    const raw = expand(parseServerJson(store, job.id, output, purpose));
    const parsed = extractionDraftSchema(job.promptContract).parse(normalizeExtractionDraftInput(job.sourceUnits
      ? resolveModelSourceReferences(raw, job.sourceUnits) : raw), { reportInput: true });
    if (parsed.language !== job.memoryLanguage) throw new Error(`Expected canonical language ${job.memoryLanguage}, received ${parsed.language}`);
    validateAuxiliarySourceIds(parsed, job.sourceMessageIds);
    return validateMemoryAdditionRequestOutcome(parsed, job.memoryAddition?.userRequest);
  };
  const validateRepair = async (repaired: string): Promise<ExtractionDraftResult> => validateStructuredRepairOrRegenerate({
    original: first,
    repaired,
    purpose: "extraction",
    regenerate: async () => {
      const regenerated = await call(sourceMessages, "extraction");
      store.stageOutput(job.id, regenerated);
      return regenerated;
    },
    validate: (output, phase) => validate(output, phase === "repair" ? "extraction_repair" : "extraction"),
  });
  const finish = async (value: ExtractionDraftResult, output: string) => store.cacheExtraction(job, job.promptContract === 'e1f'
    ? await repairCanonicalProse({store,jobId:job.id,stage:'extraction',language:job.memoryLanguage,value,output,messages:sourceMessages,
      request:{kind:'extraction',sourceMode:job.sourceUnits?'source_units':'message_ids',promptContract:job.promptContract},
      repair:messages=>call(messages,'extraction_repair','language'),validate:output=>validate(output,'extraction_repair'),signal,onRepair}) : value, actualTransport);
  let raw: unknown;
  let resolved: unknown;
  try {
    raw = expand(parseServerJson(store, job.id, first, "extraction"));
    resolved = normalizeExtractionDraftInput(job.sourceUnits ? resolveModelSourceReferences(raw, job.sourceUnits) : raw);
    const parsed = extractionDraftSchema(job.promptContract).parse(resolved, { reportInput: true });
    if (parsed.language !== job.memoryLanguage) throw new Error(`Expected canonical language ${job.memoryLanguage}, received ${parsed.language}`);
    validateAuxiliarySourceIds(parsed, job.sourceMessageIds);
    return await finish(validateMemoryAdditionRequestOutcome(parsed, job.memoryAddition?.userRequest), first);
  } catch (firstError) {
    onRepair?.();
    const rawWindow = structuredJsonErrorWindow(first, firstError);
    console.warn(`[RCM] Server LLM validation repair purpose=extraction issue=${validationSummary(firstError)}${rawWindow === undefined ? "" : ` rawWindow=${JSON.stringify(rawWindow)}`}`);
    const fieldRepair = job.sourceUnits ? planExtractionFieldRepair(raw, resolved, firstError, job.sourceUnits) : undefined;
    if (fieldRepair) {
      const response = await callRepairProvider(() => call(fieldRepair.messages, "extraction_repair","fields"));
      if (isUnchangedStructuredRepair(first, response)) return finish(await validateRepair(response), response);
      const result = await validateStructuredRepairOrRegenerate({
        original: first, repaired: response, purpose: "extraction",
        regenerate: () => call(sourceMessages, "extraction"),
        validate: (output, phase) => {
          if (phase === "regeneration") return validate(output, "extraction");
          const patch = parseServerJson(store, job.id, output, "extraction_repair");
          return validate(JSON.stringify(applyExtractionFieldRepair(raw, fieldRepair, patch)), "extraction_repair");
        },
      });
      return finish(result, response);
    }
    const repaired = await callRepairProvider(() => call(buildAuxiliaryRepairMessages({
      originalMessages: sourceMessages,
      invalidOutput: first,
      validationError: firstError,
      request: { kind: "extraction", sourceMode: job.sourceUnits ? "source_units" : "message_ids", promptContract: job.promptContract },
      inputBudget: { maxInputTokens: store.config.maxInputTokens, estimate: estimateTokens, relaxed: store.config.relaxAuxiliaryCensorship },
    }), "extraction_repair"));
    store.stageOutput(job.id, repaired);
    return finish(await validateRepair(repaired), repaired);
  }
}

export async function repairSourceEvidenceWithServerLlm(store: ServerLlmStore, job: LeasedJob, draft: ExtractionDraftResult, signal: AbortSignal): Promise<ExtractionDraftResult> {
  draft = rescueDialogueEvidence(draft, job.auditSourceMessages ?? [], job.sourceUnits);
  const issues = inspectSourceReferences(draft, job.auditSourceMessages ?? []).filter((issue) => issue.reason !== "access_unverified");
  if (!issues.length || !job.sourceUnits || (!job.smallReviewRetry && optionalSourceSelectorsOnly(issues))) return draft;
  const messages = sourceRepairMessages(draft, issues, job.sourceUnits);
  if (!messages) return draft;
  const raw = await callProvider(store, job.id, messages, signal, "extraction_repair",undefined,"source");
  return rescueDialogueEvidence(applySourceRepairs(draft, parseServerJson(store, job.id, raw, "extraction_repair"), issues, job.sourceUnits), job.auditSourceMessages ?? [], job.sourceUnits);
}

export async function repairPassageAccessWithServerLlm(store: ServerLlmStore, job: LeasedJob, draft: ExtractionDraftResult, plan: SourceAccessRepairPlan, signal: AbortSignal): Promise<ExtractionDraftResult> {
  const response = await callProvider(store, job.id, [{ role: "system", content: plan.systemPrompt }, { role: "user", content: plan.userPrompt }], signal, "extraction_repair",undefined,"access");
  return applySourceAccessRepair(draft, plan, parseServerJson(store, job.id, response, "extraction_repair"));
}

export async function calibrateInitialSetupWithServerLlm(store: ServerLlmStore, job: LeasedJob, signal: AbortSignal): Promise<InitialCalibrationResult> {
  const validate = (raw: string, label: "initial_calibration" | "initial_calibration_repair"): InitialCalibrationResult => {
    const parsed = InitialCalibrationResultSchema.parse(parseServerJson(store, job.id, raw, label));
    return job.initialCalibration
      ? normalizeAndValidateSetupEvidence(job.initialCalibration.resolvedSetup, parsed, job.initialCalibration.identityHints)
      : parsed;
  };
  const parts = job.initialCalibration?.promptParts?.length ? job.initialCalibration.promptParts
    : [{ systemPrompt: job.systemPrompt ?? "", userPrompt: job.userPrompt ?? job.prompt }];
  const results: InitialCalibrationResult[] = [];
  for (const part of parts) {
    const cached = store.cachedPage(job.id, "initial_calibration", part.systemPrompt, part.userPrompt);
    if (cached !== undefined) { results.push(InitialCalibrationResultSchema.parse(cached)); continue; }
    const messages = part.systemPrompt
      ? [{ role: "system" as const, content: part.systemPrompt }, { role: "user" as const, content: part.userPrompt }]
      : [{ role: "user" as const, content: part.userPrompt }];
    const first = await callProvider(store, job.id, messages, signal, "initial_calibration");
    try { const parsed = validate(first, "initial_calibration"); store.cachePage(job.id, "initial_calibration", part.systemPrompt, part.userPrompt, parsed); results.push(parsed); }
    catch (firstError) {
      const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
        originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "initial_calibration" },
      }), signal, "initial_calibration_repair"));
      const parsed = await validateStructuredRepairOrRegenerate({
        original: first, repaired, purpose: "initial_calibration",
        regenerate: () => callProvider(store, job.id, messages, signal, "initial_calibration"),
        validate: (output, phase) => {
          return validate(output, phase === "repair" ? "initial_calibration_repair" : "initial_calibration");
        },
      }); store.cachePage(job.id, "initial_calibration", part.systemPrompt, part.userPrompt, parsed); results.push(parsed);
    }
  }
  return mergeInitialCalibrationResults(results);
}

export async function auditExtractionWithServerLlm(store: ServerLlmStore, job: LeasedJob, result: unknown, signal: AbortSignal, onRepair?: () => void): Promise<ExtractionAuditSubmission> {
  const draft = extractionAuditDraftForJob(job, result);
  const messages = buildExtractionAuditMessages({
    modelIdentityEntities:job.modelIdentityEntities,
    memoryLanguage: job.memoryLanguage,
    sourceMessages: job.auditSourceMessages ?? [],
    draft,
    existingOpenPromises: job.auditExistingOpenPromises,
    recallCandidates: job.recallCandidates,
    sourceRecovery: job.sourceRecovery,
    sourceRecoveryContext: job.sourceRecoveryContext,
  });
  const first = await callProvider(store, job.id, messages, signal, "audit");
  const units = auditSourceUnitsForJob(job);
  const validatePatch = (value: unknown): ExtractionAuditSubmission => {
    const resolved = resolveDirectDialogueEvidence(resolveAuditSourceReferences(value, units), job.sourceUnits ?? [], Boolean(job.sourceRecovery));
    // Recovery is a restricted correction protocol, not a general additive audit.
    const submission = job.sourceRecovery
      ? { patch: validateSourceRecoveryPatch(ExtractionAuditPatchSchema.parse(resolved), draft) }
      : parseExtractionAuditResponse(resolved);
    if (submission.patch) applyExtractionAuditPatchToDraft(job.sourceMessageIds, draft, submission.patch);
    return submission;
  };
  let submission: ExtractionAuditSubmission, finalOutput = first;
  try { submission = validatePatch(parseServerJson(store, job.id, first, "audit")); }
  catch (firstError) {
    onRepair?.();
    const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
      originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "audit" },
    }), signal, "audit_repair"));
    submission = await validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "audit",
      regenerate: () => callProvider(store, job.id, messages, signal, "audit"),
      validate: (output, phase) => {
        finalOutput = output;
        return validatePatch(parseServerJson(store, job.id, output, phase === "repair" ? "audit_repair" : "audit"));
      },
    });
  }
  return repairCanonicalProse({store,jobId:job.id,stage:'audit',language:job.memoryLanguage,value:submission,output:finalOutput,messages,
    request:{kind:'audit'},repair:messages=>callProvider(store,job.id,messages,signal,'audit_repair',undefined,'language'),validate:output=>validatePatch(parseServerJson(store,job.id,output,'audit_repair')),signal,onRepair});
}

export async function episodeWithServerLlm(store: ServerLlmStore, job: LeasedJob, signal: AbortSignal): Promise<EpisodeCapsuleResult> {
  if (!job.episode) throw new Error("Episode job is missing its prompt plan");
  let drafts: EpisodeDraftResult[] = [];
  for (const draft of job.episode.drafts) {
    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: draft.systemPrompt }, { role: "user", content: draft.userPrompt },
    ];
    const first = await callProvider(store, job.id, messages, signal, "episode_draft");
    try { drafts.push(EpisodeDraftResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeDraftInput(parseServerJson(store, job.id, first, "episode_draft"), draft.sourceMessageIds),job.sourceUnits??[]))); }
    catch (firstError) {
      const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
        originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "episode_draft" },
      }), signal, "episode_draft_repair"));
      drafts.push(await validateStructuredRepairOrRegenerate({
        original: first, repaired, purpose: "episode_draft",
        regenerate: () => callProvider(store, job.id, messages, signal, "episode_draft"),
        validate: (output, phase) => {
          return EpisodeDraftResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeDraftInput(parseServerJson(store, job.id, output, phase === "repair" ? "episode_draft_repair" : "episode_draft"), draft.sourceMessageIds),job.sourceUnits??[]));
        },
      }));
    }
  }
  while (drafts.length > 1 && estimateTokens(JSON.stringify(drafts)) > 45_000) {
    const consolidated: EpisodeDraftResult[] = [];
    for (const group of groupEpisodeDrafts(drafts)) {
      const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
        { role: "system", content: job.episode.finalizeSystemPrompt },
        { role: "user", content: `Consolidate these adjacent episode drafts into one strict episode draft JSON. Retain only dialogue that passes KEY DIALOGUE SELECTION; deduplicate routine or synopsis-redundant lines rather than preserving a quota. Preserve source message IDs and each retained dialogue's complete displayed source form, including quotation marks and any immediately following parenthesized counterpart; do not invent evidence.\n${JSON.stringify(group)}` },
      ];
      const first = await callProvider(store, job.id, messages, signal, "episode_draft");
      const sourceIds = [...new Set(group.flatMap((draft) => draft.evidence.map((item) => item.messageId)))];
      try { consolidated.push(EpisodeDraftResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeDraftInput(parseServerJson(store, job.id, first, "episode_draft"), sourceIds),job.sourceUnits??[]))); }
      catch (firstError) {
        const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
          originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "episode_draft" },
        }), signal, "episode_draft_repair"));
        consolidated.push(await validateStructuredRepairOrRegenerate({
          original: first, repaired, purpose: "episode_draft",
          regenerate: () => callProvider(store, job.id, messages, signal, "episode_draft"),
          validate: (output, phase) => {
            return EpisodeDraftResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeDraftInput(parseServerJson(store, job.id, output, phase === "repair" ? "episode_draft_repair" : "episode_draft"), sourceIds),job.sourceUnits??[]));
          },
        }));
      }
    }
    if (consolidated.length >= drafts.length) break;
    drafts = consolidated;
  }
  const userPrompt = job.episode.finalizeUserPrompt.replace("{{DRAFTS}}", JSON.stringify(drafts));
  job.systemPrompt = job.episode.finalizeSystemPrompt;
  job.userPrompt = userPrompt;
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: job.episode.finalizeSystemPrompt }, { role: "user", content: userPrompt },
  ];
  const first = await callProvider(store, job.id, messages, signal, "episode_finalize");
  try {
    const parsed = EpisodeCapsuleResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeCapsuleInput(parseServerJson(store, job.id, first, "episode_finalize"), job.sourceMessageIds),job.sourceUnits??[]));
    validateAuxiliarySourceIds(parsed, job.sourceMessageIds);
    if (parsed.language !== job.memoryLanguage) throw new Error(`Expected canonical language ${job.memoryLanguage}, received ${parsed.language}`);
    return parsed;
  }
  catch (firstError) {
    const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
      originalMessages: messages, invalidOutput: first, validationError: firstError, request: { kind: "episode_finalize" },
    }), signal, "episode_finalize_repair"));
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "episode_finalize",
      regenerate: () => callProvider(store, job.id, messages, signal, "episode_finalize"),
      validate: (output, phase) => {
        const parsed = EpisodeCapsuleResultSchema.parse(resolveDirectDialogueEvidence(normalizeEpisodeCapsuleInput(parseServerJson(store, job.id, output, phase === "repair" ? "episode_finalize_repair" : "episode_finalize"), job.sourceMessageIds),job.sourceUnits??[]));
        validateAuxiliarySourceIds(parsed, job.sourceMessageIds);
        if (parsed.language !== job.memoryLanguage) throw new Error(`Canonical language is still ${parsed.language}; expected ${job.memoryLanguage}`);
        return parsed;
      },
    });
  }
}

export async function reconcileWithServerLlm(
  store: ServerLlmStore,
  jobId: string,
  prompts: { reviewExemptItemRefs?: string[]; systemPrompt: string; userPrompt: string; stateExtraction?: boolean; sourceUnits?: import("@rcm/shared").SourceUnit[]; groundingDraft?: ExtractionDraftResult },
  signal: AbortSignal,
  onRepair?: () => void,
  accessRepair?: { plan: SourceAccessRepairPlan; onResponse: (value: unknown) => void },
): Promise<ReconciliationResult> {
  const sourceMessages = [{ role: "system" as const, content: prompts.systemPrompt + (accessRepair ? `\nAlso complete the independent source-access task. Keep decisions and sourceAccessCorrections as separate fields in the same JSON object.\n${accessRepair.plan.systemPrompt}` : "") },
    { role: "user" as const, content: accessRepair ? JSON.stringify({ ledger: JSON.parse(prompts.userPrompt), sourceAccess: JSON.parse(accessRepair.plan.userPrompt) }) : prompts.userPrompt }];
  const purpose = accessRepair ? "reconciliation_repair" : "reconciliation";
  const pdf = prompts.stateExtraction ? stateSourcesPdf(prompts.userPrompt, store.config) : undefined;
  const stops = new Map<string, boolean>();
  const call = async (messages: Array<{ role: "system" | "user" | "assistant"; content: string }>, label: ServerLlmPurpose, repairReason?: string) => {
    let normalStop = false;
    const output = await callProvider(store, jobId, messages, signal, label, prompts.stateExtraction ? value => { normalStop = value; } : undefined, repairReason, pdf);
    stops.set(output, normalStop);
    return output;
  };
  const first = await call(sourceMessages, purpose);
  const localFixes: string[] = [];
  let regenerated = false;
  let finalOutput = first;
  const parse = (output: string, label: ServerLlmPurpose = purpose) => {
    finalOutput = output;
    return parseServerJson(store, jobId, output, label, stops.get(output), fixes => localFixes.push(...fixes));
  };
  const writing = prompts.stateExtraction ? stateWritingContext(prompts.userPrompt) : undefined;
  const validationNormalizations:import("@rcm/shared").AuxiliaryShapeDiagnostic[]=[];
  const validateRaw = (raw: unknown): ReconciliationResult => {
    const normalized=normalizeStateEnvelope(raw,writing,prompts.sourceUnits);
    raw=normalized.value;
    validationNormalizations.push(...(normalized.normalizations ?? []));
    const result = parseReconciliationResult(raw, prompts.sourceUnits, writing);
    validateReconciliationResult(result, prompts);
    accessRepair?.onResponse(raw);
    return result;
  };
  const validate = (output: string, label: ServerLlmPurpose) => validateRaw(parse(output, label));
  const wholeRepair = async (firstError: unknown): Promise<ReconciliationResult> => {
    if (!store.canRepair(jobId, prompts.stateExtraction ? "state_response" : "general")) throw firstError;
    onRepair?.();
    const repairPurpose = prompts.stateExtraction ? "state_response_repair" : "reconciliation_repair";
    const reason = validationSummary(firstError);
    console.warn(`[RCM] Server LLM validation repair purpose=${repairPurpose} issue=${reason}`);
    const repaired = await callRepairProvider(() => call(buildAuxiliaryRepairMessages({
      originalMessages: sourceMessages, invalidOutput: first, validationError: firstError, request: { kind: "reconciliation" },
    }), repairPurpose));
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "reconciliation",
      regenerate: () => { regenerated = true; return call(sourceMessages, "reconciliation"); },
      validate: (output, phase) => validate(output, phase === "repair" ? repairPurpose : "reconciliation"),
    });
  };
  if (prompts.stateExtraction) {
    const recovered = await recoverStateResponse({ first, parse, validate: validateRaw, sourceUnits: prompts.sourceUnits, writing, callModel: call, wholeRepair });
    recovered.report.localFixes = [...new Set([...localFixes, ...recovered.report.localFixes])];
    recovered.report.regenerated = regenerated;
    if(validationNormalizations.length)recovered.report.normalizations=[...(recovered.report.normalizations ?? []),...validationNormalizations];
    store.recordStateRecovery(jobId, recovered.report);
    console.warn(`[RCM] State recovery localFixes=${recovered.report.localFixes.join(",")} fieldRepairCalls=${recovered.report.fieldRepairCalls} correctedFields=${recovered.report.correctedFields} drops=${recovered.report.drops.length} wholeRepair=${recovered.report.wholeRepair} regenerated=${recovered.report.regenerated}`);
    return writing?.stateContract === 'r11'
      ? repairCanonicalProse({store,jobId,stage:'state',language:prompts.groundingDraft?.language ?? JSON.parse(prompts.userPrompt).eventDraft?.language ?? '',
        value:recovered.result,output:finalOutput,messages:sourceMessages,request:{kind:'reconciliation'},repair:messages=>call(messages,'state_response_repair','language'),validate:output=>validate(output,'state_response_repair'),signal,
        onRepair:()=>{recovered.report.wholeRepair=true;store.recordStateRecovery(jobId,recovered.report);onRepair?.();}})
      : recovered.result;
  }
  try { return validate(first, purpose); } catch (error) { return await wholeRepair(error); } finally { if(validationNormalizations.length)store.recordShapeNormalizations(jobId,validationNormalizations); }
}

export async function checkLedgerConsistencyWithServerLlm(store: ServerLlmStore, job: LeasedJob, signal: AbortSignal, onRepair?: () => void): Promise<LedgerConsistencyResult> {
  const parts = job.ledgerConsistency?.promptParts?.length ? job.ledgerConsistency.promptParts : [{ systemPrompt: job.systemPrompt ?? "", userPrompt: job.userPrompt ?? job.prompt }];
  const merged = new Map<string, LedgerConsistencyResult["groups"][number]>();
  for (const part of parts) {
    const validate = (value: unknown) => {
      const parsed = LedgerConsistencyResultSchema.parse(value, { reportInput: true });
      validateExactItemSet(parsed.groups.map(group => group.itemRef), "itemRefs" in part ? part.itemRefs : job.ledgerConsistency?.groups.map(group => group.itemRef) ?? [], "groups.itemRef");
      return parsed;
    };
    const cached = store.cachedPage(job.id, "ledger_consistency", part.systemPrompt, part.userPrompt);
    if (cached !== undefined) {
      for (const group of validate(cached).groups) {
        const prior = merged.get(group.itemRef);
        merged.set(group.itemRef, prior ? { itemRef: group.itemRef, closures: [...prior.closures, ...group.closures] } : group);
      }
      continue;
    }
    const sourceMessages = part.systemPrompt ? [{ role: "system" as const, content: part.systemPrompt }, { role: "user" as const, content: part.userPrompt }] : [{ role: "user" as const, content: part.userPrompt }];
    const first = await callProvider(store, job.id, sourceMessages, signal, "ledger_consistency");
    let parsed: LedgerConsistencyResult;
    try { parsed = validate(parseServerJson(store, job.id, first, "ledger_consistency")); }
    catch (firstError) {
    onRepair?.();
    const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
      originalMessages: sourceMessages, invalidOutput: first, validationError: firstError, request: { kind: "ledger_consistency" },
    }), signal, "ledger_consistency_repair"));
    parsed = await validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "ledger_consistency",
      regenerate: () => callProvider(store, job.id, sourceMessages, signal, "ledger_consistency"),
      validate: (output, phase) => {
        return validate(parseServerJson(store, job.id, output, phase === "repair" ? "ledger_consistency_repair" : "ledger_consistency"));
      },
    });
    }
    store.cachePage(job.id, "ledger_consistency", part.systemPrompt, part.userPrompt, parsed);
    for (const group of parsed.groups) {
      const prior = merged.get(group.itemRef);
      merged.set(group.itemRef, prior ? { itemRef: group.itemRef, closures: [...prior.closures, ...group.closures] } : group);
    }
  }
  return LedgerConsistencyResultSchema.parse({ groups: [...merged.values()] });
}

export async function projectRelationshipsWithServerLlm(store: ServerLlmStore, job: LeasedJob, signal: AbortSignal): Promise<RelationshipProjectionResult> {
  const sourceMessages = job.systemPrompt && job.userPrompt
    ? [{ role: "system" as const, content: job.systemPrompt }, { role: "user" as const, content: job.userPrompt }]
    : [{ role: "user" as const, content: job.prompt }];
  const first = await callProvider(store, job.id, sourceMessages, signal, "relationship_projection");
  const validate = (output: string, purpose: ServerLlmPurpose) => {
    const parsed = RelationshipProjectionResultSchema.parse(parseServerJson(store, job.id, output, purpose), { reportInput: true });
    // API99 servers already carry the exact requested pairs in their owned JSON envelope.
    const pairs = job.relationshipProjection?.pairs ?? JSON.parse(job.userPrompt ?? "{}").pairs;
    if (!Array.isArray(pairs)) throw new Error("Relationship projection metadata unavailable");
    return validateRelationshipProjection(parsed, pairs);
  };
  try { return validate(first, "relationship_projection"); }
  catch (firstError) {
    const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
      originalMessages: sourceMessages, invalidOutput: first, validationError: firstError, request: { kind: "relationship_projection" },
    }), signal, "relationship_projection_repair"));
    return validateStructuredRepairOrRegenerate({
      original: first, repaired, purpose: "relationship_projection",
      regenerate: () => callProvider(store, job.id, sourceMessages, signal, "relationship_projection"),
      validate: (output, phase) => {
        return validate(output, phase === "repair" ? "relationship_projection_repair" : "relationship_projection");
      },
    });
  }
}

export async function consolidateStorySpineWithServerLlm(store: ServerLlmStore, job: LeasedJob, signal: AbortSignal): Promise<StorySpineConsolidationResult> {
  const systemPrompt = job.systemPrompt ?? "";
  const userPrompt = job.userPrompt ?? "";
  const validateGenerationShape = (value: unknown): StorySpineConsolidationResult => {
    const parsed = StorySpineConsolidationResultSchema.parse(value);
    if (!job.storyConsolidation) throw new Error("Story consolidation metadata unavailable");
    validateStorySpineConsolidation(parsed, job.storyConsolidation);
    return parsed;
  };
  const first = await callProvider(store, job.id, [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ], signal, "story_consolidation");
  store.stageOutput(job.id, first);
  try { return validateGenerationShape(parseServerJson(store, job.id, first, "story_consolidation")); }
  catch (error) {
    store.stageOutput(job.id, first, validationSummary(error));
    const second = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({
      originalMessages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
      invalidOutput: first,
      validationError: error,
      request: { kind: "story_spine", level: job.storyConsolidation?.level ?? "segment" },
    }), signal, "story_consolidation_repair"));
    store.stageOutput(job.id, second);
    return validateStructuredRepairOrRegenerate({
      original: first, repaired: second, purpose: "story_consolidation",
      regenerate: () => callProvider(store, job.id, [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }], signal, "story_consolidation"),
      validate: (output, phase) => {
        return validateGenerationShape(parseServerJson(store, job.id, output, phase === "repair" ? "story_consolidation_repair" : "story_consolidation"));
      },
    });
  }
}


export async function synthesizeMergedSceneWithServerLlm(
  store: ServerLlmStore,
  input: { systemPrompt: string; userPrompt: string },
  signal: AbortSignal,
  schema = SceneMergeSynthesisSchema,
): Promise<SceneMergeSynthesis> {
  const config = store.config;
  const apiKey = store.apiKey;
  if (config.engine !== "server" || !apiKey) {
    throw Object.assign(new Error("서버 보조 모델이 연결되어 있어야 장면을 합칠 수 있어요."), { code: "SERVER_LLM_UNAVAILABLE", status: 503 });
  }
  const messages = withAuxiliaryStoryFraming(
    [
      { role: "system" as const, content: input.systemPrompt },
      { role: "user" as const, content: input.userPrompt },
    ],
    config.relaxAuxiliaryCensorship === true,
  ).map((message) => ({ ...message, content: prepareAuxiliaryText(message.content) }));
  const measurement = measureAuxiliaryPrompt(messages, estimateTokens, config);
  if (!measurement.fits) {
    throw Object.assign(new Error(`AUXILIARY_INPUT_BUDGET_EXCEEDED: ${auxiliaryInputBudgetMessage(measurement.maxInputTokens)}`), { status: 400 });
  }
  const limit = Math.max(1024, Math.min(4096, config.maxOutputTokens));
  const result = await requestStructuredProvider(store, config, apiKey, messages, signal, limit, undefined, "json", true);
  assertProviderOutputAllowed(result.finishReason, result.refusal);
  const completed = ensureCompleteOutput(result.content, result.finishReason, false);
  const parsed = parseStructuredModelJson(completed, { normalStop: String(result.finishReason ?? "").trim().toUpperCase() === "STOP" });
  return schema.parse(parsed.value);
}

export async function quizWithServerLlm(store: ServerLlmStore, job: LeasedJob, signal: AbortSignal): Promise<unknown> {
  const messages = [{ role: "system" as const, content: job.systemPrompt ?? "" }, { role: "user" as const, content: job.userPrompt ?? "" }];
  const pdf = quizSourcePdf(job.userPrompt, store.config);
  const validate = (output: string, purpose: ServerLlmPurpose) => validateQuizResult(parseServerJson(store, job.id, output, purpose), new Set(Object.keys(job.quiz?.refs ?? {})));
  const first = await callProvider(store, job.id, messages, signal, "quiz", undefined, undefined, pdf);
  try { return validate(first, "quiz"); }
  catch (error) {
    const repaired = await callRepairProvider(() => callProvider(store, job.id, buildAuxiliaryRepairMessages({ originalMessages: messages, invalidOutput: first, validationError: error, request: { kind: "quiz" } }), signal, "quiz_repair", undefined, undefined, pdf));
    return validateStructuredRepairOrRegenerate({ original: first, repaired, purpose: "quiz", regenerate: () => callProvider(store, job.id, messages, signal, "quiz", undefined, undefined, pdf),
      validate: (output, phase) => validate(output, phase === "repair" ? "quiz_repair" : "quiz") });
  }
}
