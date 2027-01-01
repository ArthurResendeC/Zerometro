// O convite da retrospectiva na tela inicial: o texto é legível em todos os temas oficiais (um tema
// que repinta os cards já o deixou preto no roxo), some a partir de 5 de janeiro e pode ser ocultado.
import { beforeAll, expect, test } from "bun:test";

import { textContrasts } from "@tests/e2e/pixel-contrast";
import { describeE2E, useApp } from "@tests/e2e/support";
import { createTestContext } from "@tests/helpers/server";
import { createDb } from "@server/db/client";
import { grantItem } from "@server/services/items";
import { OWNER_ID } from "@shared/auth";
import { MIN_TEXT_CONTRAST } from "@shared/theme-contrast";
import { officialThemeIds } from "@shared/themes";

describeE2E("convite da retrospectiva", () => {
  const app = useApp();

  beforeAll(() => {
    const db = createDb(app.dbPath);
    try {
      const ctx = createTestContext({ db, userId: OWNER_ID });
      for (const itemId of officialThemeIds)
        grantItem(ctx, OWNER_ID, { kind: "theme", itemId }, "grant");
    } finally {
      db.$client.close();
    }
  });

  /** A tela inicial no tema `themeId`, com o relógio do navegador parado em `day`. */
  async function openHome(themeId: string, day: string) {
    const context = await app.context();
    await app.signInAsAdmin(context);
    const res = await context.request.patch("/api/settings", { data: { themeId } });
    expect(res.ok()).toBe(true);
    const page = await context.newPage();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.setFixedTime(new Date(`${day}T12:00:00-03:00`));
    await page.goto("/");
    await page.waitForFunction((id) => document.documentElement.dataset.theme === id, themeId);
    await page.getByRole("heading", { level: 1 }).waitFor();
    return { page, banner: page.getByTestId("year-recap-banner") };
  }

  for (const theme of officialThemeIds) {
    test(`texto legível no tema ${theme}`, async () => {
      const { page, banner } = await openHome(theme, "2027-01-02");
      await banner.waitFor();
      await page.evaluate(() => document.fonts.ready);
      const texts = await textContrasts(banner);
      expect(texts.length).toBeGreaterThanOrEqual(4); // os três textos e o botão
      expect(texts.filter(({ ratio }) => ratio < MIN_TEXT_CONTRAST)).toEqual([]);
    });
  }

  test("aparece até 4 de janeiro e some no dia 5", async () => {
    await (await openHome("cartucho", "2027-01-04")).banner.waitFor();
    const { page, banner } = await openHome("cartucho", "2027-01-05");
    await page.waitForLoadState("networkidle");
    expect(await banner.count()).toBe(0);
  });

  test("ocultar vale para este navegador, até a retrospectiva do ano seguinte", async () => {
    const { page, banner } = await openHome("cartucho", "2027-01-02");
    await banner.getByRole("button", { name: "Ocultar a retrospectiva" }).click();
    expect(await banner.count()).toBe(0);
    await page.reload();
    await page.waitForLoadState("networkidle");
    expect(await banner.count()).toBe(0);

    await page.clock.setFixedTime(new Date("2028-01-02T12:00:00-03:00"));
    await page.reload();
    await banner.waitFor();
  });
});
