import {
  DEFAULT_INSTANCE_SETTINGS,
  type InstanceSettings,
  instanceSettingsSchema,
  type UpdateInstanceSettingsInput,
} from "../../shared/instance-settings";
import type { DbOrTx } from "../db/client";
import { logActivity } from "./activity";
import type { ServiceContext } from "./infra/context";
import { getKv, setKv } from "./infra/kv";

const KEY = "instance-settings";

/** Os ajustes da instância por cima dos padrões; campos inválidos ou ausentes caem no padrão. */
export function getInstanceSettings(db: DbOrTx): InstanceSettings {
  const settings = { ...DEFAULT_INSTANCE_SETTINGS };
  const raw = getKv(db, KEY);
  if (!raw) return settings;
  let stored: Record<string, unknown> = {};
  try {
    stored = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return settings;
  }
  for (const [key, schema] of Object.entries(instanceSettingsSchema.shape)) {
    const parsed = schema.safeParse(stored[key]);
    if (parsed.success) Object.assign(settings, { [key]: parsed.data });
  }
  return settings;
}

/** O mínimo diário da ofensiva, o mesmo para todo mundo. */
export const getStreakMinMinutes = (db: DbOrTx): number => getInstanceSettings(db).streakMinMinutes;

/** Só o admin (a rota confere). */
export function updateInstanceSettings(
  ctx: ServiceContext,
  patch: UpdateInstanceSettingsInput,
): InstanceSettings {
  const settings = { ...getInstanceSettings(ctx.db), ...patch };
  ctx.db.transaction((tx) => {
    setKv(tx, KEY, JSON.stringify(settings));
    logActivity(tx, ctx, "instance-settings.update", patch);
  });
  return settings;
}
