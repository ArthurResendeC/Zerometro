import { beforeEach, describe, expect, test } from "bun:test";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { eq } from "drizzle-orm";
import { createTestDb } from "@server/db/client";
import { activityLog, coinLedger, user } from "@server/db/schema";
import { grantItemIn } from "@server/services/items";
import {
  createTestPsn,
  fakePlayed,
  fakePsnServer,
  fakeTrophySet,
  fakeTrophyTitle,
  SERVER_ONLINE_ID,
} from "@tests/helpers/psn";
import {
  createFakeIgdb,
  createFakeSteamUser,
  createTestApp,
  fakeFeedGame,
  fakeIgdbGame,
  TEST_BASE_URL,
  TEST_TODAY,
  TEST_TOKEN,
} from "@tests/helpers/server";

// Fluxo completo de um conector MCP (como o do claude.ai): descoberta → registro dinâmico →
// consentimento com o token da instância → token → chamadas de tools, tudo contra o app de teste.

const REDIRECT_URI = "https://claude.ai/api/mcp/auth_callback";
const MCP_URL = `${TEST_BASE_URL}/mcp`;

const igdb = createFakeIgdb(
  [
    fakeIgdbGame(),
    fakeIgdbGame({ igdbId: 12517, name: "Undertale", timeToBeat: null }),
    fakeIgdbGame({ igdbId: 1, name: "Pokémon Red" }),
    fakeIgdbGame({ igdbId: 2, name: "Pokémon Blue" }),
  ],
  {
    trending: [fakeFeedGame(), fakeFeedGame({ igdbId: 999, name: "Novidade" })],
  },
);

type TestApp = Awaited<ReturnType<typeof createTestApp>>;
let t: TestApp;

beforeEach(async () => {
  t = await createTestApp({ igdb });
});

const json = (body: unknown) => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

const ids = (res: { data: { games: { gameId: number }[] } }) => res.data.games.map((g) => g.gameId);

async function discover(app: TestApp) {
  const prm = (await (await app.fetchRoot("/.well-known/oauth-protected-resource/mcp")).json()) as {
    resource: string;
    authorization_servers: string[];
  };
  const metadata = (await (
    await app.fetchRoot("/.well-known/oauth-authorization-server")
  ).json()) as Record<string, string>;
  return { prm, metadata };
}

/**
 * Faz o fluxo OAuth inteiro e devolve o access token: o admin aprova com o token, ou um perfil
 * com o @apelido e a senha.
 */
async function authorize(
  app: TestApp,
  as: { handle: string; password: string } = { handle: "", password: TEST_TOKEN },
): Promise<string> {
  const { metadata } = await discover(app);
  const registered = (await (
    await app.fetchRoot(
      metadata.registration_endpoint ?? "",
      json({
        client_name: "Claude",
        redirect_uris: [REDIRECT_URI],
        token_endpoint_auth_method: "none",
      }),
    )
  ).json()) as { client_id: string };

  const verifier = crypto.randomUUID() + crypto.randomUUID();
  const challenge = new Bun.CryptoHasher("sha256").update(verifier).digest("base64url");
  const query = new URLSearchParams({
    response_type: "code",
    client_id: registered.client_id,
    redirect_uri: REDIRECT_URI,
    state: "estado",
    code_challenge: challenge,
    code_challenge_method: "S256",
    resource: MCP_URL,
  });
  const consent = await app.fetchRoot(metadata.authorization_endpoint ?? "", {
    method: "POST",
    body: new URLSearchParams([
      ...query,
      ["decision", "allow"],
      ["handle", as.handle],
      ["password", as.password],
    ]),
  });
  const callback = new URL(consent.headers.get("location") ?? "");
  expect(callback.searchParams.get("state")).toBe("estado");

  const token = (await (
    await app.fetchRoot(metadata.token_endpoint ?? "", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: callback.searchParams.get("code") ?? "",
        redirect_uri: REDIRECT_URI,
        client_id: registered.client_id,
        code_verifier: verifier,
        resource: MCP_URL,
      }),
    })
  ).json()) as { access_token: string; refresh_token?: string };
  expect(token.refresh_token).toBeString(); // o conector renova sozinho
  return token.access_token;
}

async function connect(app: TestApp, accessToken: string) {
  const client = new Client({ name: "teste", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(MCP_URL), {
      fetch: (input, init) => app.fetchRoot(String(input), init),
      requestInit: { headers: { authorization: `Bearer ${accessToken}` } },
    }),
  );
  return client;
}

async function callJson(client: Client, name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const [first] = result.content as { type: string; text: string }[];
  return { isError: Boolean(result.isError), text: first?.text ?? "", data: tryJson(first?.text) };
}

function tryJson(text: string | undefined): any {
  try {
    return JSON.parse(text ?? "");
  } catch {
    return undefined;
  }
}

describe("descoberta OAuth", () => {
  test("/mcp sem token → 401 apontando para os metadados do recurso", async () => {
    const res = await t.fetchRoot("/mcp", json({ jsonrpc: "2.0", id: 1, method: "tools/list" }));
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain(
      `resource_metadata="${TEST_BASE_URL}/.well-known/oauth-protected-resource/mcp"`,
    );
  });

  test("metadados do recurso e do servidor de autorização, com registro dinâmico", async () => {
    const { prm, metadata } = await discover(t);
    expect(prm.resource).toBe(MCP_URL);
    expect(metadata).toMatchObject({
      issuer: TEST_BASE_URL,
      registration_endpoint: `${TEST_BASE_URL}/register`,
      authorization_endpoint: `${TEST_BASE_URL}/authorize`,
      token_endpoint: `${TEST_BASE_URL}/token`,
    });
  });
});

describe("tools", () => {
  test("token de um convidado: lê a biblioteca, os jogos e as estatísticas dele", async () => {
    await t.request("/api/library", json({ igdbId: 114283, status: "playing" }));
    await t.request("/api/library", json({ igdbId: 1, status: "finished" }));
    await t.request("/api/library", json({ igdbId: 2, status: "backlog" }));
    await t.request("/api/sessions", json({ gameId: 1, minutes: 45 }));

    const client = await connect(t, await authorize(t));

    const { tools } = await client.listTools();
    const readOnly = tools
      .filter((tool) => tool.annotations?.readOnlyHint)
      .map((tool) => tool.name);
    expect(readOnly.toSorted()).toEqual([
      "forecast_backlog",
      "get_active_session",
      "get_feeds",
      "get_friend_profile",
      "get_game",
      "get_group_leaderboard",
      "get_period_stats",
      "get_profile",
      "get_queue",
      "get_rating",
      "get_rating_template",
      "get_recap",
      "get_stats",
      "get_theme",
      "get_timeline",
      "get_wallet",
      "get_year_recap",
      "list_achievements",
      "list_library",
      "list_objectives",
      "list_psn_import",
      "list_sessions",
      "list_steam_import",
      "list_themes",
      "search_igdb",
      "suggest_next",
    ]);
    // Só as que apagam conclusões, objetivos e sessões (e elas pedem confirm: true).
    const destructive = tools.filter((tool) => tool.annotations?.destructiveHint);
    expect(destructive.map((tool) => tool.name).toSorted()).toEqual([
      "delete_objective",
      "delete_session",
      "remove_completion",
    ]);

    const playing = await callJson(client, "list_library", { status: "playing" });
    expect(playing.data.games.map((g: { name: string }) => g.name)).toEqual(["Persona 5 Royal"]);

    // Por nota: a maior primeiro; sem nota no fim, nas duas direções.
    await t.request("/api/library/1/ratings", json({ enjoyment: 7, mode: "gut" }));
    await t.request("/api/library/3/ratings", json({ enjoyment: 9, mode: "gut" }));
    expect(ids(await callJson(client, "list_library", { sort: "rating" }))).toEqual([3, 1, 2]);
    expect(ids(await callJson(client, "list_library", { sort: "rating", order: "asc" }))).toEqual([
      1, 3, 2,
    ]);

    const game = await callJson(client, "get_game", { game: "persona" });
    expect(game.data).toMatchObject({ name: "Persona 5 Royal", minutesPlayed: 45 });
    expect(game.data.recentSessions).toHaveLength(1);

    // "pokemon" (sem acento) bate com dois: devolve as opções em vez de chutar.
    const ambiguous = await callJson(client, "get_game", { game: "pokemon" });
    expect(ambiguous.isError).toBe(true);
    expect(ambiguous.text).toContain("Pokémon Red");
    expect(ambiguous.text).toContain("Pokémon Blue");

    const exact = await callJson(client, "get_game", { game: "pokemon blue" });
    expect(exact.data).toMatchObject({ name: "Pokémon Blue", status: "backlog" });

    const missing = await callJson(client, "get_game", { game: "zelda" });
    expect(missing).toMatchObject({ isError: true });

    const stats = await callJson(client, "get_stats");
    expect(stats.data).toMatchObject({ todayMinutes: 45 });

    const period = await callJson(client, "get_period_stats", {});
    expect(period.data).toMatchObject({ totalMinutes: 45, playedDays: 1, sessions: 1 });
    expect(period.data.topGames[0]).toMatchObject({ name: "Persona 5 Royal", minutes: 45 });
    expect(period.data.weekdays).toHaveLength(7);

    const timeline = await callJson(client, "get_timeline", {});
    const persona = timeline.data.games.find((g: { name: string }) => g.name === "Persona 5 Royal");
    expect(persona).toMatchObject({ minutes: 45, statusLabel: "Jogando", pauses: [] });
    expect(persona.spans).toEqual([expect.objectContaining({ minutes: 45, playedDays: 1 })]);
    expect(persona).not.toHaveProperty("coverImageId");

    // Perfil: entram o Persona (45 min) e o Pokémon Red (zerado, sem tempo); o próximo, não. O
    // fake credita a todos a mesma dev (Atlus) e a mesma franquia (Megami Tensei).
    const profile = await callJson(client, "get_profile", {});
    expect(profile.data).toMatchObject({ sort: "minutes", gamesCounted: 2, totalHours: 0.8 });
    expect(profile.data.developers).toEqual([
      expect.objectContaining({ name: "Atlus", games: 2, finished: 1 }),
    ]);
    expect(profile.data.franchises[0].topGames).toEqual(["Persona 5 Royal", "Pokémon Red"]);
    expect(profile.data).not.toHaveProperty("publishers");

    // O que jogar: só o Persona está em andamento; o próximo vem depois, o zerado não entra.
    const suggested = await callJson(client, "suggest_next", { available: "short" });
    expect(suggested.data.suggestions.map((g: { name: string }) => g.name)).toEqual([
      "Persona 5 Royal",
      "Pokémon Blue",
    ]);
    const picked = await callJson(client, "suggest_next", { random: true });
    expect(picked.data).toMatchObject({ poolSize: 2 });
    expect((await callJson(client, "suggest_next", { mood: "coop" })).data.suggestions).toEqual([]);

    // Previsão: Persona (5250min da história, 45 jogados hoje) e o Pokémon Blue da fila. Só há a
    // sessão de hoje, então ainda não há ritmo; o plano de 30 dias divide o total.
    const forecast = await callJson(client, "forecast_backlog", { days: 30, weekendWeight: 2 });
    expect(forecast.data.games.map((g: { name: string }) => g.name)).toEqual([
      "Persona 5 Royal",
      "Pokémon Blue",
    ]);
    expect(forecast.data).toMatchObject({
      totalRemainingMinutes: 5205 + 5250,
      finish: { on: null },
      habit: { days: 0 },
      plan: {
        deadline: "2026-12-18",
        days: 30,
        weekdayMinutes: 275,
        weekendMinutes: 550,
        level: "puxado",
      },
    });
    const onlyPersona = await callJson(client, "forecast_backlog", {
      exclude: ["pokemon blue"],
      goal: "main",
    });
    expect(onlyPersona.data.excluded).toEqual([{ gameId: 3, name: "Pokémon Blue" }]);
    expect(onlyPersona.data.plan).toBeNull();
    const past = await client.callTool({
      name: "forecast_backlog",
      arguments: { deadline: "2026-11-18" },
    });
    expect(past.isError).toBe(true);

    // Fila de Próximos: só o Pokémon Blue; o Persona (Jogando) não entra.
    expect((await callJson(client, "get_queue", {})).data.queue).toEqual([
      { position: 1, gameId: 3, name: "Pokémon Blue", minutesPlayed: 0 },
    ]);
    const notQueued = await client.callTool({
      name: "set_queue_position",
      arguments: { game: "persona", position: 1 },
    });
    expect(notQueued.isError).toBe(true);

    // Recap da semana atual (a sessão é de hoje), com a imagem junto.
    const recap = await client.callTool({
      name: "get_recap",
      arguments: { period: "week", date: "2026-11-19", image: true, format: "wide" },
    });
    const [recapText, recapImage] = recap.content as {
      type: string;
      text?: string;
      data?: string;
    }[];
    expect(JSON.parse(recapText!.text!)).toMatchObject({
      period: "week",
      from: "2026-11-16",
      totalMinutes: 45,
      inProgress: true,
    });
    expect(recapImage).toMatchObject({ type: "image", mimeType: "image/png" });
    expect(Buffer.from(recapImage!.data!, "base64").readUInt32BE(16)).toBe(1920);

    // Um slide só (sempre stories); um slide que não está no recap (o vazio, com sessão) é erro.
    const slide = await client.callTool({
      name: "get_recap",
      arguments: { period: "week", date: "2026-11-19", image: true, slide: "games" },
    });
    const slideImage = (slide.content as { data?: string }[])[1];
    expect(Buffer.from(slideImage!.data!, "base64").readUInt32BE(16)).toBe(1080);
    const noSlide = await client.callTool({
      name: "get_recap",
      arguments: { period: "week", date: "2026-11-19", image: true, slide: "empty" },
    });
    expect(noSlide.isError).toBe(true);

    const sessions = await callJson(client, "list_sessions", { game: 1 });
    expect(sessions.data.sessions).toHaveLength(1);

    expect((await callJson(client, "get_active_session")).data).toEqual({ active: null });

    const feeds = await callJson(client, "get_feeds", { list: "trending" });
    expect(feeds.data.lists).toHaveLength(1);
    expect(feeds.data.lists[0].games).toMatchObject([
      { name: "Persona 5 Royal", inLibrary: { gameId: 1 } },
      { name: "Novidade", inLibrary: null },
    ]);

    const search = await callJson(client, "search_igdb", { query: "undertale" });
    expect(search.data.results[0]).toMatchObject({ igdbId: 12517, name: "Undertale" });

    await client.close();
  });

  test("escrita: adiciona jogo, timer, registra sessão e muda status, como actor mcp", async () => {
    const client = await connect(t, await authorize(t));

    const added = await callJson(client, "add_game", { igdbId: 12517 });
    expect(added.data).toMatchObject({ name: "Undertale", status: "backlog" });
    expect((await callJson(client, "add_game", { igdbId: 12517 })).isError).toBe(true);
    await callJson(client, "add_game", {
      igdbId: 114283,
      status: "playing",
      platformPlayed: "PS5",
    });

    // Timer: começa em Undertale (Próximos → Jogando), não troca sozinho de jogo.
    const started = await callJson(client, "start_session", { game: "undertale" });
    expect(started.data).toMatchObject({
      active: { gameName: "Undertale" },
      alreadyRunning: false,
      statusChangedTo: "playing",
    });
    const again = await callJson(client, "start_session", { game: "undertale" });
    expect(again.data.alreadyRunning).toBe(true);
    const busy = await callJson(client, "start_session", { game: "persona" });
    expect(busy.isError).toBe(true);
    expect(busy.text).toContain("replaceActive");

    t.clock.set(new Date(t.clock.now().getTime() + 50 * 60_000));
    const stopped = await callJson(client, "stop_session", { note: "Ruínas" });
    expect(stopped.data).toMatchObject({
      discarded: false,
      session: { minutes: 50, note: "Ruínas", source: "timer" },
      dayTotalMinutes: 50,
    });
    expect((await callJson(client, "stop_session")).isError).toBe(true);

    // "Onde parei": a nota do stop aparece no jogo, e set_session_note troca depois.
    const undertale = await callJson(client, "get_game", { game: "undertale" });
    expect(undertale.data.lastNote).toMatchObject({ note: "Ruínas" });
    const noted = await callJson(client, "set_session_note", {
      game: "undertale",
      note: "Snowdin, antes do Papyrus",
    });
    expect(noted.data).toMatchObject({ minutes: 50, note: "Snowdin, antes do Papyrus" });
    const listed = await callJson(client, "list_library", { query: "undertale" });
    expect(listed.data.games[0].lastNote.note).toBe("Snowdin, antes do Papyrus");

    // Sessão sem timer: fonte "mcp", soma no dia e no jogo.
    const logged = await callJson(client, "log_session", { game: "persona", minutes: 90 });
    expect(logged.data).toMatchObject({
      session: { minutes: 90, source: "mcp" },
      dayTotalMinutes: 140,
      gameTotalMinutes: 90,
    });
    expect(
      (await callJson(client, "log_session", { game: "persona", minutes: 2000 })).isError,
    ).toBe(true);

    const finished = await callJson(client, "set_status", {
      game: "undertale",
      status: "finished",
    });
    expect(finished.data).toMatchObject({
      status: "finished",
      previousStatus: "playing",
      finishedAt: TEST_TODAY,
    });

    // Tudo aparece no site e no histórico com actor "mcp".
    const { items } = (await (await t.request("/api/library")).json()) as {
      items: { name: string; status: string }[];
    };
    expect(items.find((item) => item.name === "Undertale")?.status).toBe("finished");
    const actors = t.db.select({ actor: activityLog.actor }).from(activityLog).all();
    expect(new Set(actors.map((row) => row.actor))).toEqual(new Set(["mcp"]));

    await client.close();
  });

  test("tempo anterior: add_game e set_prior_playtime, fora das estatísticas", async () => {
    const client = await connect(t, await authorize(t));

    const added = await callJson(client, "add_game", {
      igdbId: 114283,
      status: "playing",
      priorMinutes: 600,
    });
    expect(added.data).toMatchObject({ minutesPlayed: 600, priorMinutes: 600 });

    const updated = await callJson(client, "set_prior_playtime", {
      game: "persona",
      minutes: 39 * 60,
    });
    expect(updated.data).toMatchObject({
      minutesPlayed: 2340,
      priorMinutes: 2340,
      status: "playing",
    });
    expect(
      (await callJson(client, "set_prior_playtime", { game: "persona", minutes: -5 })).isError,
    ).toBe(true);

    const stats = await callJson(client, "get_stats");
    expect(stats.data.totalMinutes).toBe(0);

    await client.close();
  });

  test("meta da barra: set_progress_goal em horas e de volta ao padrão", async () => {
    const client = await connect(t, await authorize(t));
    await callJson(client, "add_game", { igdbId: 114283, status: "endless" });
    const hours = await callJson(client, "set_progress_goal", {
      game: "persona",
      goal: "hours",
      hours: 500,
    });
    expect(hours.data).toMatchObject({
      progressGoal: "hours",
      progressGoalCustom: true,
      progressTargetMinutes: 30_000,
      progressPercent: 0,
    });
    const back = await callJson(client, "set_progress_goal", { game: "persona", goal: "default" });
    expect(back.data).toMatchObject({ progressGoal: "none", progressPercent: null });
    const wrong = await callJson(client, "set_progress_goal", {
      game: "persona",
      goal: "main",
      hours: 10,
    });
    expect(wrong.isError).toBe(true);
    await client.close();
  });

  test("plataforma: set_platform com emulação, e o add_game já emulado", async () => {
    const client = await connect(t, await authorize(t));
    const added = await callJson(client, "add_game", {
      igdbId: 114283,
      status: "playing",
      platformPlayed: "PS4",
      emulatedOn: "PC",
    });
    expect(added.data).toMatchObject({ platformPlayed: "PS4", emulatedOn: "PC" });

    const native = await callJson(client, "set_platform", {
      game: "persona",
      platform: "PS5",
      emulatedOn: null,
    });
    expect(native.data).toMatchObject({ platformPlayed: "PS5", emulatedOn: null });
    expect((await callJson(client, "set_platform", { game: "persona" })).isError).toBe(true);

    await client.close();
  });

  test("compra: set_purchase em reais e comprei × zerei no get_period_stats", async () => {
    const client = await connect(t, await authorize(t));
    await callJson(client, "add_game", { igdbId: 114283, status: "playing", priorMinutes: 600 });

    const bought = await callJson(client, "set_purchase", {
      game: "persona",
      acquiredOn: "2026-11-01",
      price: 47.49,
      store: "Steam",
    });
    expect(bought.data.purchase).toEqual({
      acquiredOn: "2026-11-01",
      price: 47.49,
      priceLabel: "R$ 47,49",
      store: "Steam",
      viaSubscription: false,
    });

    const period = await callJson(client, "get_period_stats", {});
    expect(period.data.purchases).toMatchObject({ bought: 1, spent: 47.49, averagePerHour: 4.75 });
    expect(period.data.purchases.costPerHour[0]).toMatchObject({ perHourLabel: "R$ 4,75/h" });

    // Sem nenhum campo, ou preço num jogo de assinatura: erro.
    expect((await callJson(client, "set_purchase", { game: "persona" })).isError).toBe(true);
    await callJson(client, "set_purchase", { game: "persona", viaSubscription: true });
    const priced = await callJson(client, "set_purchase", { game: "persona", price: 10 });
    expect(priced).toMatchObject({ isError: true });
    expect(priced.text).toContain("assinatura");

    await client.close();
  });

  test("conclusões: zerei continuando a jogar (pós-jogo), platinei e apagar com confirmação", async () => {
    const client = await connect(t, await authorize(t));
    await callJson(client, "add_game", { igdbId: 114283, status: "playing" });

    const zerei = await callJson(client, "mark_completed", { game: "persona" });
    expect(zerei.data).toMatchObject({
      completion: { type: "main", completedOn: TEST_TODAY },
      game: { status: "playing", displayState: "postgame", displayStateLabel: "Pós-jogo" },
      previousStatus: "playing",
    });
    expect(zerei.data.hint).toContain("set_status");

    const postgame = await callJson(client, "list_library", { display_state: "postgame" });
    expect(postgame.data.games.map((g: { name: string }) => g.name)).toEqual(["Persona 5 Royal"]);

    const platinei = await callJson(client, "mark_completed", {
      game: "persona",
      type: "full",
      date: "2026-11-18",
      move_to_finished: true,
    });
    expect(platinei.data.game).toMatchObject({
      status: "finished",
      completion: { best: "full", bestLabel: "100%", count: 2 },
    });
    expect(
      (await callJson(client, "mark_completed", { game: "persona", date: "2030-01-01" })).isError,
    ).toBe(true);

    const details = await callJson(client, "get_game", { game: "persona" });
    expect(details.data.completions.map((c: { type: string }) => c.type)).toEqual(["main", "full"]);
    const { id } = details.data.completions[0];

    // Sem confirm: só mostra o que apagaria.
    const preview = await callJson(client, "remove_completion", { completion_id: id });
    expect(preview.data).toMatchObject({ confirmationNeeded: true, wouldDelete: { id } });
    expect((await callJson(client, "get_game", { game: "persona" })).data.completions).toHaveLength(
      2,
    );

    const removed = await callJson(client, "remove_completion", {
      completion_id: id,
      confirm: true,
    });
    expect(removed.data).toMatchObject({ removed: { id }, game: { completion: { count: 1 } } });

    await client.close();
  });

  test("objetivos: criar contador, incrementar, concluir e sugerir 100%; apagar com confirmação", async () => {
    const client = await connect(t, await authorize(t));
    await callJson(client, "add_game", { igdbId: 114283, status: "playing" });

    const korok = await callJson(client, "add_objective", {
      game: "persona",
      title: "Sementes Korok",
      target: 900,
    });
    expect(korok.data).toMatchObject({ objective: { progress: 0, target: 900, done: false } });
    const id = korok.data.objective.id;

    const mais10 = await callJson(client, "update_objective", { objective_id: id, increment: 10 });
    expect(mais10.data.objective.progress).toBe(10);

    const ambiguous = await callJson(client, "update_objective", {
      objective_id: id,
      increment: 1,
      done: true,
    });
    expect(ambiguous.isError).toBe(true);
    expect((await callJson(client, "update_objective", { objective_id: id })).isError).toBe(true);

    const done = await callJson(client, "update_objective", { objective_id: id, done: true });
    expect(done.data).toMatchObject({
      objective: { progress: 900, done: true },
      allDoneNow: true,
      suggestFullCompletion: true,
    });
    expect(done.data.hint).toContain("mark_completed");

    const listed = await callJson(client, "list_objectives", { game: "persona" });
    expect(listed.data).toMatchObject({ summary: { total: 1, unlocked: 1 } });

    const preview = await callJson(client, "delete_objective", { objective_id: id });
    expect(preview.data.confirmationNeeded).toBe(true);
    const deleted = await callJson(client, "delete_objective", { objective_id: id, confirm: true });
    expect(deleted.data).toMatchObject({ deleted: { id }, summary: { total: 0 } });

    await client.close();
  });

  test("conquistas: liga a da Steam pelo IGDB, lista sem spoiler, marca pelo nome e sugere 100%", async () => {
    const client = await connect(t, await authorize(t));
    await callJson(client, "add_game", { igdbId: 114283, status: "playing" });

    const empty = await callJson(client, "list_achievements", { game: "persona" });
    expect(empty.data.hint).toContain("link_achievement_set");

    const ra = await callJson(client, "link_achievement_set", {
      game: "persona",
      source: "retroachievements",
    });
    expect(ra.data).toMatchObject({ linked: false, candidates: [] });

    const linked = await callJson(client, "link_achievement_set", {
      game: "persona",
      source: "steam",
    });
    expect(linked.data).toMatchObject({ linked: true, summary: { total: 3, unlocked: 0 } });

    const listed = await callJson(client, "list_achievements", { game: "persona" });
    const secret = listed.data.sets[0].achievements[2];
    expect(secret).toMatchObject({ title: null, description: null, secret: true });

    const one = await callJson(client, "set_achievement", {
      game: "persona",
      achievement: "primeiro palacio",
      date: "2026-11-01",
    });
    expect(one.data.achievements[0]).toMatchObject({ title: "Primeiro palácio", unlocked: true });

    await callJson(client, "set_achievement", { game: "persona", achievement: "Confidente" });
    const last = await callJson(client, "set_achievement", {
      game: "persona",
      achievement: "Final verdadeiro",
    });
    expect(last.data).toMatchObject({ allDoneNow: true, suggestFullCompletion: true });
    expect(last.data.hint).toContain("mark_completed");

    const missing = await callJson(client, "set_achievement", {
      game: "persona",
      achievement: "zzz",
    });
    expect(missing.isError).toBe(true);

    const game = await callJson(client, "get_game", { game: "persona" });
    expect(game.data.achievements).toMatchObject({ total: 3, unlocked: 3 });
    expect(game.data.achievementSets[0]).toMatchObject({ source: "steam", unlocked: 3 });

    await client.close();
  });

  test("steam: sem perfil dá a dica; sincroniza um jogo e usa o tempo da Steam", async () => {
    t = await createTestApp({
      igdb,
      steamUser: createFakeSteamUser({
        owned: { 1687950: 3000 },
        unlocked: { 1687950: [{ apiName: "ACH_1", unlockedAt: null }] },
      }),
    });
    const client = await connect(t, await authorize(t));
    await callJson(client, "add_game", { igdbId: 114283, status: "playing" });

    const unlinked = await callJson(client, "sync_steam", { game: "persona" });
    expect(unlinked.isError).toBe(true);
    expect(unlinked.text).toContain("Ajustes");

    await t.request("/api/steam/profile", { ...json({ profile: "robinwalker" }), method: "PUT" });
    const synced = await callJson(client, "sync_steam", { game: "persona" });
    expect(synced.data.sync).toMatchObject({ newUnlocks: 1, steamMinutes: 3000, linkedSet: true });
    expect(synced.data.game).toMatchObject({
      playtimeSource: "sessions",
      accounts: [{ source: "steam", minutes: 3000 }],
      achievements: { total: 3, unlocked: 1 },
    });

    const steam = await callJson(client, "set_playtime_source", {
      game: "persona",
      source: "steam",
    });
    expect(steam.data).toMatchObject({ playtimeSource: "accounts", minutesPlayed: 3000 });
    const outside = await callJson(client, "set_outside_playtime", {
      game: "persona",
      minutes: 1590,
    });
    expect(outside.data).toMatchObject({ outsideMinutes: 1590, minutesPlayed: 4590 });
    await callJson(client, "set_outside_playtime", { game: "persona", minutes: 0 });

    const before = await callJson(client, "sync_steam", { progress: true });
    expect(before.data).toMatchObject({ status: null });

    const all = await callJson(client, "sync_steam", {});
    expect(all.data).toMatchObject({
      status: "done",
      newUnlocks: 0,
      games: [{ name: "Persona 5 Royal" }],
    });
    // Só consulta: devolve a última rodada, sem começar outra.
    const again = await callJson(client, "sync_steam", { progress: true });
    expect(again.data).toEqual(all.data);

    await client.close();
  });

  test("steam: lista os jogos da conta fora da biblioteca e importa com as conquistas", async () => {
    t = await createTestApp({
      igdb: createFakeIgdb([
        fakeIgdbGame(),
        fakeIgdbGame({ igdbId: 26226, name: "Celeste", steamAppId: 504230 }),
      ]),
      steamUser: createFakeSteamUser({
        owned: {
          1687950: { minutes: 3000, recentMinutes: 90, lastPlayedAt: null, name: "P5R" },
          504230: 0,
          431960: { minutes: 600, lastPlayedAt: null, name: "Wallpaper Engine" },
        },
        unlocked: { 1687950: [{ apiName: "ACH_1", unlockedAt: null }] },
      }),
    });
    await t.request("/api/steam/profile", { ...json({ profile: "robinwalker" }), method: "PUT" });
    const client = await connect(t, await authorize(t));

    const list = await callJson(client, "list_steam_import");
    expect(list.data).toEqual({
      inLibrary: 0,
      hidesPlaytime: false,
      ignored: 0,
      games: [
        {
          appId: 1687950,
          name: "Persona 5 Royal",
          steamName: "P5R",
          hours: 50,
          recentHours: 1.5,
          suggestedStatus: "playing",
        },
        { appId: 504230, name: "Celeste", hours: 0, suggestedStatus: "backlog" },
      ],
      notInIgdb: ["Wallpaper Engine"],
    });

    const imported = await callJson(client, "import_steam_games", {
      games: [{ app_id: 1687950 }],
      ignore: [504230],
    });
    expect(imported.data).toEqual({
      added: [
        {
          gameId: expect.any(Number),
          name: "Persona 5 Royal",
          status: "playing",
          steamMinutes: 3000,
          newUnlocks: 1,
        },
      ],
      skipped: [],
      ignored: 1,
    });
    const game = await callJson(client, "get_game", { game: "persona" });
    expect(game.data).toMatchObject({ playtimeSource: "accounts", minutesPlayed: 3000 });

    const after = await callJson(client, "list_steam_import", { include_ignored: true });
    expect(after.data.games).toEqual([
      { appId: 504230, name: "Celeste", hours: 0, suggestedStatus: "backlog", ignored: true },
    ]);

    await client.close();
  });

  test("psn: liga o PSN ID, lista, importa com os troféus e sincroniza", async () => {
    const db = createTestDb();
    const server = fakePsnServer(
      [
        {
          accountId: "1000000000000000099",
          onlineId: "Amigo_PS",
          played: [fakePlayed({ minutes: 600 })],
          trophyTitles: [fakeTrophyTitle()],
          titleLinks: { PPSA01234_00: "NPWR22810_00" },
          earned: {
            NPWR22810_00: [{ trophyId: 1, earned: true, earnedDateTime: "2026-03-01T12:00:00Z" }],
          },
        },
      ],
      { NPWR22810_00: fakeTrophySet() },
    );
    t = await createTestApp({
      db,
      igdb: createFakeIgdb(
        [fakeIgdbGame({ igdbId: 119133, name: "Elden Ring", steamAppId: 1245620 })],
        {},
        { 10000176: 119133 },
      ),
      psn: await createTestPsn(db, server),
    });
    const client = await connect(t, await authorize(t));

    const unlinked = await callJson(client, "link_psn");
    expect(unlinked.data).toMatchObject({
      enabled: true,
      serverOnlineId: SERVER_ONLINE_ID,
      onlineId: null,
    });
    expect((await callJson(client, "list_psn_import")).isError).toBe(true);

    const linked = await callJson(client, "link_psn", { online_id: "Amigo_PS" });
    expect(linked.data).toMatchObject({ onlineId: "Amigo_PS" });

    const list = await callJson(client, "list_psn_import");
    expect(list.data).toEqual({
      inLibrary: 0,
      ignored: 0,
      games: [
        {
          conceptId: 10000176,
          name: "Elden Ring",
          hours: 10,
          platform: "PS5",
          lastPlayedOn: "2026-11-18",
          suggestedStatus: "playing",
          trophyProgress: 10,
        },
      ],
      notInIgdb: [],
    });

    const imported = await callJson(client, "import_psn_games", {
      games: [{ concept_id: 10000176 }],
    });
    expect(imported.data).toMatchObject({
      added: [{ name: "Elden Ring", status: "playing" }],
      skipped: [],
      trophies: { status: "done", newUnlocks: 1 },
    });
    const game = await callJson(client, "get_game", { game: "elden" });
    expect(game.data).toMatchObject({
      playtimeSource: "accounts",
      minutesPlayed: 600,
      platformPlayed: "PS5",
    });
    expect(game.data.achievementSets[0]).toMatchObject({ source: "psn", unlocked: 1 });

    const again = await callJson(client, "sync_psn", { progress: true });
    expect(again.data).toEqual(imported.data.trophies);

    await client.close();
  });

  test("sessões: corrige e apaga pelo id, com a carteira acompanhando", async () => {
    await t.request("/api/library", json({ igdbId: 114283, status: "playing" }));
    await t.request("/api/sessions", json({ gameId: 1, minutes: 120 }));
    // Moedas só rendem desde o cadastro: o dono "entrou" antes do dia da sessão.
    t.db
      .update(user)
      .set({ createdAt: new Date("2026-11-01T12:00:00.000Z") })
      .where(eq(user.id, t.userId))
      .run();
    const client = await connect(t, await authorize(t));
    const balance = async () => (await callJson(client, "get_wallet")).data.balance;
    expect(await balance()).toBe(20);

    const [listed] = (await callJson(client, "list_sessions")).data.sessions;
    const sessionId: number = listed.id;
    expect(typeof sessionId).toBe("number");
    expect(listed).toMatchObject({ minutes: 120, startedAt: null });

    // Sessão manual: dia, duração e nota; horário não, e as regras do site valem.
    const fixed = await callJson(client, "update_session", {
      session_id: sessionId,
      minutes: 60,
      note: "Estimado (Steam)",
    });
    expect(fixed.data.session).toMatchObject({
      id: sessionId,
      minutes: 60,
      note: "Estimado (Steam)",
    });
    expect(await balance()).toBe(10);
    const withTime = await callJson(client, "update_session", {
      session_id: sessionId,
      startTime: "14:00",
    });
    expect(withTime.isError).toBe(true);
    expect(withTime.text).toContain("registrada manualmente");
    expect(
      (await callJson(client, "update_session", { session_id: sessionId, playedOn: "2026-12-01" }))
        .isError,
    ).toBe(true);
    // Ontem já tem 23h20 jogadas: levar a sessão de 1h para lá passaria de 24h.
    await t.request("/api/sessions", json({ gameId: 1, minutes: 1400, playedOn: "2026-11-18" }));
    const overDay = await callJson(client, "update_session", {
      session_id: sessionId,
      playedOn: "2026-11-18",
    });
    expect(overDay.text).toContain("mais que 24h no dia");
    expect((await callJson(client, "update_session", { session_id: sessionId })).isError).toBe(
      true,
    );

    // Apagar: sem confirm só mostra; com confirm some da lista e a carteira devolve as moedas.
    expect(await balance()).toBe(70); // 10 de hoje + 60 de ontem (o teto de 6h no dia)
    const preview = await callJson(client, "delete_session", { session_id: sessionId });
    expect(preview.data).toMatchObject({
      confirmationNeeded: true,
      wouldDelete: { id: sessionId, minutes: 60 },
    });
    expect(await balance()).toBe(70);
    const deleted = await callJson(client, "delete_session", {
      session_id: sessionId,
      confirm: true,
    });
    expect(deleted.data.deleted).toMatchObject({
      id: sessionId,
      gameName: "Persona 5 Royal",
      playedOn: TEST_TODAY,
      minutes: 60,
    });
    expect((await callJson(client, "list_sessions")).data.sessions).toHaveLength(1);
    expect(await balance()).toBe(60);
    expect(
      (await callJson(client, "delete_session", { session_id: sessionId, confirm: true })).isError,
    ).toBe(true);
    await client.close();
  });

  test("sessões de timer: corrige o horário, e o fim antes do início passa da meia-noite", async () => {
    await t.request("/api/library", json({ igdbId: 114283, status: "playing" }));
    const client = await connect(t, await authorize(t));
    t.clock.set(new Date("2026-11-18T23:00:00.000Z")); // 20h de ontem em São Paulo
    await callJson(client, "start_session", { game: "persona" });
    t.clock.set(new Date("2026-11-19T00:00:00.000Z"));
    const { session } = (await callJson(client, "stop_session")).data;
    t.clock.set(new Date("2026-11-19T18:00:00.000Z"));

    const fixed = await callJson(client, "update_session", {
      session_id: session.id,
      startTime: "22:30",
      endTime: "01:00",
    });
    expect(fixed.data.session).toMatchObject({
      playedOn: "2026-11-18",
      minutes: 150,
      nextDayMinutes: 60,
    });
    expect(
      (await callJson(client, "update_session", { session_id: session.id, endTime: "23:59" }))
        .isError,
    ).toBe(false);
    await client.close();
  });

  test("o conector de um amigo não corrige nem apaga sessão de outra pessoa", async () => {
    await t.request("/api/library", json({ igdbId: 114283, status: "playing" }));
    const logged = await t.request("/api/sessions", json({ gameId: 1, minutes: 90 }));
    const { session } = (await logged.json()) as { session: { id: number } };
    const joao = await t.createMember("joao");

    const client = await connect(t, await authorize(t, joao));
    const attempts = await Promise.all([
      callJson(client, "delete_session", { session_id: session.id }),
      callJson(client, "delete_session", { session_id: session.id, confirm: true }),
      callJson(client, "update_session", { session_id: session.id, minutes: 10 }),
    ]);
    for (const result of attempts) {
      expect(result.isError).toBe(true);
      expect(result.text).toContain(`Sessão ${session.id} não encontrada`);
    }
    await client.close();

    const res = await t.request("/api/sessions");
    const { sessions } = (await res.json()) as { sessions: { id: number; minutes: number }[] };
    expect(sessions).toEqual([expect.objectContaining({ id: session.id, minutes: 90 })]);
  });

  test("o conector de um amigo vê e mexe só na biblioteca dele", async () => {
    await t.request("/api/library", json({ igdbId: 114283, status: "playing" }));
    const joao = await t.createMember("joao");
    await joao.request("/api/library", json({ igdbId: 12517, status: "backlog" }));

    const client = await connect(t, await authorize(t, joao));
    const library = await callJson(client, "list_library");
    expect(library.text).toContain("Undertale");
    expect(library.text).not.toContain("Persona 5 Royal");
    await client.close();
  });

  test("ranking do grupo e perfil de um amigo", async () => {
    await t.request("/api/library", json({ igdbId: 114283, status: "playing" }));
    await t.request("/api/sessions", json({ gameId: 1, minutes: 90 }));
    const joao = await t.createMember("joao");
    await joao.request("/api/library", json({ igdbId: 12517, status: "playing" }));
    await joao.request("/api/sessions", json({ gameId: 2, minutes: 30 }));

    const client = await connect(t, await authorize(t, joao));
    const board = await callJson(client, "get_group_leaderboard", { period: "all" });
    expect(
      board.data.ranking.map((r: { handle: string; hours: number; isMe: boolean }) => [
        r.handle,
        r.hours,
        r.isMe,
      ]),
    ).toEqual([
      ["owner", 1.5, false],
      ["joao", 0.5, true],
    ]);
    const friend = await callJson(client, "get_friend_profile", { handle: "@owner" });
    expect(friend.data.playing.map((g: { name: string }) => g.name)).toEqual(["Persona 5 Royal"]);
    expect((await callJson(client, "get_friend_profile", { handle: "ninguem" })).isError).toBe(
      true,
    );
    await client.close();
  });

  test("o token da instância como Bearer também conecta (ex.: claude mcp add --header)", async () => {
    await t.request("/api/library", json({ igdbId: 114283, status: "playing" }));
    const client = await connect(t, TEST_TOKEN);
    const { games } = (await callJson(client, "list_library")).data;
    expect(games.map((g: { name: string }) => g.name)).toEqual(["Persona 5 Royal"]);
    await client.close();
  });

  test("token inválido → 401", async () => {
    const res = await t.fetchRoot("/mcp", {
      ...json({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      headers: { "content-type": "application/json", authorization: "Bearer lixo" },
    });
    expect(res.status).toBe(401);
  });
});

describe("avaliação guiada", () => {
  test("template, rate_game (válido e inválido) e get_rating", async () => {
    await t.request("/api/library", json({ igdbId: 114283, status: "finished" }));
    const client = await connect(t, await authorize(t));

    const template = await callJson(client, "get_rating_template", { game: "persona" });
    expect(template.isError).toBe(false);
    expect(template.data.suggestedPreset).toBe("rpg");
    expect(template.data.criteria).toHaveLength(13);
    expect(template.data.criteria[0]).toMatchObject({
      id: "controls",
      group: "Como o jogo funciona",
      question: "Os controles respondiam como você queria?",
      notApplicableByDefault: false,
    });
    const social = template.data.criteria.find((c: { id: string }) => c.id === "social");
    expect(social.notApplicableByDefault).toBe(true);

    const scores = {
      controls: 6,
      goals: 6,
      feedback: 6,
      challenge: 6,
      audiovisual: 6,
      technical: 6,
      mastery: 6,
      curiosity: 6,
      immersion: 6,
      autonomy: 6,
      meaning: 6,
      narrative: 6,
    };
    const rated = await callJson(client, "rate_game", { game: "persona", scores, enjoyment: 5 });
    expect(rated.isError).toBe(false);
    expect(rated.data.rating).toMatchObject({
      weighted: 8.3,
      enjoyment: 5,
      mode: "blend",
      preset: "rpg",
      warning: expect.stringContaining("bem diferente"),
    });
    expect(rated.data.game.rating).toBe(rated.data.rating.final);

    const invalid = await callJson(client, "rate_game", {
      game: "persona",
      scores: { controls: 9 },
      enjoyment: 5,
    });
    expect(invalid.isError).toBe(true);
    const badEnjoyment = await callJson(client, "rate_game", { game: "persona", enjoyment: 7.3 });
    expect(badEnjoyment.isError).toBe(true);

    const quick = await callJson(client, "rate_game", {
      game: "persona",
      enjoyment: 8,
      mode: "gut",
    });
    expect(quick.data.rating).toMatchObject({ final: 8, weighted: null });

    const current = await callJson(client, "get_rating", { game: "persona" });
    expect(current.data.latest).toMatchObject({ final: 8, mode: "gut" });
    expect(current.data.previous).toBeUndefined();

    const game = await callJson(client, "get_game", { game: "persona" });
    expect(game.data).toMatchObject({ rating: 8, latestRating: { final: 8 } });
    const profile = await callJson(client, "get_profile");
    expect(profile.data.criteriaAverages[0]).toMatchObject({ average: 6, games: 1 });
  });
});

describe("temas", () => {
  test("vê as cores da base, cria com sementes (cobrando), edita o rascunho e publica", async () => {
    grantItemIn(
      t.db,
      { userId: t.userId, actor: "web", now: t.clock.now() },
      t.userId,
      { kind: "theme", itemId: "caderno" },
      "grant",
    );
    t.db
      .insert(coinLedger)
      .values({ userId: t.userId, amount: 500, reason: "grant", refKey: "grant:mcp", details: {} })
      .run();
    const client = await connect(t, await authorize(t));

    const base = await callJson(client, "get_theme", { themeId: "caderno" });
    expect(base.isError).toBe(false);
    expect(
      base.data.colors.find((c: { token: string }) => c.token === "--background"),
    ).toMatchObject({ label: "Fundo da página", group: "base" });

    const created = await callJson(client, "create_theme", {
      baseId: "caderno",
      name: "Caderno de Outono",
      seeds: { background: "#f3e6d0", primary: "#8a3b12" },
      price: 120,
    });
    expect(created.isError).toBe(false);
    expect(created.data).toMatchObject({
      theme: { id: "u-1", baseId: "caderno", mine: true },
      status: "draft",
      cost: 200,
      balance: 300,
    });
    expect(created.data.colors["--background"]).toBe("#f3e6d0");

    const unreadable = await callJson(client, "update_theme", {
      themeId: "u-1",
      colors: { "--foreground": "#f3e6d0" },
    });
    expect(unreadable.isError).toBe(true);
    expect(unreadable.text).toContain("Contraste baixo");

    const published = await callJson(client, "publish_theme", { themeId: "u-1" });
    expect(published.data.status).toBe("published");
    const locked = await callJson(client, "update_theme", { themeId: "u-1", name: "Outro" });
    expect(locked.text).toContain("crie uma variante");

    const mine = await callJson(client, "list_themes", { mine: true });
    expect(mine.data.themes.map((theme: { id: string }) => theme.id)).toEqual(["u-1"]);

    const variant = await callJson(client, "create_theme_variant", { themeId: "u-1" });
    expect(variant.data).toMatchObject({ theme: { variantOf: "u-1" }, cost: 200, balance: 100 });

    const broke = await callJson(client, "create_theme", {
      baseId: "caderno",
      name: "Sem dinheiro",
    });
    expect(broke.isError).toBe(true);
    expect(broke.text).toContain("Faltam 100 moedas");
  });
});

describe("idioma da conta", () => {
  test("sem escolha, as respostas saem em português; com o inglês nos ajustes, saem em inglês", async () => {
    await t.request("/api/library", json({ igdbId: 114283, status: "playing" }));
    const client = await connect(t, await authorize(t));

    const pt = await callJson(client, "list_library");
    expect(pt.text).toContain('"statusLabel": "Jogando"');

    await t.request("/api/settings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: "en" }),
    });
    const en = await callJson(client, "list_library");
    expect(en.text).toContain('"statusLabel": "Playing"');
    expect(en.text).not.toContain("Jogando");

    const error = await callJson(client, "forecast_backlog", { deadline: "2026-12-18", days: 30 });
    expect(error.isError).toBe(true);
    expect(error.text).toBe("Pass deadline or days, not both");
    await client.close();
  });
});
