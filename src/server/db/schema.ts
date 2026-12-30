import { sql } from "drizzle-orm";
import {
  uniqueIndex,
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  sqliteView,
  text,
} from "drizzle-orm/sqlite-core";
import {
  accountSources,
  activityActors,
  completionTypes,
  gameStatuses,
  objectiveSources,
  playtimeSources,
  seriesKinds,
  sessionSources,
  ttbSources,
} from "../../shared/domain";
import { inviteKinds, userRoles } from "../../shared/auth";
import { achievementSources, achievementUnlockOrigins } from "../../shared/achievements";
import { progressGoals } from "../../shared/completions";
import { type CoinEntryDetails, coinReasons } from "../../shared/economy";
import { itemKinds, itemSources } from "../../shared/items";
import { type OfficialThemeSeed, themeKinds, themeStatuses } from "../../shared/theme-data";
import type { CriterionWeights } from "../../shared/rating-criteria";
import { ratingPresets } from "../../shared/rating-criteria";
import { type CriterionNotes, ratingModes, type RatingScores } from "../../shared/ratings";

// Datas/horas como texto ISO 8601 em UTC; datas de calendário (played_on) como YYYY-MM-DD no fuso do usuário.
const nowIso = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

const createdAt = () => text("created_at").notNull().default(nowIso);
const updatedAt = () =>
  text("updated_at")
    .notNull()
    .default(nowIso)
    .$onUpdate(() => new Date().toISOString());

const nowMs = sql`(cast(unixepoch('subsecond') * 1000 as integer))`;

/**
 * Quem usa a instância: o `owner` (admin, entra também com o ZEROMETRO_TOKEN) e os amigos que
 * ele convidou. Cada um entra com o @apelido e a senha; os dados pessoais têm `user_id`.
 * `email` e `image` são da época da Better Auth (o e-mail dos perfis é `<id>@zerometro.invalid`).
 */
export const user = sqliteTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
    image: text("image"),
    role: text("role", { enum: userRoles }).notNull().default("member"),
    /** @apelido do login e do perfil público (minúsculo, único). */
    handle: text("handle"),
    /** Avatar pixel art pré-definido (id em `src/shared/avatars.ts`). */
    avatar: text("avatar"),
    /** Hash da senha (Bun.password, argon2id); null = ainda sem senha (o owner entra pelo token). */
    passwordHash: text("password_hash"),
    /** Vai no cookie: incrementar desloga todos os aparelhos (trocar a senha, "sair de todos"). */
    sessionVersion: integer("session_version").notNull().default(0),
    /** Suspenso pelo admin (ISO UTC): não entra, não aparece no grupo; os dados ficam. */
    disabledAt: text("disabled_at"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMs)
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex("user_handle_idx")
      .on(t.handle)
      .where(sql`${t.handle} is not null`),
  ],
);

const userId = (column = "user_id") =>
  text(column)
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/** Cache dos metadados do IGDB (compartilhado entre usuários). */
export const games = sqliteTable("games", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  igdbId: integer("igdb_id").notNull().unique(),
  name: text("name").notNull(),
  slug: text("slug"),
  coverImageId: text("cover_image_id"),
  platforms: text("platforms", { mode: "json" }).$type<string[]>().notNull().default([]),
  genres: text("genres", { mode: "json" }).$type<string[]>().notNull().default([]),
  themes: text("themes", { mode: "json" }).$type<string[]>().notNull().default([]),
  gameModes: text("game_modes", { mode: "json" }).$type<string[]>().notNull().default([]),
  perspectives: text("perspectives", { mode: "json" }).$type<string[]>().notNull().default([]),
  releaseYear: integer("release_year"),
  ttbMainSec: integer("ttb_main_sec"),
  ttbExtraSec: integer("ttb_extra_sec"),
  ttbCompleteSec: integer("ttb_complete_sec"),
  ttbSource: text("ttb_source", { enum: ttbSources }),
  /** App da Steam (de `external_games` do IGDB): liga a lista de conquistas sozinho. */
  steamAppId: integer("steam_app_id"),
  /** Quando o IGDB foi consultado sobre o app da Steam (null: nunca; vale re-sincronizar). */
  steamCheckedAt: text("steam_checked_at"),
  syncedAt: text("synced_at"),
  /**
   * Versão dos metadados gravados (temas, modos, empresas, séries…). Abaixo de
   * `IGDB_META_VERSION`, o backfill busca o jogo de novo no IGDB.
   */
  metaVersion: integer("meta_version").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Empresas do IGDB (desenvolvedoras e publishers), compartilhadas como o cache `games`. */
export const companies = sqliteTable("companies", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  igdbId: integer("igdb_id").notNull().unique(),
  name: text("name").notNull(),
  /** A empresa-mãe no IGDB (id do IGDB, não desta tabela: a mãe pode não estar gravada). */
  parentIgdbId: integer("parent_igdb_id"),
});

/** Quem desenvolveu e quem publicou cada jogo (a mesma empresa pode ser as duas coisas). */
export const gameCompanies = sqliteTable(
  "game_companies",
  {
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    companyId: integer("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    developer: integer("developer", { mode: "boolean" }).notNull().default(false),
    publisher: integer("publisher", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.gameId, t.companyId] }),
    index("game_companies_company_idx").on(t.companyId),
  ],
);

/** Séries (`collections`) e franquias (`franchises`) do IGDB; os ids de cada tipo são separados. */
export const series = sqliteTable(
  "series",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    igdbId: integer("igdb_id").notNull(),
    kind: text("kind", { enum: seriesKinds }).notNull(),
    name: text("name").notNull(),
  },
  (t) => [uniqueIndex("series_kind_igdb_idx").on(t.kind, t.igdbId)],
);

export const gameSeries = sqliteTable(
  "game_series",
  {
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    seriesId: integer("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.gameId, t.seriesId] }),
    index("game_series_series_idx").on(t.seriesId),
  ],
);

/** A relação de cada usuário com um jogo (no máximo uma entrada por usuário e jogo). */
export const libraryEntries = sqliteTable(
  "library_entries",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    status: text("status", { enum: gameStatuses }).notNull(),
    /** Plataforma do jogo (de qual console é a versão jogada). */
    platformPlayed: text("platform_played"),
    /** Onde rodou, quando emulado (PC, Android, Steam Deck ou texto livre); null = nativo. */
    emulatedOn: text("emulated_on"),
    /** Meta da barra de progresso; null = a padrão do status. */
    progressGoal: text("progress_goal", { enum: progressGoals }),
    /** Alvo da meta "hours", em minutos (validado no serviço). */
    progressGoalMinutes: integer("progress_goal_minutes"),
    startedAt: text("started_at"),
    finishedAt: text("finished_at"),
    /** Cache da nota final da avaliação mais recente (0–10; a fonte é `ratings`). */
    rating: real("rating"),
    notes: text("notes"),
    /** Tempo jogado antes de registrar no Zerômetro: conta no total do jogo, não nas estatísticas. */
    priorMinutes: integer("prior_minutes").notNull().default(0),
    /**
     * Jogado em outra plataforma, fora das contas ligadas: soma ao total só no modo contas (no
     * modo sessões vale o `priorMinutes`). Sem data, fora das estatísticas.
     */
    outsideMinutes: integer("outside_minutes").notNull().default(0),
    /**
     * De onde vem o total jogado: sessões (+ `priorMinutes`) ou as contas ligadas
     * (`account_playtimes`: o "antes" de cada conta + todas as sessões, + `outsideMinutes`).
     */
    playtimeSource: text("playtime_source", { enum: playtimeSources })
      .notNull()
      .default("sessions"),
    /** Compra (comprei × zerei): dia em que comprou ou resgatou (YYYY-MM-DD). */
    acquiredOn: text("acquired_on"),
    /** Preço pago, em centavos de real (0 = de graça; null = não informado). */
    pricePaidCents: integer("price_paid_cents"),
    /** Loja ou serviço (Steam, Nuuvem, eShop, Game Pass…), texto livre. */
    store: text("store"),
    /** Veio de uma assinatura (Game Pass, PS Plus…): fica fora do custo por hora. */
    viaSubscription: integer("via_subscription", { mode: "boolean" }).notNull().default(false),
    /**
     * Posição na fila de Próximos (1 = o próximo a jogar). Só vale com o status "backlog": vira
     * null ao entrar na fila (vai para o fim) e, fora dela, é ignorada. Sem posição, a fila segue
     * a ordem em que os jogos entraram na biblioteca.
     */
    queuePosition: integer("queue_position"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("library_entries_user_game_idx").on(t.userId, t.gameId),
    index("library_entries_user_status_idx").on(t.userId, t.status),
    check("library_entries_rating_range", sql`${t.rating} is null or ${t.rating} between 0 and 10`),
    check("library_entries_prior_minutes_non_negative", sql`${t.priorMinutes} >= 0`),
    check(
      "library_entries_price_non_negative",
      sql`${t.pricePaidCents} is null or ${t.pricePaidCents} >= 0`,
    ),
  ],
);

/**
 * O tempo de um jogo numa conta ligada (Steam, PlayStation). A conta só manda o total, então a
 * sincronização guarda a base (o total já contado) e a diferença vira sessão da conta. O "antes do
 * Zerômetro" de cada conta não é guardado: é a base menos as sessões que ela já conta.
 */
export const accountPlaytimes = sqliteTable(
  "account_playtimes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    source: text("source", { enum: accountSources }).notNull(),
    /** Total na conta na última sincronização (null: não está na conta). */
    minutes: integer("minutes"),
    /** null: o total veio da importação e o jogo ainda não sincronizou. */
    syncedAt: text("synced_at"),
    /**
     * Total já contado (como "antes" ou em sessões da conta): a próxima sincronização transforma
     * em sessão só o que passar disso. null: ainda sem base (a próxima só marca).
     */
    countedMinutes: integer("counted_minutes"),
    /** Quando a base foi marcada: as sessões registradas depois disso são descontadas. */
    countedAt: text("counted_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("account_playtimes_user_game_source_idx").on(t.userId, t.gameId, t.source)],
);

/** Sessões de jogo: um registro por "joguei X minutos de Y no dia Z". */
export const playSessions = sqliteTable(
  "play_sessions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    /** Dia (no fuso do usuário) em que a sessão começou. */
    playedOn: text("played_on").notNull(),
    /** Nulo só enquanto o timer está rodando. */
    minutes: integer("minutes"),
    /**
     * Quantos dos `minutes` caíram depois da meia-noite (no fuso), no dia seguinte ao `playedOn`.
     * Uma sessão vai até 24h, então toca no máximo dois dias. Sempre 0 em registros manuais.
     * Calculado ao gravar o horário (`nextDayMinutes`); quem soma por dia lê `playSessionDays`.
     */
    nextDayMinutes: integer("next_day_minutes").notNull().default(0),
    /** Início/fim (ISO UTC) das sessões de timer; nulos em registros manuais. */
    startedAt: text("started_at"),
    endedAt: text("ended_at"),
    note: text("note"),
    source: text("source", { enum: sessionSources }).notNull().default("manual"),
    /**
     * Onde jogou (PC, PS5, Switch…), no vocabulário do `platform_played`: decide qual conta ligada
     * desconta a sessão (`accountOfPlatform`). null: desconhecida.
     */
    platform: text("platform"),
    /**
     * UUID gerado no aparelho para sessões registradas offline (fila de sincronização):
     * reenviar o mesmo id devolve a sessão existente em vez de duplicar.
     */
    clientId: text("client_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("play_sessions_user_played_on_idx").on(t.userId, t.playedOn),
    uniqueIndex("play_sessions_user_client_id_idx")
      .on(t.userId, t.clientId)
      .where(sql`${t.clientId} is not null`),
    index("play_sessions_user_game_played_on_idx").on(t.userId, t.gameId, t.playedOn),
    check("play_sessions_minutes_positive", sql`${t.minutes} is null or ${t.minutes} > 0`),
    check(
      "play_sessions_next_day_minutes_range",
      sql`${t.nextDayMinutes} >= 0 and ${t.nextDayMinutes} <= coalesce(${t.minutes}, 0)`,
    ),
    // Sessão ativa (timer rodando) = início sem fim, e só ela tem minutos nulos.
    check(
      "play_sessions_active_shape",
      sql`(${t.minutes} is null) = (${t.startedAt} is not null and ${t.endedAt} is null)`,
    ),
    // No máximo uma sessão ativa por usuário (índice único parcial).
    uniqueIndex("play_sessions_one_active_idx")
      .on(t.userId)
      .where(sql`${t.startedAt} is not null and ${t.endedAt} is null`),
  ],
);

/** Último dia que a sessão tocou: o seguinte ao `playedOn` se ela atravessou a meia-noite. */
export const sessionLastDay = sql<string>`(case when ${playSessions.nextDayMinutes} > 0
  then date(${playSessions.playedOn}, '+1 day') else ${playSessions.playedOn} end)`;

/**
 * Minutos jogados por dia: cada sessão encerrada vira uma linha por dia que ela tocou (a que
 * atravessa a meia-noite vira duas). Tudo que soma "por dia" (ofensiva, heatmap, moedas, ranking,
 * limite de 24h) lê daqui; o que é "por sessão" (duração, nota, recorde de sessão) lê a tabela.
 */
export const playSessionDays = sqliteView("play_session_days", {
  sessionId: integer("session_id").notNull(),
  userId: text("user_id").notNull(),
  gameId: integer("game_id").notNull(),
  day: text("day").notNull(),
  minutes: integer("minutes").notNull(),
}).as(sql`
  select id as session_id, user_id, game_id, played_on as day, minutes - next_day_minutes as minutes
  from play_sessions
  where minutes is not null and minutes > next_day_minutes
  union all
  select id, user_id, game_id, date(played_on, '+1 day'), next_day_minutes
  from play_sessions
  where minutes is not null and next_day_minutes > 0
`);

/**
 * Conclusões de um jogo (história, + extras, 100%), com data. Um jogo pode ter várias (replays).
 * Independe do status: um jogo zerado que voltei a jogar fica "jogando" com conclusão (pós-jogo).
 */
export const completions = sqliteTable(
  "completions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    type: text("type", { enum: completionTypes }).notNull(),
    /**
     * Dia (no fuso do usuário) em que zerou; null = não lembra quando (ex.: zerado há anos e
     * importado da Steam/PlayStation). Sem data, a conclusão não entra nas contas por período.
     */
    completedOn: text("completed_on"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    index("completions_user_game_completed_on_idx").on(t.userId, t.gameId, t.completedOn),
    index("completions_user_completed_on_idx").on(t.userId, t.completedOn),
  ],
);

/**
 * Avaliações guiadas de um jogo: notas 1–7 por critério, nota de coração e a final. Um jogo pode
 * ter várias (uma por playthrough); a atual é a mais recente, e a final dela fica em cache em
 * `library_entries.rating`.
 */
export const ratings = sqliteTable(
  "ratings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    /** Playthrough avaliado; apagar a conclusão mantém a avaliação. */
    completionId: integer("completion_id").references(() => completions.id, {
      onDelete: "set null",
    }),
    /** Nota 1–7 por critério; ausente ou null = "Não se aplica". */
    scores: text("scores", { mode: "json" }).$type<RatingScores>().notNull(),
    criterionNotes: text("criterion_notes", { mode: "json" }).$type<CriterionNotes>(),
    /** Snapshot dos pesos usados: mudar os pesos padrão depois não altera a nota. */
    weights: text("weights", { mode: "json" }).$type<CriterionWeights>().notNull(),
    preset: text("preset", { enum: ratingPresets }).notNull(),
    /** Nota de coração, 0–10. */
    enjoyment: real("enjoyment").notNull(),
    /** Ponderada 0–10 (null com poucos critérios aplicáveis). */
    weighted: real("weighted"),
    final: real("final").notNull(),
    mode: text("mode", { enum: ratingModes }).notNull(),
    review: text("review"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("ratings_user_game_created_idx").on(t.userId, t.gameId, t.createdAt),
    check("ratings_enjoyment_range", sql`${t.enjoyment} between 0 and 10`),
    check("ratings_final_range", sql`${t.final} between 0 and 10`),
  ],
);

/**
 * Objetivos de um jogo: checkbox (alvo 1) ou contador (ex.: 900 sementes Korok).
 * Hoje só manuais; `source`/`external_id`/`icon_url`/`rarity` são para conquistas da Steam/RA.
 */
export const objectives = sqliteTable(
  "objectives",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    source: text("source", { enum: objectiveSources }).notNull().default("manual"),
    /** Id na fonte externa (nulo nos manuais). */
    externalId: text("external_id"),
    title: text("title").notNull(),
    description: text("description"),
    iconUrl: text("icon_url"),
    /** % global de quem desbloqueou (fontes externas). */
    rarity: real("rarity"),
    target: integer("target").notNull().default(1),
    progress: integer("progress").notNull().default(0),
    /** Quando o progresso chegou ao alvo (ISO UTC); nulo enquanto não chega. */
    unlockedAt: text("unlocked_at"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("objectives_user_game_idx").on(t.userId, t.gameId, t.sortOrder),
    uniqueIndex("objectives_external_idx")
      .on(t.userId, t.gameId, t.source, t.externalId)
      .where(sql`${t.externalId} is not null`),
    check("objectives_target_positive", sql`${t.target} >= 1`),
    check("objectives_progress_range", sql`${t.progress} between 0 and ${t.target}`),
  ],
);

/**
 * Lista de conquistas de um jogo numa fonte (Steam ou RetroAchievements), compartilhada entre
 * usuários como o cache `games`. Qual jogo segue qual lista fica em `user_achievement_sets`
 * (a mesma lista pode servir a mais de um jogo, ex.: a versão da Steam de um remaster).
 */
export const achievementSets = sqliteTable(
  "achievement_sets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    source: text("source", { enum: achievementSources }).notNull(),
    /** appid na Steam; id do jogo no RA. */
    externalId: text("external_id").notNull(),
    /** Nome do jogo na fonte (null se a fonte não deu um confiável). */
    title: text("title"),
    /** Console no RA. */
    platform: text("platform"),
    /** Quando a lista foi buscada na fonte (ISO UTC); vence depois de 30 dias. */
    fetchedAt: text("fetched_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("achievement_sets_source_external_idx").on(t.source, t.externalId)],
);

/** Uma conquista de uma lista (só leitura: vem da fonte). */
export const achievements = sqliteTable(
  "achievements",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    setId: integer("set_id")
      .notNull()
      .references(() => achievementSets.id, { onDelete: "cascade" }),
    /** apiname na Steam; id da conquista no RA. */
    externalId: text("external_id").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    iconUrl: text("icon_url"),
    iconLockedUrl: text("icon_locked_url"),
    /** % global de quem desbloqueou. */
    rarity: real("rarity"),
    /** Pontos (só RA). */
    points: integer("points"),
    hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    /** Sumiu da fonte numa atualização: fica guardada (com os desbloqueios), fora das contas. */
    removedAt: text("removed_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("achievements_set_external_idx").on(t.setId, t.externalId),
    index("achievements_set_order_idx").on(t.setId, t.sortOrder),
  ],
);

/** Quais listas o usuário segue em cada jogo (pode ser mais de uma, ex.: Steam + RA). */
export const userAchievementSets = sqliteTable(
  "user_achievement_sets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    setId: integer("set_id")
      .notNull()
      .references(() => achievementSets.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("user_achievement_sets_idx").on(t.userId, t.gameId, t.setId)],
);

/** Conquistas que o usuário desbloqueou. */
export const achievementUnlocks = sqliteTable(
  "achievement_unlocks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    achievementId: integer("achievement_id")
      .notNull()
      .references(() => achievements.id, { onDelete: "cascade" }),
    /** Quando desbloqueou (ISO UTC): agora, a data informada ou a da fonte (sync). */
    unlockedAt: text("unlocked_at").notNull(),
    origin: text("origin", { enum: achievementUnlockOrigins }).notNull().default("manual"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("achievement_unlocks_user_achievement_idx").on(t.userId, t.achievementId)],
);

/** Auditoria: o que mudou e por onde (web, MCP ou job). */
export const activityLog = sqliteTable(
  "activity_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    actor: text("actor", { enum: activityActors }).notNull(),
    action: text("action").notNull(),
    payload: text("payload", { mode: "json" }).$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [index("activity_log_created_at_idx").on(t.createdAt)],
);

/**
 * Itens de personalização que o usuário tem (temas, pacotes de som). O que é de graça (o tema
 * base e o pacote dele) não tem linha. Um item por usuário: ganhar de novo não duplica.
 */
export const userItems = sqliteTable(
  "user_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    kind: text("kind", { enum: itemKinds }).notNull(),
    itemId: text("item_id").notNull(),
    source: text("source", { enum: itemSources }).notNull(),
    /** Quando ganhou/comprou (ISO UTC). */
    acquiredAt: text("acquired_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("user_items_user_kind_item_idx").on(t.userId, t.kind, t.itemId)],
);

/**
 * Temas: os oficiais (seed do repo, reescrito no boot, mais as edições do admin em `data`) e os
 * derivados de um oficial (da casa ou de um perfil, com tudo em `data`). Os ids oficiais são os
 * slugs de sempre; os derivados são `u-<n>`. A posse continua em `user_items`.
 */
export const themes = sqliteTable(
  "themes",
  {
    id: text("id").primaryKey(),
    kind: text("kind", { enum: themeKinds }).notNull(),
    /** Quem criou (só nos de perfil). */
    ownerId: text("owner_id").references(() => user.id, { onDelete: "set null" }),
    /** De onde vêm forma, tipografia e efeitos: sempre um oficial (o próprio, nos oficiais). */
    baseThemeId: text("base_theme_id").notNull(),
    /** O tema publicado de onde esta variante saiu (vendida à parte). */
    variantOf: text("variant_of"),
    status: text("status", { enum: themeStatuses }).notNull(),
    /** Nome normalizado (minúsculo, sem acento) dos derivados: único na instância. */
    nameKey: text("name_key"),
    /** Só nos oficiais: metadados e cores do repo. */
    seed: text("seed", { mode: "json" }).$type<OfficialThemeSeed>(),
    /** Oficiais: as edições do admin (parciais). Derivados: o conteúdo inteiro. */
    data: text("data", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    publishedAt: text("published_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("themes_owner_idx").on(t.ownerId),
    uniqueIndex("themes_name_key_idx").on(t.nameKey),
    check("themes_seed_only_official", sql`(${t.kind} = 'official') = (${t.seed} is not null)`),
  ],
);

/**
 * Vendas de temas dos perfis (e da casa): quem comprou, o preço, o repasse ao criador e os
 * lançamentos no livro-razão. É a base de um reembolso futuro (`refunded_at`) e a fila do aviso de
 * venda ao criador (`notified_at`).
 */
export const themeSales = sqliteTable(
  "theme_sales",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    themeId: text("theme_id")
      .notNull()
      .references(() => themes.id),
    buyerId: userId("buyer_id"),
    /** Quem recebeu o repasse (null nos temas da casa). */
    creatorId: text("creator_id").references(() => user.id, { onDelete: "set null" }),
    price: integer("price").notNull(),
    creatorShare: integer("creator_share").notNull(),
    purchaseEntryId: integer("purchase_entry_id").notNull(),
    saleEntryId: integer("sale_entry_id"),
    createdAt: createdAt(),
    /** Quando o criador viu o aviso da venda. */
    notifiedAt: text("notified_at"),
    refundedAt: text("refunded_at"),
  },
  (t) => [
    uniqueIndex("theme_sales_theme_buyer_idx").on(t.themeId, t.buyerId),
    index("theme_sales_creator_idx").on(t.creatorId, t.notifiedAt),
  ],
);

/**
 * Livro-razão das moedas: só inserção. O saldo é a soma. Os ganhos derivados (horas, conquistas)
 * são recalculados a partir dos dados e a diferença entra como ajuste (`ref_key` identifica o que
 * originou: `day:2026-11-27`, `achievement:123`), então editar uma sessão nunca apaga histórico.
 */
export const coinLedger = sqliteTable(
  "coin_ledger",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    amount: integer("amount").notNull(),
    reason: text("reason", { enum: coinReasons }).notNull(),
    refKey: text("ref_key").notNull(),
    details: text("details", { mode: "json" }).$type<CoinEntryDetails>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("coin_ledger_user_created_idx").on(t.userId, t.createdAt),
    index("coin_ledger_user_ref_idx").on(t.userId, t.reason, t.refKey),
    check("coin_ledger_amount_not_zero", sql`${t.amount} <> 0`),
  ],
);

/**
 * O jogo do ano que cada um elegeu na retrospectiva (o mata-mata). Um por ano; votar de novo
 * troca o jogo.
 */
export const yearAwards = sqliteTable(
  "year_awards",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: userId(),
    year: integer("year").notNull(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("year_awards_user_year_idx").on(t.userId, t.year),
    index("year_awards_user_game_idx").on(t.userId, t.gameId),
  ],
);

/** Chave-valor para estado interno (token do IGDB, ajustes por usuário em `settings:<userId>`). */
export const kv = sqliteTable("kv", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: updatedAt(),
});

/**
 * Links de uso único que o admin gera: `signup` cria um perfil novo; `reset` redefine a senha de
 * `target_user_id`. Só o hash do código fica no banco.
 */
export const invites = sqliteTable(
  "invites",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    kind: text("kind", { enum: inviteKinds }).notNull().default("signup"),
    /** sha256 (hex) do código do link. */
    tokenHash: text("token_hash").notNull().unique(),
    createdBy: userId("created_by"),
    targetUserId: text("target_user_id").references(() => user.id, { onDelete: "cascade" }),
    /** Para quem é ("pro João"), só para o admin se achar na lista. */
    note: text("note"),
    expiresAt: text("expires_at").notNull(),
    usedBy: text("used_by").references(() => user.id, { onDelete: "set null" }),
    usedAt: text("used_at"),
    revokedAt: text("revoked_at"),
    createdAt: createdAt(),
  },
  (t) => [
    check("invites_reset_has_target", sql`(${t.kind} = 'reset') = (${t.targetUserId} is not null)`),
  ],
);

export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;
export type LibraryEntry = typeof libraryEntries.$inferSelect;
export type NewLibraryEntry = typeof libraryEntries.$inferInsert;
export type PlaySession = typeof playSessions.$inferSelect;
export type NewPlaySession = typeof playSessions.$inferInsert;
export type Completion = typeof completions.$inferSelect;
export type Objective = typeof objectives.$inferSelect;
export type UserItem = typeof userItems.$inferSelect;
export type Rating = typeof ratings.$inferSelect;
export type AchievementSet = typeof achievementSets.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type User = typeof user.$inferSelect;
export type Invite = typeof invites.$inferSelect;
export type ActivityLogEntry = typeof activityLog.$inferSelect;
