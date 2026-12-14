import type { Messages } from "@shared/i18n/types";
import type { suggest as ptBR } from "../pt-BR/suggest";

export const suggest = {
  loading: "Loading…",
  time: "How much time do you have?",
  mood: "Mood",
  platform: "Platform",
  anyPlatform: "Any platform",
  coopEmpty: "No co-op game in progress or up next.",
  moodEmpty: "Nothing in progress, up next or paused fits that.",
  drawAgain: "Draw again",
  seeSuggestions: "See suggestions",
  draw: "🎰 Draw",
  playThis: "Play this one",
} as const satisfies Messages<typeof ptBR>;
