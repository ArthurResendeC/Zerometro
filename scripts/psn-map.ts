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

/** `category` do jogo → plataforma do Zerômetro (`platformPlayed`). */
export function categoryToPlatform(category: string): string | null {
  if (category.startsWith("ps5")) return "PS5";
  if (category.startsWith("ps4")) return "PS4";
  if (category === "pspc_game") return "PC";
  return null;
}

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
  game: PsnPlayedGame,
  trophies: TrophyTitle | undefined,
  now: Date,
): "playing" | "finished" | "backlog" | "paused" {
  if (trophies && (trophies.progress === 100 || trophies.earnedTrophies.platinum === 1)) {
    return "finished";
  }
  const days = (now.getTime() - Date.parse(game.lastPlayedDateTime)) / 86_400_000;
  if (days <= 30) return "playing";
  return durationToMinutes(game.playDuration) > 0 ? "paused" : "backlog";
}

export const hours = (minutes: number) =>
  `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
