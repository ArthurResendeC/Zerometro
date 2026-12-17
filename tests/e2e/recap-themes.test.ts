// Os recaps (semana e mês) e a retrospectiva do ano em cada tema oficial: nenhum texto pode sair
// cortado ou encavalado. Cada tema tem fonte e escala próprias (a Thin Sans da Mesa de Cartas, por
// exemplo, pede quase o dobro de altura de linha de uma fonte comum), e os slides têm texto que
// quebra: nomes longos, piadas, perguntas do quiz. A conferência é pelo DOM (text-layout.ts), slide
// a slide, com o quiz respondido e o mata-mata decidido, para ver também o que aparece depois.
import { beforeAll, expect, test } from "bun:test";

import { describeE2E, useApp } from "@tests/e2e/support";
import { type TextProblem, textProblems } from "@tests/e2e/text-layout";
import { createFakeIgdb, createTestContext, fakeIgdbGame, rateGut } from "@tests/helpers/server";
import { createDb, type Db } from "@server/db/client";
import { markCompleted } from "@server/services/completions";
import { grantItem } from "@server/services/items";
import { addToLibrary } from "@server/services/library";
import { logSession } from "@server/services/sessions";
import { OWNER_ID } from "@shared/auth";
import { addDays, todayIn } from "@shared/dates";
import { officialThemeIds } from "@shared/themes";
import { latestRecapYear } from "@shared/year-recap";
import type { BrowserContext, Page } from "playwright-core";

const TZ = "America/Sao_Paulo";

/**
 * Nomes e gêneros longos, com acento e descendente (onde uma linha justa encosta na outra). As
 * capas ficam sem imagem: o teste é sobre texto, e assim não depende da rede.
 */
const GAMES = [
  {
    name: "A Lenda do Cavaleiro de Lata: Edição Definitiva",
    genres: ["Role-playing (RPG)", "Adventure"],
  },
  {
    name: "Expedição Gélida ao Pântano Proibido",
    genres: ["Turn Based Strategy (TBS)", "Tactical"],
  },
  { name: "Pequeno Golpe na Agência", genres: ["Hack and slash/Beat 'em up", "Indie"] },
  { name: "Jogo de Cartas Mágicas e Ilusões", genres: ["Card & Board Game", "Strategy"] },
  { name: "Quebra-Cabeça Ágil", genres: ["Puzzle"] },
  { name: "Corrida Noturna: Edição Especial do Aniversário", genres: ["Racing", "Sport"] },
] as const;

/** Uma biblioteca com mais de um ano de sessões, zerados e notas: todos os slides aparecem. */
async function seed(db: Db) {
  const now = new Date();
  const today = todayIn(TZ, now);
  const ctx = createTestContext({ db, userId: OWNER_ID, now, today, timeZone: TZ });
  const igdb = createFakeIgdb(
    GAMES.map((game, i) =>
      fakeIgdbGame({
        igdbId: 900_001 + i,
        name: game.name,
        slug: `e2e-${i}`,
        coverImageId: null,
        genres: [...game.genres],
        releaseYear: 2010 + i * 3,
        steamAppId: null,
      }),
    ),
  );
  const ids = await Promise.all(
    GAMES.map(
      async (_, i) =>
        (await addToLibrary(ctx, igdb, { igdbId: 900_001 + i, status: "playing" })).gameId,
    ),
  );
  // Uma sessão por dia, girando entre os jogos com pesos diferentes (o ranking não empata).
  for (let back = 400; back >= 0; back--) {
    const game = ids[[0, 0, 0, 1, 1, 2, 3, 4, 5][back % 9]!]!;
    logSession(ctx, {
      gameId: game,
      minutes: 45 + ((back * 37) % 150),
      playedOn: addDays(today, -back),
    });
  }
  for (const [i, back] of [
    [0, 2],
    [2, 20],
    [4, 120],
  ] as const)
    markCompleted(ctx, ids[i]!, { type: "main", date: addDays(today, -back) });
  rateGut(ctx, ids[0]!, 9);
  rateGut(ctx, ids[2]!, 6);
  rateGut(ctx, ids[4]!, 7);
  for (const theme of officialThemeIds)
    grantItem(ctx, OWNER_ID, { kind: "theme", itemId: theme }, "grant");
  return latestRecapYear(today);
}

/** Passa por todos os slides de `path` e devolve o que achou, slide a slide. */
async function walk(page: Page, path: string): Promise<string[]> {
  const found: string[] = [];
  const frame = page.locator('section[aria-roledescription="carrossel"]');
  const check = async (where: string) => {
    const problems: TextProblem[] = await textProblems(frame);
    for (const p of problems) found.push(`${path} ${where}: ${p.text} (${p.detail})`);
  };

  await page.goto(path);
  await frame.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole("button", { name: "Pausar" }).click();
  const next = page.getByRole("button", { name: "Próximo slide" });

  // Um passo depende do anterior (o clique muda o slide): recursão, como em support.ts.
  const duels = async (slide: number, duel: number): Promise<void> => {
    // O mata-mata: um duelo por clique, até o campeão (no máximo 7 duelos com 8 candidatos).
    const pick = frame.getByRole("button", { name: /^Fica / });
    if (duel > 7 || (await pick.count()) === 0) return;
    await pick.first().click();
    await check(`slide ${slide} (duelo ${duel})`);
    return duels(slide, duel + 1);
  };
  const visit = async (slide: number): Promise<void> => {
    if (slide > 30) throw new Error(`${path}: mais de 30 slides, o avançar nunca desabilitou`);
    await check(`slide ${slide}`);
    const options = frame.locator("button[aria-pressed]");
    const unanswered = (await frame.locator('[aria-pressed="true"]').count()) === 0;
    if ((await options.count()) > 0 && unanswered) {
      await options.first().click();
      await check(`slide ${slide} (respondido)`);
    }
    await duels(slide, 1);
    if (await next.isDisabled()) return;
    await next.click();
    return visit(slide + 1);
  };
  await visit(1);
  return found;
}

describeE2E("recaps em cada tema", () => {
  const app = useApp();
  let year: number;

  beforeAll(async () => {
    const db = createDb(app.dbPath);
    try {
      year = await seed(db);
    } finally {
      db.$client.close();
    }
  }, 60_000);

  /** Um navegador logado no tema `theme` (o support fecha o contexto depois de cada teste). */
  async function openIn(theme: string): Promise<{ context: BrowserContext; page: Page }> {
    const context = await app.context();
    await app.signInAsAdmin(context);
    const res = await context.request.patch("/api/settings", { data: { themeId: theme } });
    expect(res.ok()).toBe(true);
    // O convite para instalar o app cobriria o fim do slide.
    await context.addInitScript(() =>
      localStorage.setItem("zerometro:install-toast-dismissed", "true"),
    );
    const page = await context.newPage();
    // Sem animação: o slide é medido parado, e a barra de progresso não troca de slide sozinha.
    await page.emulateMedia({ reducedMotion: "reduce" });
    return { context, page };
  }

  for (const theme of officialThemeIds) {
    test(
      theme,
      async () => {
        const { context, page } = await openIn(theme);
        // O voto do ano anterior a este tema sai, para o mata-mata aparecer de novo.
        await context.request.delete(`/api/stats/year-recap/award?year=${year}`);

        const found = [
          ...(await walk(page, `/year-recap?year=${year}`)),
          ...(await walk(page, "/recap?period=week")),
          ...(await walk(page, "/recap?period=month")),
        ];
        expect(await page.evaluate(() => document.documentElement.dataset.themeBase)).toBe(theme);
        expect(found).toEqual([]);
      },
      120_000,
    );
  }
});
