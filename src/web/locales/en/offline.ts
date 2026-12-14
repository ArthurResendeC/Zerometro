import type { Messages } from "@shared/i18n/types";
import type { offline as ptBR } from "../pt-BR/offline";

export const offline = {
  "banner.label": "No connection",
  "banner.text":
    "Showing what was already opened on this device. Sessions and timers are kept and go to the server when the connection is back.",

  "pending.count_one": "{{count}} pending action",
  "pending.count_other": "{{count}} pending actions",
  "pending.failed_one": "{{count}} rejected",
  "pending.failed_other": "{{count}} rejected",
  "pending.title": "Pending",
  "pending.descFailed": "The server didn't accept these. See the reason and discard when you like.",
  "pending.descOnline": "Done without a connection. They go to the server on their own, in order.",
  "pending.descOffline": "No connection right now. They stay saved on this device until it's back.",
  "pending.empty": "All sent.",
  "pending.sending": "Sending…",
  "pending.sendNow": "Send now",
  "pending.failedReason": "Rejected: {{reason}}",
  "pending.unknownError": "unknown error",
  "pending.waiting": "Waiting to send",
  "pending.waitingConnection": "Waiting for connection",
  "pending.discardLabel": "Discard: {{game}}, {{action}}",
  "pending.discardTitle": "Discard?",
  "pending.discardText": "{{game}}: {{action}}. It won't go to the server and can't be undone.",
  "pending.discardDependents": " The end of this timer, also queued, goes with it.",
  "pending.keep": "Keep",
  "pending.discard": "Discard",
  "pending.dependsFailed": "The start of this timer was not accepted by the server",

  "action.log": "Session of {{time}} on {{date}}",
  "action.timerStart": "Started at {{hour}} on {{date}}",
  "action.timerStop": "Stopped at {{hour}} ({{time}})",
  "action.timerCancel": "Discarded the timer",

  "sync.saved_one": "Session synced",
  "sync.saved_other": "{{count}} sessions synced",
  "sync.failed_one": "An offline action was not accepted",
  "sync.failed_other": "{{count}} offline actions were not accepted",
  "sync.failedHint": "See the reason under pending, at the top of the screen.",

  "queued.offline": "No connection: it goes to the server when it's back.",
} as const satisfies Messages<typeof ptBR>;
