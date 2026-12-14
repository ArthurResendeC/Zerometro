import { describe, expect, test } from "bun:test";
import { and, eq } from "drizzle-orm";
import { MAX_ACTIVE_THEMES, THEME_CREATE_FEE } from "@shared/economy";
import { soundNames, type SoundPack } from "@shared/sounds";
import { coinLedger, themeSales, user } from "@server/db/schema";
import { ValidationError } from "@server/errors";
import { translate } from "@shared/i18n";
import { createTestContext, createTestUser } from "@tests/helpers/server";
import type { ServiceContext } from "@server/services/infra/context";
import { getWallet, reconcileWallet } from "@server/services/economy";
import { grantItem, ownsItem } from "@server/services/items";
import { updateSettings } from "@server/services/settings";
import { purchaseItem } from "@server/services/shop";
import {
  createTheme,
  createVariant,
  deleteDraft,
  nameKey,
  publishTheme,
  setThemeHidden,
  unpublishTheme,
  updateTheme,
} from "@server/services/themes/creation";
import { acknowledgeSales, pendingSales } from "@server/services/themes/sales";
import { getTheme, getThemeCss, listThemes, updateOfficialTheme } from "@server/services/themes";

/** Dá moedas (lançamento "grant", que o recálculo da carteira não toca). */
function fund(ctx: ServiceContext, amount: number): void {
  ctx.db
    .insert(coinLedger)
    .values({
      userId: ctx.userId,
      amount,
      reason: "grant",
      refKey: `grant:${Math.random()}`,
      details: {},
    })
    .run();
}

const balance = (ctx: ServiceContext) => getWallet(ctx).balance;

/** O dono (criador, com o Caderno e saldo) e uma amiga no mesmo banco. */
function setup() {
  const creator = createTestContext();
  creator.db.update(user).set({ handle: "dono" }).where(eq(user.id, creator.userId)).run();
  grantItem(creator, creator.userId, { kind: "theme", itemId: "caderno" }, "grant");
  fund(creator, 1000);
  const buyerId = createTestUser(creator.db, "amiga");
  creator.db.update(user).set({ handle: "bia" }).where(eq(user.id, buyerId)).run();
  const buyer: ServiceContext = { ...creator, userId: buyerId };
  return { creator, buyer };
}

function outono(ctx: ServiceContext, extra: Partial<Parameters<typeof createTheme>[1]> = {}) {
  return createTheme(ctx, {
    baseId: "caderno",
    name: "Caderno de Outono",
    description: "Folhas secas na margem",
    price: 120,
    colors: { "--primary": "#8a3b12" },
    ...extra,
  });
}

/** Um som válido do jsfxr (o "blip" de um pacote do app). */
function blip(): SoundPack[keyof SoundPack] {
  return {
    oldParams: true,
    wave_type: 0,
    p_env_attack: 0,
    p_env_sustain: 0.1,
    p_env_punch: 0,
    p_env_decay: 0.2,
    p_base_freq: 0.5,
    p_freq_limit: 0,
    p_freq_ramp: 0,
    p_freq_dramp: 0,
    p_vib_strength: 0,
    p_vib_speed: 0,
    p_arp_mod: 0,
    p_arp_speed: 0,
    p_duty: 0.5,
    p_duty_ramp: 0,
    p_repeat_speed: 0,
    p_pha_offset: 0,
    p_pha_ramp: 0,
    p_lpf_freq: 1,
    p_lpf_ramp: 0,
    p_lpf_resonance: 0,
    p_hpf_freq: 0,
    p_hpf_ramp: 0,
    sound_vol: 0.25,
    sample_rate: 44100,
    sample_size: 8,
  };
}
const pack = (): SoundPack =>
  Object.fromEntries(soundNames.map((name) => [name, blip()])) as SoundPack;

describe("criar um tema", () => {
  test("cobra a taxa, nasce em rascunho e já é do criador", () => {
    const { creator } = setup();
    const editor = outono(creator);
    const id = editor.theme.id;
    expect(id).toBe("u-1");
    expect(editor).toMatchObject({
      status: "draft",
      theme: { kind: "user", baseId: "caderno", owned: true, creator: { handle: "dono" } },
    });
    expect(balance(creator)).toBe(1000 - THEME_CREATE_FEE);
    expect(ownsItem(creator, "theme", id)).toBe(true);
    // Usa as cores da base e as dele por cima; o CSS é gerado no seletor do tema novo.
    const theme = getTheme(creator.db, id)!;
    expect(theme.css).toContain(':root[data-theme="u-1"][data-mode="light"]');
    expect(theme.css).toContain("--primary: #8a3b12;");
    expect(theme.colors.light!["--background"]).toBe(
      getTheme(creator.db, "caderno")!.colors.light!["--background"],
    );
    // O criador pode usar o rascunho.
    expect(updateSettings(creator, { themeId: id }).themeId).toBe(id);
  });

  test("precisa ter a base e saldo; sem eles, nada é lançado", () => {
    const { creator } = setup();
    expect(() => createTheme(creator, { baseId: "platina", name: "Platina Rosa" })).toThrow(
      "precisa ter esse tema",
    );
    const broke = createTestContext({ db: creator.db, userId: "pobre" });
    grantItem(broke, broke.userId, { kind: "theme", itemId: "caderno" }, "grant");
    expect(() => outono(broke)).toThrow("Faltam 200 moedas");
    expect(listThemes(creator).filter((t) => t.kind !== "official")).toEqual([]);
    expect(balance(creator)).toBe(1000);
  });

  test("a cor que a base não tem é recusada com o nome da base no idioma da conta", () => {
    const { creator } = setup();
    for (const [locale, base] of [
      ["pt-BR", "Caderno"],
      ["en", "Notebook"],
    ] as const) {
      const ctx: ServiceContext = { ...creator, locale };
      let error: unknown;
      try {
        outono(ctx, { colors: { "--fx-glow": "#8a3b12" } });
      } catch (caught) {
        error = caught;
      }
      expect(error).toBeInstanceOf(ValidationError);
      expect(translate(locale, (error as ValidationError).text!)).toContain(base);
    }
  });

  test("a base é sempre oficial", () => {
    const { creator } = setup();
    const id = outono(creator).theme.id;
    expect(() => createTheme(creator, { baseId: id, name: "Derivado do derivado" })).toThrow(
      "precisa ser um oficial",
    );
  });

  test("nome único sem diferenciar maiúscula nem acento, e não pode ser o de um oficial", () => {
    const { creator } = setup();
    outono(creator);
    expect(() => outono(creator, { name: "caderno de outóno" })).toThrow("Já existe");
    expect(() => outono(creator, { name: "Minimal" })).toThrow("Já existe");
    expect(nameKey("  Caderno  DE Outôno ")).toBe("caderno de outono");
  });

  test("recusa cor ilegível, token de outra base e preço fora da faixa", () => {
    const { creator } = setup();
    expect(() => outono(creator, { colors: { "--foreground": "#fdfaf2" } })).toThrow(
      "Contraste baixo",
    );
    expect(() => outono(creator, { colors: { "--fx-glitch": "#ff00ff" } })).toThrow(
      "não é uma cor de Caderno",
    );
    expect(() => outono(creator, { price: 10 })).toThrow("de 50 a 400");
    expect(() => outono(creator, { price: 401 })).toThrow("de 50 a 400");
    expect(balance(creator)).toBe(1000);
  });

  test(`até ${MAX_ACTIVE_THEMES} temas ativos por perfil`, () => {
    const { creator } = setup();
    fund(creator, 5000);
    for (let i = 0; i < MAX_ACTIVE_THEMES; i++) outono(creator, { name: `Outono ${i}` });
    expect(() => outono(creator, { name: "Outono demais" })).toThrow("já tem 10 temas");
    deleteDraft(creator, "u-1");
    expect(outono(creator, { name: "Outono de novo" }).theme.id).toBe("u-11");
  });

  test("com sementes, o resto das cores sai da base; cores avulsas vêm por cima", () => {
    const { creator } = setup();
    const editor = outono(creator, {
      colors: { "--coin": "#7a5200" },
      seeds: { background: "#f3e6d0", primary: "#8a3b12" },
    });
    const colors = getTheme(creator.db, editor.theme.id)!.colors.light!;
    expect(colors["--background"]).toBe("#f3e6d0");
    expect(colors["--primary"]).toBe("#8a3b12");
    expect(colors["--coin"]).toBe("#7a5200");
    expect(colors["--muted"]).not.toBe(getTheme(creator.db, "caderno")!.colors.light!["--muted"]);
    // Editar o rascunho com sementes recalcula a partir da base.
    updateTheme(creator, editor.theme.id, { seeds: { primary: "#1d4e89" } });
    const after = getTheme(creator.db, editor.theme.id)!.colors.light!;
    expect(after["--primary"]).toBe("#1d4e89");
    expect(after["--background"]).toBe(
      getTheme(creator.db, "caderno")!.colors.light!["--background"],
    );
  });

  test("aceita sons próprios do jsfxr e recusa o que não é som", () => {
    const { creator } = setup();
    const editor = outono(creator, { sounds: pack() });
    expect(editor.theme.customSounds).toBe(true);
    expect(getTheme(creator.db, editor.theme.id)!.sounds!["session-start"].p_base_freq).toBe(0.5);
    const bad = pack() as Record<string, unknown>;
    bad["session-start"] = { ...blip(), p_base_freq: "url(x)" };
    expect(() => outono(creator, { name: "Outro", sounds: bad as SoundPack })).toThrow();
    const loud = pack();
    loud["roulette-win"] = { ...blip(), sound_vol: 1 };
    expect(() => outono(creator, { name: "Alto", sounds: loud })).toThrow();
    const long = pack();
    long["roulette-win"] = { ...blip(), p_env_sustain: 1, p_env_decay: 1 };
    expect(() => outono(creator, { name: "Longo", sounds: long })).toThrow("até 3s");
  });
});

describe("rascunho, publicação e variante", () => {
  test("o rascunho muda; o publicado não (só o admin), e mudar pede variante", () => {
    const { creator } = setup();
    const id = outono(creator).theme.id;
    updateTheme(creator, id, { colors: { "--primary": "#7a3010" }, description: "Outra" });
    expect(getTheme(creator.db, id)!.css).toContain("--primary: #7a3010;");

    expect(publishTheme(creator, id).status).toBe("published");
    expect(() => updateTheme(creator, id, { description: "Mudou" })).toThrow("crie uma variante");
    expect(() => deleteDraft(creator, id)).toThrow("Só dá para excluir um rascunho");

    const admin = { ...creator, userId: "admin" };
    createTestUser(creator.db, "admin");
    updateTheme(admin, id, { description: "Editado pelo admin" }, { asAdmin: true });
    expect(getTheme(creator.db, id)!.description).toBe("Editado pelo admin");

    const variant = createVariant(creator, id);
    expect(variant).toMatchObject({ status: "draft", theme: { variantOf: id, owned: true } });
    expect(variant.theme.name).toBe("Caderno de Outono 2");
    expect(balance(creator)).toBe(1000 - 2 * THEME_CREATE_FEE);
  });

  test("publicar precisa de preço; o tema de outro perfil não se mexe", () => {
    const { creator, buyer } = setup();
    const id = outono(creator, { price: null }).theme.id;
    expect(() => publishTheme(creator, id)).toThrow("Defina um preço");
    expect(() => updateTheme(buyer, id, { name: "Roubado" })).toThrow("não encontrado");
    expect(() => publishTheme(buyer, id)).toThrow("não encontrado");
  });

  test("o rascunho só aparece para o criador", () => {
    const { creator, buyer } = setup();
    const id = outono(creator).theme.id;
    expect(listThemes(buyer).some((t) => t.id === id)).toBe(false);
    expect(getThemeCss(buyer, id)).toBeUndefined();
    publishTheme(creator, id);
    expect(listThemes(buyer).find((t) => t.id === id)).toMatchObject({
      price: 120,
      owned: false,
      creator: { handle: "dono" },
    });
    expect(getThemeCss(buyer, id)).toBeDefined();
  });

  test("a cor nova que o admin der à base chega ao derivado onde ele não mexeu", () => {
    const { creator } = setup();
    const id = outono(creator).theme.id;
    updateOfficialTheme(creator, "caderno", { colors: { "--card": "#fffdf5" } });
    // O derivado guarda o conjunto completo do modo na criação: segue com o card de antes.
    expect(getTheme(creator.db, id)!.colors.light!["--card"]).not.toBe("#fffdf5");
    expect(getTheme(creator.db, id)!.colors.light!["--primary"]).toBe("#8a3b12");
  });
});

function published() {
  const ctx = setup();
  const id = outono(ctx.creator).theme.id;
  publishTheme(ctx.creator, id);
  grantItem(ctx.buyer, ctx.buyer.userId, { kind: "theme", itemId: "caderno" }, "grant");
  fund(ctx.buyer, 500);
  return { ...ctx, id };
}

describe("venda de um tema de perfil", () => {
  test("debita quem compra, repassa 70% ao criador e registra a venda", () => {
    const { creator, buyer, id } = published();
    const before = balance(creator);
    purchaseItem(buyer, { kind: "theme", itemId: id });
    expect(balance(buyer)).toBe(500 - 120);
    expect(balance(creator)).toBe(before + 84);
    expect(ownsItem(buyer, "theme", id)).toBe(true);
    const sale = creator.db.select().from(themeSales).get()!;
    expect(sale).toMatchObject({
      themeId: id,
      buyerId: buyer.userId,
      creatorId: creator.userId,
      price: 120,
      creatorShare: 84,
      refundedAt: null,
    });
    const entries = creator.db.select().from(coinLedger).all();
    expect(entries.find((e) => e.id === sale.purchaseEntryId)).toMatchObject({ amount: -120 });
    expect(entries.find((e) => e.id === sale.saleEntryId)).toMatchObject({
      userId: creator.userId,
      amount: 84,
      reason: "theme_sale",
      details: { title: "Caderno de Outono", buyer: "@bia" },
    });
    // Quem comprou usa (tem a base).
    expect(updateSettings(buyer, { themeId: id }).themeId).toBe(id);
    // O recálculo da carteira não toca nas razões novas.
    reconcileWallet(creator);
    expect(balance(creator)).toBe(before + 84);
  });

  test("avisa o criador uma vez", () => {
    const { creator, buyer, id } = published();
    purchaseItem(buyer, { kind: "theme", itemId: id });
    const [notice] = pendingSales(creator);
    expect(notice).toMatchObject({
      themeId: id,
      themeName: "Caderno de Outono",
      buyer: "@bia",
      coins: 84,
    });
    expect(pendingSales(buyer)).toEqual([]);
    acknowledgeSales(buyer, [notice!.id]);
    expect(pendingSales(creator)).toHaveLength(1);
    acknowledgeSales(creator, [notice!.id]);
    expect(pendingSales(creator)).toEqual([]);
  });

  test("sem a base, não compra (e nada é lançado)", () => {
    const { creator, buyer } = setup();
    const id = outono(creator).theme.id;
    publishTheme(creator, id);
    fund(buyer, 500);
    expect(() => purchaseItem(buyer, { kind: "theme", itemId: id })).toThrow(
      "precisa do tema Caderno",
    );
    expect(balance(buyer)).toBe(500);
    expect(creator.db.select().from(themeSales).all()).toEqual([]);
  });

  test("não compra o próprio, nem rascunho, despublicado, oculto ou de criador suspenso", () => {
    const { creator, buyer, id } = published();
    expect(() => purchaseItem(creator, { kind: "theme", itemId: id })).toThrow("é seu");

    unpublishTheme(creator, id);
    expect(() => purchaseItem(buyer, { kind: "theme", itemId: id })).toThrow("não está à venda");
    publishTheme(creator, id);

    setThemeHidden(creator, id, true);
    expect(() => purchaseItem(buyer, { kind: "theme", itemId: id })).toThrow();
    expect(() => publishTheme(creator, id)).toThrow("O admin tirou");
    setThemeHidden(creator, id, false);
    publishTheme(creator, id);

    creator.db
      .update(user)
      .set({ disabledAt: "2026-11-20T00:00:00.000Z" })
      .where(eq(user.id, creator.userId))
      .run();
    expect(listThemes(buyer).some((t) => t.id === id)).toBe(false);
    expect(() => purchaseItem(buyer, { kind: "theme", itemId: id })).toThrow();
    creator.db.update(user).set({ disabledAt: null }).where(eq(user.id, creator.userId)).run();
    purchaseItem(buyer, { kind: "theme", itemId: id });
    expect(balance(buyer)).toBe(500 - 120);
  });

  test("quem comprou continua com o tema despublicado ou de criador suspenso", () => {
    const { creator, buyer, id } = published();
    purchaseItem(buyer, { kind: "theme", itemId: id });
    unpublishTheme(creator, id);
    creator.db
      .update(user)
      .set({ disabledAt: "2026-11-20T00:00:00.000Z" })
      .where(eq(user.id, creator.userId))
      .run();
    expect(listThemes(buyer).find((t) => t.id === id)).toMatchObject({ owned: true, price: null });
    expect(getThemeCss(buyer, id)).toBeDefined();
    expect(updateSettings(buyer, { themeId: id }).themeId).toBe(id);
  });

  test("um tema vendido não se exclui", () => {
    const { creator, buyer, id } = published();
    purchaseItem(buyer, { kind: "theme", itemId: id });
    unpublishTheme(creator, id);
    expect(() => deleteDraft(creator, id)).toThrow("Só dá para excluir um rascunho");
  });

  test("tema da casa: sem dono, sem taxa e sem repasse", () => {
    const { creator, buyer } = setup();
    const before = balance(creator);
    const house = createTheme(
      creator,
      { baseId: "caderno", name: "Caderno da Casa", price: 150 },
      { house: true },
    );
    expect(house.theme).toMatchObject({ kind: "house", creator: null });
    expect(balance(creator)).toBe(before);
    publishTheme(creator, house.theme.id, { asAdmin: true });
    grantItem(buyer, buyer.userId, { kind: "theme", itemId: "caderno" }, "grant");
    fund(buyer, 500);
    purchaseItem(buyer, { kind: "theme", itemId: house.theme.id });
    expect(balance(buyer)).toBe(350);
    const sale = creator.db
      .select()
      .from(themeSales)
      .where(and(eq(themeSales.themeId, house.theme.id)))
      .get()!;
    expect(sale).toMatchObject({ creatorId: null, creatorShare: 0, saleEntryId: null });
  });
});
