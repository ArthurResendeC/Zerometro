// Demo da integração com a PlayStation (issue #12): o formato do que a PSN devolve e como cada
// campo viraria dado do Zerômetro. Usado pelo `psn:smoke` (captura real) e pela seed `psn:demo`.
// O que é só da demo (captura e seed) fica aqui; o resto vem do app (`src/server/services/psn/`).
import type {
  TitleThinTrophy,
  TrophyTitle,
  UserPlayedGamesResponse,
  UserThinTrophy,
} from "psn-api";
import type { FetchedAchievement } from "../src/server/services/achievements/sources";
import {
  durationToMinutes,
  isApp,
  normalizeName,
  platformOf,
  serviceToPurchase,
  TROPHY_POINTS,
} from "../src/server/services/psn/map";

export { durationToMinutes, isApp, normalizeName, platformOf, serviceToPurchase, TROPHY_POINTS };

export type PsnPlayedGame = UserPlayedGamesResponse["titles"][number];

/** O que o `psn:smoke --save` grava em data/psn/ (e o formato de scripts/demo-psn.json). */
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

/** Definição + desbloqueio → conquistas no formato comum das fontes (`services/achievements/sources.ts`). */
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
