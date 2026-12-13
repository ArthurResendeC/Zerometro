import { and, eq, isNull } from "drizzle-orm";
import type { PsnGameSync, PsnProfile, PsnSync, PsnSyncRun } from "../../../shared/psn";
import type { Db, DbOrTx } from "../../db/client";
import type { AchievementSet } from "../../db/schema";
import {
  achievementUnlocks,
  achievements,
  games,
  libraryEntries,
  userAchievementSets,
} from "../../db/schema";
import {
  AchievementSourceNotConfiguredError,
  AppError,
  errorMessage,
  PsnCredentialError,
  PsnNotLinkedError,
  PsnProfilePrivateError,
  SourceRateLimitedError,
} from "../../errors";
import { countAccountPlaytime } from "../playtime/sessions";
import { recordAccountTotal } from "../playtime/totals";
import type { AchievementCatalog } from "../achievements/catalog";
import { ensureSetOrNull, linkedSets } from "../achievements";
import { logActivity } from "../activity";
import { type Clock, createContext, type ServiceContext } from "../infra/context";
import type { IgdbApi } from "../igdb";
import type { PsnApi } from ".";
import {
  getConceptGames,
  getPsnProfile,
  getPsnSyncState,
  getTitleSets,
  getTrophyCursor,
  psnLinkedUserIds,
  setConceptGame,
  setPsnSyncState,
  setTitleSet,
  setTrophyCursor,
} from "./account";
import type { PsnEarnedTrophy, PsnTrophyTitle } from "./map";
import { groupByConcept, normalizeName, type PsnConceptGame } from "./map";
import { msg } from "../../../shared/i18n";

// Sincronização com a PSN de cada usuário. Ao contrário da Steam, a PSN entrega a conta inteira
// em poucas chamadas: os jogos com o tempo (todas as versões, agrupadas pelo concept) e o resumo
// de todas as listas de troféus, com a data da última mudança. Então toda rodada é completa e
// barata: as horas de todos os jogos ligados e, de troféus, só as listas que mudaram desde a
// rodada anterior (2 chamadas por lista; a primeira rodada de uma conta grande leva minutos).
//
// Jogo da conta ↔ jogo da biblioteca: pelo IGDB (concept da PSN, `external_games` 36) e, se ele
// não conhecer, pelo nome. Lista de troféus ↔ jogo: a que a PSN liga ao titleId e, se não ligar,
// pelo nome (também acha as listas de PS3/Vita, que não têm tempo de jogo).

export interface PsnSyncDeps {
  catalog: AchievementCatalog;
  igdb: IgdbApi;
  psn: PsnApi;
}

/** Concepts novos procurados por nome no IGDB por rodada (o resto fica para a próxima). */
const NAME_SEARCHES_PER_ROUND = 20;

/** Erros que valem para a conta inteira: não adianta seguir jogo a jogo. */
const stopsTheRound = (error: unknown) =>
  error instanceof PsnProfilePrivateError ||
  error instanceof PsnCredentialError ||
  error instanceof SourceRateLimitedError ||
  error instanceof AchievementSourceNotConfiguredError ||
  !(error instanceof AppError);

export function requirePsnProfile(ctx: ServiceContext, psn: PsnApi): PsnProfile {
  if (!psn.enabled) {
    throw new AchievementSourceNotConfiguredError("PlayStation", msg("source.fix.psnServer"));
  }
  const profile = getPsnProfile(ctx);
  if (!profile) throw new PsnNotLinkedError();
  return profile;
}

// ---------------------------------------------------------------------------------------------
// Jogo da conta ↔ jogo do IGDB ↔ jogo da biblioteca

/** O jogo do IGDB de cada concept: do cache; os novos pelo IGDB (concept, depois nome). */
async function resolveConcepts(
  db: Db,
  igdb: IgdbApi,
  concepts: PsnConceptGame[],
): Promise<Map<number, number | null>> {
  const known = getConceptGames(
    db,
    concepts.map((c) => c.conceptId),
  );
  const missing = concepts.filter((c) => !known.has(c.conceptId));
  if (missing.length === 0) return known;
  const found = await igdb.findByPsnConceptIds(missing.map((c) => c.conceptId));
  let searches = 0;
  for (const concept of missing) {
    let igdbId = found.get(concept.conceptId)?.igdbId ?? null;
    if (igdbId === null) {
      if (searches >= NAME_SEARCHES_PER_ROUND) continue;
      searches++;
      // Um de cada vez: o cliente do IGDB segura o limite.
      // oxlint-disable-next-line no-await-in-loop
      const hits = await igdb.searchGames(concept.name, 5);
      const name = normalizeName(concept.name);
      igdbId = hits.find((h) => normalizeName(h.name) === name)?.igdbId ?? null;
    }
    setConceptGame(db, concept.conceptId, igdbId);
    known.set(concept.conceptId, igdbId);
  }
  return known;
}

interface LibraryIndex {
  byIgdb: Map<number, number>;
  byName: Map<string, number>;
  names: Map<number, string>;
}

function libraryIndex(ctx: ServiceContext): LibraryIndex {
  const rows = ctx.db
    .select({ gameId: games.id, igdbId: games.igdbId, name: games.name })
    .from(libraryEntries)
    .innerJoin(games, eq(games.id, libraryEntries.gameId))
    .where(eq(libraryEntries.userId, ctx.userId))
    .all();
  return {
    byIgdb: new Map(rows.map((r) => [r.igdbId, r.gameId])),
    byName: new Map(rows.map((r) => [normalizeName(r.name), r.gameId])),
    names: new Map(rows.map((r) => [r.gameId, r.name])),
  };
}

/** O jogo da biblioteca de um concept (ou undefined, se não está nela). */
function gameOfConcept(
  library: LibraryIndex,
  concept: PsnConceptGame,
  igdbId: number | null | undefined,
): number | undefined {
  if (igdbId != null) {
    const gameId = library.byIgdb.get(igdbId);
    if (gameId !== undefined) return gameId;
  }
  return library.byName.get(normalizeName(concept.name));
}

export interface PsnAccount {
  concepts: PsnConceptGame[];
  trophyTitles: PsnTrophyTitle[];
  /** concept → jogo do IGDB. */
  igdbOf: Map<number, number | null>;
}

/** A conta inteira: jogos (com horas) e listas de troféus, com o jogo do IGDB de cada jogo. */
export async function readPsnAccount(
  ctx: ServiceContext,
  deps: PsnSyncDeps,
  profile: PsnProfile,
): Promise<PsnAccount> {
  const concepts = groupByConcept(await deps.psn.getPlayedTitles(profile.accountId));
  const trophyTitles = await deps.psn.getTrophyTitles(profile.accountId);
  const igdbOf = await resolveConcepts(ctx.db, deps.igdb, concepts);
  return { concepts, trophyTitles, igdbOf };
}

// ---------------------------------------------------------------------------------------------
// A rodada

interface GamePlan {
  gameId: number;
  concepts: PsnConceptGame[];
  /** Lista que a PSN liga a algum titleId do jogo, ou que bate pelo nome. */
  trophyTitle: PsnTrophyTitle | null;
}

/** Sincroniza a conta inteira. `onProgress`: jogos com listas de troféus para ler. */
export async function syncPsn(
  ctx: ServiceContext,
  deps: PsnSyncDeps,
  options: { onProgress?: (done: number, total: number) => void } = {},
): Promise<PsnSync> {
  const profile = requirePsnProfile(ctx, deps.psn);
  const account = await readPsnAccount(ctx, deps, profile);
  const library = libraryIndex(ctx);
  const plans = await planGames(ctx, deps, profile, account, library);

  const cursor = getTrophyCursor(ctx);
  const results: PsnGameSync[] = [];
  options.onProgress?.(0, plans.length);
  for (const [index, plan] of plans.entries()) {
    try {
      // Um de cada vez: a PSN e o IGDB têm limite de requisições.
      // oxlint-disable-next-line no-await-in-loop
      const result = await syncGame(ctx, deps, profile, plan, library, cursor);
      if (result.newUnlocks || result.sessionMinutes || result.linkedSet) results.push(result);
    } catch (error) {
      if (stopsTheRound(error)) {
        // O que já foi lido fica: a próxima rodada não busca de novo.
        setTrophyCursor(ctx, cursor);
        throw error;
      }
      results.push({
        ...emptyResult(plan.gameId, library),
        error: errorMessage(
          error,
          ctx.locale,
          msg("source.unreachable", { source: msg("sourceName.psn") }),
        ),
      });
    }
    options.onProgress?.(index + 1, plans.length);
  }
  setTrophyCursor(ctx, cursor);
  if (results.length > 0) logSync(ctx, results);
  return {
    syncedAt: ctx.now.toISOString(),
    games: results,
    newUnlocks: results.reduce((sum, g) => sum + g.newUnlocks, 0),
  };
}

const emptyResult = (gameId: number, library: LibraryIndex): PsnGameSync => ({
  gameId,
  name: library.names.get(gameId) ?? "",
  minutes: null,
  sessionMinutes: 0,
  newUnlocks: 0,
  linkedSet: false,
  error: null,
});

/** Os jogos da biblioteca que estão na conta (pelas horas ou só pelos troféus). */
async function planGames(
  ctx: ServiceContext,
  deps: PsnSyncDeps,
  profile: PsnProfile,
  account: PsnAccount,
  library: LibraryIndex,
): Promise<GamePlan[]> {
  const plans = new Map<number, GamePlan>();
  for (const concept of account.concepts) {
    const gameId = gameOfConcept(library, concept, account.igdbOf.get(concept.conceptId));
    if (gameId === undefined) continue;
    const plan = plans.get(gameId) ?? { gameId, concepts: [], trophyTitle: null };
    plan.concepts.push(concept);
    plans.set(gameId, plan);
  }

  const byComm = new Map(account.trophyTitles.map((t) => [t.npCommunicationId, t]));
  const byName = new Map(account.trophyTitles.map((t) => [normalizeName(t.trophyTitleName), t]));

  // A lista de cada titleId: do cache; os que faltam, pela PSN (5 por chamada).
  const titleIds = [...plans.values()].flatMap((p) => p.concepts.flatMap((c) => c.titleIds));
  const titleSets = getTitleSets(ctx.db, titleIds);
  const unknown = titleIds.filter((id) => !titleSets.has(id));
  if (unknown.length > 0) {
    const links = await deps.psn.getTitleLinks(profile.accountId, unknown);
    for (const id of unknown) {
      const set = links.get(id) ?? null;
      setTitleSet(ctx.db, id, set);
      titleSets.set(id, set);
    }
  }

  for (const plan of plans.values()) {
    const linked = plan.concepts
      .flatMap((c) => c.titleIds)
      .map((id) => titleSets.get(id))
      .find((comm) => comm && byComm.has(comm));
    plan.trophyTitle =
      (linked ? byComm.get(linked) : undefined) ??
      plan.concepts.map((c) => byName.get(normalizeName(c.name))).find(Boolean) ??
      byName.get(normalizeName(library.names.get(plan.gameId) ?? "")) ??
      null;
  }

  // Jogos só com troféus (PS3, Vita: sem tempo de jogo na PSN), pelo nome.
  const planned = new Set([...plans.values()].flatMap((p) => p.trophyTitle ?? []));
  for (const title of account.trophyTitles) {
    if (planned.has(title)) continue;
    const gameId = library.byName.get(normalizeName(title.trophyTitleName));
    if (gameId === undefined || plans.has(gameId)) continue;
    plans.set(gameId, { gameId, concepts: [], trophyTitle: title });
  }
  return [...plans.values()];
}

async function syncGame(
  ctx: ServiceContext,
  deps: PsnSyncDeps,
  profile: PsnProfile,
  plan: GamePlan,
  library: LibraryIndex,
  cursor: Record<string, string>,
): Promise<PsnGameSync> {
  const result = emptyResult(plan.gameId, library);
  const trophyTitles = new Map<string, PsnTrophyTitle>();
  let psnSets = linkedSets(ctx, plan.gameId).filter((s) => s.source === "psn");

  // Ainda sem lista da PSN: liga a do jogo (o resumo pega a mais adiantada entre as fontes).
  if (psnSets.length === 0 && plan.trophyTitle && deps.catalog.enabled.psn) {
    const set = await ensureSetOrNull(deps.catalog, "psn", plan.trophyTitle.npCommunicationId);
    if (set) {
      ctx.db
        .insert(userAchievementSets)
        .values({ userId: ctx.userId, gameId: plan.gameId, setId: set.id })
        .onConflictDoNothing()
        .run();
      psnSets = [set];
      result.linkedSet = true;
    }
  }
  if (plan.trophyTitle) trophyTitles.set(plan.trophyTitle.npCommunicationId, plan.trophyTitle);

  // Os troféus ganhos das listas que mudaram desde a última leitura.
  const earned: { set: AchievementSet; trophies: PsnEarnedTrophy[]; title: PsnTrophyTitle }[] = [];
  for (const set of psnSets) {
    const title = trophyTitles.get(set.externalId);
    // A conta não tem essa lista (ligada à mão a outro jogo, ou de outra região).
    if (!title) continue;
    const seen = cursor[set.externalId];
    if (seen && seen >= title.lastUpdatedDateTime) continue;
    // oxlint-disable-next-line no-await-in-loop
    const trophies = await deps.psn.getEarned(
      profile.accountId,
      set.externalId,
      title.npServiceName,
    );
    earned.push({ set, trophies, title });
  }

  ctx.db.transaction((tx) => {
    for (const { set, trophies, title } of earned) {
      result.newUnlocks += saveEarned(tx, ctx, set, trophies);
      cursor[set.externalId] = title.lastUpdatedDateTime;
    }
    if (plan.concepts.length === 0) return;
    const main = plan.concepts.toSorted((a, b) => b.minutes - a.minutes)[0]!;
    const minutes = plan.concepts.reduce((sum, c) => sum + c.minutes, 0);
    const lastPlayedAt = plan.concepts
      .map((c) => c.lastPlayedAt)
      .toSorted()
      .at(-1)!;
    result.minutes = minutes;
    recordAccountTotal(tx, ctx, "psn", plan.gameId, minutes);
    result.sessionMinutes = countAccountPlaytime(tx, ctx, "psn", plan.gameId, {
      minutes,
      lastPlayedAt: new Date(lastPlayedAt),
      // A versão mais jogada (um jogo de PS4 jogado no PS5 continua PS4 na PSN).
      platform: main.platform ?? "PS5",
    }).minutes;
  });
  return result;
}

/** Os desbloqueios (com a data real) e a raridade que a lista ainda não tinha. */
function saveEarned(
  tx: DbOrTx,
  ctx: ServiceContext,
  set: AchievementSet,
  trophies: PsnEarnedTrophy[],
): number {
  const ids = new Map(
    tx
      .select({ id: achievements.id, externalId: achievements.externalId })
      .from(achievements)
      .where(eq(achievements.setId, set.id))
      .all()
      .map((a) => [a.externalId, a.id]),
  );
  // A raridade vem junto com o que a conta tem; a definição da lista não traz.
  const missingRarity = new Set(
    tx
      .select({ externalId: achievements.externalId })
      .from(achievements)
      .where(and(eq(achievements.setId, set.id), isNull(achievements.rarity)))
      .all()
      .map((a) => a.externalId),
  );
  for (const t of trophies) {
    const rarity = Number(t.trophyEarnedRate);
    if (t.trophyEarnedRate === undefined || Number.isNaN(rarity)) continue;
    if (!missingRarity.has(String(t.trophyId))) continue;
    tx.update(achievements)
      .set({ rarity })
      .where(and(eq(achievements.setId, set.id), eq(achievements.externalId, String(t.trophyId))))
      .run();
  }
  const rows = trophies.flatMap((t) => {
    const achievementId = ids.get(String(t.trophyId));
    if (!t.earned || achievementId === undefined) return [];
    const unlockedAt = new Date(t.earnedDateTime ?? ctx.now).toISOString();
    return [{ userId: ctx.userId, achievementId, unlockedAt, origin: "sync" as const }];
  });
  if (rows.length === 0) return 0;
  return tx
    .insert(achievementUnlocks)
    .values(rows)
    .onConflictDoNothing()
    .returning({ id: achievementUnlocks.id })
    .all().length;
}

function logSync(ctx: ServiceContext, results: PsnGameSync[], extra: { auto?: true } = {}) {
  logActivity(ctx.db, ctx, "psn.sync", {
    ...extra,
    games: results.map((g) => ({
      gameId: g.gameId,
      minutes: g.minutes,
      newUnlocks: g.newUnlocks,
      ...(g.sessionMinutes && { sessionMinutes: g.sessionMinutes }),
      ...(g.linkedSet && { linkedSet: true }),
      ...(g.error && { error: g.error }),
    })),
  });
}

// ---------------------------------------------------------------------------------------------
// Em segundo plano: o botão "Sincronizar" e o job de meia em meia hora

interface RunRecord {
  run: PsnSyncRun;
  promise: Promise<void>;
}

/** A última rodada de cada perfil, em memória (por banco, para os testes não se misturarem). */
const runsByDb = new WeakMap<object, Map<string, RunRecord>>();

function runsOf(ctx: ServiceContext): Map<string, RunRecord> {
  let runs = runsByDb.get(ctx.db);
  if (!runs) {
    runs = new Map();
    runsByDb.set(ctx.db, runs);
  }
  return runs;
}

export function getPsnSyncRun(ctx: ServiceContext): PsnSyncRun | null {
  const record = runsOf(ctx).get(ctx.userId);
  return record ? { ...record.run } : null;
}

/**
 * Começa a rodada em segundo plano e devolve na hora. Rodando já: devolve a mesma. Sem PSN ID,
 * com a PSN desligada ou em pausa, falha já aqui.
 */
export function startPsnSync(ctx: ServiceContext, deps: PsnSyncDeps): PsnSyncRun {
  return { ...start(ctx, deps).run };
}

/** Roda agora e espera terminar (o job e o MCP). */
export async function runPsnSync(ctx: ServiceContext, deps: PsnSyncDeps): Promise<PsnSyncRun> {
  const record = start(ctx, deps);
  await record.promise;
  return { ...record.run };
}

function start(ctx: ServiceContext, deps: PsnSyncDeps): RunRecord {
  const runs = runsOf(ctx);
  const current = runs.get(ctx.userId);
  if (current?.run.status === "running") return current;
  requirePsnProfile(ctx, deps.psn);
  const until = deps.psn.pausedUntil();
  if (until) throw new SourceRateLimitedError("psn", until);

  const run: PsnSyncRun = {
    status: "running",
    startedAt: ctx.now.toISOString(),
    finishedAt: null,
    done: 0,
    total: 0,
    result: null,
    error: null,
  };
  const lastRunAt = ctx.now.toISOString();
  setPsnSyncState(ctx, { lastRunAt, lastError: getPsnSyncState(ctx)?.lastError ?? null });
  const promise = (async () => {
    try {
      run.result = await syncPsn(ctx, deps, {
        onProgress: (done, total) => {
          run.done = done;
          run.total = total;
        },
      });
      run.status = "done";
      setPsnSyncState(ctx, { lastRunAt, lastError: null });
    } catch (error) {
      run.status = "failed";
      run.error = errorMessage(
        error,
        ctx.locale,
        msg("source.unreachable", { source: msg("sourceName.psn") }),
      );
      if (!(error instanceof AppError)) console.error("Sincronização da PSN:", error);
      setPsnSyncState(ctx, {
        lastRunAt,
        lastError: { message: run.error, at: new Date().toISOString() },
      });
    } finally {
      run.finishedAt = new Date().toISOString();
    }
  })();
  const record = { run, promise };
  runs.set(ctx.userId, record);
  return record;
}

/** Espera a rodada deste perfil terminar, por até `timeoutMs`, e devolve como ela está. */
export async function waitForPsnSync(
  ctx: ServiceContext,
  timeoutMs: number,
): Promise<PsnSyncRun | null> {
  const record = runsOf(ctx).get(ctx.userId);
  if (!record) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    record.promise,
    new Promise((resolve) => {
      timer = setTimeout(resolve, timeoutMs);
    }),
  ]);
  clearTimeout(timer);
  return { ...record.run };
}

const PSN_SYNC_JOB_INTERVAL_MS = 30 * 60_000;
/** O job pula quem sincronizou há menos disto (folga para o timer atrasar ou adiantar). */
const JOB_MIN_INTERVAL_MS = PSN_SYNC_JOB_INTERVAL_MS - 5 * 60_000;

/**
 * Uma rodada do job: um usuário de cada vez. Sem ela, as horas da PSN só virariam sessão quando
 * alguém clicasse, e dias jogados sem abrir o Zerômetro cairiam todos num dia só.
 */
export async function runPsnSyncJob(db: Db, clock: Clock, deps: PsnSyncDeps): Promise<void> {
  if (!deps.psn.enabled) return;
  for (const userId of psnLinkedUserIds(db)) {
    // A PSN pediu pausa ou a credencial venceu: ninguém mais roda agora.
    if (deps.psn.pausedUntil() || deps.psn.credential.status().problem) return;
    const ctx = createContext(db, clock, "job", userId);
    const state = getPsnSyncState(ctx);
    const elapsed = state ? ctx.now.getTime() - Date.parse(state.lastRunAt) : Infinity;
    if (elapsed >= 0 && elapsed < JOB_MIN_INTERVAL_MS) continue;
    try {
      // oxlint-disable-next-line no-await-in-loop -- um de cada vez, pela fila da PSN
      await runPsnSync(ctx, deps);
    } catch (error) {
      if (!(error instanceof AppError)) {
        console.error(`Sincronização da PSN de meia em meia hora (${userId}):`, error);
      }
    }
  }
}

/** Liga o job (a primeira rodada 2 min depois do boot). Devolve a função que desliga. */
export function startPsnSyncJob(db: Db, clock: Clock, deps: PsnSyncDeps): () => void {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await runPsnSyncJob(db, clock, deps);
    } finally {
      running = false;
    }
  };
  const first = setTimeout(tick, 2 * 60_000);
  const interval = setInterval(tick, PSN_SYNC_JOB_INTERVAL_MS);
  return () => {
    clearTimeout(first);
    clearInterval(interval);
  };
}
