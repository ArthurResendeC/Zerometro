import type { Messages } from "@shared/i18n/types";
import type { groupSettings as ptBR } from "../pt-BR/groupSettings";

export const groupSettings = {
  "tab.summary": "Summary",
  "tab.stats": "Stats",
  "tab.profile": "Gamer profile",
  "section.totals": "Totals",
  "section.totals.hint": "Hours, finished, 100%, achievements and library",
  "section.playing": "Playing",
  "section.finished": "Finished last",
  "section.ratings": "Ratings",
  "section.ratings.hint": "Each game's rating, everywhere in the group",
  "section.heatmap": "Activity",
  "section.heatmap.hint": "How much they played each day",
  "section.breakdown": "Genres and most played games",
  "section.timeline": "Timeline",
  "section.rhythm": "Rhythm",
  "section.rhythm.hint": "Weekdays and times",
  "section.records": "Records and finished games",
  "section.purchases": "Bought × finished",
  "section.purchases.hint": "Shows how much they spent and the cost per hour",
  "section.personality": "Personality",
  "section.personality.hint":
    "The archetype and traits, with the numbers that explain them (rhythm, hours, ratings…)",
  "section.criteria": "Where games stand out",
  "section.criteria.hint": "The average of the rating criteria",
  "section.developers": "Developers",
  "section.franchises": "Franchises",
  "section.genres": "Genres",
  "section.gameModes": "Game modes",
  "section.platforms": "Platforms",
} as const satisfies Messages<typeof ptBR>;
