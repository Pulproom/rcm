import { consumeAuxiliaryRepair, type OperationLlmCallStats, type RisuAuxiliaryCallDiagnostic, type StateRecoveryReport } from "@rcm/shared";
import type { RcmDatabase } from "./db.js";
import { recordProcessingCall, type CallIdentity } from "./processing-records.js";
import { assertUpgradeJobWritable } from "./upgrade-lock.js";

export function normalizeLlmCallStats(value: unknown): OperationLlmCallStats {
  const input = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const byPurposeInput = input.byPurpose && typeof input.byPurpose === "object" && !Array.isArray(input.byPurpose)
    ? input.byPurpose as Record<string, unknown> : {};
  const byPurpose = Object.fromEntries(Object.entries(byPurposeInput)
    .filter(([key, count]) => /^[a-z_]{1,80}$/.test(key) && Number.isInteger(Number(count)) && Number(count) >= 0)
    .map(([key, count]) => [key, Math.min(10_000, Number(count))]));
  const total = Math.min(100_000, Math.max(Number(input.total) || 0, Object.values(byPurpose).reduce((sum, count) => sum + count, 0)));
  const repairs = Math.min(total, Math.max(Number(input.repairs) || 0,
    Object.entries(byPurpose).filter(([key]) => key.endsWith("_repair")).reduce((sum, [, count]) => sum + count, 0)));
  return { total, repairs, byPurpose };
}

export const repairBudgetSpent = (payload: Record<string, unknown>, stats = normalizeLlmCallStats(payload.llmCallStats)): boolean =>
  typeof payload.repairBudgetUsed === "boolean" ? payload.repairBudgetUsed : stats.repairs > (stats.byPurpose.state_response_repair ?? 0) + (stats.byPurpose.state_field_repair ?? 0);

export const stateRepairBudgetSpent = (payload: Record<string, unknown>, stats = normalizeLlmCallStats(payload.llmCallStats)): boolean =>
  typeof payload.stateRepairBudgetUsed === "boolean" ? payload.stateRepairBudgetUsed : (stats.byPurpose.state_response_repair ?? 0) > 0;

export function jobStateRecovery(payload: string): StateRecoveryReport {
  return JSON.parse(payload).stateRecovery ?? { localFixes: [], fieldRepairCalls: 0, correctedFields: 0, drops: [], wholeRepair: false, regenerated: false };
}

export function appendJobStateDrops(db: RcmDatabase, jobId: string, drops: import("@rcm/shared").StateItemDrop[]) {
  assertUpgradeJobWritable(db,jobId);
  const row = db.prepare("SELECT payload_json FROM jobs WHERE id=?").get(jobId) as { payload_json: string } | undefined;
  const previous = jobStateRecovery(row?.payload_json ?? "{}");
  const report = { ...previous, drops: [...previous.drops, ...drops] };
  if (row && drops.length) db.prepare("UPDATE jobs SET payload_json=json_set(payload_json,'$.stateRecovery',json(?)) WHERE id=?").run(JSON.stringify(report),jobId);
  return report;
}

/** Auxiliary shape diagnostics share the existing recovery JSON; no schema migration. */
export function recordJobShapeNormalizations(db:RcmDatabase,jobId:string,normalizations:import("@rcm/shared").AuxiliaryShapeDiagnostic[],workerId?:string):boolean {
  assertUpgradeJobWritable(db,jobId);
  const row=db.prepare("SELECT payload_json FROM jobs WHERE id=? AND status='leased' AND (? IS NULL OR lease_owner=?)").get(jobId,workerId ?? null,workerId ?? null) as {payload_json:string}|undefined;
  if(!row)return false;
  const previous=jobStateRecovery(row.payload_json);
  const report={...previous,normalizations:[...(previous.normalizations ?? []),...normalizations]};
  return db.prepare("UPDATE jobs SET payload_json=json_set(payload_json,'$.stateRecovery',json(?)) WHERE id=?").run(JSON.stringify(report),jobId).changes===1;
}

export function recordJobStateRecovery(db: RcmDatabase, jobId: string, report: StateRecoveryReport, workerId?: string): boolean {
  assertUpgradeJobWritable(db,jobId);
  const row=db.prepare("SELECT payload_json FROM jobs WHERE id=?").get(jobId) as {payload_json:string}|undefined;
  const recovery=JSON.parse(row?.payload_json ?? "{}").stateRecovery;
  const existing=recovery?.normalizations ?? [];
  const canonicalLanguage=recovery?.canonicalLanguage;
  if(canonicalLanguage?.length)report={...report,canonicalLanguage};
  if(existing.length || report.normalizations?.length)report={...report,normalizations:[...existing,...(report.normalizations ?? [])]};
  return db.prepare("UPDATE jobs SET payload_json=json_set(payload_json,'$.stateRecovery',json(?)),updated_at=? WHERE id=? AND status='leased' AND (? IS NULL OR lease_owner=?)")
    .run(JSON.stringify(report), Date.now(), jobId, workerId ?? null, workerId ?? null).changes === 1;
}

export function recordJobLlmCall(db: RcmDatabase, jobId: string, purpose: string, workerId?: string, identity?: CallIdentity, repairReason?:string, transportRetry=false): OperationLlmCallStats {
  assertUpgradeJobWritable(db,jobId);
  return db.transaction(() => {
    const row = db.prepare("SELECT payload_json,status,lease_owner,attempts FROM jobs WHERE id=?").get(jobId) as { payload_json: string; status: string; lease_owner: string | null; attempts: number } | undefined;
    if (!row) return { total: 0, repairs: 0, byPurpose: {} };
    if (row.status !== "leased" || (workerId && row.lease_owner !== workerId)) throw new Error("Cannot account an LLM call outside the active job lease");
    const payload = JSON.parse(row.payload_json || "{}") as Record<string, unknown>;
    const stats = normalizeLlmCallStats(payload.llmCallStats);
    if (!transportRetry) Object.assign(payload, consumeAuxiliaryRepair(purpose, { repairBudgetUsed: repairBudgetSpent(payload, stats), stateRepairBudgetUsed: stateRepairBudgetSpent(payload, stats) }));
    stats.byPurpose[purpose] = (stats.byPurpose[purpose] ?? 0) + 1;
    stats.total += 1;
    if (purpose.endsWith("_repair")) {
      stats.repairs += 1;
    }
    payload.llmCallStats = stats;
    appendLlmCallDiagnostic(payload, { purpose, attempt: row.attempts, outcome: "started", at: Date.now() });
    recordProcessingCall(db, jobId, { purpose, outcome: 'started', at: Date.now(),repairReason }, identity ?? { site: 'server' });
    payload.pipelineRepairCount = stats.repairs;
    db.prepare("UPDATE jobs SET payload_json=?,updated_at=? WHERE id=?").run(JSON.stringify(payload), Date.now(), jobId);
    return stats;
  })();
}

export function stageJobModelOutput(db: RcmDatabase, jobId: string, output: string, workerId?: string, storyValidationReason?: string): boolean {
  assertUpgradeJobWritable(db,jobId);
  const row = db.prepare("SELECT payload_json,lease_owner FROM jobs WHERE id=? AND status='leased'").get(jobId) as { payload_json: string; lease_owner: string } | undefined;
  if (!row || (workerId && row.lease_owner !== workerId)) return false;
  const payload = JSON.parse(row.payload_json);
  payload.stagedFirstModelOutput ??= output;
  payload.stagedModelOutput = output;
  payload.stagedModelOutputs = [...(Array.isArray(payload.stagedModelOutputs) ? payload.stagedModelOutputs : []), output];
  if (storyValidationReason !== undefined) payload.storySpineValidationReason = storyValidationReason.slice(0, 800);
  db.prepare("UPDATE jobs SET payload_json=?,updated_at=? WHERE id=?").run(JSON.stringify(payload), Date.now(), jobId);
  return true;
}
type LlmCallOutcome = "succeeded" | "failed";
export interface LlmCallDiagnostic { repairReason?:string; purpose: string; attempt: number; outcome: "started" | LlmCallOutcome; at: number; error?: string; code?: string; httpStatus?: number; risuCall?: RisuAuxiliaryCallDiagnostic; usage?: Record<string, number>; }

function appendActualLlmUsage(payload: Record<string, unknown>, usage: Record<string, unknown> | undefined): void {
  if (!usage) return;
  const input = Number(usage.promptTokens ?? usage.inputTokens);
  const output = Number(usage.completionTokens ?? usage.outputTokens);
  if (!Number.isFinite(input) && !Number.isFinite(output)) return;
  const prior = payload.llmUsage && typeof payload.llmUsage === "object" ? payload.llmUsage as Record<string, unknown> : {};
  payload.llmUsage = {
    inputTokens: Math.max(0, Number(prior.inputTokens) || 0) + (Number.isFinite(input) ? Math.max(0, input) : 0),
    outputTokens: Math.max(0, Number(prior.outputTokens) || 0) + (Number.isFinite(output) ? Math.max(0, output) : 0),
    callsWithUsage: Math.max(0, Number(prior.callsWithUsage) || 0) + 1,
  };
}

function appendLlmCallDiagnostic(payload: Record<string, unknown>, entry: LlmCallDiagnostic): void {
  if (entry.outcome === "started") payload.leaseModelStarted = true;
  const previous = Array.isArray(payload.llmCallDiagnostics) ? payload.llmCallDiagnostics : [];
  payload.llmCallDiagnostics = [...previous, entry].slice(-24);
}

export function settleJobLlmCall(db: RcmDatabase, jobId: string, purpose: string, outcome: LlmCallOutcome, details: { error?: unknown; usage?: Record<string, unknown> } = {}): void {
  assertUpgradeJobWritable(db,jobId);
  db.transaction(() => {
    const row = db.prepare("SELECT payload_json,attempts FROM jobs WHERE id=? AND status='leased'").get(jobId) as { payload_json: string; attempts: number } | undefined;
    if (!row) return;
    const payload = JSON.parse(row.payload_json || "{}") as Record<string, unknown>;
    const usage = Object.fromEntries(Object.entries(details.usage ?? {}).flatMap(([key, value]) => {
      const number = Number(value);
      return Number.isFinite(number) && number >= 0 ? [[key, number]] : [];
    }));
    appendLlmCallDiagnostic(payload, { purpose, attempt: row.attempts, outcome, at: Date.now(),
      ...(outcome === "failed" ? { error: String(details.error ?? "Provider call failed").replace(/\s+/g, " ").slice(0, 300) } : {}),
      ...(Object.keys(usage).length ? { usage } : {}),
    });
    appendActualLlmUsage(payload, usage);
    recordProcessingCall(db, jobId, { purpose, outcome, at: Date.now(), usage, error: details.error });
    db.prepare("UPDATE jobs SET payload_json=?,updated_at=? WHERE id=?").run(JSON.stringify(payload), Date.now(), jobId);
  })();
}

export type JobPipelineStage = import("@rcm/shared").JobPipelineStage;

export function setJobPipelineStage(db: RcmDatabase, jobId: string, stage: JobPipelineStage, workerId?: string, repairDelta = 0, llmCallStats?: OperationLlmCallStats, llmCallDiagnostic?: LlmCallDiagnostic): boolean {
  assertUpgradeJobWritable(db,jobId);
  const row = db.prepare("SELECT payload_json,lease_owner,status FROM jobs WHERE id=?").get(jobId) as
    | { payload_json: string; lease_owner: string | null; status: string }
    | undefined;
  if (!row || (workerId && (row.status !== "leased" || row.lease_owner !== workerId))) return false;
  let payload: Record<string, unknown> = {};
  try { payload = JSON.parse(row.payload_json || "{}"); } catch { /* current jobs always use JSON; keep the stage observable even if a row is damaged */ }
  payload.pipelineStage = stage;
  payload.pipelineStageUpdatedAt = Date.now();
  if (repairDelta > 0) payload.pipelineRepairCount = Number(payload.pipelineRepairCount ?? 0) + repairDelta;
  if (llmCallStats) {
    const previous = normalizeLlmCallStats(payload.llmCallStats);
    const supplied = normalizeLlmCallStats(llmCallStats);
    let budget = { repairBudgetUsed: repairBudgetSpent(payload, previous), stateRepairBudgetUsed: stateRepairBudgetSpent(payload, previous) };
    let namedRepairs = 0;
    for (const [purpose, count] of Object.entries(supplied.byPurpose)) {
      if (!purpose.endsWith("_repair")) continue;
      const added = Math.max(0, count - (previous.byPurpose[purpose] ?? 0));
      for (let index = 0; index < added; index++) budget = consumeAuxiliaryRepair(purpose, budget);
      namedRepairs += added;
    }
    // Unnamed call totals consume the general slot, never the reserved one.
    const unnamedRepairs = Math.max(0, supplied.repairs - previous.repairs - namedRepairs);
    for (let index = 0; index < unnamedRepairs; index++) budget = consumeAuxiliaryRepair("extraction_repair", budget);
    Object.assign(payload, budget);
    payload.llmCallStats = supplied.total >= previous.total ? supplied : previous;
    payload.pipelineRepairCount = normalizeLlmCallStats(payload.llmCallStats).repairs;
  }
  if (llmCallDiagnostic) {
    recordProcessingCall(db, jobId, llmCallDiagnostic);
    appendLlmCallDiagnostic(payload, llmCallDiagnostic);
    if (llmCallDiagnostic.outcome === "succeeded" || llmCallDiagnostic.outcome === "failed") appendActualLlmUsage(payload, llmCallDiagnostic.usage);
  }
  return db.prepare("UPDATE jobs SET payload_json=?,updated_at=? WHERE id=?").run(JSON.stringify(payload), Date.now(), jobId).changes === 1;
}
