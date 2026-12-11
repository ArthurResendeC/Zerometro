import { describe, expect, test } from "bun:test";
import type { ForecastHistory } from "@shared/forecast";
import { type LibraryItem, sortQueue } from "@shared/library";
import { createFakeIgdb, createTestApp, fakeIgdbGame, TEST_TODAY } from "@tests/helpers/server";

function json(body: unknown, method = "POST"): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

const igdb = createFakeIgdb([
  fakeIgdbGame(),
  fakeIgdbGame({ igdbId: 1, name: "Celeste" }),
  fakeIgdbGame({ igdbId: 2, name: "Hollow Knight" }),
  fakeIgdbGame({ igdbId: 3, name: "Hades" }),
]);

async function setup() {
  const app = await createTestApp({ igdb });
  const add = async (igdbId: number, status: string) =>
    (
      (await (await app.request("/api/library", json({ igdbId, status }))).json()) as {
        item: LibraryItem;
      }
    ).item.gameId;
  const persona = await add(114283, "playing");
  const celeste = await add(1, "backlog");
  const hollow = await add(2, "backlog");
  const hades = await add(3, "backlog");
  const queue = async () =>
    sortQueue(
      ((await (await app.request("/api/library")).json()) as { items: LibraryItem[] }).items,
    ).map((i) => i.gameId);
  return { ...app, persona, celeste, hollow, hades, queue };
}

describe("/api/library/queue", () => {
  test("reordena a fila; quem fica de fora segue depois, na ordem de antes", async () => {
    const t = await setup();
    // Sem posição: a ordem em que entraram.
    expect(await t.queue()).toEqual([t.celeste, t.hollow, t.hades]);

    const res = await t.request("/api/library/queue", json({ gameIds: [t.hades] }, "PUT"));
    expect(res.status).toBe(200);
    const { items } = (await res.json()) as { items: LibraryItem[] };
    expect(items.map((i) => [i.gameId, i.queuePosition])).toEqual([
      [t.hades, 1],
      [t.celeste, 2],
      [t.hollow, 3],
    ]);
    expect(await t.queue()).toEqual([t.hades, t.celeste, t.hollow]);
  });

  test("só Próximos entram; sair e voltar para a fila vai para o fim", async () => {
    const t = await setup();
    const outside = await t.request(
      "/api/library/queue",
      json({ gameIds: [t.persona, t.celeste] }, "PUT"),
    );
    expect(outside.status).toBe(400);
    const repeated = await t.request(
      "/api/library/queue",
      json({ gameIds: [t.celeste, t.celeste] }, "PUT"),
    );
    expect(repeated.status).toBe(400);

    await t.request("/api/library/queue", json({ gameIds: [t.hades, t.celeste, t.hollow] }, "PUT"));
    // Hades começa a ser jogado (sai da fila) e volta para Próximos: entra no fim.
    await t.request(`/api/library/${t.hades}`, json({ status: "playing" }, "PATCH"));
    expect(await t.queue()).toEqual([t.celeste, t.hollow]);
    await t.request(`/api/library/${t.hades}`, json({ status: "backlog" }, "PATCH"));
    expect(await t.queue()).toEqual([t.celeste, t.hollow, t.hades]);
    // Uma sessão de um Próximo move para Jogando: some da fila.
    await t.request("/api/sessions", json({ gameId: t.celeste, minutes: 30 }));
    expect(await t.queue()).toEqual([t.hollow, t.hades]);
  });
});

describe("/api/stats/forecast-history", () => {
  test("minutos por dia e jogo das últimas 8 semanas, até hoje", async () => {
    const t = await setup();
    await t.request("/api/sessions", json({ gameId: t.persona, minutes: 45 }));
    await t.request("/api/sessions", json({ gameId: t.persona, minutes: 15 }));
    await t.request(
      "/api/sessions",
      json({ gameId: t.persona, minutes: 60, playedOn: "2026-11-10" }),
    );
    const history = (await (
      await t.request("/api/stats/forecast-history")
    ).json()) as ForecastHistory;
    expect(history).toEqual({
      from: "2026-09-24",
      to: TEST_TODAY,
      firstPlayedOn: "2026-11-10",
      days: [
        { day: "2026-11-10", gameId: t.persona, minutes: 60 },
        { day: TEST_TODAY, gameId: t.persona, minutes: 60 },
      ],
    });
  });
});
