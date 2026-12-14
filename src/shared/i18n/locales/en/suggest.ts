import type { Messages } from "../../types";
import type { suggest as ptBR } from "../pt-BR/suggest";

export const suggest = {
  "time.short": "30 min",
  "time.medium": "1–2h",
  "time.long": "All afternoon",

  "mood.curto": "Short",
  "mood.leve": "Light",
  "mood.historia": "Story",
  "mood.desafio": "Challenge",
  "mood.coop": "Co-op",

  "reason.paused": "It's paused: how about picking it back up?",
  "reason.endlessShort": "Endless: a run fits in a short time",
  "reason.lastNote": "You stopped at: {{note}}",
  "reason.playedToday": "Played today: keep the momentum",
  "reason.playedYesterday": "Played yesterday: keep the momentum",
  "reason.playedDaysAgo": "Played {{count}} days ago: keep the momentum",
  "reason.stale": "Idle for {{weeks}} weeks",
  "reason.goalToday": "You can hit today's goal: about {{time}} left",
  "reason.finishToday": "You can finish it today: about {{time}} left",
  "reason.almostDone": "Almost there: about {{time}}",
  "reason.pastEstimate": "Past the estimated time: it should be almost done",
  "reason.goodAfternoon": "A good afternoon to start",
  "reason.shortStory": "Short: about {{time}} of story",
  "reason.almostAll": "Only about {{time}} left",
  "reason.light": "Light: {{genre}}",
  "reason.lightTheme": "Light and relaxed",
  "reason.story": "Story-focused",
  "reason.challenge": "Challenge: {{genre}}",
  "reason.challengeTheme": "Demands skill",
  "reason.coop": "You can play together",
} as const satisfies Messages<typeof ptBR>;
