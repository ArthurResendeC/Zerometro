import type { McpServer } from "@modelcontextprotocol/server";
import type { Locale } from "../../../shared/i18n";
import { z } from "zod";
import { gameStatusSchema } from "../../../shared/domain";
import { psnOnlineIdSchema, type PsnSyncRun } from "../../../shared/psn";
import { linkPsnProfile } from "../../services/psn/account";
import { importPsnGames, previewPsnImport } from "../../services/psn/import";
import { getPsnSyncRun, startPsnSync, waitForPsnSync } from "../../services/psn/sync";
import { minutesToHours, readOnly, SYNC_WAIT_MS, type ToolContext, write } from "../lib";
import { mcpText } from "../lib";

export function registerPsnTools(
  server: McpServer,
  { deps, ctx, psnDeps, psnStatus, run, locale }: ToolContext,
) {
  server.registerTool(
    "link_psn",
    {
      title: "Ligar o PSN ID",
      description:
        'Liga o PSN ID (o nome público na PlayStation Network) do usuário ao Zerômetro, para trazer as horas dos jogos de PS4/PS5 e os troféus. Sem senha: o servidor lê o perfil com a conta da PSN dele. Sem online_id, só mostra o que está ligado (enabled false = o admin ainda não ligou a PlayStation no servidor). O perfil precisa mostrar "Jogos" e "Troféus" para "Qualquer um" ou, com "Somente amigos", ser amigo da conta do servidor (serverOnlineId). Trocar de conta zera as bases de horas da PSN. Desconectar é só pelo site (Ajustes → Sincronização). Depois de ligar, use list_psn_import e sync_psn.',
      inputSchema: z.object({
        online_id: psnOnlineIdSchema.optional().describe("O PSN ID; omita para só ver o status"),
      }),
      annotations: { ...write, openWorldHint: true },
    },
    ({ online_id: onlineId }) =>
      run(async () => {
        const scope = ctx();
        if (onlineId) await linkPsnProfile(scope, deps.psn, { onlineId });
        return psnStatus(scope);
      }),
  );

  server.registerTool(
    "sync_psn",
    {
      title: "Sincronizar com a PlayStation",
      description:
        "Traz da conta PSN do usuário (o PSN ID ligado com link_psn) os troféus ganhos, com a data real, e as horas de cada jogo de PS4/PS5 da biblioteca (PS3 e Vita só têm troféus). Roda em segundo plano no servidor, a conta inteira de uma vez: a tool espera até 20s e, se ainda não acabou, devolve status running com o andamento (done/total listas de troféus; a primeira vez pode levar minutos); chame de novo com progress: true para ver o andamento ou o resultado, sem começar outra rodada. Só busca de novo as listas que mudaram. Só adiciona troféus, nunca desmarca; um jogo sem lista ganha a da PlayStation. As horas da PSN ficam à parte (accounts), como as da Steam: só viram o tempo jogado com set_playtime_source accounts, e aí o que cresceu desde a última vez vira sessão no PS4/PS5. O servidor também sincroniza sozinho de meia em meia hora. Perfil privado ou credencial do servidor vencida: a mensagem de erro diz o que fazer.",
      inputSchema: z.object({
        progress: z
          .boolean()
          .default(false)
          .describe("Só ver o andamento ou o resultado da última rodada, sem começar outra"),
      }),
      annotations: { ...write, openWorldHint: true },
    },
    ({ progress }) =>
      run(async () => {
        const scope = ctx();
        if (progress) {
          const last = getPsnSyncRun(scope);
          return last
            ? psnSyncRunSummary(last, locale)
            : { status: null, message: mcpText(locale)("sync.noPsnSince") };
        }
        startPsnSync(scope, psnDeps());
        return psnSyncRunSummary((await waitForPsnSync(scope, SYNC_WAIT_MS))!, locale);
      }),
  );

  server.registerTool(
    "list_psn_import",
    {
      title: "Jogos da PlayStation fora da biblioteca",
      description:
        "Lista os jogos da conta PSN do usuário que ainda não estão na biblioteca (mais jogados primeiro, sem apps como YouTube e Netflix), com o conceptId, as horas na PSN, a plataforma (PS4/PS5), o último dia jogado, o progresso dos troféus e o status sugerido (platina ou 100% → finished; jogou nos últimos 30 dias → playing; parado há mais de um ano → archived; senão paused, ou backlog se nunca jogou). Os ignorados numa importação anterior ficam de fora, a menos que include_ignored. Também diz quantos já estão na biblioteca e os que o IGDB não conhece (esses não dá para importar; se forem jogos, use search_igdb + add_game). Para importar, use import_psn_games com os conceptIds.",
      inputSchema: z.object({
        query: z.string().trim().max(100).optional().describe("Filtra pelo nome"),
        include_ignored: z.boolean().default(false).describe("Incluir os ignorados"),
      }),
      annotations: { ...readOnly, openWorldHint: true },
    },
    ({ query, include_ignored: includeIgnored }) =>
      run(async () => {
        const preview = await previewPsnImport(ctx(), psnDeps());
        const term = query?.toLowerCase();
        const matches = (name: string | null) => !term || (name ?? "").toLowerCase().includes(term);
        return {
          inLibrary: preview.inLibrary,
          ignored: preview.candidates.filter((c) => c.ignored).length,
          games: preview.candidates
            .filter(
              (c) => (includeIgnored || !c.ignored) && (matches(c.name) || matches(c.psnName)),
            )
            .map((c) =>
              Object.assign(
                {
                  conceptId: c.conceptId,
                  name: c.name,
                  hours: minutesToHours(c.minutes),
                  platform: c.platform,
                  lastPlayedOn: c.lastPlayedAt.slice(0, 10),
                  suggestedStatus: c.suggestedStatus,
                },
                c.psnName && { psnName: c.psnName },
                c.trophyProgress !== null && { trophyProgress: c.trophyProgress },
                c.ignored && { ignored: true },
              ),
            ),
          notInIgdb: preview.unmatched.filter((u) => matches(u.name)).map((u) => u.name),
        };
      }),
  );

  server.registerTool(
    "import_psn_games",
    {
      title: "Importar jogos da PlayStation",
      description:
        "Põe na biblioteca jogos da conta PSN do usuário (os conceptIds vêm de list_psn_import). Eles entram com as horas da PSN como tempo jogado (playtimeSource accounts) e na plataforma em que foram jogados; os troféus chegam numa sincronização que começa logo depois (a tool espera até 20s; se não acabar, acompanhe com sync_psn progress: true). Sem status, vale o sugerido. Com status finished, a conclusão da história entra sem data (zerou em algum momento, não hoje). ignore guarda conceptIds que o usuário não quer (somem de list_psn_import). Os que já estão na biblioteca, saíram da conta ou o IGDB não conhece voltam em skipped, com o motivo.",
      inputSchema: z.object({
        games: z
          .array(
            z.object({
              concept_id: z.number().int().positive(),
              status: gameStatusSchema.optional().describe("Omita para usar o sugerido"),
            }),
          )
          .max(500)
          .describe("Os jogos que entram"),
        ignore: z.array(z.number().int().positive()).max(5000).optional(),
      }),
      annotations: { ...write, openWorldHint: true },
    },
    ({ games, ignore }) =>
      run(async () => {
        const scope = ctx();
        const result = await importPsnGames(scope, psnDeps(), {
          games: games.map((g) => ({
            conceptId: g.concept_id,
            ...(g.status && { status: g.status }),
          })),
          ignore: ignore ?? [],
        });
        let trophies: PsnSyncRun | null = null;
        if (result.added.length > 0) {
          startPsnSync(scope, psnDeps());
          trophies = await waitForPsnSync(scope, SYNC_WAIT_MS);
        }
        return {
          added: result.added.map(({ gameId, name, status }) => ({ gameId, name, status })),
          skipped: result.skipped,
          ignored: result.ignored,
          ...(trophies && { trophies: psnSyncRunSummary(trophies, locale) }),
        };
      }),
  );
}

/** A rodada da PlayStation para a IA: o andamento, o erro ou só os jogos em que algo mudou. */
function psnSyncRunSummary(syncRun: PsnSyncRun, locale: Locale) {
  if (syncRun.status === "running") {
    return {
      status: syncRun.status,
      done: syncRun.done,
      total: syncRun.total,
      message: mcpText(locale)("sync.running", { tool: "sync_psn" }),
    };
  }
  if (syncRun.status === "failed" || !syncRun.result) {
    return { status: syncRun.status, error: syncRun.error };
  }
  const result = syncRun.result;
  return {
    status: syncRun.status,
    syncedAt: result.syncedAt,
    newUnlocks: result.newUnlocks,
    games: result.games.map(
      ({ gameId, name, minutes, newUnlocks, sessionMinutes, linkedSet, error }) =>
        Object.assign(
          { gameId, name, psnMinutes: minutes, newUnlocks },
          sessionMinutes > 0 && { sessionMinutes },
          linkedSet && { linkedSet },
          error && { error },
        ),
    ),
  };
}
