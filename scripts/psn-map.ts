// Demo da integração com a PlayStation (issue #12): o formato do que a PSN devolve e como cada
// campo viraria dado do Zerômetro. Usado pelo `psn:smoke` (captura real) e pela seed `psn:demo`.
// Não é código do app ainda: quando for implementar, isto vira `src/server/services/psn/`.
import type {
  TitleThinTrophy,
  TrophyTitle,
  UserPlayedGamesResponse,
  UserThinTrophy,
} from "psn-api";
import type { FetchedAchievement } from "../src/server/services/achievement-sources";

export type PsnPlayedGame = UserPlayedGamesResponse["titles"][number];

/** O que o `psn:smoke -- --save` grava em data/psn/ (e o formato de scripts/demo-psn.json). */
export interface PsnCapture {
  capturedAt: string;
  profile: {
    onlineId: string;
    accountId: string;
    avatarUrl: string | null;
    plus: boolean;
    trophyLevel: number | null;
  };
  /** `getUserPlayedGames`: jogos com tempo jogado, mais recentes primeiro. */
  playedGames: PsnPlayedGame[];
  /** `getUserTitles`: resumo dos troféus por lista (ligada ao jogo pelo `npCommunicationId`). */
  trophyTitles: TrophyTitle[];
  /** `getUserTrophiesForSpecificTitle`: titleId (CUSA…/PPSA…) → npCommunicationId. */
  titleLinks: Record<string, string>;
  /** Listas completas de alguns jogos: definição (`getTitleTrophies`) + o que a conta ganhou. */
  trophySets: Record<
    string,
    {
      npServiceName: "trophy" | "trophy2";
      definitions: TitleThinTrophy[];
      earned: UserThinTrophy[];
    }
  >;
}

/** "PT228H56M33S" → 13736 minutos (a PSN manda ISO 8601, com precisão de segundos). */
export function durationToMinutes(iso: string): number {
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/.exec(iso);
  if (!match) return 0;
  const [, d = "0", h = "0", m = "0", s = "0"] = match;
  return Number(d) * 1440 + Number(h) * 60 + Number(m) + Math.floor(Number(s) / 60);
}

/**
 * Apps de vídeo/música (YouTube, Netflix, Spotify…) também vêm na lista, com tempo. Na prática,
 * metade dos jogos vem com `category: "unknown"` e alguns com "not_found", então só dá para
 * excluir pelo que é app com certeza.
 */
export const isApp = (game: PsnPlayedGame) => /videoservice|nongame/.test(game.category);

/** Plataforma do Zerômetro (`platformPlayed`): pela `category`, ou pelo prefixo do titleId. */
export function platformOf(game: { category: string; titleId: string }): string | null {
  if (game.category.startsWith("ps5")) return "PS5";
  if (game.category.startsWith("ps4")) return "PS4";
  if (game.category === "pspc_game") return "PC";
  // CUSA = PS4, PPSA = PS5 (um jogo de PS4 jogado no PS5 continua CUSA).
  if (game.titleId.startsWith("PPSA")) return "PS5";
  if (game.titleId.startsWith("CUSA")) return "PS4";
  return null;
}

/** Um jogo (concept) com todas as versões jogadas: regiões, PS4 e PS5, edições. */
export interface PsnConceptGame {
  conceptId: number;
  /** Nome da versão mais jogada. */
  name: string;
  titleIds: string[];
  /** Soma de todas as versões. */
  minutes: number;
  platform: string | null;
  service: string;
  firstPlayedDateTime: string;
  lastPlayedDateTime: string;
}

/**
 * Agrupa por concept: a mesma conta tem o mesmo jogo em vários titleIds (versão regional,
 * PS4/PS5, ex.: Rainbow Six com 920h numa e 62h na outra). Sem isso, o tempo fica partido e o
 * jogo entra duas vezes na biblioteca.
 */
export function groupByConcept(played: PsnPlayedGame[]): PsnConceptGame[] {
  const groups = new Map<number, PsnPlayedGame[]>();
  for (const game of played) {
    if (isApp(game)) continue;
    groups.set(game.concept.id, [...(groups.get(game.concept.id) ?? []), game]);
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
      name: main.name,
      titleIds: versions.map((v) => v.titleId),
      minutes: versions.reduce((sum, v) => sum + durationToMinutes(v.playDuration), 0),
      platform: platformOf(main),
      // Comprou alguma versão: conta como comprado; senão, PS Plus se alguma veio de lá.
      service:
        versions.find((v) => v.service === "none_purchased")?.service ??
        versions.find((v) => v.service === "ps_plus")?.service ??
        main.service,
      firstPlayedDateTime: dates("firstPlayedDateTime")[0]!,
      lastPlayedDateTime: dates("lastPlayedDateTime").at(-1)!,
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
export const TROPHY_POINTS = { bronze: 15, silver: 30, gold: 90, platinum: 300 } as const;

/** Definição + desbloqueio → conquistas no formato comum das fontes (`achievement-sources.ts`). */
export function toFetchedAchievements(set: PsnCapture["trophySets"][string]): FetchedAchievement[] {
  const earned = new Map(set.earned.map((t) => [t.trophyId, t]));
  return set.definitions.map((t, index) => {
    const rate = earned.get(t.trophyId)?.trophyEarnedRate;
    return {
      externalId: String(t.trophyId),
      title: t.trophyName ?? `Troféu ${t.trophyId}`,
      description: t.trophyDetail ?? null,
      iconUrl: t.trophyIconUrl ?? null,
      // A PSN não tem ícone "bloqueado": a interface aplica o cinza.
      iconLockedUrl: null,
      rarity: rate === undefined ? null : Number(rate),
      points: TROPHY_POINTS[t.trophyType],
      hidden: t.trophyHidden,
      sortOrder: index,
    };
  });
}

/** Desbloqueios da conta: troféu → data real (a PSN guarda a hora de todos). */
export function earnedTrophies(set: PsnCapture["trophySets"][string]) {
  return set.earned.flatMap((t) =>
    t.earned && t.earnedDateTime ? [{ externalId: String(t.trophyId), at: t.earnedDateTime }] : [],
  );
}

/** Mesmo raciocínio do `suggestedImportStatus` da Steam, mais o 100%/platina = zerado. */
export function suggestedStatus(
  game: Pick<PsnConceptGame, "lastPlayedDateTime" | "minutes">,
  trophies: TrophyTitle | undefined,
  now: Date,
): "playing" | "finished" | "backlog" | "paused" {
  if (trophies && (trophies.progress === 100 || trophies.earnedTrophies.platinum === 1)) {
    return "finished";
  }
  const days = (now.getTime() - Date.parse(game.lastPlayedDateTime)) / 86_400_000;
  if (days <= 30) return "playing";
  return game.minutes > 0 ? "paused" : "backlog";
}

export const hours = (minutes: number) =>
  `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
