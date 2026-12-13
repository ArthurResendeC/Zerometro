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

  // The "About the game" tab (IGDB data): scoreboard, synopsis and sections.
  "about.offline":
    "IGDB didn't respond right now, so the synopsis, ratings and images are missing. Try again in a bit.",
  "about.inMeantime": "In the meantime, check the ratings",
  "about.ttb": "Time to beat from IGDB",
  "about.ttbBy_one": "Time to beat from IGDB, reported by {{n}} person",
  "about.ttbBy_other": "Time to beat from IGDB, reported by {{n}} people",
  "about.ttb.main": "Main story",
  "about.ttb.extras": "+ Extras",
  "about.noRatings": "IGDB has no ratings for this game yet. Check",
  "about.noCriticRating": "IGDB rating, which doesn't have the critics' one yet. Check",
  "about.compare": "IGDB ratings. Compare",
  "about.on": "on",
  "about.andOn": "and on",
  "about.release": "Release",
  "about.hype": "Anticipation",
  "about.hypeHint_one": "person following",
  "about.hypeHint_other": "people following",
  "about.critics": "Critics",
  "about.users": "Users",
  "about.criticAvg_one": "average of {{n}} review",
  "about.criticAvg_other": "average of {{n}} reviews",
  "about.userAvg_one": "average of {{n}} vote",
  "about.userAvg_other": "average of {{n}} votes",
  "about.videos": "Videos",
  "about.images": "Images",
  "about.details": "Game details",
  "about.synopsis": "Synopsis",
  "about.englishOnly": "in English",
  "about.englishOnlyTitle": "IGDB only has the text in English",
  "about.hideStory": "Hide the story",
  "about.readStory": "Read the story",
} satisfies Messages<typeof ptBR>;
