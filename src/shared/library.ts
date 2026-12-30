import { DEFAULT_LOCALE, type Locale, sharedText } from "./i18n";
import { vmsg } from "./i18n/validation";
import { z } from "zod";
import {
  type CompletionSummary,
  type DisplayState,
  type ProgressGoal,
  progressGoalMinutesSchema,
  progressGoalSchema,
} from "./completions";
import type { AchievementsSummary } from "./achievements";
import type { ObjectivesSummary } from "./objectives";
import { isoDateSchema } from "./dates";
import { MAX_PRICE_CENTS } from "./money";
import {
  type AccountSource,
  type GameStatus,
  gameStatusSchema,
  type PlaytimeSource,
  platformNameSchema,
  playtimeSourceSchema,
} from "./domain";
import type { TimeToBeat } from "./igdb";

// Contrato da biblioteca, compartilhado por API, frontend e MCP.

export interface LibraryItem {
  gameId: number;
  igdbId: number;
  name: string;
  slug: string | null;
  coverImageId: string | null;
  platforms: string[];
  genres: string[];
  themes: string[];
  gameModes: string[];
  perspectives: string[];
  releaseYear: number | null;
  timeToBeat: TimeToBeat | null;
  status: GameStatus;
  /** O status, ou "postgame" quando está jogando um jogo já zerado. */
  displayState: DisplayState;
  /** Conclusões (null se nunca zerou). */
  completion: CompletionSummary | null;
  /** Objetivos feitos/total (null se o jogo não tem objetivos). */
  objectives: ObjectivesSummary | null;
  /** Conquistas das listas que o jogo segue (null se não segue nenhuma). */
  achievements: AchievementsSummary | null;
  /** De qual console é a versão jogada (ex.: Switch, mesmo emulado no PC). */
  platformPlayed: string | null;
  /** Onde rodou, quando emulado (PC, Android, Steam Deck…); null = nativo. */
  emulatedOn: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  /** Nota final da avaliação mais recente (0–10, com casas decimais); null sem avaliação. */
  rating: number | null;
  notes: string | null;
  /** Compra (comprei × zerei); null se nada foi informado. */
  purchase: Purchase | null;
  addedAt: string;
  updatedAt: string;
  /**
   * Posição escolhida na fila de Próximos (1 = o próximo); null fora da fila ou sem posição (aí
   * vale a ordem em que entrou). Para a ordem da fila, use `sortQueue`.
   */
  queuePosition: number | null;
  /**
   * Total jogado, o que vale para o progresso: sessões + `priorMinutes` ou, quando
   * `playtimeSource` é "accounts" (e alguma conta já tem base), o "antes" de cada conta + todas as
   * sessões (o total de cada conta + o jogado fora delas) + `outsideMinutes`.
   */
  minutesPlayed: number;
  /** Só o das sessões registradas no Zerômetro (inclui as das contas). */
  sessionMinutes: number;
  /** Tempo jogado antes de registrar no Zerômetro (sem data, fora das estatísticas). */
  priorMinutes: number;
  /** Jogado em outra plataforma (sem data): soma ao total das contas; não vale no modo sessões. */
  outsideMinutes: number;
  /** De onde vem `minutesPlayed`: sessões (controle manual) ou as contas ligadas. */
  playtimeSource: PlaytimeSource;
  /** O jogo nas contas ligadas (Steam, PlayStation), na ordem de `accountSources`. */
  accounts: AccountPlaytime[];
  /**
   * O jogo está na Steam: o IGDB tem o app (`external_games`), o jogo segue uma lista da Steam ou
   * já tem tempo de lá. null: o IGDB ainda não foi consultado (a próxima sincronização confere).
   */
  onSteam: boolean | null;
  sessionsCount: number;
  lastPlayedOn: string | null;
  /**
   * Quando acabou a última sessão do `lastPlayedOn` (ISO UTC): o fim do timer ou, sem horário
   * (manual, Steam), quando foi registrada. Desempata jogos jogados no mesmo dia.
   */
  lastSessionAt: string | null;
  /** "Onde parei": a nota da última sessão encerrada que tem nota (null se nenhuma tem). */
  lastNote: LastSessionNote | null;
  /** Data da primeira sessão registrada (o "comecei a jogar" usa quando `startedAt` está vazio). */
  firstPlayedOn: string | null;
  /** 0..1 rumo a `progressGoal`; null sem barra (meta "none", sem conquistas ou sem tempo). */
  progress: number | null;
  /**
   * Meta da barra: a escolhida ou, sem escolha, a padrão (as conquistas, se o jogo segue uma
   * lista; senão a história, e Sem fim fica sem barra).
   */
  progressGoal: ProgressGoal;
  /** O usuário escolheu a meta (senão segue a padrão). */
  progressGoalCustom: boolean;
  /** Minutos da meta: as horas escolhidas ou o tempo do IGDB; null sem tempo. */
  progressTargetMinutes: number | null;
  /** Meta cumprida (todas as conquistas, conclusão no nível da meta ou as horas alcançadas). */
  progressDone: boolean;
}

/** O tempo de um jogo numa conta ligada. */
export interface AccountPlaytime {
  source: AccountSource;
  /** Total na conta na última sincronização (null: não está na conta). */
  minutes: number | null;
  /** null: o total veio da importação e ainda não sincronizou. */
  syncedAt: string | null;
  /** Quanto dessa conta é "antes do Zerômetro" (sem data); null: ainda sem base. */
  beforeMinutes: number | null;
}

/** O total da conta na última sincronização; null se nunca sincronizou ou não está nela. */
export function syncedPlaytime(
  item: Pick<LibraryItem, "accounts">,
  source: AccountSource,
): { minutes: number; syncedAt: string } | null {
  const account = item.accounts.find((a) => a.source === source);
  return account && account.minutes !== null && account.syncedAt
    ? { minutes: account.minutes, syncedAt: account.syncedAt }
    : null;
}

export interface Purchase {
  /** Dia em que comprou ou resgatou (YYYY-MM-DD). */
  acquiredOn: string | null;
  /** Em centavos de real (0 = de graça). */
  pricePaidCents: number | null;
  /** Loja ou serviço, texto livre (Steam, Nuuvem, Game Pass…). */
  store: string | null;
  /** Veio de uma assinatura: sem preço, fora do custo por hora. */
  viaSubscription: boolean;
}

interface LastSessionNote {
  sessionId: number;
  note: string;
  /** Dia da sessão (YYYY-MM-DD). */
  playedOn: string;
}

export type StatusCounts = Record<GameStatus, number>;

// ---------------------------------------------------------------------------
// Ordenação (no cliente: a lista vem inteira e fica salva offline; o MCP usa a mesma regra)

export const librarySorts = ["last_session", "started_at", "rating"] as const;
export type LibrarySort = (typeof librarySorts)[number];
export const librarySortSchema = z.enum(librarySorts);

const sortDirections = ["desc", "asc"] as const;
export type SortDirection = (typeof sortDirections)[number];
export const sortDirectionSchema = z.enum(sortDirections);

/** O valor que ordena o jogo no critério (null: não tem, vai para o fim). */
export function sortValueOf(item: LibraryItem, sort: LibrarySort): string | number | null {
  switch (sort) {
    case "last_session":
      return item.lastPlayedOn;
    case "started_at":
      return item.startedAt ?? item.firstPlayedOn;
    case "rating":
      return item.rating;
  }
}

const byName = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

/**
 * Ordena pelo critério (desc: mais recente/maior nota primeiro). Quem não tem o valor fica sempre
 * no fim, nas duas direções; empate vai pelo nome (na última sessão, antes pelo horário dela).
 */
export function sortLibraryItems<T extends LibraryItem>(
  items: readonly T[],
  sort: LibrarySort,
  direction: SortDirection = "desc",
): T[] {
  const sign = direction === "desc" ? -1 : 1;
  return items
    .map((item) => ({ item, value: sortValueOf(item, sort) }))
    .toSorted((a, b) => {
      if (a.value !== b.value) {
        if (a.value === null) return 1;
        if (b.value === null) return -1;
        return (a.value < b.value ? -1 : 1) * sign;
      }
      if (sort === "last_session") {
        // `?? ""`: itens salvos offline antes do campo existir.
        const at = a.item.lastSessionAt ?? "";
        const bt = b.item.lastSessionAt ?? "";
        if (at !== bt) return (at < bt ? -1 : 1) * sign;
      }
      return byName.compare(a.item.name, b.item.name);
    })
    .map(({ item }) => item);
}

export interface UpdateLibraryEntryResult {
  item: LibraryItem;
  /** Status antes da mudança (ex.: para saber se o jogo acabou de ser zerado). */
  previousStatus: GameStatus;
}

export interface RemovalSummary {
  gameId: number;
  name: string;
  sessionsCount: number;
  minutesPlayed: number;
  completionsCount: number;
  objectivesCount: number;
  ratingsCount: number;
  /** Conquistas desbloqueadas nas listas do jogo (somem junto, se nenhum outro jogo seguir a lista). */
  achievementsUnlocked: number;
}

export const gameIdParamSchema = z.object({ gameId: z.coerce.number().int().positive() });

export const libraryListQuerySchema = z.object({
  status: gameStatusSchema.optional(),
  /** Só os jogos em pós-jogo (jogando e já zerados). */
  displayState: z.literal("postgame").optional(),
  q: z.string().trim().max(100).optional(),
});
export type LibraryListQuery = z.infer<typeof libraryListQuerySchema>;

const platformSchema = platformNameSchema;

/** Onde costuma rodar a emulação (o campo aceita qualquer texto em "Outro"). */
export const emulationTargets = ["PC", "Android", "Steam Deck"] as const;

/**
 * Onde o jogo foi jogado, para mostrar: "Switch", "Switch (emulado no PC)" ou "Emulado no PC"
 * (sem console informado). null sem nenhum dos dois.
 */
export function platformLabel(
  { platformPlayed, emulatedOn }: Pick<LibraryItem, "platformPlayed" | "emulatedOn">,
  locale: Locale = DEFAULT_LOCALE,
): string | null {
  if (!emulatedOn) return platformPlayed;
  const t = sharedText("labels", locale);
  const known = (emulationTargets as readonly string[]).includes(emulatedOn);
  if (!platformPlayed) {
    return t(known ? "emulated.knownAlone" : "emulated.otherAlone", { device: emulatedOn });
  }
  const emulated = t(known ? "emulated.known" : "emulated.other", { device: emulatedOn });
  return t("emulated.withPlatform", { platform: platformPlayed, emulated });
}

/** Onde o jogo roda de fato: o aparelho da emulação ou a plataforma (para "onde vou jogar"). */
export const deviceOf = (item: Pick<LibraryItem, "platformPlayed" | "emulatedOn">) =>
  item.emulatedOn ?? item.platformPlayed;

/** Até 9999h de tempo anterior por jogo. */
export const MAX_PRIOR_MINUTES = 9999 * 60;
export const priorMinutesSchema = z
  .number()
  .int()
  .min(0, vmsg("library.priorNegative"))
  .max(MAX_PRIOR_MINUTES, vmsg("library.priorMax"));

export const addToLibrarySchema = z.object({
  igdbId: z.number().int().positive(),
  status: gameStatusSchema,
  platformPlayed: platformSchema.nullish(),
  emulatedOn: platformSchema.nullish(),
  priorMinutes: priorMinutesSchema.optional(),
});
export type AddToLibraryInput = z.infer<typeof addToLibrarySchema>;

const pricePaidCentsSchema = z
  .number()
  .int()
  .min(0, vmsg("library.priceNegative"))
  .max(MAX_PRICE_CENTS, vmsg("library.priceMax"));

const storeSchema = z.string().trim().min(1).max(50);

/** Sugestões do campo de loja (o campo aceita qualquer texto). */
const storeSuggestions = [
  "Steam",
  "Epic Games Store",
  "GOG",
  "Nuuvem",
  "Green Man Gaming",
  "Humble",
  "eShop",
  "PlayStation Store",
  "Microsoft Store",
] as const;

/** As sugestões do campo de loja no idioma pedido (a de mídia física é traduzida). */
export const storeSuggestionsIn = (locale: Locale = DEFAULT_LOCALE): readonly string[] => [
  ...storeSuggestions,
  sharedText("labels", locale)("store.physical"),
];
export const subscriptionSuggestions = [
  "Game Pass",
  "PS Plus",
  "Nintendo Switch Online",
  "Ubisoft+",
  "EA Play",
  "Prime Gaming",
] as const;

export const updateLibraryEntrySchema = z
  .object({
    status: gameStatusSchema,
    notes: z.string().trim().max(2000).nullable(),
    platformPlayed: platformSchema.nullable(),
    emulatedOn: platformSchema.nullable(),
    startedAt: isoDateSchema.nullable(),
    finishedAt: isoDateSchema.nullable(),
    priorMinutes: priorMinutesSchema,
    outsideMinutes: priorMinutesSchema,
    playtimeSource: playtimeSourceSchema,
    acquiredOn: isoDateSchema.nullable(),
    pricePaidCents: pricePaidCentsSchema.nullable(),
    store: storeSchema.nullable(),
    viaSubscription: z.boolean(),
    /** null volta para a meta padrão do status. */
    progressGoal: progressGoalSchema.nullable(),
    /** Alvo da meta "hours" (obrigatório ao escolher horas, se ainda não houver). */
    progressGoalMinutes: progressGoalMinutesSchema,
  })
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, vmsg("common.nothingToUpdate"));
export type UpdateLibraryEntryInput = z.infer<typeof updateLibraryEntrySchema>;

// ---------------------------------------------------------------------------
// Fila de Próximos

/**
 * Os jogos em Próximos na ordem da fila: os com posição primeiro (a escolhida ao arrastar), depois
 * os sem posição pela ordem em que entraram na biblioteca.
 */
export function sortQueue<T extends LibraryItem>(items: readonly T[]): T[] {
  return items
    .filter((item) => item.status === "backlog")
    .toSorted((a, b) => {
      // `?? null`: itens salvos offline antes do campo existir.
      const pa = a.queuePosition ?? null;
      const pb = b.queuePosition ?? null;
      if (pa !== pb) {
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pa - pb;
      }
      if (a.addedAt !== b.addedAt) return a.addedAt < b.addedAt ? -1 : 1;
      return a.gameId - b.gameId;
    });
}

/** Nova ordem da fila: os ids dos jogos em Próximos, do próximo a jogar ao último. */
export const queueOrderSchema = z.object({
  gameIds: z
    .array(z.number().int().positive())
    .min(1, vmsg("library.queueEmpty"))
    .max(1000)
    .refine((ids) => new Set(ids).size === ids.length, vmsg("library.queueRepeated")),
});
