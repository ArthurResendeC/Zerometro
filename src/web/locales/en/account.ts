import type { Messages } from "@shared/i18n/types";
import type { account as ptBR } from "../pt-BR/account";

export const account = {
  "card.label": "👤 Your account",
  "card.description": "This is how friends see you in the group.",
  "card.loginAs": "You sign in as <strong>@{{handle}}</strong>.",

  "profile.name": "Name",
  "profile.saving": "Saving…",
  "profile.save": "Save profile",

  "password.change": "Change password",
  "password.set": "Set a password",
  "password.setHelp":
    "Today you sign in with the instance token. With a password, you sign in as @owner (the token still works for emergencies).",
  "password.current": "Current password",
  "password.new": "New password",
  "password.repeat": "Repeat",
  "password.tooShort": "The password needs at least {{min}} characters",
  "password.mismatch": "The two passwords don't match",
  "password.saving": "Saving…",
  "password.save": "Save password",

  "signout.help":
    'Access lasts 30 days on each device and renews on its own with use. "Sign out other devices" also disconnects the AI connectors (you just approve them again).',
  "signout.this": "Sign out of this device",
  "signout.others": "Sign out other devices",

  "people.label": "🕹️ People",
  "people.description":
    "Invite friends to have their own profile on this instance. Each invite is a link that works once, for 7 days. Everyone here shows up in the group ranking (whoever doesn't want that turns it off in their settings).",
  "people.inviteCreated": "Invite created",
  "people.resetTitle": "New password link for {{name}}",
  "people.inviteFor": "Who is it for? (optional)",
  "people.inviteExample": "E.g.: John from college",
  "people.creating": "Creating…",
  "people.create": "Create invite",

  "link.copied": "Link copied",
  "link.copyFailed": "Couldn't copy: select the link and copy it by hand",
  "link.copy": "Copy link",
  "link.share": "Share",
  "link.shareText": "Join Zerômetro!",
  "link.close": "Close",
  "link.expires":
    "Works once, until {{date}}. Once you close this, you can't see the link again (just create another).",

  "users.title": "Profiles ({{count}})",
  "users.noHandle": "no-handle",
  "users.admin": "admin",
  "users.suspended": "suspended",
  "users.lastPlayed": "Last played on {{date}}",
  "users.noSessions": "No sessions yet",
  "users.reset": "New password",
  "users.reactivate": "Reactivate",
  "users.suspend": "Suspend",

  "pending.title": "Links not used yet",
  "pending.resetFor": "New password for {{name}}",
  "pending.someone": "someone",
  "pending.noNote": "Invite without a note",
  "pending.expires": "Expires on {{date}}",
  "pending.revoke": "Revoke",
} as const satisfies Messages<typeof ptBR>;
