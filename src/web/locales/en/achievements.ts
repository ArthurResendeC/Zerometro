import type { Messages } from "@shared/i18n/types";
import type { achievements as ptBR } from "../pt-BR/achievements";

export const achievements = {
  "filter.all": "All",
  "filter.missing": "Missing",
  "filter.unlocked": "Unlocked",
  "filter.label": "Show",
  "sort.source": "List order",
  "sort.rarest": "Rarest first",
  "sort.common": "Most common first",
  "sort.label": "Sort",
  "search.label": "Search achievement",
  "search.placeholder": "Search achievement",

  title: "Achievements",
  "sync.syncing": "Syncing…",
  "sync.withSteam": "Sync with Steam",
  "sync.short": "Sync",
  "sync.withSteamShort": " with Steam",
  "sync.help": "Links the Steam list and brings in what you've already unlocked on your account.",
  "sync.notOnSteam": "This game isn't on Steam (per IGDB).",
  "refresh.lists": "Refresh lists",
  "link.another": "Link another list",
  "link.title": "Link achievement list",
  "link.intro":
    "Link the Steam or RetroAchievements achievement list and mark what you've already earned. Names, icons and rarity come from the source.",
  "overview.label": "Achievements unlocked",
  "overview.points": "{{unlocked}} of {{total}} {{label}}",
  "overview.pointsRA": "points on RetroAchievements",
  "overview.pointsPSN": "trophy points on PlayStation",

  "notConfigured.text":
    "Steam and RetroAchievements achievements aren't configured on this server. Set <code>STEAM_WEB_API_KEY</code> and/or <code>RA_API_KEY</code> (see the README). Meanwhile, you can track what's missing in <b>Objectives</b>, in the sessions tab.",

  "complete.allTitle": "All achievements unlocked!",
  "complete.question": "Mark {{game}} as 100%?",
  "complete.later": "Not now",
  "complete.mark": "Mark 100%",

  "bulk.markAll": "Mark all",
  "bulk.unmarkAll": "Unmark all",
  "bulk.markMissing": "Mark the {{count}} missing achievements as unlocked?",
  "bulk.unmarkList": "Unmark the {{count}} achievements in this list?",
  "bulk.cancel": "Cancel",

  "set.label": "Achievements: {{source}}",
  "set.steamTitle": "Steam list",
  "set.points": "{{unlocked}}/{{total}} pts",
  "set.none": "No achievements here.",
  "set.more": "Show more ({{count}})",

  "unlink.button": "Unlink {{source}}",
  "unlink.title": "Unlink the {{source}} list?",
  "unlink.text":
    "It disappears from this game. Unlocks are kept and come back if you link it again.",
  "unlink.cancel": "Cancel",
  "unlink.confirm": "Unlink",

  "row.secret": "Secret achievement",
  "row.secretNoDescription": "Secret achievement: the source doesn't show the description.",
  "row.rarity": "{{value}}% of players",
  "row.rarityLow": "<{{value}}% of players",
  "row.points": "{{points}} pts",
  "row.unlockedOn": "unlocked on {{day}}",
  "row.unlockedOnSynced": "unlocked on {{day}} (synced)",
  "row.removed": "removed from the source",
  "row.showSpoiler": "Show spoiler",

  "picker.suggestions": "Suggestions",
  "picker.none": "No list found.",
  "picker.noneConsole":
    "No list found (the game's platform has no console on RetroAchievements: choose one below).",
  "picker.link": "Linked",
  "picker.linkButton": "Link",
  "picker.extra": "Extra",
  "picker.noName": "No name",
  "picker.conquests": "{{count}} achievements",
  "picker.pointsShort": "{{points}} pts",
  "picker.searchRA": "Search RetroAchievements",
  "picker.name": "Name",
  "picker.console": "Console",
  "picker.choose": "Choose…",
  "picker.search": "Search",
  "picker.pasteTitle": "Paste the id or the URL",
  "picker.source": "Source",
  "picker.idLabel": "Game id or URL on the source",
  "picker.link.submit": "Link",

  "credits.achievements": "Achievements: {{source}}",
  "credits.trophies": "Trophies: {{source}}",
  "credits.text":
    "Names, descriptions, icons and rarity come from the sources (Steam, RetroAchievements, PlayStation). Zerômetro is not affiliated with Valve, RetroAchievements or Sony.",
} as const satisfies Messages<typeof ptBR>;
