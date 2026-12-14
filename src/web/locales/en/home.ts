import type { Messages } from "@shared/i18n/types";
import type { home as ptBR } from "../pt-BR/home";

export const home = {
  title: "Home",
  subtitle: "How far to finishing?",

  "stat.today": "Today",
  "stat.thisWeek": "This week: {{time}}",
  "stat.dailyAverage": "Daily average",
  "stat.perPlayedDay": "{{time}} on played days",
  "stat.last30Days": "Last 30 days",
  "stat.weeklyAverage": "Weekly average",
  "stat.total": "Total: {{time}}",

  "streak.title": "Streak",
  "streak.days_one": "day",
  "streak.days_other": "days",
  "streak.today": "Today counts ✓",
  "streak.atRisk": "Play {{time}} more today to keep it",
  "streak.start": "Play {{time}} today to start",
  "streak.best_one": "Best: {{count}} day · min. {{min}}/day",
  "streak.best_other": "Best: {{count}} days · min. {{min}}/day",

  "playing.title": "Playing now",
  "playing.empty": "Nothing in progress.",
  "playing.add": "Add game",
  "playing.upNext": "See what's next",

  "top.title": "Most played in the last 30 days",
  "discover.title": "Discover",
  "discover.note": "IGDB lists, updated once a day.",
  "discover.top_rated": "Well-reviewed releases",
  "discover.trending": "Trending",
  "discover.upcoming": "Upcoming releases",
  "discover.criticRating": "IGDB critic score: {{score}} (average of {{count}} reviews)",
} as const satisfies Messages<typeof ptBR>;
