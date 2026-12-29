import { escapeMemoryText, includesPerson, viewpointUnknownTag, type RpProfile } from "@rcm/shared";
import { automaticPacketBudget } from "./packet-budget.js";
import { standaloneViewpoint } from "./standalone-lanes.js";
import { type PacketPricing, chargedSectionTokens } from "./charged-cost.js";
import { promiseDaysAgo, promiseMadeLabel } from "./promise-recency.js";
import { estimateTokens, standaloneScopeText, isPromiseOverdue, storedStoryTimeEnd } from "@rcm/shared";
import { emptyPacketManifest } from "./packet-manifest.js";
import { rankStateEvidence, lastRecordedStateText, stateMcpEvidence, stateEvidenceScope, type StateEvidence } from "./state-evidence.js";
import type { StateOutcomeCapture } from "./state-outcomes.js";
import { hasRecognitionContent, joinSentences, recognitionNaming, recentAddressTerms, socialKnowledgeLevelLabel } from "./social-knowledge.js";

/** The small-packet taper prevents the state floor from taking over the packet. */
export const sharedStateBudget = (tokens: number): number => automaticPacketBudget(tokens).state;

export interface AutomaticStateRow {
  item: StateEvidence;
  sceneRecognitionPriority?: number;
  line: string;
  baseLine?: string;
  changeNote?: string;
  perspectives: string[];
  active: boolean;
  pinned: boolean;
  alwaysInject?: boolean;
  /** Both endpoints are participants, not just mentions or retrieval hits. */
  sceneRelationshipPriority?: number;
  relationshipReservation?: "reserved" | "overflow";
  promiseSlot?: "pinned" | "recent";
  /** Admitted without relationship reservation; that reservation cannot evict it. */
  protectedPromise?: boolean;
  continuitySlot?: "state" | "promise";
  relevance: number;
  rank: number;
  displayPriority?: number;
  leadPriority?: number;
  pairKey?: string;
  personaFirst?: boolean;
}

/** One author selection; scene identities affect rank and pins, never access. */
export function automaticStateCandidates(corpus: StateEvidence[], options: {
  perspectives: string[]; activeNames: string[]; query: string; covered: ReadonlySet<string>;
  semantic?: Map<string, number>; latestStoryTime?: number; latestStoryTimeText?: string; trace?: StateOutcomeCapture; memoryOnly?: boolean;
  recordedThrough?: number | string;
  namesRecognitionIds?: ReadonlySet<string>;
  sceneRecognitionIds?: ReadonlySet<string>;
  sceneCharacters?: readonly string[];
  persona?: string;
  mentioned?: readonly string[];
  profile?: RpProfile;
  recent?: readonly string[];
  preferredRelationshipNames?: readonly string[];
}): AutomaticStateRow[] {
  const rows = new Map<string, AutomaticStateRow>();
  const normalize = (name: string) => name.normalize("NFKC").trim().toLocaleLowerCase();
  const active = new Set(options.activeNames.map(normalize));
  const scene = new Set(options.sceneCharacters?.map(normalize));
  const persona = options.persona && normalize(options.persona);
  const pairNames = options.sceneCharacters ? new Set([...scene, ...(options.mentioned ?? []).map(normalize)]) : undefined;
  // Recent cast can connect world-state rows, but never creates a mandatory pair pin.
  const related = options.profile === "simulation" && pairNames
    ? new Set([...pairNames, ...(options.recent ?? []).map(normalize)]) : pairNames;
  const preferred = new Set(options.preferredRelationshipNames?.map(normalize));
  const sceneRecognitionIds = options.sceneRecognitionIds ?? new Set<string>();
  const perspective = "narrator";
  const candidates = rankStateEvidence(corpus, options.query, { perspective, archive: true, activeNames: options.activeNames,
    continuity: true, automaticPromises: true, semantic: options.semantic, trace: options.trace, sceneRecognitionIds, pairNames: related });
  for (const [index, { item, score }] of candidates.entries()) {
    const subjects = item.subjects.map(normalize);
    const pair = subjects.length === 2 && ["relationship","basic_relation","recognition"].includes(item.kind);
    const inScene = pair && subjects.every(name => scene.has(name));
    const direct = subjects.every(name => (pairNames ?? active).has(name));
    const pinned = item.kind === "basic_relation" && pair && direct;
    const leads = subjects.filter(name => preferred.has(name)).length;
    // Both modes prefer lead pairs. Only Companion breaks ties in favor of the persona.
    const pairPriority = leads * 2 + Number(options.profile !== "simulation" && !!persona && subjects.includes(persona));
    const sceneRelationship = item.kind === "relationship" && item.current && item.relationship && item.automatic?.summaryReady !== false
      && inScene;
    if (options.memoryOnly || !item.alwaysInject && !pinned && !sceneRelationship && !item.promisePinned && !item.promiseRecent && item.sourceIds.length && item.sourceIds.every(id => options.covered.has(id))) {
      options.trace?.record(perspective, item, options.memoryOnly ? "memory_only" : "prompt_covered", { rank: index + 1 });
      continue;
    }
    if (item.kind === "recognition" && item.automatic && !hasRecognitionContent(item.automatic)) {
      options.trace?.record(perspective, item, "not_rendered", {rank: index + 1, rendered: "omitted_empty"});
      continue;
    }
    if (item.kind === "relationship" && (item.automatic?.summaryReady === false || !item.automatic?.body.trim())) {
      options.trace?.record(perspective, item, "not_rendered", { rank: index + 1, rendered: "omitted_empty" });
      continue;
    }
    const namingInNames = item.kind === "recognition" && options.namesRecognitionIds?.has(item.id);
    if (namingInNames && !item.automatic?.body.trim()) {
      options.trace?.record(perspective, item, "not_rendered", {rank:index + 1,rendered:"omitted_empty"});
      continue;
    }
    // Relative labels use the packet cutoff, even if the live status clock has advanced.
    const dated = item.firstMade && options.recordedThrough !== undefined
      ? { ...item, firstMade: { ...item.firstMade, daysAgo: promiseDaysAgo(storedStoryTimeEnd(item.firstMade.storyTime), options.recordedThrough) } }
      : item;
    const line = renderAutomaticStateLine(dated, options.latestStoryTime, namingInNames, options.latestStoryTimeText);
    const change = item.previous;
    const changeNote = change
      ? `\n- ${stateScopePrefix(change.item)}${escapeState(`Previously: ${change.item.dedupeBody && change.item.dedupeBody !== change.item.automatic!.body ? `${change.item.automatic!.subject}: ` : ""}${change.item.automatic!.body}${change.changedAt ? ` until ${change.changedAt}` : ""}`)}` : undefined;
    const dedupeChangeNote = change?.item.dedupeBody
      ? `\n- ${stateScopePrefix(change.item)}${escapeState(`Previously: ${change.item.dedupeBody}${change.changedAt ? ` until ${change.changedAt}` : ""}`)}` : changeNote;
    // Canonical scope remains part of the deduplication key.
    // A user pin is a separate delivery slot even when its prose matches an ordinary row.
    const key = `${renderStateLine(item.dedupeText ? { ...item, displayText: item.dedupeText } : item)}\0${dedupeChangeNote ?? ""}\0${item.alwaysInject ? item.id : item.promisePinned ? "pinned" : item.promiseRecent ? "recent" : ""}`;
    // Half a rank-fusion vote favors connected world threads without admitting unrelated facts.
    const worldThread = options.profile === "simulation" && item.current && score > 0 && (
      item.kind === "world_fact" || item.kind === "belief" || (pair && subjects.every(name => related?.has(name))));
    const relevance = score + (worldThread ? .5 / 61 : 0);
    const previous = rows.get(key);
    if (previous) {
      previous.perspectives.push(perspective);
      previous.relevance = Math.max(previous.relevance, relevance);
    } else rows.set(key, { item, line, baseLine: line, changeNote, perspectives: [perspective], rank: index + 1,
      relevance,
      pinned, alwaysInject: item.alwaysInject,
      ...(item.kind === "recognition" && inScene ? { sceneRecognitionPriority: pairPriority } : {}),
      ...(sceneRelationship ? { sceneRelationshipPriority: pairPriority } : {}),
      ...(pair ? { pairKey: JSON.stringify([...subjects].sort()), personaFirst: subjects[0] === persona,
        displayPriority: inScene ? 2 : direct ? 1 : 0 }
        : { displayPriority: subjects.some(name => scene.has(name)) ? 2 : subjects.some(name => pairNames?.has(name)) ? 1 : 0 }),
      leadPriority: pair ? pairPriority : Number(!!persona && subjects.includes(persona)) + Number(leads > 0),
      continuitySlot: item.current && (pair ? direct : subjects.some(name => active.has(name)))
        ? item.kind === "promise" && item.promiseStatus === "open" ? "promise"
          : ["world_fact", "basic_relation", "relationship", "belief"].includes(item.kind) ? "state" : undefined
        : undefined,
      promiseSlot: item.promisePinned ? "pinned" : item.promiseRecent ? "recent" : undefined,
      active: pair && pairNames ? direct : item.kind === "recognition" ? sceneRecognitionIds.has(item.id)
        : [...item.holders, ...item.subjects].some(name => active.has(normalize(name))) });
  }
  const promisePriority = ({ item, active }: AutomaticStateRow): number => {
    if (item.kind !== "promise" || item.promiseStatus !== "open") return 0;
    return overduePromise(item, options.latestStoryTime, options.latestStoryTimeText) ? 2 : Number(active);
  };
  return [...rows.values()].sort((a, b) => Number(b.pinned) - Number(a.pinned)
    || (b.relevance + Number(b.active) / 61) - (a.relevance + Number(a.active) / 61)
    || promisePriority(b) - promisePriority(a)
    || (b.item.updatedOrdinal ?? -1) - (a.item.updatedOrdinal ?? -1)
    || (b.item.updatedRevision ?? -1) - (a.item.updatedRevision ?? -1)
    || a.rank - b.rank || a.item.id.localeCompare(b.item.id))
    .map((row, index) => ({ ...row, perspectives: [...new Set(row.perspectives)], rank: index + 1 }));
}

/** Only relevance-selected current rows can nominate event provenance.
 * Fixed relation/promise slots do not turn into additional scene reservations. */
export function automaticStateSources(rows: readonly AutomaticStateRow[], sources: (item: StateEvidence) => string[]): string[][] {
  return rows.filter(row => row.item.current && row.relevance > 0 && !row.alwaysInject && !row.pinned && !row.promiseSlot
    && (row.item.kind === "belief" || row.item.kind === "promise"
      || row.item.kind === "world_fact" && ["secret","goal","condition"].includes(row.item.stateKind ?? "")))
    .sort((a,b)=>a.rank-b.rank)
    .map(row => [...new Set(sources(row.item))]).filter(group=>group.length);
}

export function renderStateLine(item: StateEvidence): string {
  return `- ${stateScopePrefix(item)}${escapeMemoryText(stateMcpEvidence(item).text.replace(/\r?\n/g, " "))}`;
}

export function selectAutomaticState(rows: AutomaticStateRow[], budget: number, pricing?: PacketPricing, sceneRelationshipAllowance = Math.min(480, Math.floor(budget * .6))): AutomaticStateRow[] {
  for (const row of rows) row.relationshipReservation = undefined;
  const selected = rows.filter(row => row.alwaysInject || row.pinned || row.promiseSlot === 'pinned');
  const fill = (candidates: readonly AutomaticStateRow[]) => {
    for (const row of candidates) if (!selected.includes(row) && !row.promiseSlot
      && row.relationshipReservation !== "overflow"
      && layoutAutomaticState([...selected, row], pricing).chargedTokens <= budget) selected.push(row);
  };
  // At most one compact current state and one open promise, inside the existing
  // lane. Pins already count; unused capacity goes straight back to normal ranking.
  const slotBudget = Math.min(80, Math.floor(budget * .20));
  for (const slot of ["state", "promise"] as const) {
    if (selected.some(row => row.continuitySlot === slot)) continue;
    // Compactness measures prose; the complete section still funds fixed POV slots.
    const row = rows.find(row => row.continuitySlot === slot && !row.promiseSlot
      && estimateTokens(row.line) <= slotBudget && layoutAutomaticState([...selected, row], pricing).chargedTokens <= budget);
    if (row) selected.push(row);
  }
  fill(rows);
  // Separate, bounded slots leave the ordinary/open-promise allowance intact.
  for (const slot of ["pinned", "recent"] as const) {
    const extra: AutomaticStateRow[] = [];
    const slotBudget = Math.min(180, Math.floor(budget * .4));
    for (const row of rows) if (row.promiseSlot === slot && layoutAutomaticState([...extra, row], pricing).chargedTokens <= slotBudget) extra.push(row);
    selected.push(...extra.filter(row=>!selected.includes(row)));
  }
  // First secure the exact promises admitted by the existing policy, including
  // supplemental pins/recent endings and ordinary ranked open promises.
  const beforeReservation = [...selected];
  for (const row of rows) if (row.item.kind === "promise") row.protectedPromise = selected.includes(row);
  selected.splice(0, selected.length, ...selected.filter(row => row.alwaysInject || row.pinned || row.protectedPromise));
  const reserved: AutomaticStateRow[] = [];
  const relationships = rows.filter(row => row.sceneRelationshipPriority !== undefined).sort((a, b) =>
    b.sceneRelationshipPriority! - a.sceneRelationshipPriority!
    || (b.item.updatedOrdinal ?? -1) - (a.item.updatedOrdinal ?? -1)
    || (b.item.updatedRevision ?? -1) - (a.item.updatedRevision ?? -1)
    || a.rank - b.rank);
  const topPair = relationships[0]?.pairKey;
  for (const row of relationships) {
    // Until stored summaries shorten naturally, the leading pair may use the
    // former 480 allowance. Other scene pairs share the new bounded allowance.
    const relationshipBudget = Math.min(budget * .6, row.pairKey === topPair ? Math.max(480, sceneRelationshipAllowance) : sceneRelationshipAllowance);
    row.relationshipReservation = "overflow";
    if (layoutAutomaticState([...reserved, row], pricing).chargedTokens > relationshipBudget
      || layoutAutomaticState([...selected, row], pricing).chargedTokens > budget) continue;
    reserved.push(row); selected.push(row); row.relationshipReservation = "reserved";
  }
  const recognitions = rows.filter(row => row.sceneRecognitionPriority !== undefined).sort((a,b) =>
    b.sceneRecognitionPriority! - a.sceneRecognitionPriority! || a.rank - b.rank);
  fill(recognitions);
  fill([...beforeReservation, ...rows]);
  // Fill current rows first; history uses only what is left in this lane.
  for (const row of selected) if (row.changeNote && estimateTokens(row.changeNote) <= 80) {
    row.line = row.baseLine! + row.changeNote;
    if (layoutAutomaticState(selected, pricing).chargedTokens > budget) row.line = row.baseLine!;
  }
  return selected;
}

export function trimAutomaticStateNote(rows: AutomaticStateRow[]): boolean {
  const row = [...rows].reverse().find(row => row.baseLine && row.line !== row.baseLine);
  if (!row) return false;
  row.line = row.baseLine!;
  return true;
}

const escapeState = (value: string): string => escapeMemoryText(value.replace(/\r?\n/g, " "));
const stateScopePrefix = (item: StateEvidence): string => {
  const tag = standaloneScopeText(stateEvidenceScope(item)).replace(/^Known by/, "known by").replace(/^No character knows/, "no character knows");
  return tag ? `[${escapeState(tag)}] ` : "";
};

const rowScopes = (row: AutomaticStateRow) =>
  row.item.kind === "relationship" ? [] : [row.item, ...(row.line !== row.baseLine && row.item.previous ? [row.item.previous.item] : [])]
    .map(stateEvidenceScope);

function holderOnlyRecognition(item: StateEvidence) {
  if (item.kind !== "recognition") return false;
  const scope = stateEvidenceScope(item);
  return scope?.kind === "set" && scope.names.length === 1 && includesPerson(scope, item.subjects[0] ?? "");
}

function renderAutomaticStateLine(item: StateEvidence, latestStoryTime?: number, namingInNames = false, latestStoryTimeText?: string): string {
  // A basic relation is mutual; an arrow would read as one-sided.
  const subject = item.automatic?.subject ?? item.subjects.join(" → ");
  if (item.kind === "relationship") return `- ${escapeState(subject)}: ${escapeState(item.automatic!.body)}`;
  const scope = holderOnlyRecognition(item) ? "" : stateScopePrefix(item);
  return `- ${escapeState(item.kind === "basic_relation" ? subject.replaceAll(" → ", " & ") : subject)}${scope ? ` ${scope.trimEnd()}` : ""}: ${escapeState(automaticStateBody(item, latestStoryTime, namingInNames, latestStoryTimeText))}`;
}

function automaticStateBody(item: StateEvidence, latestStoryTime?: number, namingInNames = false, latestStoryTimeText?: string): string {
  const display = item.automatic;
  let body = display?.body ?? item.text;
  const addressTerms = recentAddressTerms(display?.addressTerms ?? [], display?.addressTermsUserEdited);
  if (item.kind==="recognition" && display && !namingInNames) body=joinSentences([recognitionNaming(item.subjects[1] ?? "them",display.knownAs ?? []),
    display.body,addressTerms.length?`Calls ${addressTerms.map(term=>JSON.stringify(term)).join(", ")}.`:""]);
  if (display?.recognitionLevel) body = joinSentences([body, socialKnowledgeLevelLabel[display.recognitionLevel]]);
  if (item.kind === "promise") {
    if (item.promisePinned || item.promiseRecent) body = body.length > 220 ? `${body.slice(0, 219)}…` : body;
    const status = overduePromise(item, latestStoryTime, latestStoryTimeText) ? "overdue" : item.promiseStatus ?? "open";
    const recentStatus: Record<string, string> = { kept: "recently kept", broken: "recently broken", released: "recently released", offscreen: "recently handled offscreen" };
    body += ` (${item.promiseRecent && !item.promisePinned ? recentStatus[status] ?? status : status}${item.due ? ` · due ${item.due}` : ""}${item.firstMade ? ` · ${promiseMadeLabel(item.firstMade)}` : ""})`;
  }
  return lastRecordedStateText(item,body);
}

function overduePromise(item: StateEvidence, latestStoryTime?: number, latestStoryTimeText?: string): boolean {
  return item.promiseStatus === "open" && isPromiseOverdue(item.due ?? null, latestStoryTimeText ?? null, latestStoryTime);
}

function stateGroup(item: StateEvidence): number {
  if (["basic_relation", "relationship"].includes(item.kind)) return 0;
  // Location/status facts use the canonical condition kind; prose is not classified.
  if (item.kind === "world_fact" && item.stateKind === "condition") return 1;
  if (item.kind === "belief" || item.stateKind === "goal") return 2;
  if (item.kind === "promise") return item.promisePinned ? 4 : item.promiseRecent ? 5 : 3;
  return item.kind === "recognition" ? 6 : 7;
}

// Budget probes and final rendering must charge exactly the same grouped text.
function layoutAutomaticState(rows: AutomaticStateRow[], pricing?: PacketPricing) {
  const headings = ["Relationships", "Facts of the world", "Goals and beliefs", "Promises (characters may keep, delay or break them)", "Pinned promises", "Recently ended promises", "Who knows whom (A → B shows what A knows about B)", "World and secrets"];
  const openPromise = (row: AutomaticStateRow) => Number(row.item.promiseStatus === "open");
  // Keep both directions adjacent at the best selected rank of the pair within this section.
  const pairRanks = new Map<string,number>();
  for (const row of rows) if (row.pairKey) {
    const key = stateGroup(row.item) + row.pairKey;
    pairRanks.set(key,Math.min(row.rank,pairRanks.get(key) ?? Infinity));
  }
  const position = (row: AutomaticStateRow) => row.pairKey ? pairRanks.get(stateGroup(row.item) + row.pairKey)! : row.rank;
  const ordered = [...rows].sort((a, b) => stateGroup(a.item) - stateGroup(b.item)
    || (a.item.kind === "promise" && b.item.kind === "promise" ? openPromise(b) - openPromise(a) : 0)
    || (b.displayPriority ?? 0) - (a.displayPriority ?? 0) || (b.leadPriority ?? 0) - (a.leadPriority ?? 0)
    || position(a) - position(b)
    || Number(!!b.personaFirst) - Number(!!a.personaFirst) || a.rank - b.rank);
  const groups = headings.flatMap((heading, index) => {
    const group = ordered.filter(row => stateGroup(row.item) === index);
    if (index === 1 && group.every(row => rowScopes(row).every(scope => !scope))) heading += " (who knows them is not recorded)";
    return group.length ? [escapeState(heading), ...group] : [];
  });
  // The final packet consolidator also shares identical lines. Measure that
  // exact form when distinct canonical rows have the same compact presentation.
  const format = (text: (row: AutomaticStateRow) => string) =>
    [...new Set(groups.map(entry => typeof entry === "string" ? entry : text(entry)))].join("\n");
  const lines = format(row => row.line);
  return { ordered, lines, format, chargedTokens: chargedSectionTokens(lines ? `<recorded_state>\n${lines}\n</recorded_state>` : "", pricing) };
}

export function renderAutomaticState(rows: AutomaticStateRow[], viewpoint?: string, pricing?: PacketPricing): {
  xml: string; manifest: ReturnType<typeof emptyPacketManifest>; tokens: number; chargedTokens: number; lineCount: number;
  linkedDetailIds: string[];
  snapshots: Array<{id: string; text: string}>;
} {
  const manifest = emptyPacketManifest();
  for (const { item } of rows) {
    manifest.stateEvidenceIds.push(item.id); manifest.atomKeys.push(stateMcpEvidence(item).atomKey);
    const id = item.id.slice(item.kind.length + 1);
    if (["world_fact", "basic_relation"].includes(item.kind)) manifest.assertionIds.push(id);
    if (item.kind === "belief") manifest.beliefIds.push(id);
    if (item.kind === "promise") manifest.promiseIds.push(id);
    if (item.relationship) manifest.relationshipPairs.push(item.relationship);
  }
  const { ordered, lines, format, chargedTokens } = layoutAutomaticState(rows, pricing);
  const display = (row: AutomaticStateRow) => {
    if (viewpoint && holderOnlyRecognition(row.item) && !includesPerson(stateEvidenceScope(row.item)!,viewpoint)) {
      return `- [${escapeState(viewpointUnknownTag(viewpoint))}] ${row.line.slice(2)}`;
    }
    return standaloneViewpoint(row.line, rowScopes(row), viewpoint);
  };
  const rendered = viewpoint ? format(display) : lines;
  return { xml: rendered ? `<recorded_state>\n${rendered}\n</recorded_state>` : "", manifest,
    tokens: rendered ? estimateTokens(rendered) : 0, chargedTokens,
    lineCount: lines ? lines.split("\n").length : 0,
    linkedDetailIds: rows.flatMap(row => [row.item,...(row.line !== row.baseLine && row.item.previous ? [row.item.previous.item] : [])].flatMap(item=>item.linkedDetailIds ?? [])),
    snapshots: ordered.map(row => ({ id: row.item.id, text: display(row) })) };
}
