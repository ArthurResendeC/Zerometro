import type { McpServer } from "@modelcontextprotocol/server";
import type { Locale } from "../../../shared/i18n";
import { z } from "zod";
import { isoDateSchema } from "../../../shared/dates";
import { feedKeys, feedTitle } from "../../../shared/feeds";
import { genreLabel } from "../../../shared/genres";
import { recapImageFormats, recapPeriods } from "../../../shared/recap";
import { recapSlideIds, recapSlides } from "../../../shared/recap-slides";
import { profileTitle } from "../../../shared/recap-text";
import { sessionLengthBuckets } from "../../../shared/stats";
import { timelinePauses } from "../../../shared/timeline";
import { formatBrl } from "../../../shared/money";
import { listLibrary, resolveLibraryGame } from "../../services/library";
import { getStreakMinMinutes } from "../../services/instance-settings";
import { getWallet } from "../../services/economy";
import { getRecap } from "../../services/recap";
import { getYearRecap } from "../../services/year-recap";
import { setYearAward } from "../../services/year-awards";
import { recapImageTheme, renderRecapImage } from "../../services/recap-image/api";
import {
  getHeatmap,
  getPeriodBreakdown,
  getRecords,
  getRhythm,
  getStats,
} from "../../services/stats";
import { getTimeline } from "../../services/timeline";
import { getPurchaseStats } from "../../services/purchases";
import type { PurchaseStats } from "../../../shared/purchases";
import { gameRefSchema, json, readOnly, reais, type ToolContext, write } from "../lib";
import { mcpText } from "../lib";

export function registerStatsTools(server: McpServer, { deps, ctx, run, locale }: ToolContext) {
  server.registerTool(
    "get_feeds",
    {
      title: "Listas do IGDB (bem avaliados, em alta, próximos)",
      description:
        'As listas da tela inicial, atualizadas 1x por dia a partir do IGDB: top_rated (lançamentos dos últimos meses com melhor nota da crítica), trending (lançados no último ano que mais gente quer jogar no IGDB) e upcoming (próximos lançamentos por expectativa). Cada jogo diz se já está na biblioteca do usuário. Ex.: "o que está em alta?", "o que lança em breve?". Para adicionar um, use add_game com o igdbId.',
      inputSchema: z.object({
        list: z.enum(feedKeys).optional().describe("Só uma das listas; omita para todas"),
        limit: z.number().int().min(1).max(20).default(10).describe("Jogos por lista"),
      }),
      annotations: readOnly,
    },
    ({ list, limit }) =>
      run(async () => {
        const inLibrary = new Map(listLibrary(ctx()).map((item) => [item.igdbId, item]));
        const feeds = (await deps.feeds.getFeeds()).filter((f) => !list || f.key === list);
        return {
          lists: feeds.map((feed) => ({
            list: feed.key,
            title: feedTitle(feed.key, locale),
            updatedAt: feed.updatedAt,
            games: feed.games.slice(0, limit).map((game) => {
              const entry = inLibrary.get(game.igdbId);
              return {
                igdbId: game.igdbId,
                name: game.name,
                releaseDate: game.releaseDate,
                releasePrecision: game.releasePrecision,
                criticRating: game.criticRating,
                hypes: game.hypes,
                genres: game.genres,
                platforms: game.platforms,
                inLibrary: entry ? { gameId: entry.gameId, status: entry.status } : null,
              };
            }),
          })),
        };
      }),
  );

  server.registerTool(
    "get_stats",
    {
      title: "Estatísticas",
      description:
        "Ofensiva (dias seguidos jogando o mínimo diário) atual e recorde, minutos jogados hoje e na semana, médias dos últimos 30 dias e por semana, e os jogos mais jogados no último mês. Para um ano ou os últimos 12 meses (gêneros, horários, recordes, zerados), use get_period_stats.",
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    () =>
      run(() => {
        const scope = ctx();
        const { weeks: _weeks, ...stats } = getStats(scope, {
          today: scope.today,
          streakMinMinutes: getStreakMinMinutes(scope.db),
        });
        return stats;
      }),
  );

  server.registerTool(
    "get_wallet",
    {
      title: "Carteira de moedas",
      description:
        "Saldo de moedas e os lançamentos mais recentes. Moedas vêm de horas jogadas (10 por hora, até 6h por dia) e de conquistas da Steam sincronizadas (5 a 50 pela raridade), só a partir do cadastro do perfil. Servem para comprar temas e sons na loja do site.",
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    () => run(() => getWallet(ctx())),
  );

  server.registerTool(
    "get_period_stats",
    {
      title: "Estatísticas de um período",
      description:
        "Estatísticas dos últimos 12 meses (padrão) ou de um ano: total jogado e dias jogados, gêneros e jogos mais jogados, média por dia da semana (0 = segunda), minutos por hora do dia (só sessões de timer), sessões por faixa de duração, recordes (maior sessão, melhor dia e semana), zerados no período e o ritmo comparado ao tempo da história no IGDB (paceRatio 1.2 = 20% a mais).",
      inputSchema: z.object({
        year: z
          .number()
          .int()
          .min(2000)
          .max(2100)
          .optional()
          .describe("Ano de calendário; sem ano, os últimos 12 meses"),
      }),
      annotations: readOnly,
    },
    ({ year }) =>
      run(() => {
        const scope = ctx();
        const { today, timeZone } = scope;
        const heatmap = getHeatmap(scope, {
          today,
          streakMinMinutes: getStreakMinMinutes(scope.db),
          year,
        });
        const breakdown = getPeriodBreakdown(scope, { today, year });
        const rhythm = getRhythm(scope, { today, timeZone, year });
        const records = getRecords(scope, { today, year });
        const purchases = getPurchaseStats(scope, { today, year });
        return {
          today,
          from: heatmap.from,
          to: heatmap.to,
          yearsWithData: heatmap.years,
          totalMinutes: heatmap.totalMinutes,
          playedDays: heatmap.playedDays,
          genres: breakdown.genres.map(({ genre, minutes, games }) => ({
            genre: genreLabel(genre, locale),
            minutes,
            games,
          })),
          topGames: breakdown.games,
          weekdays: rhythm.weekdays,
          // Só as horas com tempo, para não ocupar contexto à toa.
          hours: rhythm.hours.filter((h) => h.minutes > 0),
          timerSessions: rhythm.timerSessions,
          sessionLengths: sessionLengthBuckets.map(({ min, max }, i) => ({
            minMinutes: min,
            maxMinutes: max,
            sessions: rhythm.sessionLengths[i] ?? 0,
          })),
          sessions: rhythm.sessions,
          medianSessionMinutes: rhythm.medianSessionMinutes,
          longestSession: records.longestSession,
          bestDay: records.bestDay,
          bestWeek: records.bestWeek,
          /** Jogos com conclusão no período (replays e 100% contados à parte). */
          finishedSummary: records.finishedSummary,
          finished: records.finished,
          finishedByMonth: records.finishedByMonth.filter((m) => m.count > 0),
          paceRatio: records.paceRatio,
          /**
           * Comprei × zerei no período (pela data da compra; zerados = primeira vez) e o custo
           * por hora de todas as compras com preço. Valores em reais.
           */
          purchases: purchasesSummary(purchases, locale),
        };
      }),
  );

  server.registerTool(
    "get_timeline",
    {
      title: "Linha do tempo",
      description:
        'Quando joguei cada jogo nos últimos 12 meses (padrão) ou num ano: os trechos contínuos de jogo (from/to, minutos e dias jogados), as pausas de mais de 14 dias sem jogar entre eles e as conclusões. startedBefore/continuesAfter = o trecho atravessa a borda do período. Ex.: "quando eu larguei o Persona?", "em que jogos eu voltei depois de uma pausa?", "o que eu joguei em março?".',
      inputSchema: z.object({
        year: z
          .number()
          .int()
          .min(2000)
          .max(2100)
          .optional()
          .describe("Ano de calendário; sem ano, os últimos 12 meses"),
      }),
      annotations: readOnly,
    },
    ({ year }) =>
      run(() => {
        const scope = ctx();
        const timeline = getTimeline(scope, { today: scope.today, year });
        return {
          ...timeline,
          games: timeline.games.map((game) => ({
            gameId: game.gameId,
            igdbId: game.igdbId,
            name: game.name,
            status: game.status,
            statusLabel: mcpText(locale)(`status.${game.status}`),
            minutes: game.minutes,
            spans: game.spans,
            pauses: timelinePauses(game.spans),
            completions: game.completions.map(({ completedOn, type }) => ({
              completedOn,
              type,
              typeLabel: mcpText(locale)(`completion.${type}`),
            })),
          })),
        };
      }),
  );

  server.registerTool(
    "get_recap",
    {
      title: "Recap da semana ou do mês",
      description:
        "Resumo estilo retrospectiva de uma semana (segunda a domingo) ou de um mês: total jogado comparado ao período anterior (previousMinutes), minutos por dia, top 5 jogos e gêneros, estreias (primeira vez jogando) e retornos (voltou depois de 30+ dias), melhor dia, maior sessão, zerados, conquistas (com a mais rara) e o perfil de horário. Sem data, o último período fechado (semana passada ou mês passado). Com image: true, também devolve a imagem PNG para compartilhar: a geral (stories 9:16 ou paisagem 16:9) ou, com slide, a de um slide do recap (stories), no tema que o usuário escolheu no app.",
      inputSchema: z.object({
        period: z.enum(recapPeriods).describe("week (segunda a domingo) ou month"),
        date: isoDateSchema
          .optional()
          .describe("Qualquer dia do período (YYYY-MM-DD); sem data, o último período fechado"),
        image: z.boolean().optional().describe("Também devolver a imagem PNG do recap"),
        format: z
          .enum(recapImageFormats)
          .optional()
          .describe("Formato da imagem: story (9:16, padrão) ou wide (16:9)"),
        slide: z
          .enum(recapSlideIds)
          .optional()
          .describe(
            "Imagem de um slide só (sempre 9:16): intro, games, genres, discoveries, moments, profile, trophies, summary ou empty. Só os que têm dados no período existem",
          ),
      }),
      annotations: readOnly,
    },
    async ({ period, date, image, format, slide }) => {
      const scope = ctx();
      const recap = getRecap(scope, { today: scope.today, timeZone: scope.timeZone, period, date });
      const result = json({
        ...recap,
        topGenres: recap.topGenres.map((g) => ({ ...g, genre: genreLabel(g.genre, locale) })),
        profile: { ...recap.profile, title: profileTitle(recap.profile) },
      });
      if (!image) return result;
      const slides = recapSlides(recap);
      if (slide && !slides.includes(slide)) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: mcpText(locale)("recap.slideNotFound", {
                slide,
                slides: slides.join(", "),
              }),
            },
          ],
        };
      }
      const png = await renderRecapImage(deps.recapImages, recap, {
        format: format ?? "story",
        slide,
        theme: recapImageTheme(scope),
      });
      return {
        content: [
          ...result.content,
          {
            type: "image" as const,
            data: Buffer.from(png).toString("base64"),
            mimeType: "image/png",
          },
        ],
      };
    },
  );

  server.registerTool(
    "get_year_recap",
    {
      title: "Retrospectiva do ano",
      description:
        'A retrospectiva de um ano ("como foi meu 2026?"): total jogado comparado ao ano anterior, minutos por mês, o melhor mês e o dia da semana favorito (0 = segunda), dias jogados e a maior sequência, top 10 jogos, gêneros e plataformas, estreias e retornos, o primeiro jogo do ano e o mais antigo, recordes, zerados (por mês e o mais rápido contra o tempo da história no IGDB), as notas dadas no ano, compras (em reais), conquistas, moedas ganhas, os candidatos ao jogo do ano e o jogo do ano já eleito (award). O ano atual abre em 1º de dezembro; sem ano, o mais recente aberto. O quiz e o mata-mata ficam no site.',
      inputSchema: z.object({
        year: z.number().int().min(2000).max(2100).optional().describe("Sem ano, o mais recente"),
      }),
      annotations: readOnly,
    },
    ({ year }) =>
      run(() => {
        const scope = ctx();
        const {
          quiz: _quiz,
          seed: _seed,
          purchases,
          ...recap
        } = getYearRecap(scope, { today: scope.today, timeZone: scope.timeZone, year });
        return {
          ...recap,
          topGenres: recap.topGenres.map((g) => ({ ...g, genre: genreLabel(g.genre, locale) })),
          profile: { ...recap.profile, title: profileTitle(recap.profile) },
          purchases: {
            ...purchases,
            spent: reais(purchases.spentCents),
            spentLabel: formatBrl(purchases.spentCents, locale),
          },
        };
      }),
  );

  server.registerTool(
    "set_game_of_year",
    {
      title: "Eleger o jogo do ano",
      description:
        'Elege (ou troca) o jogo do ano do usuário ("meu jogo do ano de 2026 é o Hades"). Só vale um dos candidatos do ano (os mais jogados e os zerados no ano; veja candidates em get_year_recap) e um ano com a retrospectiva aberta. No site a escolha é um mata-mata; aqui, direto.',
      inputSchema: z.object({
        year: z.number().int().min(2000).max(2100).describe("O ano"),
        game: gameRefSchema,
      }),
      annotations: write,
    },
    ({ year, game }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        return setYearAward(scope, { year, gameId });
      }),
  );
}

/** Comprei × zerei e custo por hora, em reais, sem capas nem ids do IGDB. */
function purchasesSummary(stats: PurchaseStats, locale: Locale) {
  return {
    hasPurchases: stats.hasPurchases,
    bought: stats.bought,
    viaSubscription: stats.viaSubscription,
    spent: reais(stats.spentCents),
    spentLabel: formatBrl(stats.spentCents, locale),
    finishedFirstTime: stats.finished,
    byMonth: stats.byMonth
      .filter((m) => m.bought > 0 || m.finished > 0)
      .map(({ month, bought, finished, spentCents }) => ({
        month,
        bought,
        finished,
        spent: reais(spentCents),
      })),
    /** Do mais barato por hora para o mais caro (só com 1h+ jogada). */
    costPerHour: stats.costPerHour.map((game) => ({
      gameId: game.gameId,
      name: game.name,
      price: reais(game.pricePaidCents),
      minutesPlayed: game.minutesPlayed,
      perHour: reais(game.centsPerHour),
      perHourLabel: `${formatBrl(game.centsPerHour, locale)}/h`,
    })),
    averagePerHour: stats.averageCentsPerHour === null ? null : reais(stats.averageCentsPerHour),
    /** Comprados e ainda nunca jogados (de qualquer data). */
    unplayed: stats.unplayed.map((game) => ({
      gameId: game.gameId,
      name: game.name,
      acquiredOn: game.acquiredOn,
      price: game.pricePaidCents === null ? null : reais(game.pricePaidCents),
    })),
    unplayedTotal: reais(stats.unplayedCents),
  };
}
