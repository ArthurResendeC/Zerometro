import type { FetchedAchievement, FetchedAchievementSet } from "../achievement-sources";

// O formato do que a PSN devolve e como cada campo vira dado do Zerômetro. Sem rede aqui: o
// cliente (`api.ts`) busca, isto traduz. Achados com contas reais (issue #12, `psn:smoke`):
// - o mesmo jogo vem em vários titleIds (região, PS4/PS5) → agrupar pelo concept;
// - metade vem com `category: "unknown"` → a plataforma sai do prefixo do titleId;
// - apps (YouTube, Netflix, Spotify…) vêm com tempo → ficam de fora;
// - nomes vêm com ™/®, sufixo " Trophies" e até quebra de linha no fim ("Overcooked 2\n").

/** Um título com tempo jogado (`gamelist/v2/users/:accountId/titles`), só o que usamos. */
export interface PsnPlayedTitle {
  titleId: string;
  name: string;
  /** ps4_game, ps5_native_game, ps4_videoservice_web_app, unknown… */
  category: string;
  /** none_purchased, ps_plus, none… */
  service: string;
  playCount: number;
  firstPlayedDateTime: string;
  lastPlayedDateTime: string;
  /** ISO 8601 ("PT228H56M33S"). */
  playDuration: string;
  imageUrl?: string;
  concept: { id: number; name?: string; titleIds?: string[] };
}

/** Resumo de uma lista de troféus da conta (`trophy/v1/users/:accountId/trophyTitles`). */
export interface PsnTrophyTitle {
  npCommunicationId: string;
  /** "trophy" (PS3/PS4/Vita) ou "trophy2" (PS5). */
  npServiceName: "trophy" | "trophy2";
  trophyTitleName: string;
  trophyTitleIconUrl?: string;
  /** "PS4", "PS5", "PS4,PS5"… */
  trophyTitlePlatform: string;
  progress: number;
  earnedTrophies: TrophyCounts;
  definedTrophies: TrophyCounts;
  /** Muda a cada troféu ganho: dá para só baixar de novo o que mudou. */
  lastUpdatedDateTime: string;
}

export interface TrophyCounts {
  bronze: number;
  silver: number;
  gold: number;
  platinum: number;
}

export type TrophyType = keyof TrophyCounts;

/** Definição de um troféu (`npCommunicationIds/:id/trophyGroups/all/trophies`). */
export interface PsnTrophyDefinition {
  trophyId: number;
  trophyHidden: boolean;
  trophyType: TrophyType;
  trophyName?: string;
  trophyDetail?: string;
  trophyIconUrl?: string;
  trophyGroupId?: string;
}

/** O que a conta tem de um troféu (`users/:accountId/npCommunicationIds/:id/…/trophies`). */
export interface PsnEarnedTrophy {
  trophyId: number;
  earned: boolean;
  earnedDateTime?: string;
  /** % de quem tem ("0.9"). */
  trophyEarnedRate?: string;
}

/** "PT228H56M33S" → 13736 minutos (a PSN manda ISO 8601, com precisão de segundos). */
export function durationToMinutes(iso: string): number {
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/.exec(iso);
  if (!match) return 0;
  const [, d = "0", h = "0", m = "0", s = "0"] = match;
  return Number(d) * 1440 + Number(h) * 60 + Number(m) + Math.floor(Number(s) / 60);
}

/**
 * Apps de vídeo/música (YouTube, Netflix, Spotify…) também vêm na lista, com tempo. Metade dos
 * jogos vem com `category: "unknown"`, então só dá para excluir o que é app com certeza.
 */
export const isApp = (title: Pick<PsnPlayedTitle, "category">) =>
  /videoservice|nongame/.test(title.category);

/** Plataforma do Zerômetro (`platformPlayed`): pela `category`, ou pelo prefixo do titleId. */
export function platformOf(title: Pick<PsnPlayedTitle, "category" | "titleId">): string | null {
  if (title.category.startsWith("ps5")) return "PS5";
  if (title.category.startsWith("ps4")) return "PS4";
  if (title.category === "pspc_game") return "PC";
  // CUSA = PS4, PPSA = PS5 (um jogo de PS4 jogado no PS5 continua CUSA).
  if (title.titleId.startsWith("PPSA")) return "PS5";
  if (title.titleId.startsWith("CUSA")) return "PS4";
  return null;
}

/** Nome para mostrar: sem espaços e quebras de linha nas pontas. */
export const cleanName = (name: string) => name.replaceAll(/\s+/g, " ").trim();

/** Um jogo (concept) com todas as versões jogadas: regiões, PS4 e PS5, edições. */
export interface PsnConceptGame {
  conceptId: number;
  /** Nome da versão mais jogada. */
  name: string;
  titleIds: string[];
  /** Soma de todas as versões. */
  minutes: number;
  /** Da versão mais jogada. */
  platform: string | null;
  service: string;
  firstPlayedAt: string;
  lastPlayedAt: string;
  imageUrl: string | null;
}

/**
 * Agrupa por concept: a mesma conta tem o mesmo jogo em vários titleIds (versão regional,
 * PS4/PS5, ex.: Rainbow Six com 920h numa e 62h na outra). Sem isso, o tempo fica partido e o
 * jogo entra duas vezes na biblioteca. Os apps ficam de fora.
 */
export function groupByConcept(played: PsnPlayedTitle[]): PsnConceptGame[] {
  const groups = new Map<number, PsnPlayedTitle[]>();
  for (const title of played) {
    if (isApp(title)) continue;
    groups.set(title.concept.id, [...(groups.get(title.concept.id) ?? []), title]);
  }
  return [...groups.entries()].map(([conceptId, versions]) => {
    const byMinutes = versions.toSorted(
      (a, b) => durationToMinutes(b.playDuration) - durationToMinutes(a.playDuration),
    );
    const main = byMinutes[0]!;
    const dates = (key: "firstPlayedDateTime" | "lastPlayedDateTime") =>
      versions.map((v) => v[key]).toSorted();
    return {
      conceptId,
      name: cleanName(main.name),
      titleIds: versions.map((v) => v.titleId),
      minutes: versions.reduce((sum, v) => sum + durationToMinutes(v.playDuration), 0),
      platform: platformOf(main),
      // Comprou alguma versão: conta como comprado; senão, PS Plus se alguma veio de lá.
      service:
        versions.find((v) => v.service === "none_purchased")?.service ??
        versions.find((v) => v.service === "ps_plus")?.service ??
        main.service,
      firstPlayedAt: dates("firstPlayedDateTime")[0]!,
      lastPlayedAt: dates("lastPlayedDateTime").at(-1)!,
      imageUrl: main.imageUrl ?? null,
    };
  });
}

/**
 * Para comparar nomes da PSN, dos troféus e do IGDB: "ELDEN RING™", "F1® 2019 Trophies" e
 * "DIRT5™" batem com "Elden Ring", "F1 2019" e "Dirt 5". Os símbolos saem antes do NFKD (que
 * transforma ™ em "TM"), e os espaços também saem.
 */
export const normalizeName = (name: string) =>
  name
    .replaceAll(/[®™©]/g, "")
    .normalize("NFKD")
    .replaceAll(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replaceAll(/\((latam|playstation.?\d)\)|\[ps4 & ps5\]|\s+trophies$/g, "")
    .replaceAll(/[^a-z0-9]+/g, "");

/** `service` → loja e assinatura (assinatura fica fora do custo por hora). */
export function serviceToPurchase(service: string): {
  store: string | null;
  subscription: boolean;
} {
  if (service === "ps_plus") return { store: "PS Plus", subscription: true };
  if (service === "none_purchased") return { store: "PlayStation Store", subscription: false };
  // "none": de graça, disco ou a PSN não sabe.
  return { store: null, subscription: false };
}

/** Pontos de cada grau (os da própria PSN para o nível do perfil). */
export const TROPHY_POINTS: Record<TrophyType, number> = {
  bronze: 15,
  silver: 30,
  gold: 90,
  platinum: 300,
};

/**
 * Lista de troféus no formato comum das fontes. A raridade vem do que a conta tem (a PSN manda o
 * `trophyEarnedRate` junto com o desbloqueio); sem isso, fica null.
 */
export function toFetchedSet(
  npCommunicationId: string,
  title: string | null,
  platform: string | null,
  definitions: PsnTrophyDefinition[],
  earned: PsnEarnedTrophy[] = [],
): FetchedAchievementSet {
  const rates = new Map(earned.map((t) => [t.trophyId, t.trophyEarnedRate]));
  const achievements: FetchedAchievement[] = definitions.map((t, index) => {
    const rate = rates.get(t.trophyId);
    return {
      externalId: String(t.trophyId),
      title: cleanName(t.trophyName ?? "") || `Troféu ${t.trophyId}`,
      description: t.trophyDetail?.trim() || null,
      iconUrl: t.trophyIconUrl ?? null,
      // A PSN não tem ícone "bloqueado": a interface aplica o cinza.
      iconLockedUrl: null,
      rarity: rate === undefined || Number.isNaN(Number(rate)) ? null : Number(rate),
      points: TROPHY_POINTS[t.trophyType],
      hidden: t.trophyHidden,
      sortOrder: index,
    };
  });
  return {
    source: "psn",
    externalId: npCommunicationId,
    title: title === null ? null : cleanName(title),
    platform,
    achievements,
  };
}

/** Desbloqueios da conta: troféu → data real (a PSN guarda a hora de todos). */
export function earnedOf(earned: PsnEarnedTrophy[]): { externalId: string; at: string }[] {
  return earned.flatMap((t) =>
    t.earned && t.earnedDateTime ? [{ externalId: String(t.trophyId), at: t.earnedDateTime }] : [],
  );
}

/** Sem jogar há mais que isso, a importação sugere "Arquivado" em vez de "Pausado". */
export const PSN_ARCHIVE_AFTER_DAYS = 365;

/**
 * Mesmo raciocínio do `suggestedImportStatus` da Steam, mais o 100%/platina = zerado e o
 * "Arquivado" para o que ficou parado há mais de um ano (contas antigas).
 */
export function suggestedStatus(
  game: Pick<PsnConceptGame, "lastPlayedAt" | "minutes">,
  trophies: Pick<PsnTrophyTitle, "progress" | "earnedTrophies"> | undefined,
  now: Date,
): "playing" | "finished" | "backlog" | "paused" | "archived" {
  if (trophies && (trophies.progress === 100 || trophies.earnedTrophies.platinum > 0)) {
    return "finished";
  }
  const days = (now.getTime() - Date.parse(game.lastPlayedAt)) / 86_400_000;
  if (days <= 30) return "playing";
  if (days > PSN_ARCHIVE_AFTER_DAYS) return "archived";
  return game.minutes > 0 ? "paused" : "backlog";
}
