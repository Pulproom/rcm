import { z } from "zod";
import { CANONICAL_LANGUAGE_NAMES } from "./canonical-prose.js";
import type { MemoryLanguage } from "./index.js";

const cutoff = z.enum(["recent_count", "story_days", "turns"]);
const unit = z.enum(["scene", "week", "month"]);
export type MemoryCompressionCutoffMode = z.infer<typeof cutoff>;
export type MemoryCompressionUnit = z.infer<typeof unit>;
export const MemoryCompressionPreviewRequestSchema = z.object({
  cutoffMode: cutoff.default("recent_count"),
  recentKeepCount: z.number().int().min(10).max(100).default(20),
  olderThanDays: z.number().int().min(14).max(365).default(30),
  olderThanTurns: z.number().int().min(30).max(500).default(80),
  unit: unit.default("scene"),
  includeAlreadyCompressed: z.boolean().default(false),
  allowMixedAccess: z.boolean().default(true),
  forceKeepIds: z.array(z.string()).default([]),
  forceCompressIds: z.array(z.string()).default([]),
});
export type MemoryCompressionPreviewRequest = z.infer<typeof MemoryCompressionPreviewRequestSchema>;
const memoryIds = z.array(z.string().min(1)).min(2).max(16);
export const MemoryCompressionExecuteRequestSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("auto"), groups: z.array(z.object({ memoryIds })).min(1).max(100), allowMixedAccess: z.boolean().default(true) }),
  z.object({ mode: z.literal("manual"), memoryIds, allowMixedAccess: z.boolean().default(true) }),
]);
export const MemoryCompressionSynthesisSchema = z.object({
  title: z.string().trim().min(1).max(240),
  content: z.string().trim().min(1).max(6000),
});
export function memoryCompressionSystemPrompt(language: MemoryLanguage, mixedAccess = false): string {
  const base = `Condense the supplied chronological scenes into one cohesive episodic memory card in ${CANONICAL_LANGUAGE_NAMES[language]}. Return only JSON {"title":"...","content":"..."}. Give the card a short descriptive title covering the period. Preserve the story period, who was present, key events, and their causal and emotional transitions. Use only facts supported by the supplied scenes.`;
  if (!mixedAccess) return base;
  return `${base}

CRITICAL KNOWLEDGE-BOUNDARY RULE:
Each input scene includes a "known_by" field listing who witnessed or knows about that event (or "narrator_only" if no character knows).
The bundled scenes span DIFFERENT "known_by" scopes (such as solo moments, scenes while another character was absent, or private actions done behind someone's back).
Preserve these knowledge boundaries explicitly and unambiguously in the prose:
- Never imply that an absent character witnessed, heard, or knows about a scene whose "known_by" does not include them.
- Explicitly signal solo, private, or unwitnessed events (e.g., "Alone...", "While X was absent...", "Without Y's knowledge...").
- If an event occurs without another major character from the bundle present, clarify who was absent or unaware.
- Keep shared scenes and separate-witness scenes in distinct clauses or sentences so it is always clear who knows what, without transferring knowledge between characters.`;
}
export type MemoryCompressionVividReason = "pinned" | "always_inject" | "bookmarked" | "landmark" | "open_promise" | "relationship_event" | "intimacy_milestone" | "high_salience" | "high_recall" | "user_keep";
export interface MemoryCompressionPreviewItem {
  id: string;
  title: string;
  storyTime: string | null;
  knownBy: string[];
  scope: string;
  position: number;
  compressed: boolean;
  eligible: boolean;
  state: "vivid" | "compress" | "standalone";
  reasons: MemoryCompressionVividReason[];
}
export interface MemoryCompressionPreviewGroup {
  id: string;
  memoryIds: string[];
  estimatedTokens: number;
  mixedAccess?: boolean;
}
export interface MemoryCompressionPreview {
  items: MemoryCompressionPreviewItem[];
  groups: MemoryCompressionPreviewGroup[];
}
export interface CompressedMemoryChild {
  id: string;
  title: string;
  content: string;
  storyTime: string | null;
  storyTimeNormalized: string | null;
  participants: string[];
  sourceOrdinal: number | null;
  detailCount: number;
  dialogueCount: number;
}
export interface CompressedMemoryItem {
  episodeId: string;
  memoryId: string;
  title: string;
  content: string;
  storyTime: string | null;
  storyTimeNormalized: string | null;
  participants: string[];
  knownBy: string[];
  createdAt: number;
  children: CompressedMemoryChild[];
}
