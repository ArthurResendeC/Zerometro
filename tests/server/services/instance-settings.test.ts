import { describe, expect, test } from "bun:test";
import { DEFAULT_INSTANCE_SETTINGS } from "@shared/instance-settings";
import { activityLog } from "@server/db/schema";
import { createTestContext } from "@tests/helpers/server";
import {
  getInstanceSettings,
  getStreakMinMinutes,
  updateInstanceSettings,
} from "@server/services/instance-settings";
import { setKv } from "@server/services/infra/kv";

describe("ajustes da instância", () => {
  test("padrão: ofensiva a partir de 30min", () => {
    expect(getInstanceSettings(createTestContext().db)).toEqual({ streakMinMinutes: 30 });
  });

  test("atualiza, persiste e registra no activity_log", () => {
    const ctx = createTestContext();
    expect(updateInstanceSettings(ctx, { streakMinMinutes: 45 })).toEqual({ streakMinMinutes: 45 });
    expect(getStreakMinMinutes(ctx.db)).toBe(45);
    expect(ctx.db.select().from(activityLog).all()).toMatchObject([
      { action: "instance-settings.update", payload: { streakMinMinutes: 45 } },
    ]);
  });

  test("valor salvo inválido ou JSON quebrado cai no padrão", () => {
    const { db } = createTestContext();
    setKv(db, "instance-settings", JSON.stringify({ streakMinMinutes: 5 }));
    expect(getInstanceSettings(db)).toEqual(DEFAULT_INSTANCE_SETTINGS);
    setKv(db, "instance-settings", "{oops");
    expect(getInstanceSettings(db)).toEqual(DEFAULT_INSTANCE_SETTINGS);
  });

  // A ofensiva de outro perfil com o mínimo novo está em group.test.ts.
  test("o mínimo vale para todos os perfis", () => {
    const dono = createTestContext();
    const amigo = createTestContext({ db: dono.db, userId: "amigo" });
    updateInstanceSettings(dono, { streakMinMinutes: 15 });
    expect(getStreakMinMinutes(amigo.db)).toBe(15);
  });
});
