import { igdbLabel } from "./game-labels";
import { DEFAULT_LOCALE, type Locale } from "./i18n";

// Gêneros do IGDB (endpoint /genres, que é uma lista fechada). O banco guarda o nome original; a
// tradução (catálogo `igdb`, chaves `genre.*`) é só na exibição. Gênero novo no IGDB aparece com o
// nome original até entrar no catálogo.

export function genreLabel(igdbName: string, locale: Locale = DEFAULT_LOCALE): string {
  return igdbLabel("genre", igdbName, locale);
}
