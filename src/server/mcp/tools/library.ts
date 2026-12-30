import type { McpServer } from "@modelcontextprotocol/server";
import type { Locale } from "../../../shared/i18n";
import { z } from "zod";
import { addDays, isoDateSchema } from "../../../shared/dates";
import { MAX_GOAL_MINUTES, progressGoals } from "../../../shared/completions";
import {
  completionTypeSchema,
  gameStatusSchema,
  playtimeSourceSchema,
} from "../../../shared/domain";
import {
  librarySortSchema,
  priorMinutesSchema,
  sortDirectionSchema,
  sortLibraryItems,
} from "../../../shared/library";
import {
  availableTimeSchema,
  moodSchema,
  pickSuggestion,
  type Suggestion,
  suggestGames,
} from "../../../shared/suggest";
import { MAX_PRICE_CENTS, reaisToCents } from "../../../shared/money";
import { ValidationError } from "../../errors";
import { listGameAchievements } from "../../services/achievements";
import { listCompletions } from "../../services/completions";
import {
  addToLibrary,
  listLibrary,
  listQueue,
  moveInQueue,
  resolveLibraryGame,
  updateLibraryEntry,
} from "../../services/library";
import { getBacklogForecast } from "../../services/forecast";
import {
  type BacklogForecast,
  DEFAULT_FORECAST_STATUSES,
  forecastStatusSchema,
  WEEKEND_WEIGHT_MAX,
  WEEKEND_WEIGHT_MIN,
} from "../../../shared/forecast";
import { formatMinutes } from "../../../shared/format";
import { listObjectives } from "../../services/objectives";
import { listSessions } from "../../services/sessions";
import { getLatestRating } from "../../services/ratings";
import {
  completionSummary,
  gameRefSchema,
  gameSummary,
  hours,
  objectiveSummary,
  ratingSummary,
  readOnly,
  setSummary,
  type ToolContext,
  write,
} from "../lib";
import { mcpText } from "../lib";
import { msg } from "../../../shared/i18n";

export function registerLibraryTools(server: McpServer, { deps, ctx, run, locale }: ToolContext) {
  server.registerTool(
    "search_igdb",
    {
      title: "Buscar jogo no IGDB",
      description:
        'Busca jogos no catálogo do IGDB (não na biblioteca). Use para achar o igdbId certo antes de adicionar um jogo, inclusive a edição (remaster, port). Ex.: query "ocarina of time".',
      inputSchema: z.object({
        query: z.string().trim().min(2).describe("Nome do jogo"),
        limit: z.number().int().min(1).max(20).default(10),
      }),
      annotations: { ...readOnly, openWorldHint: true },
    },
    ({ query, limit }) => run(async () => ({ results: await deps.igdb.searchGames(query, limit) })),
  );

  server.registerTool(
    "list_library",
    {
      title: "Listar biblioteca",
      description:
        'Lista os jogos da biblioteca do usuário, com status, conclusões (zerado, 100%), tempo jogado e progresso estimado. Filtre por status (playing = jogando, endless = sem fim (multiplayer, live service: não se zera), finished = zerado e parado, backlog = próximos, wishlist = desejos, paused, dropped, archived = arquivado: parado há anos, nem pausa nem desistência), por display_state "postgame" (jogando um jogo já zerado) e/ou parte do nome. Ordene com sort: last_session (última sessão), started_at (quando começou a jogar; sem data de início, a primeira sessão) ou rating (nota do usuário); quem não tem o valor fica no fim.',
      inputSchema: z.object({
        status: gameStatusSchema.optional(),
        display_state: z
          .literal("postgame")
          .optional()
          .describe("Só os jogos em pós-jogo (jogando e já zerados)"),
        query: z.string().trim().max(100).optional().describe("Parte do nome"),
        sort: librarySortSchema
          .optional()
          .describe("Critério de ordenação (sem: jogados recentemente primeiro)"),
        order: sortDirectionSchema
          .optional()
          .describe("desc (padrão): mais recente/maior nota primeiro; asc: o contrário"),
      }),
      annotations: readOnly,
    },
    ({ status, display_state, query, sort, order }) =>
      run(() => {
        const items = listLibrary(ctx(), { status, displayState: display_state, q: query });
        return {
          games: (sort ? sortLibraryItems(items, sort, order) : items).map((x) =>
            gameSummary(x, locale),
          ),
        };
      }),
  );

  server.registerTool(
    "get_game",
    {
      title: "Detalhes de um jogo",
      description:
        'Detalhes de um jogo da biblioteca: status, "onde parei" (lastNote: a nota da última sessão anotada, com o dia; use para lembrar o usuário de onde ele parou), conclusões (história, extras, 100%, com datas e ids), objetivos (com ids e progresso), tempos para zerar (IGDB), total jogado, progresso, nota, anotações e as últimas sessões. Aceita id ou nome; se o nome for ambíguo, devolve as opções.',
      inputSchema: z.object({ game: gameRefSchema }),
      annotations: readOnly,
    },
    ({ game }) =>
      run(() => {
        const scope = ctx();
        const item = resolveLibraryGame(scope, game);
        return {
          ...gameSummary(item, locale),
          genres: item.genres,
          platforms: item.platforms,
          notes: item.notes,
          timeToBeatHours: item.timeToBeat && {
            main: hours(item.timeToBeat.mainSec),
            mainPlusExtras: hours(item.timeToBeat.extraSec),
            completionist: hours(item.timeToBeat.completeSec),
          },
          sessionsCount: item.sessionsCount,
          /** Avaliação atual (a mais recente), com as notas por critério; null sem avaliação. */
          latestRating: ratingSummary(getLatestRating(scope, item.gameId), locale),
          completions: listCompletions(scope, item.gameId).map((x) => completionSummary(x, locale)),
          objectives: listObjectives(scope, item.gameId).map(objectiveSummary),
          achievementSets: listGameAchievements(scope, deps.achievements, item.gameId).sets.map(
            (set) => setSummary(set, locale),
          ),
          recentSessions: listSessions(scope, { gameId: item.gameId, limit: 10 }).map(
            ({ id, playedOn, minutes, nextDayMinutes, source, note }) => ({
              id,
              playedOn,
              minutes,
              nextDayMinutes,
              source,
              note,
            }),
          ),
        };
      }),
  );

  server.registerTool(
    "suggest_next",
    {
      title: "O que jogar agora?",
      description:
        'Sugere o que jogar agora entre os jogos em andamento, os próximos e os pausados, pelo tempo disponível e pelo clima, com os motivos ("dá para zerar hoje: faltam ~40min", "você parou em: Palácio 3"). Ex.: "tenho meia hora, o que eu jogo?" (available: "short"), "quero algo leve" (mood: "leve"), "o que jogo com meu amigo?" (mood: "coop", só jogos com coop). Com random: true, sorteia um (as melhores saem mais). Para começar, chame start_session com o jogo escolhido.',
      inputSchema: z.object({
        available: availableTimeSchema
          .optional()
          .describe("short = ~30 min; medium = 1–2h; long = a tarde toda"),
        mood: moodSchema
          .optional()
          .describe("curto, leve, historia, desafio ou coop (coop filtra; os outros pontuam)"),
        platform: z
          .string()
          .trim()
          .min(1)
          .optional()
          .describe(
            'Só jogos que rodam nessa plataforma (ex.: "PC", "Switch"); um jogo emulado conta onde é emulado (Switch emulado no PC → "PC")',
          ),
        random: z.boolean().optional().describe("Sorteia 1 entre as 8 melhores"),
      }),
      annotations: readOnly,
    },
    ({ available, mood, platform, random }) =>
      run(() => {
        const scope = ctx();
        const { top, pool } = suggestGames(listLibrary(scope), {
          available,
          mood,
          platform,
          today: scope.today,
        });
        if (random) {
          const picked = pickSuggestion(pool);
          return { picked: picked && suggestionSummary(picked, locale), poolSize: pool.length };
        }
        return { suggestions: top.map((x) => suggestionSummary(x, locale)) };
      }),
  );

  server.registerTool(
    "forecast_backlog",
    {
      title: "Previsão do backlog",
      description:
        'Quanto falta para zerar os jogos em andamento e a fila de Próximos (e, se pedir, os Pausados) e quando termina no ritmo das últimas 8 semanas ("quando eu termino meu backlog?", "no meu ritmo, quando zero o que estou jogando?"). A data final vem com uma faixa (otimista/pessimista, pelas semanas boas e fracas) e cada jogo tem a sua: os em andamento seguem a fatia de tempo que tiveram nas últimas 4 semanas e, quando um termina, entra o próximo da fila (a ordem de set_queue_position). O tempo de jogos Sem fim (multiplayer) fica fora do ritmo: endless diz quanto vai para eles e withoutEndless, quando terminaria deixando-os de lado; comente isso com o usuário. Com deadline ou days ("quero zerar em 15 dias"), monta o plano: minutos por dia útil e por dia de fim de semana (o fim de semana vale weekendWeight dias úteis; sem ele, o padrão do histórico do usuário), quanto isso é do ritmo atual (intensity) e se é realista (level). Se for puxado, sugira tirar jogos (exclude), mirar só a história (goal: "main") ou um prazo maior. Jogos sem tempo do IGDB nem meta em horas ficam em unknown: sugira set_progress_goal com hours.',
      inputSchema: z.object({
        statuses: z
          .array(forecastStatusSchema)
          .min(1)
          .optional()
          .describe("Quais status entram (padrão: playing e backlog); paused entra depois da fila"),
        deadline: isoDateSchema
          .optional()
          .describe("Quero zerar até (YYYY-MM-DD, hoje ou depois): monta o plano"),
        days: z
          .number()
          .int()
          .min(1)
          .max(3650)
          .optional()
          .describe("Quero zerar em N dias (contando hoje); alternativa a deadline"),
        weekendWeight: z
          .number()
          .min(WEEKEND_WEIGHT_MIN)
          .max(WEEKEND_WEIGHT_MAX)
          .optional()
          .describe(
            "No plano, quantos dias úteis vale um dia de sábado ou domingo (ex.: 2 = o dobro); padrão: o do histórico",
          ),
        goal: completionTypeSchema
          .optional()
          .describe(
            "Mesma meta para todos (main = só a história); sem ela, a meta de cada jogo. Metas em horas ficam",
          ),
        exclude: z
          .array(gameRefSchema)
          .optional()
          .describe('Jogos fora da conta ("e se eu largar o X?")'),
      }),
      annotations: readOnly,
    },
    ({ statuses, deadline, days, weekendWeight, goal, exclude }) =>
      run(() => {
        const scope = ctx();
        if (deadline && days) throw new ValidationError(msg("forecast.deadlineOrDays"));
        const forecast = getBacklogForecast(scope, {
          today: scope.today,
          statuses: statuses ?? DEFAULT_FORECAST_STATUSES,
          deadline: deadline ?? (days ? addDays(scope.today, days - 1) : undefined),
          weekendWeight,
          goal,
          exclude: exclude?.map((ref) => resolveLibraryGame(scope, ref).gameId),
        });
        return forecastSummary(forecast, locale);
      }),
  );

  server.registerTool(
    "set_queue_position",
    {
      title: "Ordem da fila de Próximos",
      description:
        'Muda a posição de um jogo na fila de Próximos ("o próximo que vou jogar é o Hollow Knight", "joga o Celeste pro fim da fila"). position 1 = o próximo; maior que a fila = o fim. Só jogos com status backlog (Próximos) estão na fila: para pôr um jogo nela, set_status backlog antes (entra no fim). A fila decide a ordem em que os Próximos entram na previsão (forecast_backlog). Devolve a fila na ordem nova.',
      inputSchema: z.object({
        game: gameRefSchema,
        position: z.number().int().min(1).describe("1 = o próximo a jogar"),
      }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, position }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        const queue = moveInQueue(scope, gameId, position);
        return {
          queue: queue.map((item, i) => ({
            position: i + 1,
            gameId: item.gameId,
            name: item.name,
          })),
        };
      }),
  );

  server.registerTool(
    "get_queue",
    {
      title: "Fila de Próximos",
      description:
        "A fila de Próximos na ordem escolhida (1 = o próximo a jogar). Para mudar, set_queue_position.",
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    () =>
      run(() => ({
        queue: listQueue(ctx()).map((item, i) => ({
          position: i + 1,
          gameId: item.gameId,
          name: item.name,
          minutesPlayed: item.minutesPlayed,
        })),
      })),
  );

  server.registerTool(
    "add_game",
    {
      title: "Adicionar jogo",
      description:
        "Adiciona um jogo do IGDB à biblioteca. Use search_igdb antes para achar o igdbId (confirme com o usuário se houver várias edições). Status: backlog (próximos), wishlist (desejos), playing (jogando), endless (sem fim: multiplayer, live service, jogos que não se zeram), finished (zerado), paused, dropped, archived (arquivado: parado há anos). Com finished, a conclusão da história entra sem data (zerou em algum momento); se o usuário zerou hoje ou lembra o dia, adicione com outro status e use mark_completed com move_to_finished. Erro se o jogo já estiver na biblioteca.",
      inputSchema: z.object({
        igdbId: z.number().int().positive().describe("Id do jogo no IGDB (de search_igdb)"),
        status: gameStatusSchema.default("backlog"),
        platformPlayed: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .optional()
          .describe('Plataforma em que vai jogar (ex.: "PS5", "Switch", "PC")'),
        emulatedOn: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .optional()
          .describe(
            'Onde emula, se for emulado (ex.: "PC", "Android", "Steam Deck"); platformPlayed continua sendo o console do jogo',
          ),
        priorMinutes: priorMinutesSchema
          .optional()
          .describe(
            'Minutos já jogados antes de usar o Zerômetro (ex.: "já tenho 39h" → 2340). Veja set_prior_playtime.',
          ),
      }),
      annotations: { ...write, openWorldHint: true },
    },
    ({ igdbId, status, platformPlayed, emulatedOn, priorMinutes }) =>
      run(async () =>
        gameSummary(
          await addToLibrary(ctx(), deps.igdb, {
            igdbId,
            status,
            platformPlayed,
            emulatedOn,
            priorMinutes,
          }),
          locale,
        ),
      ),
  );

  server.registerTool(
    "set_platform",
    {
      title: "Plataforma e emulação",
      description:
        'Define em que plataforma o usuário joga um jogo da biblioteca e se é emulado ("estou jogando o Zelda emulado no PC", "joguei o Persona no PS5"). platform é o console da versão jogada (Switch, PS5, PC…); emulatedOn é onde roda a emulação (PC, Android, Steam Deck ou outro texto). Campo omitido fica como está; null apaga (emulatedOn null = nativo).',
      inputSchema: z
        .object({
          game: gameRefSchema,
          platform: z.string().trim().min(1).max(50).nullable().optional(),
          emulatedOn: z.string().trim().min(1).max(50).nullable().optional(),
        })
        .refine(
          ({ platform, emulatedOn }) => platform !== undefined || emulatedOn !== undefined,
          "Informe platform e/ou emulatedOn",
        ),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, platform, emulatedOn }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        const { item } = updateLibraryEntry(scope, gameId, {
          ...(platform !== undefined && { platformPlayed: platform }),
          ...(emulatedOn !== undefined && { emulatedOn }),
        });
        return gameSummary(item, locale);
      }),
  );

  server.registerTool(
    "set_prior_playtime",
    {
      title: "Tempo jogado antes do Zerômetro",
      description:
        'Define quanto o usuário jogou de um jogo antes de começar a registrar no Zerômetro ("já tenho 39h de Witcher 3"). Substitui o valor anterior (não soma). Esse tempo não tem data: entra no total e no progresso do jogo, mas não nas estatísticas (ofensiva, médias, semanas, mais jogados). Para tempo jogado num dia específico, use log_session. Se o jogo usa o tempo das contas ligadas (playtimeSource accounts), este valor fica guardado mas só conta quando voltar para as sessões (set_playtime_source); para somar ao tempo das contas, use set_outside_playtime.',
      inputSchema: z.object({
        game: gameRefSchema,
        minutes: priorMinutesSchema.describe("Total de minutos jogados antes (0 para limpar)"),
      }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, minutes }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        return gameSummary(
          updateLibraryEntry(scope, gameId, { priorMinutes: minutes }).item,
          locale,
        );
      }),
  );

  server.registerTool(
    "set_outside_playtime",
    {
      title: "Tempo jogado em outra plataforma",
      description:
        'Define quanto o usuário jogou de um jogo fora das contas ligadas, para somar ao total da Steam/PlayStation ("joguei 26h30 em outra plataforma antes de comprar na Steam"). Substitui o valor anterior (não soma). Só conta nos jogos que usam o tempo das contas (playtimeSource accounts); nos de sessões, use set_prior_playtime. Esse tempo não tem data: entra no total e no progresso, mas não na ofensiva nem nas médias. Não inclua sessões já registradas aqui.',
      inputSchema: z.object({
        game: gameRefSchema,
        minutes: priorMinutesSchema.describe(
          "Total de minutos jogados em outra plataforma (0 para limpar)",
        ),
      }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, minutes }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        return gameSummary(
          updateLibraryEntry(scope, gameId, { outsideMinutes: minutes }).item,
          locale,
        );
      }),
  );

  server.registerTool(
    "set_purchase",
    {
      title: "Compra de um jogo",
      description:
        'Registra quando, onde e por quanto o usuário comprou um jogo da biblioteca ("comprei o Hades na Steam por 47,49 ontem", "peguei o Hi-Fi Rush no Game Pass"). Alimenta o comprei × zerei e o custo por hora (get_period_stats → purchases). Campo omitido fica como está; null apaga. Jogo de assinatura (viaSubscription true) não tem preço: marcar a assinatura apaga o preço, e informar preço num jogo de assinatura é erro. O preço é dado pessoal: não entra no recap.',
      inputSchema: z
        .object({
          game: gameRefSchema,
          acquiredOn: isoDateSchema
            .nullable()
            .optional()
            .describe("Dia da compra ou do resgate (YYYY-MM-DD), nunca no futuro"),
          price: z
            .number()
            .min(0)
            .max(MAX_PRICE_CENTS / 100)
            .nullable()
            .optional()
            .describe("Preço pago em reais (ex.: 47.49; 0 = de graça)"),
          store: z
            .string()
            .trim()
            .min(1)
            .max(50)
            .nullable()
            .optional()
            .describe("Loja ou serviço (Steam, Nuuvem, eShop, PlayStation Store, Game Pass…)"),
          viaSubscription: z
            .boolean()
            .optional()
            .describe("Veio de assinatura (Game Pass, PS Plus…): fica fora do custo por hora"),
        })
        .refine(
          ({ game: _game, ...fields }) => Object.values(fields).some((v) => v !== undefined),
          "Informe pelo menos um campo da compra",
        ),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, acquiredOn, price, store, viaSubscription }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        const { item } = updateLibraryEntry(scope, gameId, {
          ...(acquiredOn !== undefined && { acquiredOn }),
          ...(price !== undefined && {
            pricePaidCents: price === null ? null : reaisToCents(price),
          }),
          ...(store !== undefined && { store }),
          ...(viaSubscription !== undefined && { viaSubscription }),
        });
        return gameSummary(item, locale);
      }),
  );

  server.registerTool(
    "set_status",
    {
      title: "Mudar status",
      description:
        'Muda o status de um jogo da biblioteca ("larguei Y", "vou jogar Z depois", "terminei e parei de jogar X"). playing e endless (sem fim: multiplayer, live service, que não se zera nem está pausado ou abandonado) preenchem a data de início se vazia; finished preenche a data de término (hoje, ou finishedAt) e, se o jogo não tiver nenhuma conclusão, registra a da história nessa data; sair de finished não apaga conclusões. Para registrar que zerou (inclusive extras/100% ou continuando a jogar), prefira mark_completed. Datas no formato YYYY-MM-DD, nunca no futuro.',
      inputSchema: z.object({
        game: gameRefSchema,
        status: gameStatusSchema,
        startedAt: isoDateSchema.optional().describe("Quando começou (YYYY-MM-DD)"),
        finishedAt: isoDateSchema.optional().describe("Quando zerou (YYYY-MM-DD), com finished"),
      }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, status, startedAt, finishedAt }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        const { item, previousStatus } = updateLibraryEntry(scope, gameId, {
          status,
          ...(startedAt && { startedAt }),
          ...(finishedAt && { finishedAt }),
        });
        return { ...gameSummary(item, locale), previousStatus };
      }),
  );

  server.registerTool(
    "set_progress_goal",
    {
      title: "Meta da barra de progresso",
      description:
        'Define até onde a barra de progresso de um jogo mede ("quero fazer o 100% do Hollow Knight", "minha meta no Tarkov é 500h", "esconde a barra do Fortnite"). goal: achievements = conquistas desbloqueadas das listas Steam/RA que o jogo segue (padrão quando segue alguma), main = história (padrão sem conquistas), extras = história + extras, full = 100% (essas pelo tempo do IGDB, e a barra só enche ao marcar a conclusão com mark_completed), hours = alvo em horas do usuário (passe hours), none = sem barra (padrão do status endless sem conquistas), default = volta para a meta padrão. A meta nunca muda sozinha.',
      inputSchema: z.object({
        game: gameRefSchema,
        goal: z.enum([...progressGoals, "default"]),
        hours: z
          .number()
          .positive()
          .max(MAX_GOAL_MINUTES / 60)
          .optional()
          .describe('Alvo em horas, com goal "hours" (ex.: 500)'),
      }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, goal, hours: goalHours }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        if (goalHours !== undefined && goal !== "hours") {
          throw new ValidationError(msg("library.hoursNeedsHoursGoal"));
        }
        const { item } = updateLibraryEntry(scope, gameId, {
          progressGoal: goal === "default" ? null : goal,
          ...(goalHours !== undefined && { progressGoalMinutes: Math.round(goalHours * 60) }),
        });
        return gameSummary(item, locale);
      }),
  );

  server.registerTool(
    "set_playtime_source",
    {
      title: "Fonte do tempo jogado",
      description:
        'Escolhe de onde vem o tempo jogado de um jogo: "sessions" (controle manual: sessões registradas + tempo antes do Zerômetro) ou "accounts" (as contas ligadas, Steam e PlayStation: o total de cada conta, da última sincronização, + o jogado fora delas, como Switch; o jogado na conta daí em diante vira sessão e entra na ofensiva e nas estatísticas, descontado o que o timer ou log_session registraram na plataforma da conta). As sessões continuam contando na ofensiva e nas estatísticas nos dois casos. Para usar "accounts", sincronize o jogo antes ("steam" ainda é aceito e vale "accounts").',
      inputSchema: z.object({
        game: gameRefSchema,
        source: playtimeSourceSchema.describe("sessions ou accounts"),
      }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, source }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        return gameSummary(
          updateLibraryEntry(scope, gameId, { playtimeSource: source }).item,
          locale,
        );
      }),
  );
}

/** A previsão do backlog para o modelo: minutos arredondados e rótulos em português. */
function forecastSummary(f: BacklogForecast, locale: Locale) {
  const round = Math.round;
  return {
    today: f.today,
    statuses: f.statuses,
    goal: f.goal,
    totalRemainingMinutes: f.totalRemainingMinutes,
    totalRemaining: formatMinutes(f.totalRemainingMinutes),
    habit: {
      days: f.habit.days,
      sparse: f.habit.sparse,
      dailyAverageMinutes: round(f.habit.dailyAverage),
      weekdayAverageMinutes: round(f.habit.weekdayAverage),
      weekendAverageMinutes: round(f.habit.weekendAverage),
      weekendWeight: f.habit.weekendWeight,
      perWeekday: Object.fromEntries(
        [0, 1, 2, 3, 4, 5, 6].map((w) => [
          mcpText(locale)(`weekday.${w}`),
          round(f.habit.perWeekday[w]!),
        ]),
      ),
    },
    finish: f.finish,
    optimistic: f.optimistic,
    pessimistic: f.pessimistic,
    endless: f.endless.map((e) => ({
      gameId: e.gameId,
      name: e.name,
      minutesPerDay: round(e.minutesPerDay),
    })),
    withoutEndless: f.withoutEndless,
    games: f.games.map((g) => ({
      gameId: g.gameId,
      name: g.name,
      status: g.status,
      queueRank: g.queueRank,
      minutesPlayed: g.minutesPlayed,
      remainingMinutes: round(g.remainingMinutes),
      /** igdb = tempo do IGDB para a meta; hours = meta em horas do usuário. */
      source: g.source,
      /** Já passou do tempo estimado sem zerar: conta um resto mínimo. */
      overtime: g.overtime,
      recentMinutes: g.recentMinutes,
      /** Quando entra no lugar de um que terminou (fila e pausados). */
      startOn: g.startOn,
      finishOn: g.finishOn,
    })),
    unknown: f.unknown.map((g) => ({ gameId: g.gameId, name: g.name, status: g.status })),
    excluded: f.excluded.map((g) => ({ gameId: g.gameId, name: g.name })),
    plan: f.plan && {
      deadline: f.plan.deadline,
      days: f.plan.days,
      weekdays: f.plan.weekdays,
      weekendDays: f.plan.weekendDays,
      weekendWeight: f.plan.weekendWeight,
      weekendWeightFromHabit: f.plan.weekendWeightFromHabit,
      weekdayMinutes: round(f.plan.weekdayMinutes),
      weekendMinutes: round(f.plan.weekendMinutes),
      habitMinutes: round(f.plan.habitMinutes),
      intensity: f.plan.intensity === null ? null : Math.round(f.plan.intensity * 100) / 100,
      level: f.plan.level,
      levelLabel: mcpText(locale)(`plan.${f.plan.level}`),
      fitsByHabit: f.plan.fitsByHabit,
    },
  };
}

/** Uma sugestão do "o que jogar agora?", com os motivos. */
function suggestionSummary({ item, reasons, remainingMinutes }: Suggestion, locale: Locale) {
  return {
    gameId: item.gameId,
    name: item.name,
    status: item.status,
    statusLabel: mcpText(locale)(`status.${item.status}`),
    platformPlayed: item.platformPlayed,
    reasons,
    remainingMinutes,
    progressPercent: item.progress === null ? null : Math.round(item.progress * 100),
    lastNote: item.lastNote && { note: item.lastNote.note, playedOn: item.lastNote.playedOn },
  };
}
