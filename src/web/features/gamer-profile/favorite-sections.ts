import type { TFunction } from "i18next";
import { genreName, gameModeName } from "@/lib/igdb-labels";
import {
  MIN_RATED_GAMES,
  type ProfileRow,
  type ProfileSection,
  type ProfileSort,
} from "@shared/profile";
import { currentLocale } from "@/lib/i18n";
import { formatMinutes } from "@/lib/format";

// Os favoritos do perfil de gamer: o que entra em cada card e como cada linha se descreve.

type PfT = TFunction<"library">;

export interface FavoriteSectionInfo {
  section: ProfileSection;
  /** A chave do título no catálogo (o título depende do idioma). */
  titleKey:
    | "pf.fav.developer"
    | "pf.fav.franchise"
    | "pf.fav.genre"
    | "pf.fav.mode"
    | "pf.fav.platform";
  label?: (name: string) => string;
  /** Capas do favorito: a do jogo mais jogado, as de vários jogos (franquias) ou nenhuma. */
  covers: "one" | "many" | "none";
}

export const favoriteSections: FavoriteSectionInfo[] = [
  { section: "developers", titleKey: "pf.fav.developer", covers: "one" },
  { section: "franchises", titleKey: "pf.fav.franchise", covers: "many" },
  { section: "genres", titleKey: "pf.fav.genre", label: genreName, covers: "none" },
  { section: "gameModes", titleKey: "pf.fav.mode", label: gameModeName, covers: "none" },
  { section: "platforms", titleKey: "pf.fav.platform", covers: "none" },
];

/** A nota no idioma do site (ex.: "8,5" em português, "8.5" em inglês). */
const scoreText = (value: number) =>
  value.toLocaleString(currentLocale() === "en" ? "en-US" : "pt-BR");

/** O número que decide a ordem, em destaque: "32h", "4 zerados", "nota 8,5". */
export function rowHeadline(row: ProfileRow, sort: ProfileSort, t: PfT): string {
  switch (sort) {
    case "minutes":
      return formatMinutes(row.minutes);
    case "finished":
      return t("pf.head.finished", { count: row.finished, n: row.finished });
    case "rating":
      return t("pf.head.rating", { score: scoreText(row.avgRating ?? 0) });
  }
}

/** O resto, em texto menor: quantos jogos e o que não está no destaque. */
export function rowDetail(row: ProfileRow, sort: ProfileSort, t: PfT): string {
  const games = t("pf.detail.games", { count: row.games, n: row.games });
  switch (sort) {
    case "minutes":
      return row.finished > 0
        ? `${games} · ${t("pf.head.finished", { count: row.finished, n: row.finished })}`
        : games;
    case "finished":
      return `${games} · ${formatMinutes(row.minutes)}`;
    case "rating":
      return `${t("pf.detail.rated", { n: row.ratedGames })} · ${formatMinutes(row.minutes)}`;
  }
}

export function emptyFavoriteText(sort: ProfileSort, t: PfT, person?: string): string {
  switch (sort) {
    case "minutes":
      return t("pf.empty.minutes");
    case "finished":
      return t("pf.empty.finished");
    case "rating":
      return person
        ? t("pf.empty.ratingPerson", { n: MIN_RATED_GAMES })
        : t("pf.empty.ratingYou", { n: MIN_RATED_GAMES });
  }
}
