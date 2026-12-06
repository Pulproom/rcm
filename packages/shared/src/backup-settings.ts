import { MemoryBudgetPresetSchema } from "./memory-budget.js";
import { z } from "zod";

export const StatusClockSourceSchema = z.object({
  origin: z.string(), comment: z.string(), fingerprint: z.string(),
  in: z.string(), flag: z.string(), dateGroup: z.number().int().positive(),
  timeGroup: z.number().int().positive().optional(),
  matchRatio: z.number().min(0).max(1), dateRatio: z.number().min(0).max(1),
});
export const StatusClockSettingSchema = z.object({
  mode: z.enum(["auto", "manual", "memory"]),
  source: StatusClockSourceSchema.optional(),
  candidates: z.array(StatusClockSourceSchema),
});
export type StatusClockSource = z.infer<typeof StatusClockSourceSchema>;
export type StatusClockSetting = z.infer<typeof StatusClockSettingSchema>;
export function normalizeStatusClocks(value: unknown): Record<string, StatusClockSetting> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).flatMap(([id, entry]) => {
    const parsed = StatusClockSettingSchema.safeParse(entry);
    return parsed.success ? [[id, parsed.data]] : [];
  }));
}

/** Chat preferences and its owning character switch; never unrelated settings. */
const CurrentChatBackupSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  characterEnabled: z.boolean().optional(),
  catchUpPending: z.boolean().optional(),
  profile: z.enum(["companion", "simulation"]).optional(),
  statusClock: StatusClockSettingSchema.optional(),
  narrationViewpoint: z.string().trim().optional(),
  lineageSettingsFrom: z.string().min(1).optional(),
  includeUserMessages: z.boolean().optional(),
  upcomingOccasions: z.boolean().optional(),
  pairProgress: z.boolean().optional(),
  memoryOnlyInjection: z.boolean().optional(),
  extractionGroupTurns: z.number().int().positive().optional(),
  memoryLanguage: z.enum(["en", "ko", "ja", "zh"]).optional(),
  backfillApproved: z.boolean().optional(),
  memoryBudget: MemoryBudgetPresetSchema.optional(),
  storyOverviewBackup: z.object({summary:z.string(),groupId:z.string(),startOrdinal:z.number(),endOrdinal:z.number(),savedAt:z.number()}).optional(),
}).strict();

/** Released backups carry retired perspective fields; discard them on import. */
const LegacyChatBackupSettingsSchema = CurrentChatBackupSettingsSchema.extend({
  perspectives: z.array(z.string()).optional(),
  detectedPerspectives: z.array(z.string()).optional(),
}).transform(({ perspectives: _perspectives, detectedPerspectives: _detectedPerspectives, ...settings }) => settings);

export const ChatBackupSettingsSchema = z.union([CurrentChatBackupSettingsSchema, LegacyChatBackupSettingsSchema]);
export type ChatBackupSettings = z.infer<typeof ChatBackupSettingsSchema>;
