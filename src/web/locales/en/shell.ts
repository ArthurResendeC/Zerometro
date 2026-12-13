import type { Messages } from "@shared/i18n/types";
import type { shell as ptBR } from "../pt-BR/shell";

export const shell = {
  "nav.home": "Home",
  "nav.library": "Library",
  "nav.forecast": "Forecast",
  "nav.forecastTitle": "Backlog forecast",
  "nav.stats": "Stats",
  "nav.profile": "Profile",
  "nav.profileTitle": "Gamer profile",
  "nav.group": "Group",
  "header.settings": "Settings ({{name}})",
  "header.logSession": "Log session",
  notFound: "Page not found.",

  "timer.playing": "Playing",
  "timer.offline": "offline",
  "timer.offlineTitle": "Started without a connection: it goes to the server when it's back",
  "timer.clock": "Play time",
  "timer.stop": "Stop",
  "timer.play": "Play",
  "timer.start": "Start playing",
  "timer.discardLabel": "Discard timer",
  "timer.discardTitle": "Discard the timer?",
  "timer.discardDescription": "The time playing {{game}} since {{time}} won't be logged.",
  "timer.keepPlaying": "Keep playing",
  "timer.discard": "Discard",
  "long.title": "Did you really play all that?",
  "long.description":
    "The {{game}} timer has been running for {{elapsed}}, since {{time}} on {{date}}.",
  "long.stoppedAt": "I stopped at",
  "long.save": "Save {{minutes}}",
  "long.futureTime": "✕ That time hasn't come yet.",
  "long.max24h": "A session can last up to 24h: enter the time you stopped",
  "long.stopNow": "Yes, stop now ({{elapsed}})",
} as const satisfies Messages<typeof ptBR>;
