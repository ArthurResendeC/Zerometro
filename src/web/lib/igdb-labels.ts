import {
  ageRatingOrgLabels,
  gameLinkLabels,
  gameModeLabel,
  gameReleaseStatusLabels,
  languageLabel,
  perspectiveLabel,
  themeLabel,
} from "@shared/game-labels";
import { genreLabel } from "@shared/genres";
import type { AgeRatingOrg, GameLinkKind, GameReleaseStatus } from "@shared/game-page";
import { currentLocale } from "@/lib/i18n";

// Os nomes que vêm do IGDB (gêneros, temas, modos, perspectivas, idiomas) são em inglês. No site
// em português, mostramos a tradução do shared; no inglês, o próprio nome do IGDB. Os rótulos
// que são do Zerômetro (status de lançamento e de links) têm a versão em inglês aqui.

const inPortuguese = () => currentLocale() === "pt-BR";

export const genreName = (igdbName: string) => (inPortuguese() ? genreLabel(igdbName) : igdbName);
export const themeName = (igdbName: string) => (inPortuguese() ? themeLabel(igdbName) : igdbName);
export const gameModeName = (igdbName: string) =>
  inPortuguese() ? gameModeLabel(igdbName) : igdbName;
export const perspectiveName = (igdbName: string) =>
  inPortuguese() ? perspectiveLabel(igdbName) : igdbName;
export const languageName = (igdbName: string) =>
  inPortuguese() ? languageLabel(igdbName) : igdbName;

const RELEASE_STATUS_EN: Record<GameReleaseStatus, string> = {
  alpha: "Alpha",
  beta: "Beta",
  early_access: "Early access",
  offline: "Offline",
  cancelled: "Cancelled",
  rumored: "Rumored",
  delisted: "Delisted",
};

export const releaseStatusName = (status: GameReleaseStatus) =>
  inPortuguese() ? gameReleaseStatusLabels[status] : RELEASE_STATUS_EN[status];

const LINK_EN: Record<GameLinkKind, string> = {
  steam: "Steam",
  playstation: "PlayStation Store",
  xbox: "Xbox Store",
  nintendo: "Nintendo eShop",
  epic: "Epic Games Store",
  gog: "GOG",
  itch: "itch.io",
  gamejolt: "Game Jolt",
  app_store: "App Store",
  google_play: "Google Play",
  official: "Official site",
  wiki: "Wiki",
  wikipedia: "Wikipedia",
  reddit: "Reddit",
  discord: "Discord",
  youtube: "YouTube",
  twitch: "Twitch",
  twitter: "X (Twitter)",
  bluesky: "Bluesky",
  instagram: "Instagram",
  facebook: "Facebook",
};

export const linkName = (kind: GameLinkKind) =>
  inPortuguese() ? gameLinkLabels[kind] : LINK_EN[kind];

/** ClassInd, PEGI e ESRB são siglas iguais nos dois idiomas. */
export const ageRatingOrgName = (org: AgeRatingOrg) => ageRatingOrgLabels[org];
