import { DEFAULT_LOCALE, type Locale, sharedText } from "./i18n";
import type { AgeRatingOrg, GameLinkKind, GameReleaseStatus } from "./game-page";

// Rótulos dos dados da página do jogo, no idioma pedido. Temas, modos, perspectivas e idiomas são
// listas fechadas do IGDB; o nome original fica nos dados e a tradução (catálogo `igdb`) é só na
// exibição, como em `genres.ts`. Valor novo no IGDB aparece com o nome original até entrar lá.

type IgdbKind = "genre" | "theme" | "mode" | "perspective" | "language";

/** O nome de um valor do IGDB no idioma pedido; fora do catálogo, o nome original. */
export function igdbLabel(kind: IgdbKind, igdbName: string, locale: Locale = DEFAULT_LOCALE) {
  return sharedText("igdb", locale)(`${kind}.${igdbName}`, { defaultValue: igdbName });
}

export const themeLabel = (igdbName: string, locale: Locale = DEFAULT_LOCALE) =>
  igdbLabel("theme", igdbName, locale);

export const gameModeLabel = (igdbName: string, locale: Locale = DEFAULT_LOCALE) =>
  igdbLabel("mode", igdbName, locale);

export const perspectiveLabel = (igdbName: string, locale: Locale = DEFAULT_LOCALE) =>
  igdbLabel("perspective", igdbName, locale);

export const languageLabel = (igdbName: string, locale: Locale = DEFAULT_LOCALE) =>
  igdbLabel("language", igdbName, locale);

export const gameReleaseStatusLabel = (
  status: GameReleaseStatus,
  locale: Locale = DEFAULT_LOCALE,
) => sharedText("igdb", locale)(`releaseStatus.${status}`);

export const gameLinkLabel = (kind: GameLinkKind, locale: Locale = DEFAULT_LOCALE) =>
  sharedText("igdb", locale)(`link.${kind}`);

/** ClassInd, PEGI e ESRB são siglas iguais nos dois idiomas. */
export const ageRatingOrgLabels: Record<AgeRatingOrg, string> = {
  classind: "ClassInd",
  pegi: "PEGI",
  esrb: "ESRB",
};
