import type { Messages } from "../../types";
import type { labels as ptBR } from "../pt-BR/labels";

export const labels = {
  "completion.main": "Story",
  "completion.extras": "Story + extras",
  "completion.full": "100%",

  "feed.top_rated": "Well-reviewed releases",
  "feed.trending": "Trending",
  "feed.upcoming": "Upcoming releases",

  "store.physical": "Physical copy",

  "emulated.known": "emulated on {{device}}",
  "emulated.other": "emulated on {{device}}",
  "emulated.knownAlone": "Emulated on {{device}}",
  "emulated.otherAlone": "Emulated on {{device}}",
  "emulated.withPlatform": "{{platform}} ({{emulated}})",
} as const satisfies Messages<typeof ptBR>;
