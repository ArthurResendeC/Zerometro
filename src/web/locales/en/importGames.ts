import type { Messages } from "@shared/i18n/types";
import type { importGames as ptBR } from "../pt-BR/importGames";

export const importGames = {
  title: "Import from {{source}}",
  "progress.text": "Fetching achievements and hours: {{done}} of {{total}}",
  "progress.adding": "Adding the games…",
  "progress.label": "Import progress",
  "progress.wait":
    "It can take a few minutes with many games. Keep this screen open until it's done.",
  "loading.label": "Loading the {{source}} games",
  retry: "Try again",
  "summary.none": "All the games in your account that IGDB knows are already in your library.",
  "summary.count_one": "{{count}} game outside the library",
  "summary.count_other": "{{count}} games outside the library",
  "summary.ignored_one": " ({{count}} ignored)",
  "summary.ignored_other": " ({{count}} ignored)",
  "summary.inLibrary_one": " · {{count}} is already here",
  "summary.inLibrary_other": " · {{count}} are already here",
  "filter.label": "Filter by name",
  "filter.placeholder": "Filter by name",
  "filter.withHours": "With hours",
  "filter.all": "All",
  "filter.none": "None",
  "list.label": "{{source}} games",
  "list.noMatch": "No game with that name.",
  "list.onlyIgnored": "The missing ones are in the ignored list. Show them below to pick one.",
  "ignored.hide": "Hide ignored",
  "ignored.show_one": "Show the {{count}} ignored",
  "ignored.show_other": "Show the {{count}} ignored",
  "unmatched.summary_one": "{{count}} item in the account that IGDB doesn't know",
  "unmatched.summary_other": "{{count}} items in the account that IGDB doesn't know",
  "footer.ignoredNote": "Unchecked ones are ignored and won't be checked next time.",
  "footer.finishedNote":
    " Finished ones are added without a completion date: they don't count as finished this month.",
  "footer.pick": "Pick a game",
  "footer.import_one": "Import {{count}} game",
  "footer.import_other": "Import {{count}} games",
  "row.ignored": "ignored",
  "row.statusOf": "Status of {{name}}",
  "row.altName": "On {{store}}: {{name}}",
  "row.steamTime": "{{time}} on Steam",
  "row.psnTime": "{{time}} on {{platform}}",
  "row.neverPlayed": "Never played",
  "row.playedOn": "played on {{date}}",
  "row.recentTwoWeeks": "played in the last 2 weeks",
  "row.trophies": "{{percent}}% of trophies",
  "steam.description":
    "The games in your account that aren't here yet. They come in with Steam's playtime, and the achievements come along.",
  "steam.loading": "Reading your Steam account and searching IGDB…",
  "steam.hidesPlaytime":
    'Your Steam hides playtime, so nothing came checked. Check the ones you want, or in Privacy uncheck "Always keep my total game playtime private".',
  "steam.unmatched":
    "These are usually tools, soundtracks or tests. If one is a game, add it by search.",
  "psn.description":
    "The PS4 and PS5 games in your account that aren't here yet. They come in with PlayStation's playtime, and the trophies come next.",
  "psn.loading": "Reading your PlayStation account and searching IGDB…",
  "psn.unmatched":
    "IGDB didn't find these by name or on the PlayStation Store. If one is a game, add it by search.",
  "psn.platformFallback": "PlayStation",
  "sync.notOnSteam": "This game isn't on Steam",
  "sync.syncing": "Syncing with Steam…",
  "sync.label": "Sync with Steam",
} as const satisfies Messages<typeof ptBR>;
