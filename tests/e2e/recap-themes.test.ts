// Os recaps (semana e mês) e a retrospectiva do ano em cada tema oficial: nenhum texto pode sair
// cortado ou encavalado. Cada tema tem fonte e escala próprias (a Thin Sans da Mesa de Cartas, por
// exemplo, pede quase o dobro de altura de linha de uma fonte comum), e os slides têm texto que
// quebra: nomes longos, piadas, perguntas do quiz. A conferência é pelo DOM (text-layout.ts), slide
// a slide, com o quiz respondido e o mata-mata decidido, para ver também o que aparece depois.
//
// Em 1280×800 a moldura fica com a largura mínima em que os slides são montados (SLIDE_MIN_WIDTH,
// em story-frame.tsx); numa tela menor o slide é montado igual e só encolhido. Então o que passa
// aqui vale para qualquer tela; recap-mobile.test.ts confere o encolhimento no celular.
import { beforeAll, expect, test } from "bun:test";

import { seedStories, storyPage, walkStory } from "@tests/e2e/stories";
import { describeE2E, e2eTimeout, useApp } from "@tests/e2e/support";
import { createDb } from "@server/db/client";
import { officialThemeIds } from "@shared/themes";
import type { Page } from "playwright-core";

describeE2E("recaps em cada tema", () => {
  const app = useApp();
  let year: number;

  beforeAll(async () => {
    const db = createDb(app.dbPath);
    try {
      year = await seedStories(db);
    } finally {
      db.$client.close();
    }
  }, 60_000);

  /** Um navegador logado no tema `theme` (o support fecha o contexto depois de cada teste). */
  async function openIn(theme: string): Promise<Page> {
    const context = await app.context();
    await app.signInAsAdmin(context);
    const res = await context.request.patch("/api/settings", { data: { themeId: theme } });
    expect(res.ok()).toBe(true);
    return storyPage(context, year);
  }

  for (const theme of officialThemeIds) {
    test(
      theme,
      async () => {
        const page = await openIn(theme);
        const found = [
          ...(await walkStory(page, `/year-recap?year=${year}`)),
          ...(await walkStory(page, "/recap?period=week")),
          ...(await walkStory(page, "/recap?period=month")),
        ];
        expect(await page.evaluate(() => document.documentElement.dataset.themeBase)).toBe(theme);
        expect(found).toEqual([]);
      },
      e2eTimeout(120_000),
    );
  }
});
