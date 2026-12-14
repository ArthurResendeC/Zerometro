import type { McpServer } from "@modelcontextprotocol/server";
import type { Locale } from "../../../shared/i18n";
import { z } from "zod";
import { gameStatusSchema } from "../../../shared/domain";
import { getLibraryItem, resolveLibraryGame } from "../../services/library";
import { importSteamGames, previewSteamImport } from "../../services/steam/import";
import {
  getSteamLibrarySyncRun,
  startSteamLibrarySync,
  syncSteamGame,
  waitForSteamLibrarySync,
} from "../../services/steam/sync";
import type { SteamLibrarySyncRun } from "../../../shared/steam";
import {
  gameRefSchema,
  gameSummary,
  hours,
  readOnly,
  SYNC_WAIT_MS,
  type ToolContext,
  write,
} from "../lib";
import { mcpText } from "../lib";

export function registerSteamTools(
  server: McpServer,
  { ctx, steamDeps, run, locale }: ToolContext,
) {
  server.registerTool(
    "sync_steam",
    {
      title: "Sincronizar com a Steam",
      description:
        "Traz da conta Steam do usuário (o perfil conectado nos Ajustes do site) as conquistas desbloqueadas, com a data real, e o tempo total de cada jogo. Com game: só esse jogo, na hora. Sem game: todos os da biblioteca que estão na conta, em segundo plano no servidor (um jogo de cada vez, no ritmo da Steam): a tool espera até 20s e, se ainda não acabou, devolve status running com o andamento (done/total); chame de novo com progress: true para ver o andamento ou o resultado, sem começar outra rodada. Se a Steam pedir uma pausa por excesso de consultas, a rodada para e a mensagem diz a partir de que horas tentar de novo. Só adiciona desbloqueios, nunca desmarca. Um jogo na conta sem lista de conquistas ganha a da Steam. O tempo da Steam fica guardado à parte (accounts): só vira o tempo jogado se o jogo usar as contas como fonte (set_playtime_source accounts), e aí o que foi jogado na Steam desde a última sincronização vira sessão (source steam, sessionMinutes; sincronizações seguidas com o jogo aberto estendem a mesma sessão, com startedAt/endedAt aproximados), que entra na ofensiva e nas estatísticas, descontado o que o timer ou log_session já registraram. O total da primeira sincronização (ou da importação) não tem data e fica como tempo antes do Zerômetro. O servidor também sincroniza sozinho de meia em meia hora. Se o perfil não estiver conectado ou esconder os jogos, a mensagem de erro diz o que o usuário precisa fazer.",
      inputSchema: z.object({
        game: gameRefSchema.optional().describe("Um jogo só; omita para sincronizar todos"),
        progress: z
          .boolean()
          .default(false)
          .describe("Só ver o andamento ou o resultado do último 'todos', sem começar outro"),
      }),
      annotations: { ...write, openWorldHint: true },
    },
    ({ game, progress }) =>
      run(async () => {
        const scope = ctx();
        if (game !== undefined) {
          const { gameId } = resolveLibraryGame(scope, game);
          const sync = await syncSteamGame(scope, steamDeps(), gameId);
          return { sync, game: gameSummary(getLibraryItem(scope, gameId), locale) };
        }
        if (progress) {
          const last = getSteamLibrarySyncRun(scope);
          return last
            ? librarySyncRunSummary(last, locale)
            : { status: null, message: mcpText(locale)("sync.noLibrarySince") };
        }
        startSteamLibrarySync(scope, steamDeps());
        return librarySyncRunSummary((await waitForSteamLibrarySync(scope, SYNC_WAIT_MS))!, locale);
      }),
  );

  server.registerTool(
    "list_steam_import",
    {
      title: "Jogos da Steam fora da biblioteca",
      description:
        "Lista os jogos da conta Steam do usuário que ainda não estão na biblioteca (mais jogados primeiro), com o appId, as horas na Steam, as horas nas últimas 2 semanas e o status sugerido (jogou nas últimas 2 semanas ou há até 30 dias → playing; senão, backlog). Os que o usuário ignorou numa importação anterior ficam de fora, a menos que include_ignored. Também diz quantos já estão na biblioteca e quais apps o IGDB não conhece (esses não dá para importar; se forem jogos, use search_igdb + add_game). Para importar, use import_steam_games com os appIds.",
      inputSchema: z.object({
        query: z.string().trim().max(100).optional().describe("Filtra pelo nome"),
        include_ignored: z.boolean().default(false).describe("Incluir os ignorados"),
      }),
      annotations: { ...readOnly, openWorldHint: true },
    },
    ({ query, include_ignored: includeIgnored }) =>
      run(async () => {
        const preview = await previewSteamImport(ctx(), steamDeps());
        const term = query?.toLowerCase();
        const matches = (name: string | null) => !term || (name ?? "").toLowerCase().includes(term);
        return {
          inLibrary: preview.inLibrary,
          hidesPlaytime: preview.hidesPlaytime,
          ignored: preview.candidates.filter((c) => c.ignored).length,
          games: preview.candidates
            .filter(
              (c) => (includeIgnored || !c.ignored) && (matches(c.name) || matches(c.steamName)),
            )
            .map((c) =>
              Object.assign(
                {
                  appId: c.appId,
                  name: c.name,
                  hours: hours(c.minutes * 60),
                  suggestedStatus: c.suggestedStatus,
                },
                c.steamName && { steamName: c.steamName },
                c.recentMinutes > 0 && { recentHours: hours(c.recentMinutes * 60) },
                c.ignored && { ignored: true },
              ),
            ),
          notInIgdb: preview.unmatched.filter((u) => matches(u.name)).map((u) => u.name ?? u.appId),
        };
      }),
  );

  server.registerTool(
    "import_steam_games",
    {
      title: "Importar jogos da Steam",
      description:
        "Põe na biblioteca jogos da conta Steam do usuário (os appIds vêm de list_steam_import). Eles entram com o tempo da Steam como tempo jogado (playtimeSource accounts) e com as conquistas já sincronizadas (pode levar alguns segundos por jogo). Sem status, vale o sugerido. Com status finished, a conclusão da história entra sem data (zerou em algum momento, não hoje). ignore guarda appIds que o usuário não quer (somem de list_steam_import). Os que já estão na biblioteca, saíram da conta ou o IGDB não conhece voltam em skipped, com o motivo.",
      inputSchema: z.object({
        games: z
          .array(
            z.object({
              app_id: z.number().int().positive(),
              status: gameStatusSchema.optional().describe("Omita para usar o sugerido"),
            }),
          )
          .max(200)
          .describe("Os jogos que entram"),
        ignore: z.array(z.number().int().positive()).max(2000).optional(),
      }),
      annotations: { ...write, openWorldHint: true },
    },
    ({ games, ignore }) =>
      run(async () => {
        const scope = ctx();
        const result = await importSteamGames(scope, steamDeps(), {
          games: games.map((g) => ({ appId: g.app_id, ...(g.status && { status: g.status }) })),
          ignore,
        });
        const gameIds = result.added.map((a) => a.gameId);
        // As conquistas em segundo plano (centenas de jogos levam minutos no ritmo da Steam).
        let achievementsRun: SteamLibrarySyncRun | null = null;
        if (gameIds.length > 0) {
          startSteamLibrarySync(scope, steamDeps(), { gameIds });
          achievementsRun = await waitForSteamLibrarySync(scope, SYNC_WAIT_MS);
        }
        const sync = achievementsRun?.status === "done" ? achievementsRun.result : null;
        const byGame = new Map(sync?.games.map((g) => [g.gameId, g]));
        return {
          added: result.added.map(({ gameId, name, status }) => {
            const synced = byGame.get(gameId);
            return Object.assign(
              {
                gameId,
                name,
                status,
                steamMinutes: synced?.steamMinutes ?? null,
                newUnlocks: synced?.newUnlocks ?? 0,
              },
              synced?.error && { error: synced.error },
            );
          }),
          skipped: result.skipped,
          ignored: result.ignored,
          ...(achievementsRun &&
            achievementsRun.status !== "done" && {
              achievements: {
                status: achievementsRun.status,
                done: achievementsRun.done,
                total: achievementsRun.total,
                ...(achievementsRun.error
                  ? { error: achievementsRun.error }
                  : {
                      message: mcpText(locale)("sync.achievementsArriving", { tool: "sync_steam" }),
                    }),
              },
            }),
        };
      }),
  );
}

/** O "Sincronizar tudo" para a IA: o andamento, o erro ou só os jogos que têm o que contar. */
function librarySyncRunSummary(syncRun: SteamLibrarySyncRun, locale: Locale) {
  if (syncRun.status === "running") {
    return {
      status: syncRun.status,
      done: syncRun.done,
      total: syncRun.total,
      message: mcpText(locale)("sync.running", { tool: "sync_steam" }),
    };
  }
  if (syncRun.status === "failed" || !syncRun.result) {
    return {
      status: syncRun.status,
      done: syncRun.done,
      total: syncRun.total,
      error: syncRun.error,
    };
  }
  const result = syncRun.result;
  return {
    status: syncRun.status,
    syncedAt: result.syncedAt,
    newUnlocks: result.newUnlocks,
    games: result.games
      .filter((g) => g.owned || g.newUnlocks > 0 || g.error)
      .map(({ gameId, name, steamMinutes, newUnlocks, sessionMinutes, linkedSet, error }) =>
        Object.assign(
          { gameId, name, steamMinutes, newUnlocks },
          sessionMinutes > 0 && { sessionMinutes },
          linkedSet && { linkedSet },
          error && { error },
        ),
      ),
  };
}
