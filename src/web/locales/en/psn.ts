import type { Messages } from "@shared/i18n/types";
import type { psn as ptBR } from "../pt-BR/psn";

export const psn = {
  "cred.label": "🎮 Server PlayStation",
  "cred.help":
    "Sony doesn't have an open API like Steam's: Zerômetro reads the trophies and hours of anyone who links their PSN ID through a PSN account of the server itself.",
  "cred.linked": "✅ Linked",
  "cred.asUser": "as <strong>{{id}}</strong>",
  "cred.acceptedAt": " · Sony accepted it on {{when}}",
  "cred.renew":
    "The NPSSO usually lasts about 2 months; until then, the server renews the access on its own{{until}}. When it expires, this card warns you and you just paste a new one.",
  "cred.renewUntil": " (the current one is valid until {{when}})",
  "cred.disconnect": "Disconnect",

  "npsso.replace": "Replace the NPSSO",
  "npsso.label": "Account NPSSO",
  "npsso.checking": "Checking…",
  "npsso.save": "Save",
  "npsso.invalid": "Invalid NPSSO",

  "how.title": "How to link",
  "how.account": "the server account",
  "how.step1":
    "Create a PSN account just for Zerômetro. Don't use yours: the server keeps access to it and uses it to read everyone's profile.",
  "how.step2":
    'Sign in to playstation.com with that account and, in the same browser, open <link>{{url}}</link>. Copy what shows up (the whole <code>{"npsso":"…"}</code> works) and paste it above.',
  "how.step3":
    "The NPSSO works like the account's password: it's encrypted in the database and never comes back to the screen. Signing out of the account on playstation.com invalidates the NPSSO; close the tab without signing out.",
  "how.step4":
    'Privacy for whoever links a PSN ID: with "Games" and "Trophies" set to "Anyone", it works right away. Those who prefer "Friends only" can send a friend request to <strong>{{account}}</strong> on PSN; accept it with that account (in the PlayStation app) and that person\'s profile is read too.',
} as const satisfies Messages<typeof ptBR>;
