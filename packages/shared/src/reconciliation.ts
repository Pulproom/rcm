import { z } from "zod";
import {
  Api38ExtractionDraftResultSchema, ExtractionAggregateSchema, ExtractionAuditSubmissionSchema,
  ReconciliationResultSchema, StateExtractionSchema, normalizeRecognitionReferences, validateExactItemSet,
  type ExtractionDraftResult, type ReconciliationResult,
} from "./contracts.js";
import { createEntityIdentityResolver, normalizeEntityName, type ResolvedEntityIdentity } from "./entity-identity.js";
import { normalizeAdvisoryDetailKinds } from "./auxiliary-shape.js";
import { resolveModelSourceReferences, type SourceUnit } from "./source-references.js";
import {
  normalizeStateEnvelope, StateRecoveryReportSchema, StateItemValidationError, stateDecisionIssues, inspectStateSourceSelectors,
} from "./state-response-recovery.js";
import {
  isNarrowState, stateDetailSupport, stateDetailLinkIssues, statePromiseLifecycleIssues, stateR11SupportIssues,
  stateWritingContext, type StateWritingContext,
} from "./state-writing-format.js";
import { ModelContentValidationError } from "./structured-repair.js";

/** Both workers preview this exact completion view. Retain the authored submission
 * separately so the server can preserve rejected recognition in the existing audit review. */
export function mergeStateExtraction(draft: ExtractionDraftResult, result: ReconciliationResult, resolveIdentity?: (value:string)=>ResolvedEntityIdentity, stateContract?: "r10" | "r11") {
  if (!result.state) throw new Error("State extraction response is missing state");
  const state = StateExtractionSchema.parse(result.state);
  try { Api38ExtractionDraftResultSchema.parse({ language: draft.language, memories: state.memories, sourcePassages: [], unfinishedSource: [] }); }
  catch(error) {
    if(!(error instanceof z.ZodError)||error.issues.some(issue=>issue.path[0]!=="memories"||typeof issue.path[1]!=="number"))throw error;
    throw new StateItemValidationError(error.issues.map(issue=>({path:["state",...issue.path] as (string|number)[],point:"C3:state_merge_schema",message:issue.message})));
  }
  const keys = new Set(draft.memories.map(memory => memory.key));
  const collisions: StateItemValidationError["issues"] = [];
  state.memories.forEach((memory,index)=>{
    if(keys.has(memory.key)||state.memories.filter(item=>item.key===memory.key).length>1) collisions.push({path:["state","memories",index],point:"C3:state_merge",message:"State memory collides with an existing or repeated key"});
  });
  const parents=[...draft.memories,...state.memories];
  state.detailAdditions.forEach((addition,index)=>{
    const parent=parents.find(memory=>memory.key===addition.memoryKey);
    if(!parent||parent.details?.some(detail=>detail.key===addition.detail.key)
      || state.detailAdditions.filter(item=>item.memoryKey===addition.memoryKey&&item.detail.key===addition.detail.key).length>1) collisions.push({path:["state","detailAdditions",index],point:"C3:state_merge",message:"State detail addition needs an existing parent and a fresh unique key"});
  });
  if(collisions.length)throw new StateItemValidationError(collisions);
  const memories = structuredClone([...draft.memories, ...state.memories]);
  for (const addition of state.detailAdditions) {
    const parent = memories.find(memory => memory.key === addition.memoryKey);
    if (!parent || parent.details?.some(detail => detail.key === addition.detail.key)) throw new ModelContentValidationError("State detail addition needs an existing parent and a fresh key");
    parent.details = [...(parent.details ?? []), addition.detail];
  }
  const { detailAdditions: _additions, ...stateRecords } = state;
  const authored = ExtractionAggregateSchema.parse({ ...draft, ...stateRecords,
    entities: [...draft.entities, ...state.entities], memories, pairProgress: result.pairProgress, seedResolutions: result.seedResolutions ?? [] });
  const normalized = normalizeRecognitionReferences(authored, resolveIdentity);
  const stateSupportDiagnostics: Array<{itemRef:string;reason:string}> = [];
  if ((stateContract === "r10" || stateContract === "r11")) {
    const issues=stateDetailLinkIssues(result,normalized.result.memories);
    if (issues.length) throw new StateItemValidationError(issues);
    const available = new Set(normalized.result.memories.flatMap(memory=>(memory.details ?? []).map(detail=>JSON.stringify([memory.key,detail.key]))));
    const declaredResolve=createEntityIdentityResolver(authored.entities.map(entity=>({id:entity.key,name:entity.name,terms:[entity.key,entity.name,...entity.aliases]})));
    const identity=(value:string)=>{
      const declared=declaredResolve(value);
      const stored=resolveIdentity?.(declared.canonical);
      return declared.ambiguous ? declared : stored?.known || stored?.ambiguous ? stored : declared.known ? declared : stored ?? declared;
    };
    if(stateContract==='r11') {
      const supportIssues=stateR11SupportIssues(result,normalized.result.memories,identity);
      if(supportIssues.length)throw new StateItemValidationError(supportIssues);
    }
    for (const item of normalized.result.stateObservations) {
      if (!isNarrowState(item)) continue;
      const refs=stateDetailSupport(item);
      let reason='invalid_narrow_support references missing details';
      if (refs?.length && refs.every(ref=>available.has(JSON.stringify([ref.memoryKey,ref.detailKey])))) {
        const owner=identity(item.kind==='character_belief' ? item.holder : item.kind==='world_fact' ? item.subject : '');
        // Membership in every detail is membership in their knowers intersection.
        // Unknown/ambiguous owners retain the existing linked-support behavior.
        if (!owner.known || owner.ambiguous || refs.every(ref=>normalized.result.memories.find(memory=>memory.key===ref.memoryKey)!.details!
          .find(detail=>detail.key===ref.detailKey)!.access?.some(grant=>{
            const holder=identity(grant.holder);
            return !holder.ambiguous && normalizeEntityName(holder.canonical)===normalizeEntityName(owner.canonical);
          }))) continue;
        reason='narrow_support_misses_owner linked details exclude the owner';
      }
      // Preserve authored links; the unlinked storage view is owner-only.
      delete item.support; delete item.memoryKey; delete item.detailKeys;
      if (refs?.length) stateSupportDiagnostics.push({itemRef:`observation:${item.key}`,reason:`R10:${reason}; using owner-only knowledge`});
    }
  }
  return { stateSupportDiagnostics, draft: normalized.result, recognitionReviewDraft: normalized.rejected.length ? authored : undefined, recognitionIssues: normalized.rejected };
}
export function parseReconciliationResult(input: unknown, sourceUnits?: SourceUnit[], context?: StateWritingContext): ReconciliationResult {
  input = normalizeStateEnvelope(input, context, sourceUnits).value;
  const lifecycleIssues = statePromiseLifecycleIssues(input, context);
  if (lifecycleIssues.length) throw new StateItemValidationError(lifecycleIssues);
  if (sourceUnits && input && typeof input === "object" && "state" in input) inspectStateSourceSelectors(input, sourceUnits);
  const resolved = structuredClone(sourceUnits && input && typeof input === "object" && "state" in input
    ? resolveModelSourceReferences(input, sourceUnits) : input);
  if (resolved && typeof resolved === "object" && "state" in resolved && resolved.state && typeof resolved.state === "object") {
    normalizeAdvisoryDetailKinds(resolved.state as Record<string, unknown>);
  }
  const parsed=ReconciliationResultSchema.parse(resolved);
  if ((context?.stateContract === 'r10' || context?.stateContract === 'r11') && context.eventDraft && parsed.state) {
    const parents=structuredClone([...context.eventDraft.memories,...parsed.state.memories]);
    for (const addition of parsed.state.detailAdditions) {
      const parent=parents.find(memory=>memory.key===addition.memoryKey);
      if (parent) parent.details=[...(parent.details ?? []),addition.detail];
    }
    const issues=stateDetailLinkIssues(parsed,parents);
    if (issues.length) throw new StateItemValidationError(issues);
  }
  return parsed;
}

/** Parse only the JSON envelope produced by our prompt builder, never RP prose. */
export function validateReconciliationResult(result: ReconciliationResult, context: { userPrompt: string; stateExtraction?: boolean; groundingDraft?: ExtractionDraftResult; sourceUnits?: SourceUnit[]; reviewExemptItemRefs?: string[] }): ReconciliationResult {
  const input = JSON.parse(context.userPrompt);
  if (context.stateExtraction) {
    if (!result.state) throw new ModelContentValidationError("State extraction response is missing state");
    const lifecycleIssues = statePromiseLifecycleIssues(result, stateWritingContext(context.userPrompt));
    if (lifecycleIssues.length) throw new StateItemValidationError(lifecycleIssues);
    const merged = context.groundingDraft ? mergeStateExtraction(context.groundingDraft, result, undefined, input.stateContract).draft : result.state;
    const ids = new Set<string>((input.priorLedger ?? []).map((item: { id: string }) => item.id));
    const issues = stateDecisionIssues(result, ids);
    if (issues.length) throw new StateItemValidationError(issues);
    // Completion filters local decisions and recognition before checking their
    // remaining candidates. Do not reject advisory IDs or a candidate it drops.
    if (context.sourceUnits) validateAuxiliarySourceIds(merged, [...new Set(context.sourceUnits.map(unit => unit.messageId))]);
  } else if (Array.isArray(input.items)) {
    const items = input.items as Array<{ itemRef: string; candidates: Array<{ id: string }> }>;
    validateExactItemSet(result.decisions.map(item => item.itemRef), items.map(item => item.itemRef), "decisions.itemRef");
    for (const decision of result.decisions) {
      const item = items.find(item => item.itemRef === decision.itemRef)!;
      // Older servers omit this metadata. Their prompt does not reveal which
      // candidates completion preserves for review, so only check the item set.
      if (context.reviewExemptItemRefs === undefined || context.reviewExemptItemRefs.includes(item.itemRef)) continue;
      const ids = new Set(item.candidates.map(candidate => candidate.id));
      for (const id of [...decision.targetIds, ...(decision.compatibleWithIds ?? [])]) if (!ids.has(id)) throw new ModelContentValidationError(`decisions.${decision.itemRef}.targetIds ${JSON.stringify(id)} is outside the allowed candidates`);
      const needsTarget = ["reinforce", "supersede", "end", "dispute"].includes(decision.action);
      if (needsTarget && !decision.targetIds.length) throw new ModelContentValidationError(`${decision.action} requires a target for ${decision.itemRef}`);
      if (!needsTarget && decision.targetIds.length) throw new ModelContentValidationError(`${decision.action} cannot select a target for ${decision.itemRef}`);
    }
  }
  return result;
}

/** Walk typed JSON references only. Source liveness and exact grounding remain server-owned. */
export function validateAuxiliarySourceIds<T>(result: T, sourceIds: readonly string[]): T {
  const allowed = new Set(sourceIds);
  const visit = (value: unknown, path: string) => {
    if (Array.isArray(value)) value.forEach((item, index) => visit(item, `${path}.${index}`));
    else if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) {
      // Optional excerpts and skip hints already have a server review/drop path.
      if (["keyDialogues", "sourcePassages", "sourceFieldReviews", "skippedSource", "atomRelations", "access", "sections"].includes(key)) continue;
      if (key === "messageId" && typeof item === "string" && !allowed.has(item)) throw new ModelContentValidationError(`${path}.messageId ${JSON.stringify(item)} is outside this job`);
      visit(item, `${path}.${key}`);
    }
  };
  visit(result, "result");
  return result;
}

export const ReconciliationSubmissionSchema = z.object({
  candidateSetHash: z.string().min(1).optional(),
  result: ReconciliationResultSchema.optional(),
  stateRecovery: StateRecoveryReportSchema.optional(),
  error: z.string().max(4_000).optional(),
});
export type ReconciliationSubmission = z.infer<typeof ReconciliationSubmissionSchema>;

export const CompleteJobRequestSchema = z.object({
  workerId: z.string().min(1),
  // The stored job kind selects the result schema at the completion boundary.
  result: z.unknown(),
  reconciliation: ReconciliationSubmissionSchema.optional(),
  audit: ExtractionAuditSubmissionSchema.optional(),
});
