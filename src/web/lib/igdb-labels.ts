import {
  ageRatingOrgLabels,
  gameLinkLabel,
  gameModeLabel,
  gameReleaseStatusLabel,
  languageLabel,
  perspectiveLabel,
  themeLabel,
} from "@shared/game-labels";
import { genreLabel } from "@shared/genres";
import type { AgeRatingOrg, GameLinkKind, GameReleaseStatus } from "@shared/game-page";
import { currentLocale } from "@/lib/i18n";

// Os nomes que vêm do IGDB (gêneros, temas, modos, perspectivas, idiomas) e os rótulos da página do
// jogo, no idioma atual do site. Os textos ficam no catálogo `igdb` do shared.

export const genreName = (igdbName: string) => genreLabel(igdbName, currentLocale());
export const themeName = (igdbName: string) => themeLabel(igdbName, currentLocale());
export const gameModeName = (igdbName: string) => gameModeLabel(igdbName, currentLocale());
export const perspectiveName = (igdbName: string) => perspectiveLabel(igdbName, currentLocale());
export const languageName = (igdbName: string) => languageLabel(igdbName, currentLocale());

export const releaseStatusName = (status: GameReleaseStatus) =>
  gameReleaseStatusLabel(status, currentLocale());

export const linkName = (kind: GameLinkKind) => gameLinkLabel(kind, currentLocale());

/** ClassInd, PEGI e ESRB são siglas iguais nos dois idiomas. */
export const ageRatingOrgName = (org: AgeRatingOrg) => ageRatingOrgLabels[org];
