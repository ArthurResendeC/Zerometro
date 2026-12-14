import type { Messages } from "../../types";
import type { recap as ptBR } from "../pt-BR/recap";

export const recap = {
  "kicker.week": "Your week",
  "kicker.month": "Your {{month}}",
  "period.range": "{{from}} to {{to}}",
  "period.month": "{{month}} {{year}}",
  "day.label": "{{weekday}}, {{date}}",

  "compare.sameWeek": "Same as last week",
  "compare.sameMonth": "Same as last month",
  "compare.nothingWeek": "Nothing played last week",
  "compare.nothingMonth": "Nothing played last month",
  "compare.beforeWeek": "last week",
  "compare.beforeMonth": "last month",
  "compare.more": "{{percent}}% more than {{before}}",
  "compare.less": "{{percent}}% less than {{before}}",

  "profile.dawn": "Late-night owl",
  "profile.morning": "Morning player",
  "profile.afternoon": "Afternoon player",
  "profile.night": "Night player",
  "profile.weekend": "Weekend warrior",
  "profile.inDawn": "late at night",
  "profile.inMorning": "in the morning",
  "profile.inAfternoon": "in the afternoon",
  "profile.inNight": "at night",
  "profile.dayPartShare": "{{share}} of the timed playtime was {{part}}",
  "profile.weekendShare": "{{share}} of the playtime on the weekend",
} as const satisfies Messages<typeof ptBR>;
