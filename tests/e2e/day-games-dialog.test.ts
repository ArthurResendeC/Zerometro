// O modal de um dia, aberto pelo gráfico de atividade (no início e nas estatísticas), num dia
// cheio: um jogo com muitas sessões de timer e nomes longos. Tudo tem que caber na largura do
// modal, sem rolagem de lado: o nome longo é cortado com reticências e os horários das sessões
// descem em linhas. O fechar fica na tela e fecha o modal.
import { beforeAll, expect, test } from "bun:test";

import { overflowX, unreachable } from "@tests/e2e/layout";
import { describeE2E, useApp } from "@tests/e2e/support";
import { createFakeIgdb, createTestContext, fakeIgdbGame } from "@tests/helpers/server";
import { createDb, type Db } from "@server/db/client";
import { addToLibrary } from "@server/services/library";
import { startTimer, stopTimer } from "@server/services/timer";
import { OWNER_ID } from "@shared/auth";
import { addDays, todayIn } from "@shared/dates";

const TZ = "America/Sao_Paulo";

/** Os jogos do dia e quantas sessões cada um teve. Os dois primeiros com nome bem longo. */
const GAMES = [
  {
    name: "A Lenda do Cavaleiro de Lata: Edição Definitiva do Aniversário de Vinte Anos",
    sessions: 12,
  },
  { name: "Expedição Gélida ao Pântano Proibido e às Cavernas Sem Fim", sessions: 3 },
  { name: "Quebra-Cabeça Ágil", sessions: 1 },
] as const;
const SESSIONS = GAMES.reduce((sum, game) => sum + game.sessions, 0);

/** Ontem, das 8h em diante: uma sessão de timer de 35min a cada 45min. Devolve o dia. */
async function seed(db: Db): Promise<string> {
  const now = new Date();
  const today = todayIn(TZ, now);
  const ctx = createTestContext({ db, userId: OWNER_ID, now, today, timeZone: TZ });
  const igdb = createFakeIgdb(
    GAMES.map((game, i) =>
      fakeIgdbGame({
        igdbId: 910_001 + i,
        name: game.name,
        slug: `e2e-dia-${i}`,
        coverImageId: null,
        steamAppId: null,
      }),
    ),
  );
  const ids = await Promise.all(
    GAMES.map(
      async (_, i) =>
        (await addToLibrary(ctx, igdb, { igdbId: 910_001 + i, status: "playing" })).gameId,
    ),
  );
  const day = addDays(today, -1);
  const first = Date.parse(`${day}T08:00:00-03:00`);
  const order = GAMES.flatMap((game, i) => Array.from({ length: game.sessions }, () => ids[i]!));
  for (const [n, gameId] of order.entries()) {
    const start = first + n * 45 * 60_000;
    startTimer(ctx, { gameId, startedAt: new Date(start).toISOString() });
    stopTimer(ctx, { endedAt: new Date(start + 35 * 60_000).toISOString() });
  }
  return day;
}

const SCREENS = [
  { name: "celular", width: 375, height: 667 },
  { name: "computador", width: 1280, height: 800 },
] as const;

const PAGES = [
  { name: "início", path: "/" },
  { name: "estatísticas", path: "/stats" },
] as const;

describeE2E("modal do dia, aberto pelo gráfico de atividade", () => {
  const app = useApp();
  let day: string;

  beforeAll(async () => {
    const db = createDb(app.dbPath);
    try {
      day = await seed(db);
    } finally {
      db.$client.close();
    }
  }, 60_000);

  for (const screen of SCREENS) {
    for (const { name, path } of PAGES) {
      test(`${name} no ${screen.name}: muitas sessões cabem no modal, sem rolar de lado`, async () => {
        const context = await app.context(screen.width, screen.height);
        await app.signInAsAdmin(context);
        await context.addInitScript(() =>
          localStorage.setItem("zerometro:install-toast-dismissed", "true"),
        );
        const page = await context.newPage();
        await page.goto(path);

        await page.locator(`[data-date="${day}"]`).first().click();
        const dialog = page.getByRole("dialog");
        await dialog.getByText("em 3 jogos").waitFor();
        await dialog.getByText("12 sessões").waitFor();

        // Um item por sessão, com o horário inteiro (nunca quebrado no meio).
        const ranges = dialog.getByRole("listitem").filter({ hasText: /^\d\d:\d\d → \d\d:\d\d$/ });
        expect(await ranges.count()).toBe(SESSIONS);
        expect(await overflowX(dialog)).toEqual([]);

        const close = dialog.getByRole("button", { name: "Fechar" });
        expect(await unreachable(page, [["Fechar", close]])).toEqual([]);
        await close.click();
        await dialog.waitFor({ state: "hidden" });
      });
    }
  }
});
