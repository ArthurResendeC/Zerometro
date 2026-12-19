// Troca de tela com View Transitions (src/web/lib/motion.ts). Os temas clássicos trocam de tela de
// uma vez; os modernos (e os clássicos com o ajuste "Animações fluidas") animam. Na ida, a capa do
// card clicado voa até a página do jogo: o card e o hero, e só eles, levam o nome "game-cover" (um
// de cada lado da troca). Ao sair da página do jogo, voltando ou indo para qualquer outra tela
// (mesmo uma com o card do jogo), ninguém leva o nome: a página toda só faz o fade. Trocar de aba
// (só a busca muda) não anima, e "reduzir movimento" desliga tudo. Para ver as chamadas, o
// `document.startViewTransition` é embrulhado antes de o app subir.
import { beforeAll, expect, test } from "bun:test";
import type { BrowserContext, Page } from "playwright-core";

import { describeE2E, useApp } from "@tests/e2e/support";
import { createFakeIgdb, createTestContext, fakeIgdbGame } from "@tests/helpers/server";
import { createDb } from "@server/db/client";
import { grantItem } from "@server/services/items";
import { addToLibrary } from "@server/services/library";
import { OWNER_ID } from "@shared/auth";
import type { UpdateSettingsInput } from "@shared/settings";
import { todayIn } from "@shared/dates";

const GAMES = ["Cartucho Perdido", "Ilha das Capas"] as const;
/** Enchimento da biblioteca, para ela rolar (o card aberto fica lá embaixo). */
const PILE = Array.from(
  { length: 30 },
  (_, i) => `Pilha de Jogos ${String(i + 1).padStart(2, "0")}`,
);

/** Cada troca de tela animada: quantos elementos tinham o nome da capa antes e depois. */
type Transition = { before: number; after: number | null };

declare global {
  interface Window {
    zmTransitions: Transition[];
  }
}

/** Embrulha o `startViewTransition` para contar as trocas e as capas com nome em cada lado. */
function recordTransitions() {
  window.zmTransitions = [];
  const original = document.startViewTransition?.bind(document);
  if (!original) return;
  // Fica aqui dentro: a função toda vai para o navegador (addInitScript), sem o escopo de fora.
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  const covers = () =>
    [...document.querySelectorAll("body *")].filter(
      (el) => getComputedStyle(el).viewTransitionName === "game-cover",
    ).length;
  document.startViewTransition = ((arg: Parameters<typeof original>[0]) => {
    const entry: Transition = { before: covers(), after: null };
    window.zmTransitions.push(entry);
    const transition = original(arg);
    void transition.updateCallbackDone.then(() => {
      entry.after = covers();
      return undefined;
    });
    return transition;
  }) as typeof document.startViewTransition;
}

const transitions = (page: Page) => page.evaluate(() => window.zmTransitions);

/** Abre a biblioteca já no tema da conta e clica no card do primeiro jogo. */
async function openGame(page: Page, theme: string) {
  await page.goto("/library");
  await page.waitForFunction((id) => document.documentElement.dataset.theme === id, theme);
  await page.getByRole("link").filter({ hasText: GAMES[0] }).first().click();
  await page.getByRole("heading", { level: 1, name: GAMES[0] }).waitFor();
  await page.waitForURL(/\/game\/920001/);
}

/** Um token do tema ativo, como o navegador o calculou. */
const rootVar = (page: Page, name: string) =>
  page.evaluate((v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim(), name);

describeE2E("troca de tela fluida (View Transitions)", () => {
  const app = useApp();

  beforeAll(async () => {
    const db = createDb(app.dbPath);
    try {
      const now = new Date();
      const ctx = createTestContext({
        db,
        userId: OWNER_ID,
        now,
        today: todayIn("America/Sao_Paulo", now),
        timeZone: "America/Sao_Paulo",
      });
      // Sem capa (coverImageId null): o teste não depende das imagens do IGDB.
      const igdb = createFakeIgdb(
        [...GAMES, ...PILE].map((name, i) =>
          fakeIgdbGame({
            igdbId: 920_001 + i,
            name,
            slug: `e2e-fluido-${i}`,
            coverImageId: null,
            steamAppId: null,
          }),
        ),
      );
      await Promise.all(
        [...GAMES, ...PILE].map((_, i) =>
          addToLibrary(ctx, igdb, { igdbId: 920_001 + i, status: "playing" }),
        ),
      );
      grantItem(ctx, OWNER_ID, { kind: "theme", itemId: "minimal" }, "grant");
    } finally {
      db.$client.close();
    }
  }, 60_000);

  /** Um contexto já logado, com os ajustes dados e o `startViewTransition` embrulhado. */
  async function setup(settings: UpdateSettingsInput): Promise<BrowserContext> {
    const context = await app.context();
    await app.signInAsAdmin(context);
    const res = await context.request.patch("/api/settings", { data: settings });
    expect(res.ok()).toBe(true);
    await context.addInitScript(() =>
      localStorage.setItem("zerometro:install-toast-dismissed", "true"),
    );
    await context.addInitScript(recordTransitions);
    return context;
  }

  test("no Cartucho, a troca de tela é seca e o modal só faz fade", async () => {
    const page = await (await setup({ themeId: "cartucho", fluidMotion: false })).newPage();
    await openGame(page, "cartucho");

    expect(await transitions(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.dataset.motion)).toBeUndefined();
    expect(await rootVar(page, "--page-transition")).toBe("none");
    expect(Number(await rootVar(page, "--dialog-scale"))).toBe(1);
  });

  test("num tema moderno, a capa voa do card ao hero; trocar de aba não anima; a volta é só fade", async () => {
    const page = await (await setup({ themeId: "minimal", fluidMotion: false })).newPage();
    await openGame(page, "minimal");

    // Uma troca: o card clicado leva o nome antes, o hero depois (um de cada lado).
    await page.waitForFunction(() => window.zmTransitions[0]?.after !== null);
    expect(await transitions(page)).toEqual([{ before: 1, after: 1 }]);
    expect(Number(await rootVar(page, "--dialog-scale"))).toBe(0.96);

    // Só a busca muda: nada de animação.
    await page.getByRole("link", { name: /Sobre/ }).click();
    await page.waitForURL(/tab=about/);
    expect(await transitions(page)).toHaveLength(1);

    // Voltando (as abas trocam com replace: um passo só), a página faz o fade, sem a capa.
    await page.getByRole("button", { name: "Voltar" }).click();
    await page.waitForURL(/\/library/);
    await page.waitForFunction(() => window.zmTransitions.at(-1)?.after !== null);
    expect((await transitions(page)).at(-1)).toEqual({ before: 0, after: 0 });
  });

  test("sair da página do jogo para outra tela com o card dele é só fade", async () => {
    const page = await (await setup({ themeId: "minimal", fluidMotion: false })).newPage();
    await openGame(page, "minimal");
    await page.waitForFunction(() => window.zmTransitions[0]?.after !== null);

    // Pelo menu, não pela volta: a biblioteca tem o card do jogo, mas ele não recebe a capa.
    await page.getByRole("link", { name: "Biblioteca" }).first().click();
    await page.waitForURL(/\/library/);
    await page.getByRole("link").filter({ hasText: GAMES[0] }).first().waitFor();
    await page.waitForFunction(() => window.zmTransitions[1]?.after !== null);
    expect((await transitions(page))[1]).toEqual({ before: 0, after: 0 });

    // E abrir o jogo de novo pelo card volta a animar a capa.
    await page.getByRole("link").filter({ hasText: GAMES[0] }).first().click();
    await page.getByRole("heading", { level: 1, name: GAMES[0] }).waitFor();
    await page.waitForFunction(() => window.zmTransitions[2]?.after !== null);
    expect((await transitions(page))[2]).toEqual({ before: 1, after: 1 });
  });

  test("voltar devolve a biblioteca à rolagem de antes", async () => {
    const page = await (await setup({ themeId: "minimal", fluidMotion: false })).newPage();
    await page.goto("/library");
    await page.waitForFunction(() => document.documentElement.dataset.theme === "minimal");

    // O card mais baixo da lista, rolado até a tela.
    const cards = page.getByRole("link").filter({ hasText: /Pilha de Jogos/ });
    await cards.first().waitFor();
    const last = cards.nth((await cards.count()) - 1);
    const name = (await last.innerText()).match(/Pilha de Jogos \d+/)![0];
    await last.scrollIntoViewIfNeeded();
    const scrolled = await page.evaluate(() => scrollY);
    expect(scrolled).toBeGreaterThan(300);

    await last.click();
    await page.getByRole("heading", { level: 1, name }).waitFor();
    await page.waitForFunction(() => window.zmTransitions[0]?.after !== null);
    expect(await page.evaluate(() => scrollY)).toBe(0);

    await page.getByRole("button", { name: "Voltar" }).click();
    await page.waitForURL(/\/library/);
    await page.waitForFunction(() => window.zmTransitions[1]?.after !== null);
    // Já na rolagem de antes quando a tela nova vira snapshot; a volta é só o fade.
    expect(await page.evaluate(() => scrollY)).toBe(scrolled);
    expect((await transitions(page))[1]).toEqual({ before: 0, after: 0 });
  });

  test("com o ajuste ligado, o Cartucho também anima", async () => {
    const page = await (await setup({ themeId: "cartucho", fluidMotion: true })).newPage();
    await page.goto("/library");
    await page.waitForFunction(() => document.documentElement.dataset.motion === "fluid");
    expect(await rootVar(page, "--page-transition")).toBe("morph");
    expect(Number(await rootVar(page, "--dialog-scale"))).toBe(0.96);

    await page.getByRole("link").filter({ hasText: GAMES[0] }).first().click();
    await page.getByRole("heading", { level: 1, name: GAMES[0] }).waitFor();
    await page.waitForFunction(() => window.zmTransitions[0]?.after !== null);
    expect(await transitions(page)).toEqual([{ before: 1, after: 1 }]);
  });

  test('com "reduzir movimento" no sistema, nada anima', async () => {
    const page = await (await setup({ themeId: "minimal", fluidMotion: true })).newPage();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openGame(page, "minimal");
    expect(await transitions(page)).toEqual([]);
  });

  test("o switch em Aparência liga o ajuste, que vale desde a primeira pintura", async () => {
    const context = await setup({ themeId: "cartucho", fluidMotion: false });
    const page = await context.newPage();
    await page.goto("/settings?section=appearance");
    const toggle = page.getByRole("switch", { name: "Animações fluidas nos temas clássicos" });
    await expect(toggle.isChecked()).resolves.toBe(false);

    await toggle.click();
    await page.waitForFunction(() => document.documentElement.dataset.motion === "fluid");
    await expect(toggle.isChecked()).resolves.toBe(true);

    // O script inline do index.html põe o atributo sozinho, antes do app: numa página sem os
    // scripts do app (bloqueados), ele aparece mesmo assim.
    const bare = await context.newPage();
    await bare.route("**/*", (route) =>
      route.request().resourceType() === "script" ? route.abort() : route.continue(),
    );
    await bare.goto("/settings?section=appearance");
    expect(await bare.evaluate(() => document.documentElement.dataset.motion)).toBe("fluid");
    expect(await bare.locator("#root").evaluate((el) => el.childElementCount)).toBe(0);
    await bare.close();

    // E desligar volta tudo.
    await toggle.click();
    await page.waitForFunction(() => document.documentElement.dataset.motion === undefined);
    expect(await page.evaluate(() => localStorage.getItem("zerometro:motion"))).toBeNull();

    // Num tema que já é fluido, o ajuste não muda nada: o switch some.
    await page
      .getByRole("button", { name: /Minimal/ })
      .first()
      .click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === "minimal");
    await toggle.waitFor({ state: "detached" });
  });
});
