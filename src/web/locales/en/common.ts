import type { Messages } from "@shared/i18n/types";
import type { common as ptBR } from "../pt-BR/common";

export const common = {
  save: "Save",
  saving: "Saving…",

  // The game card (on every list) and "where I left off".
  "card.myRating": "My rating",
  "card.progress": "Progress on {{name}}, {{target}}",
  "progressTarget.achievements": "of achievements",
  "progressTarget.main": "of the main story",
  "progressTarget.extras": "toward main story + extras",
  "progressTarget.full": "toward 100%",
  "progressTarget.hours": "of the goal",
  "progressTarget.none": "",
  "cover.noCover": "No cover: {{name}}",
  "lastNote.line": "Where I left off ({{when}}): {{note}}",
  "lastNote.srLabel": "Where I left off: ",
  "lastNote.last": "Last time ({{when}}):",
  "lastNote.add": "Note where I left off",
  "lastNote.edit": "Edit where I left off",

  // The library statuses, the same text on every screen (and in the StatusBadge).
  "status.playing": "Playing",
  "status.endless": "Endless",
  "status.finished": "Finished",
  "status.backlog": "Backlog",
  "status.wishlist": "Wishlist",
  "status.paused": "Paused",
  "status.dropped": "Dropped",
  "status.archived": "Archived",
  "status.postgame": "Post-game",

  "date.placeholder": "mm/dd/yyyy",
  "date.openCalendar": "Open calendar",
  "date.required": "Enter the date",
  "date.invalid": "Invalid date: use mm/dd/yyyy",
  "date.afterMax": "The date can't be after {{max}}",
  "date.on": "{{label}} on {{date}}",
  "date.undated": "{{label}} (no date)",
  "date.quarter": "Q{{quarter}} {{year}}",

  "countdown.today": "Out today",
  "countdown.tomorrow": "Out tomorrow",
  "countdown.days": "{{days}} days to go",

  "ago.today": "today",
  "ago.yesterday": "yesterday",
  "ago.days": "{{count}} days ago",
  "ago.weeks": "{{count}} weeks ago",
  "ago.months": "{{count}} months ago",
  "ago.years_one": "1 year ago",
  "ago.years_other": "{{count}} years ago",

  "dayCount.days_one": "1 day",
  "dayCount.days_other": "{{days}} days",
  "dayCount.months": "~{{count}} months",
  "dayCount.years": "~{{years}} years",

  "duration.min": "At least {{value}}",
  "duration.max": "At most {{value}}",
  "duration.hours": "hours",
  "duration.minutes": "min",
  "duration.range": "{{description}} From {{min}} to {{max}}.",
  "dialog.close": "Close",
} as const satisfies Messages<typeof ptBR>;
