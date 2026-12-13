import type { Messages } from "@shared/i18n/types";
import type { game as ptBR } from "../pt-BR/game";

export const game = {
  "tab.label": "View",
  "tab.about": "About the game",
  "tab.aboutShort": "About",
  "tab.myGame": "My game",
  "tab.achievements": "Achievements",

  loadError: "Couldn't load the game.",
  backToLibrary: "Back to library",
  backToHome: "Back to home",
  back: "Back",
  backHome: "Home",
  backLibrary: "Library",

  "igdb.notFound": "This game doesn't exist on IGDB.",
  "igdb.notConfigured": "IGDB search isn't set up on this server.",
  "igdb.unavailable": "IGDB didn't respond right now. Try again in a bit.",

  "add.label": "Add {{game}} as {{status}}",
} satisfies Messages<typeof ptBR>;
