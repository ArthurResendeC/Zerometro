// Efeitos do tema Noite Feliz (src/web/features/theme-effects/): a neve em canvas que acumula no pé
// da tela e o cursor varre; os pisca-piscas pendurados na borda do cabeçalho; a mini-árvore em pé
// na neve. Nada disso pega clique. O ajuste
// "Efeitos do tema" tira tudo e volta a neve do CSS; "reduzir movimento" tira só o que se mexe.
import { beforeAll, expect, test } from "bun:test";
import type { BrowserContext, Page } from "playwright-core";

import { describeE2E, useApp } from "@tests/e2e/support";
import { createTestContext } from "@tests/helpers/server";
import { createDb } from "@server/db/client";
import { grantItem } from "@server/services/items";
import { OWNER_ID } from "@shared/auth";
import type { UpdateSettingsInput } from "@shared/settings";

const WIDTH = 1280;
const HEIGHT = 800;
/** O monte guardado na aba com que a página abre: 70% da altura máxima, por igual. */
const PILE = 0.7;

const canvas = (page: Page) => page.locator("[data-testid=theme-snow]");
const garlands = (page: Page) => page.locator("[data-testid=theme-garland]");
const tree = (page: Page) => page.locator("[data-testid=theme-tree]");

/** O `display` do body::before: a neve do CSS (some com a do canvas na tela). */
const cssSnowDisplay = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body, "::before").display);

/** O topo do monte (y), já com a altura máxima que a neve calculou para esta tela. */
async function pileSurface(page: Page): Promise<number> {
  const pile = await page.evaluate(() =>
    Number.parseFloat(document.documentElement.style.getPropertyValue("--fx-pile")),
  );
  return HEIGHT - pile * PILE;
}

/** O monte guardado na aba (alturas de 0 a 1), depois de a página guardar (no pagehide). */
async function savedPile(page: Page): Promise<number[]> {
  return page.evaluate(() => {
    dispatchEvent(new Event("pagehide"));
    return JSON.parse(sessionStorage.getItem("zerometro:snow-pile") ?? "[]") as number[];
  });
}

/** Passa o mouse pelos pontos, um depois do outro (cada um é um pointermove). */
function moveThrough(page: Page, points: number[][]): Promise<void> {
  return points.reduce<Promise<void>>(
    (previous, [x, y]) => previous.then(() => page.mouse.move(x!, y!)),
    Promise.resolve(),
  );
}

describeE2E("efeitos do tema Noite Feliz", () => {
  const app = useApp();

  beforeAll(() => {
    const db = createDb(app.dbPath);
    try {
      const ctx = createTestContext({ db, userId: OWNER_ID });
      grantItem(ctx, OWNER_ID, { kind: "theme", itemId: "noite-feliz" }, "grant");
    } finally {
      db.$client.close();
    }
  });

  /**
   * Um contexto já logado, com os ajustes dados (os efeitos ligados, se o teste não disser) e a aba
   * abrindo com o monte em PILE.
   */
  async function setup(settings: UpdateSettingsInput): Promise<BrowserContext> {
    const context = await app.context(WIDTH, HEIGHT);
    await app.signInAsAdmin(context);
    // Os ajustes ficam no servidor de um teste para o outro: os efeitos voltam a ligar.
    const res = await context.request.patch("/api/settings", {
      data: { themeEffects: true, ...settings },
    });
    expect(res.ok()).toBe(true);
    await context.addInitScript((pile) => {
      localStorage.setItem("zerometro:install-toast-dismissed", "true");
      if (!sessionStorage.getItem("zerometro:snow-pile")) {
        sessionStorage.setItem("zerometro:snow-pile", JSON.stringify(Array(100).fill(pile)));
      }
    }, PILE);
    return context;
  }

  async function openHome(settings: UpdateSettingsInput = {}) {
    const page = await (await setup({ themeId: "noite-feliz", ...settings })).newPage();
    await page.goto("/");
    await page.waitForFunction(() => document.documentElement.dataset.theme === "noite-feliz");
    return page;
  }

  test("a neve, os pisca-piscas e a árvore aparecem, e nada disso pega clique", async () => {
    const page = await openHome();
    await canvas(page).waitFor({ state: "attached" });
    expect(await page.evaluate(() => document.documentElement.dataset.themeFx)).toBe("snow");
    expect(await cssSnowDisplay(page)).toBe("none");
    expect(await garlands(page).count()).toBe(2);
    await tree(page).waitFor();

    // Os pisca-piscas ficam pendurados na borda de baixo do cabeçalho, um em cada canto.
    const header = (await page.locator("header").boundingBox())!;
    const [left, right] = await Promise.all([
      garlands(page).nth(0).boundingBox(),
      garlands(page).nth(1).boundingBox(),
    ]);
    expect(Math.abs(left!.y - (header.y + header.height))).toBeLessThan(4);
    expect(left!.x).toBe(0);
    // A borda direita da página, sem a barra de rolagem (que aparece no Linux do CI).
    const pageRight = await page.evaluate(() => document.documentElement.clientWidth);
    expect(right!.x + right!.width).toBeCloseTo(pageRight, 0);

    // Na neve, na árvore e nas luzes, o clique cai na página de baixo.
    const box = (await tree(page).boundingBox())!;
    const points = [
      [WIDTH / 2, HEIGHT - 10],
      [box.x + box.width / 2, box.y + box.height / 2],
      [left!.x + left!.width / 4, left!.y + left!.height / 2],
    ];
    const hits = await page.evaluate(
      (list) =>
        list.map(
          ([x, y]) =>
            document
              .elementFromPoint(x!, y!)
              ?.closest("canvas, [data-testid=theme-tree], [data-testid=theme-garland]")?.tagName ??
            null,
        ),
      points,
    );
    expect(hits).toEqual([null, null, null]);
  });

  test("a árvore fica em pé na neve: sobe com o monte", async () => {
    const page = await openHome();
    await tree(page).waitFor();
    // O monte está em 70%: a árvore sai do chão até ficar em cima dele (com o pé enterrado).
    const surface = await pileSurface(page);
    await page.waitForFunction((top) => {
      const el = document.querySelector("[data-testid=theme-tree]")!;
      return el.getBoundingClientRect().bottom < top + 12;
    }, surface);
  });

  test("o cursor varre só a neve por onde passa", async () => {
    const page = await openHome();
    await canvas(page).waitFor({ state: "attached" });
    const surface = await pileSurface(page);
    // De cima para baixo, num ponto só.
    await page.mouse.move(400, surface - 30);
    await moveThrough(
      page,
      Array.from({ length: 11 }, (_, i) => [400, surface - 30 + i * 4]),
    );

    const pile = await savedPile(page);
    const at = (x: number) => pile[Math.round((x / WIDTH) * (pile.length - 1))]!;
    expect(at(400)).toBeLessThan(PILE - 0.1);
    expect(at(150)).toBeGreaterThan(PILE - 0.05);
    expect(at(1000)).toBeGreaterThan(PILE - 0.05);
  });

  test("com o ajuste desligado, fica só a neve do CSS", async () => {
    const page = await openHome({ themeEffects: false });
    await page.locator("main").waitFor();
    // Dá tempo de o efeito aparecer, se fosse aparecer.
    await page.waitForTimeout(500);
    expect(await canvas(page).count()).toBe(0);
    expect(await garlands(page).count()).toBe(0);
    expect(await tree(page).count()).toBe(0);
    expect(await page.evaluate(() => document.documentElement.dataset.themeFx)).toBeUndefined();
    expect(await cssSnowDisplay(page)).toBe("block");
  });

  test("com reduzir movimento, a neve volta a ser a do CSS e as luzes ficam acesas", async () => {
    const context = await setup({ themeId: "noite-feliz" });
    const page = await context.newPage();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await tree(page).waitFor();
    expect(await garlands(page).count()).toBe(2);
    expect(await canvas(page).count()).toBe(0);
    expect(await cssSnowDisplay(page)).toBe("block");
    const bulb = page.locator(".zm-bulb-light").first();
    expect(await bulb.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    expect(await bulb.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });

  test("o switch em Aparência só aparece num tema com efeitos e os desliga", async () => {
    const context = await setup({ themeId: "noite-feliz", themeEffects: true });
    const page = await context.newPage();
    await page.goto("/settings?section=appearance");
    const toggle = page.getByRole("switch", { name: "Efeitos do tema" });
    await expect(toggle.isChecked()).resolves.toBe(true);
    await tree(page).waitFor();

    await toggle.click();
    await tree(page).waitFor({ state: "detached" });
    await canvas(page).waitFor({ state: "detached" });
    expect(await page.evaluate(() => document.documentElement.dataset.themeFx)).toBeUndefined();

    await toggle.click();
    await tree(page).waitFor();
    await canvas(page).waitFor({ state: "attached" });

    // Num tema sem efeitos, o switch some.
    await page
      .getByRole("button", { name: /Cartucho/ })
      .first()
      .click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === "cartucho");
    await toggle.waitFor({ state: "detached" });
    expect(await tree(page).count()).toBe(0);
  });
});
