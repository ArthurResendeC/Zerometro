import { vmsg } from "./i18n/validation";
import { z } from "zod";

// Ajustes da instância (um só, no `kv`): valem para todos os perfis e só o admin muda.

/** Mínimo jogado no dia para contar na ofensiva: de 10min a 12h. */
export const STREAK_MIN_MINUTES = { min: 10, max: 12 * 60, default: 30 } as const;

export const instanceSettingsSchema = z.object({
  streakMinMinutes: z
    .number()
    .int()
    .min(STREAK_MIN_MINUTES.min, vmsg("streak.min"))
    .max(STREAK_MIN_MINUTES.max, vmsg("streak.max")),
});
export type InstanceSettings = z.infer<typeof instanceSettingsSchema>;

export const DEFAULT_INSTANCE_SETTINGS: InstanceSettings = {
  streakMinMinutes: STREAK_MIN_MINUTES.default,
};

export const updateInstanceSettingsSchema = instanceSettingsSchema
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, vmsg("common.nothingToUpdate"));
export type UpdateInstanceSettingsInput = z.infer<typeof updateInstanceSettingsSchema>;
