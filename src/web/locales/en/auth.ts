import type { Messages } from "@shared/i18n/types";
import type { auth as ptBR } from "../pt-BR/auth";

// Sign-in, invite, sign-up and password-reset screens (public, before login).

export const auth = {
  "login.tagline": "Your game backlog and the time you play.",
  "login.handle": "@handle",
  "login.password": "Password",
  "login.token": "Instance token",
  "login.submit": "Sign in",
  "login.signingIn": "Signing in…",
  "login.tokenWrong": "Wrong token. It lives in the instance's .env file (ZEROMETRO_TOKEN).",
  "login.credentialsWrong":
    "Wrong @handle or password. Forgot it? Ask whoever invited you for a new link.",
  "login.refused": "The server refused the sign-in (error {{status}}). Try again later.",
  "login.network": "Couldn't reach the server. Check your connection and try again.",
  "login.noProfile":
    "No profile yet? Ask whoever runs this instance for an invite. Access lasts 30 days on this device.",
  "login.toToken": "I'm the admin: sign in with the token",
  "login.toPassword": "Sign in with @handle and password",

  "invite.opening": "Opening the invite…",
  "invite.failed": "Couldn't open the invite. Check your connection and try again.",
  "invite.haveProfile": "I already have a profile: sign in",

  "signup.invited": "invited you!",
  "signup.help": "Create your profile to log what you play and compare with the group.",
  "signup.name": "Name",
  "signup.avatar": "Avatar",
  "signup.handleHelp":
    "It's how you sign in and how friends find you. 3 to 20 letters without accents, numbers or _.",
  "signup.creating": "Creating…",
  "signup.submit": "Create profile",
  "signup.passwordsDiffer": "The two passwords don't match",
  "signup.checkFields": "Check the fields",

  "reset.newFor": "New password for",
  "reset.devices": "Devices and connectors that were signed in will ask to sign in again.",
  "reset.invalid": "Invalid password",
  "reset.saving": "Saving…",
  "reset.submit": "Save password and sign in",

  "password.label": "Password",
  "password.repeat": "Repeat the password",
  "password.help": "At least {{min}} characters.",
} satisfies Messages<typeof ptBR>;
