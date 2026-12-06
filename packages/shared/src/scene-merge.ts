import { z } from "zod";
import { isInitialCalibrationMemory, isRecognitionMemory } from "./memory-origin.js";
import { isScene, orderStoryMemories } from "./scene-order.js";
import { ROLEPLAY_ARCHIVE_FRAMING } from "./social-memory-guidance.js";
import { CANONICAL_LANGUAGE_NAMES } from "./canonical-prose.js";

export const MAX_MERGEABLE_SCENES = 12;

export const SceneMergeRequestSchema = z.object({
  memoryIds: z.array(z.string().min(1)).min(2).max(MAX_MERGEABLE_SCENES),
});

export const SceneMergeSynthesisSchema = z.object({
  title: z.string().trim().min(1).max(240),
  content: z.string().trim().min(1).max(8000),
});

export type SceneMergeSynthesis = z.infer<typeof SceneMergeSynthesisSchema>;

export interface MergeableSceneCandidate {
  id: string;
  type?: string;
  active?: boolean | number;
  capsule_parent_id?: string | null;
  has_capsule_children?: boolean | number | null;
  hasCapsuleChildren?: boolean | null;
  recognition_only?: boolean | number | null;
  recognitionOnly?: boolean | null;
  memory_key?: string | null;
  memoryKey?: string | null;
  episode?: { resolution?: string | null } | null;
  episode_resolution?: string | null;
  story_time?: string | null;
  storyTime?: string | null;
  story_time_normalized?: string | null;
  storyTimeNormalized?: string | null;
  source_ordinal?: number | null;
  sourceOrdinal?: number | null;
  created_revision?: number | null;
  updated_revision?: number | null;
  updated_at?: number | null;
}

export type ContiguousSceneMergeValidation =
  | { ok: true; orderedIds: string[] }
  | { ok: false; reason: "need_two" | "too_many" | "unsupported_item" | "not_contiguous" | "mixed_dated_undated" };

function hasStoryTime(memory: MergeableSceneCandidate | undefined | null): boolean {
  return Boolean(String(memory?.story_time ?? memory?.storyTime ?? "").trim());
}

export function isMergeableScene(memory: MergeableSceneCandidate | undefined | null): boolean {
  if (!memory) return false;
  if (memory.active === false || memory.active === 0) return false;
  if (memory.capsule_parent_id) return false;
  if (memory.has_capsule_children || memory.hasCapsuleChildren) return false;
  if (memory.recognition_only || memory.recognitionOnly) return false;
  if (isInitialCalibrationMemory(memory) || isRecognitionMemory(memory)) return false;
  if (!isScene(memory)) return false;
  const resolution = memory.episode?.resolution ?? memory.episode_resolution ?? null;
  if (resolution === "group" || resolution === "capsule") return false;
  return true;
}

/**
 * Validates that selected IDs form a contiguous run of active, mergeable scenes
 * in story order. Shared by the timeline UI and server API so both enforce the
 * exact same ordering and eligibility boundary.
 *
 * Dated and undated scenes are checked within their own date-presence partition
 * so contiguity stays identical between ascending and descending timeline views.
 */
export function validateContiguousSceneMerge(
  allMemories: readonly MergeableSceneCandidate[],
  selectedIds: Iterable<string>,
): ContiguousSceneMergeValidation {
  const unique = [...new Set([...selectedIds].filter((id) => typeof id === "string" && id.length > 0))];
  if (unique.length < 2) return { ok: false, reason: "need_two" };
  if (unique.length > MAX_MERGEABLE_SCENES) return { ok: false, reason: "too_many" };
  const allScenes = allMemories.filter((memory) => !memory.recognition_only && !memory.recognitionOnly && isScene(memory));
  const activeMergeable = orderStoryMemories(allMemories.filter(isMergeableScene), allScenes);
  const indexById = new Map(activeMergeable.map((memory, index) => [String(memory.id), index]));
  const indexed: Array<{ id: string; index: number; dated: boolean }> = [];
  for (const id of unique) {
    const index = indexById.get(id);
    if (index === undefined) return { ok: false, reason: "unsupported_item" };
    indexed.push({ id, index, dated: hasStoryTime(activeMergeable[index]) });
  }
  if (indexed.some((item) => item.dated !== indexed[0]!.dated)) {
    return { ok: false, reason: "mixed_dated_undated" };
  }
  indexed.sort((left, right) => left.index - right.index);
  for (let i = 1; i < indexed.length; i += 1) {
    if (indexed[i]!.index !== indexed[i - 1]!.index + 1) {
      return { ok: false, reason: "not_contiguous" };
    }
  }
  return { ok: true, orderedIds: indexed.map((item) => item.id) };
}

export function sceneMergeSystemPrompt(language: keyof typeof CANONICAL_LANGUAGE_NAMES): string {
  const target = CANONICAL_LANGUAGE_NAMES[language] ?? "English";
  return `${ROLEPLAY_ARCHIVE_FRAMING}

You merge consecutive fragmented scene memories from the same roleplay into ONE cohesive scene title and plot summary.
All existing details, key dialogues, knowledge scopes and state links are preserved separately by the database — your ONLY job is to synthesize a clean unified title and plot.

RULES
- Write both "title" and "content" in ${target}. Keep proper names exactly as written in the input.
- Combine the supplied scenes in chronological order into one natural, self-contained plot (1 to 2 concise paragraphs).
- Preserve every concrete action, cause, outcome, emotional turn, arrival/departure, and hidden fact mentioned across the supplied plots. Do NOT invent new events or drop meaningful turns.
- Remove repetitive transitions or duplicated descriptions across the adjacent fragments so the merged plot reads smoothly as one continuous scene.
- Do NOT open the plot with dates, clock times, or location headers; those are stored in separate metadata fields.
- Return strict JSON only, with no markdown wrapper: {"title":"...","content":"..."}`;
}
