import { describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { officialColors } from "@shared/theme-colors";
import { renderThemeCss } from "@shared/theme-css";
import type { OfficialThemeSeed } from "@shared/theme-data";
import { officialThemeIds, officialThemes } from "@shared/themes";
import { themes } from "@server/db/schema";
import { syncOfficialThemes } from "@server/db/theme-seed";
import { createTestContext } from "@tests/helpers/server";
import { grantItem } from "@server/services/items";
import { getSettings, updateSettings } from "@server/services/settings";
import {
  canUseTheme,
  getTheme,
  getOfficialEditor,
  listThemes,
  resetOfficialTheme,
  updateOfficialTheme,
} from "@server/services/themes";

describe("seed dos temas oficiais", () => {
  test("todo oficial está no banco depois das migrations", () => {
    const { db } = createTestContext();
    const rows = db.select({ id: themes.id, kind: themes.kind }).from(themes).all();
    expect(rows.map((r) => r.id).toSorted()).toEqual([...officialThemeIds].toSorted());
    expect(rows.every((r) => r.kind === "official")).toBe(true);
  });

  test("um novo boot atualiza o seed sem apagar as edições do admin", () => {
    const { db } = createTestContext();
    const edits = { price: 999, colors: { "--primary": { value: "#123456", seedWas: "#7b88ff" } } };
    // Simula um seed antigo (o repo mudou desde então) e uma edição do admin.
    const old: OfficialThemeSeed = {
      def: { ...officialThemes.minimal, name: "Velho" },
      colors: officialColors.minimal,
    };
    db.update(themes).set({ seed: old, data: edits }).where(eq(themes.id, "minimal")).run();

    syncOfficialThemes(db);

    const row = db.select().from(themes).where(eq(themes.id, "minimal")).get()!;
    expect(row.seed!.def.name).toBe("Minimal");
    expect(row.data).toEqual(edits);
    const minimal = getTheme(db, "minimal")!;
    expect(minimal.listPrice).toBe(999);
    expect(minimal.colors.dark!["--primary"]).toBe("#123456");
  });

  test("um tema removido do repo continua no banco (quem tem fica com ele)", () => {
    const { db } = createTestContext();
    db.insert(themes)
      .values({
        id: "aposentado",
        kind: "official",
        baseThemeId: "aposentado",
        status: "published",
        seed: { def: officialThemes.minimal, colors: officialColors.minimal },
      })
      .run();
    syncOfficialThemes(db);
    expect(db.select().from(themes).where(eq(themes.id, "aposentado")).get()).toBeDefined();
  });
});

describe("catálogo", () => {
  test("o CSS de um oficial é o do seed, com versão estável", () => {
    const { db } = createTestContext();
    const caderno = getTheme(db, "caderno")!;
    expect(caderno.css).toBe(renderThemeCss("caderno", "light", officialColors.caderno.light!));
    expect(caderno.version).toMatch(/^[\da-f]{12}$/);
    expect(getTheme(db, "caderno")!.version).toBe(caderno.version);
    // O Cartucho define os dois modos.
    expect(getTheme(db, "cartucho")!.css).toContain('[data-mode="light"]');
  });

  test("lista os oficiais na ordem do registro, com posse e preço de agora", () => {
    const ctx = createTestContext();
    const catalog = listThemes(ctx);
    expect(catalog.map((t) => t.id)).toEqual([...officialThemeIds]);
    const byId = new Map(catalog.map((t) => [t.id, t]));
    expect(byId.get("cartucho")).toMatchObject({ owned: true, price: null, baseId: "cartucho" });
    expect(byId.get("minimal")).toMatchObject({ owned: false, price: 250, mode: "dark" });
    // Novembro (relógio de teste): o de Natal ainda não está à venda.
    expect(byId.get("noite-feliz")!.price).toBeNull();
    expect(
      listThemes({ ...ctx, now: new Date("2026-12-10T12:00:00Z") }).find(
        (t) => t.id === "noite-feliz",
      )!.price,
    ).toBe(300);
  });

  test("só usa o tema quem tem", () => {
    const ctx = createTestContext();
    expect(canUseTheme(ctx, "cartucho")).toBe(true);
    expect(canUseTheme(ctx, "minimal")).toBe(false);
    expect(canUseTheme(ctx, "nao-existe")).toBe(false);
    expect(() => updateSettings(ctx, { themeId: "minimal" })).toThrow("ainda não tem");
    grantItem(ctx, ctx.userId, { kind: "theme", itemId: "minimal" }, "grant");
    expect(updateSettings(ctx, { themeId: "minimal" }).themeId).toBe("minimal");
    expect(getSettings(ctx).themeId).toBe("minimal");
    expect(() => updateSettings(ctx, { themeId: "nao-existe" })).toThrow("não encontrado");
  });
});

describe("edição dos oficiais pelo admin", () => {
  test("grava só a diferença do repo, e um valor igual ao do repo desfaz", () => {
    const ctx = createTestContext();
    const edited = updateOfficialTheme(ctx, "minimal", {
      name: "Minimal 2",
      price: 300,
      colors: { "--primary": "#8A95FF" },
    });
    expect(edited.theme).toMatchObject({ name: "Minimal 2", price: 300 });
    const primary = edited.colors.find((c) => c.token === "--primary")!;
    expect(primary).toMatchObject({ value: "#8a95ff", defaultValue: "#7b88ff", edited: true });
    expect(getTheme(ctx.db, "minimal")!.css).toContain("--primary: #8a95ff;");

    const back = updateOfficialTheme(ctx, "minimal", {
      name: "Minimal",
      colors: { "--primary": "#7b88ff" },
    });
    expect(back.theme.name).toBe("Minimal");
    expect(back.colors.find((c) => c.token === "--primary")!.edited).toBe(false);
    const row = ctx.db.select().from(themes).where(eq(themes.id, "minimal")).get()!;
    expect(row.data).toEqual({ price: 300 });
  });

  test("tira de venda (preço null) e muda a temporada", () => {
    const ctx = createTestContext();
    updateOfficialTheme(ctx, "minimal", { price: null });
    expect(listThemes(ctx).find((t) => t.id === "minimal")!.price).toBeNull();
    // Natal em novembro também.
    updateOfficialTheme(ctx, "noite-feliz", { season: [11, 12] });
    expect(listThemes(ctx).find((t) => t.id === "noite-feliz")!.price).toBe(300);
  });

  test("recusa cor de outro tema e contraste ilegível", () => {
    const ctx = createTestContext();
    expect(() => updateOfficialTheme(ctx, "minimal", { colors: { "--fx-snow": "#fff" } })).toThrow(
      "não é uma cor deste tema",
    );
    expect(() =>
      updateOfficialTheme(ctx, "minimal", { colors: { "--foreground": "#0e0f13" } }),
    ).toThrow("Contraste baixo");
    // Nada foi gravado.
    expect(getTheme(ctx.db, "minimal")!.colors.dark!["--foreground"]).toBe(
      officialColors.minimal.dark!["--foreground"],
    );
  });

  test("o vermelho do Ladrão Fantasma continua liberado como texto", () => {
    const ctx = createTestContext();
    expect(() =>
      updateOfficialTheme(ctx, "ladrao-fantasma", { colors: { "--primary": "#d01015" } }),
    ).not.toThrow();
  });

  test("avisa quando o repo mudou o padrão de uma cor editada", () => {
    const ctx = createTestContext();
    updateOfficialTheme(ctx, "minimal", { colors: { "--primary": "#8a95ff" } });
    const row = ctx.db.select().from(themes).where(eq(themes.id, "minimal")).get()!;
    const seed = structuredClone(row.seed!);
    seed.colors.dark!["--primary"] = "#6677ee";
    ctx.db.update(themes).set({ seed }).where(eq(themes.id, "minimal")).run();
    const primary = getOfficialEditor(ctx, "minimal").colors.find((c) => c.token === "--primary")!;
    expect(primary).toMatchObject({
      value: "#8a95ff",
      defaultValue: "#6677ee",
      defaultChanged: true,
    });
  });

  test("restaurar padrão apaga todas as edições", () => {
    const ctx = createTestContext();
    updateOfficialTheme(ctx, "caderno", { name: "Diário", colors: { "--primary": "#1d3a99" } });
    const reset = resetOfficialTheme(ctx, "caderno");
    expect(reset.theme.name).toBe("Caderno");
    expect(reset.colors.every((c) => !c.edited)).toBe(true);
  });
});
