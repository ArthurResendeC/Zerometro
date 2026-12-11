import { beforeEach, describe, expect, test } from "bun:test";
import { activityLog, completions } from "@server/db/schema";
import { NotFoundError, ValidationError } from "@server/errors";
import { createFakeIgdb, createTestContext, fakeIgdbGame, TEST_TODAY } from "@tests/helpers/server";
import { listCompletions, markCompleted, removeCompletion } from "@server/services/completions";
import type { ServiceContext } from "@server/services/infra/context";
import {
  addToLibrary,
  countPostgame,
  getLibraryItem,
  listLibrary,
  updateLibraryEntry,
} from "@server/services/library";

const igdb = createFakeIgdb([
  fakeIgdbGame(),
  fakeIgdbGame({ igdbId: 12517, name: "Undertale", timeToBeat: null }),
]);

let ctx: ServiceContext;

beforeEach(() => {
  ctx = createTestContext();
});

async function add(status: "playing" | "finished" | "backlog" = "playing", igdbId = 114283) {
  return (await addToLibrary(ctx, igdb, { igdbId, status })).gameId;
}

const completionRows = () =>
  ctx.db
    .select({ type: completions.type, completedOn: completions.completedOn })
    .from(completions)
    .all();

describe("markCompleted", () => {
  test("data padrão é hoje e o status não muda (jogando vira pós-jogo)", async () => {
    const gameId = await add();

    const { completion, item, previousStatus } = markCompleted(ctx, gameId, { type: "main" });

    expect(completion).toMatchObject({ gameId, type: "main", completedOn: TEST_TODAY, note: null });
    expect(previousStatus).toBe("playing");
    expect(item).toMatchObject({
      status: "playing",
      displayState: "postgame",
      completion: {
        best: "main",
        count: 1,
        firstCompletedOn: TEST_TODAY,
        lastCompletedOn: TEST_TODAY,
      },
      // A meta não muda sozinha: zerada a história, a barra enche (não pula para os extras).
      progressGoal: "main",
      progress: 1,
      progressDone: true,
    });
    expect(ctx.db.select().from(activityLog).all().at(-1)).toMatchObject({
      action: "completion.add",
      payload: { gameId, type: "main", completedOn: TEST_TODAY },
    });
  });

  test("data no futuro é rejeitada", async () => {
    const gameId = await add();
    expect(() => markCompleted(ctx, gameId, { type: "main", date: "2026-11-20" })).toThrow(
      ValidationError,
    );
    expect(completionRows()).toHaveLength(0);
  });

  test("replay e 100% viram novas linhas; o resumo pega o melhor e as datas extremas", async () => {
    const gameId = await add();
    markCompleted(ctx, gameId, { type: "main", date: "2025-03-01" });
    markCompleted(ctx, gameId, { type: "full", date: "2025-06-10", note: "Platina" });
    const { item } = markCompleted(ctx, gameId, { type: "main", date: "2026-11-01" });

    expect(item.completion).toEqual({
      best: "full",
      count: 3,
      firstCompletedOn: "2025-03-01",
      lastCompletedOn: "2026-11-01",
    });
    expect(item.progress).toBe(1);
    expect(listCompletions(ctx, gameId).map((c) => c.completedOn)).toEqual([
      "2026-11-01",
      "2025-06-10",
      "2025-03-01",
    ]);
  });

  test("moveToFinished move para Zerados na data da conclusão", async () => {
    const gameId = await add();

    const { item } = markCompleted(ctx, gameId, {
      type: "extras",
      date: "2026-11-18",
      moveToFinished: true,
    });

    expect(item).toMatchObject({
      status: "finished",
      displayState: "finished",
      // Adicionado hoje como jogando: o início recua para o dia em que zerou.
      startedAt: "2026-11-18",
      finishedAt: "2026-11-18",
    });
    expect(completionRows()).toEqual([{ type: "extras", completedOn: "2026-11-18" }]);
  });

  test("sem data (não lembra quando): fica null e vai para o fim da lista", async () => {
    const gameId = await add("backlog");
    markCompleted(ctx, gameId, { type: "main", date: null });
    const { completion, item } = markCompleted(ctx, gameId, { type: "full", date: "2026-01-05" });

    expect(completion.completedOn).toBe("2026-01-05");
    expect(item.completion).toEqual({
      best: "full",
      count: 2,
      firstCompletedOn: "2026-01-05",
      lastCompletedOn: "2026-01-05",
    });
    expect(listCompletions(ctx, gameId).map((c) => c.completedOn)).toEqual(["2026-01-05", null]);
  });

  test("sem data com moveToFinished: zerado sem data de término, e continua assim", async () => {
    const gameId = await add("backlog");

    const { item } = markCompleted(ctx, gameId, {
      type: "main",
      date: null,
      moveToFinished: true,
    });

    expect(item).toMatchObject({
      status: "finished",
      finishedAt: null,
      completion: { best: "main", count: 1, firstCompletedOn: null, lastCompletedOn: null },
    });
    // Editar outro campo não inventa a data de hoje.
    const after = updateLibraryEntry(ctx, gameId, { notes: "Zerei na época do PS4" }).item;
    expect(after.finishedAt).toBeNull();
  });

  test("jogo fora da biblioteca → 404", () => {
    expect(() => markCompleted(ctx, 999, { type: "main" })).toThrow(NotFoundError);
  });
});

describe("status zerado e conclusões", () => {
  test("virar zerado sem conclusão cria a da história, uma vez só", async () => {
    const gameId = await add("backlog");

    updateLibraryEntry(ctx, gameId, { status: "finished", finishedAt: "2026-11-10" });
    updateLibraryEntry(ctx, gameId, { status: "playing" });
    updateLibraryEntry(ctx, gameId, { status: "finished" });

    expect(completionRows()).toEqual([{ type: "main", completedOn: "2026-11-10" }]);
  });

  test("com conclusão, virar zerado não duplica; sair de zerado não apaga", async () => {
    const gameId = await add();
    markCompleted(ctx, gameId, { type: "full", date: "2026-10-01" });

    updateLibraryEntry(ctx, gameId, { status: "finished" });
    const { item } = updateLibraryEntry(ctx, gameId, { status: "paused" });

    expect(completionRows()).toEqual([{ type: "full", completedOn: "2026-10-01" }]);
    expect(item.completion?.best).toBe("full");
  });

  test("virar zerado com finishedAt null cria a conclusão sem data", async () => {
    const gameId = await add("backlog");
    const { item } = updateLibraryEntry(ctx, gameId, { status: "finished", finishedAt: null });
    expect(item.finishedAt).toBeNull();
    expect(completionRows()).toEqual([{ type: "main", completedOn: null }]);
  });

  test("adicionar já como zerado cria a conclusão sem data", async () => {
    const gameId = await add("finished");
    expect(completionRows()).toEqual([{ type: "main", completedOn: null }]);
    expect(getLibraryItem(ctx, gameId).finishedAt).toBeNull();
  });
});

describe("pós-jogo na biblioteca", () => {
  test("filtro e contagem só com jogos jogando que já têm conclusão", async () => {
    const persona = await add();
    const undertale = await add("finished", 12517);
    markCompleted(ctx, persona, { type: "main" });

    expect(listLibrary(ctx, { displayState: "postgame" }).map((i) => i.gameId)).toEqual([persona]);
    expect(countPostgame(ctx)).toBe(1);
    expect(getLibraryItem(ctx, undertale).displayState).toBe("finished");
  });
});

describe("removeCompletion", () => {
  test("apaga a conclusão e devolve o item atualizado, sem mexer no status", async () => {
    const gameId = await add();
    const { completion } = markCompleted(ctx, gameId, { type: "main" });

    const { removed, item } = removeCompletion(ctx, completion.id);

    expect(removed.id).toBe(completion.id);
    expect(item).toMatchObject({ status: "playing", displayState: "playing", completion: null });
    expect(ctx.db.select().from(activityLog).all().at(-1)?.action).toBe("completion.remove");
  });

  test("conclusão de outro usuário → 404", async () => {
    const gameId = await add();
    const { completion } = markCompleted(ctx, gameId, { type: "main" });
    const other = createTestContext({ db: ctx.db, userId: "user-2" });

    expect(() => removeCompletion(other, completion.id)).toThrow(NotFoundError);
    expect(() => listCompletions(other, gameId)).toThrow(NotFoundError);
  });
});
