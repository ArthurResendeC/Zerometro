import type { Messages } from "@shared/i18n/types";
import type { library as ptBR } from "../pt-BR/library";

export const library = {
  title: "Library",
  addGame: "Add game",
  filterByName: "Filter by name",
  statusTabs: "Status",
  all: "All",
  postgameOnly: "Post-game only",

  "archived.hidden_one": '1 archived game is hidden from "All":',
  "archived.hidden_other": '{{count}} archived games are hidden from "All":',
  "archived.see": "show",
  "archived.changeInSettings": "change in Settings",

  "empty.filtered": "No games match this filter.",
  "empty.library": "Your library is empty.",

  "sort.label": "Sort by",
  "sort.last_session": "Last session",
  "sort.started_at": "Started playing",
  "sort.rating": "My rating",
  "sort.flipDesc": "Descending order (flip)",
  "sort.flipAsc": "Ascending order (flip)",
  "sort.titleDesc": "Descending",
  "sort.titleAsc": "Ascending",
} satisfies Messages<typeof ptBR>;
