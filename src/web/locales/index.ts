import { account as enAccount } from "./en/account";
import { achievements as enAchievements } from "./en/achievements";
import { auth as enAuth } from "./en/auth";
import { common as enCommon } from "./en/common";
import { game as enGame } from "./en/game";
import { home as enHome } from "./en/home";
import { groupSettings as enGroupSettings } from "./en/groupSettings";
import { importGames as enImportGames } from "./en/importGames";
import { misc as enMisc } from "./en/misc";
import { info as enInfo } from "./en/info";
import { offline as enOffline } from "./en/offline";
import { pwa as enPwa } from "./en/pwa";
import { psn as enPsn } from "./en/psn";
import { recap as enRecap } from "./en/recap";
import { yearRecap as enYearRecap } from "./en/yearRecap";
import { steam as enSteam } from "./en/steam";
import { library as enLibrary } from "./en/library";
import { sessions as enSessions } from "./en/sessions";
import { suggest as enSuggest } from "./en/suggest";
import { settings as enSettings } from "./en/settings";
import { shell as enShell } from "./en/shell";
import { account } from "./pt-BR/account";
import { achievements } from "./pt-BR/achievements";
import { auth } from "./pt-BR/auth";
import { common } from "./pt-BR/common";
import { game } from "./pt-BR/game";
import { home } from "./pt-BR/home";
import { groupSettings } from "./pt-BR/groupSettings";
import { importGames } from "./pt-BR/importGames";
import { misc } from "./pt-BR/misc";
import { info } from "./pt-BR/info";
import { offline } from "./pt-BR/offline";
import { pwa } from "./pt-BR/pwa";
import { psn } from "./pt-BR/psn";
import { recap } from "./pt-BR/recap";
import { yearRecap } from "./pt-BR/yearRecap";
import { steam } from "./pt-BR/steam";
import { library } from "./pt-BR/library";
import { sessions } from "./pt-BR/sessions";
import { suggest } from "./pt-BR/suggest";
import { settings } from "./pt-BR/settings";
import { shell } from "./pt-BR/shell";

// Os textos do site, um namespace por área. Uma área nova entra aqui nos dois idiomas.

export const ptBR = {
  account,
  achievements,
  auth,
  common,
  game,
  home,
  groupSettings,
  importGames,
  misc,
  info,
  library,
  offline,
  pwa,
  psn,
  recap,
  yearRecap,
  sessions,
  steam,
  suggest,
  shell,
  settings,
};

export const resources = {
  "pt-BR": ptBR,
  en: {
    account: enAccount,
    achievements: enAchievements,
    auth: enAuth,
    common: enCommon,
    game: enGame,
    home: enHome,
    groupSettings: enGroupSettings,
    importGames: enImportGames,
    misc: enMisc,
    info: enInfo,
    library: enLibrary,
    offline: enOffline,
    pwa: enPwa,
    psn: enPsn,
    recap: enRecap,
    yearRecap: enYearRecap,
    steam: enSteam,
    sessions: enSessions,
    suggest: enSuggest,
    shell: enShell,
    settings: enSettings,
  },
} as const satisfies Record<string, Record<keyof typeof ptBR, object>>;
