import { gameModeLabel } from "@shared/game-labels";
import { genreLabel } from "@shared/genres";
import {
  MIN_RATED_GAMES,
  type ProfileRow,
  type ProfileSection,
  type ProfileSort,
} from "@shared/profile";
import { formatMinutes } from "@/lib/format";

// Os favoritos do perfil de gamer: o que entra em cada card e como cada linha se descreve.

export interface FavoriteSectionInfo {
  section: ProfileSection;
  title: string;
  label?: (name: string) => string;
  /** Capas do favorito: a do jogo mais jogado, as de vários jogos (franquias) ou nenhuma. */
  covers: "one" | "many" | "none";
}

export const favoriteSections: FavoriteSectionInfo[] = [
  { section: "developers", title: "Desenvolvedora", covers: "one" },
  { section: "franchises", title: "Franquia", covers: "many" },
  { section: "genres", title: "Gênero", label: genreLabel, covers: "none" },
  { section: "gameModes", title: "Modo de jogo", label: gameModeLabel, covers: "none" },
  { section: "platforms", title: "Plataforma", covers: "none" },
];

const plural = (count: number, word: string) => `${count} ${count === 1 ? word : `${word}s`}`;

/** O número que decide a ordem, em destaque: "32h", "4 zerados", "nota 8,5". */
export function rowHeadline(row: ProfileRow, sort: ProfileSort): string {
  switch (sort) {
    case "minutes":
      return formatMinutes(row.minutes);
    case "finished":
      return plural(row.finished, "zerado");
    case "rating":
      return `nota ${(row.avgRating ?? 0).toLocaleString("pt-BR")}`;
  }
}

/** O resto, em texto menor: quantos jogos e o que não está no destaque. */
export function rowDetail(row: ProfileRow, sort: ProfileSort): string {
  const games = plural(row.games, "jogo");
  switch (sort) {
    case "minutes":
      return row.finished > 0 ? `${games} · ${plural(row.finished, "zerado")}` : games;
    case "finished":
      return `${games} · ${formatMinutes(row.minutes)}`;
    case "rating":
      return `${row.ratedGames} com nota · ${formatMinutes(row.minutes)}`;
  }
}

export function emptyFavoriteText(sort: ProfileSort, person?: string): string {
  switch (sort) {
    case "minutes":
      return "Nada aqui ainda.";
    case "finished":
      return "Nenhum jogo zerado aqui ainda.";
    case "rating":
      return person
        ? `Nada com pelo menos ${MIN_RATED_GAMES} jogos com nota ainda.`
        : `Dê nota a pelo menos ${MIN_RATED_GAMES} jogos de um mesmo item para ele entrar.`;
  }
}
