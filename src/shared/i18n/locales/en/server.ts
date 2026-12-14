import type { Messages } from "../../types";
import type { server as ptBR } from "../pt-BR/server";

// Mensagens da API em inglês (US English). As chaves vêm de `../pt-BR/server.ts`.

export const server = {
  internal: "Internal error",

  "auth.tooManyAttempts": "Too many failed attempts. Wait a few minutes and try again.",
  "auth.wrongToken": "Wrong token",
  "auth.wrongCredentials": "Wrong @handle or password",
  "auth.signInAgain": "Sign in again to continue",
  "auth.adminOnly": "Only the instance admin can do that",
  "auth.wrongPassword": "The current password is wrong",

  "consent.title": "Connect to Zerômetro",
  "consent.heading": "Connect to {{name}}?",
  "consent.unknownApp": "An app",
  "consent.intro":
    "<strong>{{who}}</strong> wants to see and change your library, sessions, timer and stats. If you allow it, you'll go back to <strong>{{where}}</strong>.",
  "consent.handle": "@handle",
  "consent.password": "Password",
  "consent.adminHint":
    "Admin without a password? Leave the @handle empty and use the instance token.",
  "consent.deny": "Cancel",
  "consent.allow": "Allow",
  "consent.wrongCredentials": "Wrong @handle or password.",
  "consent.errorTitle": "Couldn't connect",
  "consent.unregisteredApp":
    "The app that asked for access isn't registered on this instance. Remove the connector and connect again.",
  "consent.unregisteredRedirect": "The app asked to go back to an address it didn't register.",
  "consent.reconnect": "Connect the app again",

  "status.playing": "Playing",
  "status.endless": "Endless",
  "status.finished": "Finished",
  "status.backlog": "Backlog",
  "status.wishlist": "Wishlist",
  "status.paused": "Paused",
  "status.dropped": "Dropped",
  "status.archived": "Archived",

  "sourceName.steam": "Steam",
  "sourceName.psn": "PlayStation",
  "sourceName.retroachievements": "RetroAchievements",
  "sourceNameStart.steam": "Steam",
  "sourceNameStart.psn": "PlayStation",
  "sourceNameStart.retroachievements": "RetroAchievements",
  "source.rateLimited": "{{source}} asked for a break from requests: try again after {{time}}",
  "source.notConfigured": "{{source}} is not configured: {{fix}}",
  "source.fix.setEnv": "set {{name}}",
  "source.fix.psnServer": "the admin needs to connect the server's PlayStation account",
  "source.network": "Network error calling {{source}} ({{path}})",
  "source.http": "{{source}} answered HTTP {{status}} at {{path}}",
  "source.httpDetail": "{{source}} answered HTTP {{status}} at {{path}}: {{detail}}",
  "source.invalidResponse": "{{source}} returned an invalid response at {{path}}",
  "source.unreachable": "Couldn't reach {{source}}",

  "gameType.main": "Game",
  "gameType.expansion": "Expansion",
  "gameType.standaloneExpansion": "Standalone Expansion",
  "gameType.episode": "Episode",
  "gameType.remake": "Remake",
  "gameType.remaster": "Remaster",
  "gameType.expandedGame": "Expanded Game",
  "gameType.port": "Port",
  "igdb.notConfigured": "IGDB is not configured: set IGDB_CLIENT_ID and IGDB_CLIENT_SECRET",
  "igdb.twitchToken": "Couldn't get the Twitch token (HTTP {{status}})",
  "igdb.network": "Network error calling IGDB (/{{endpoint}})",
  "igdb.http": "IGDB answered HTTP {{status}} at /{{endpoint}}: {{detail}}",

  "steam.profilePrivate":
    'Your Steam profile doesn\'t show your games. On Steam, under Edit Profile → Privacy Settings, set "Game details" to Public',
  "steam.notLinked": "Connect your Steam profile in Settings to sync",
  "steam.notAProfile": "That doesn't look like a Steam profile",
  "steam.profileNotFound": "Steam profile {{steamId}} not found",
  "steam.vanityNotFound": "No Steam profile at /id/{{vanity}}",

  "psn.profilePrivate":
    'Your PlayStation profile doesn\'t show your games or trophies. In Settings → Users and Accounts → Privacy, set "Games" and "Trophies" to "Anyone"',
  "psn.profilePrivateFriend":
    'Your PlayStation profile doesn\'t show your games or trophies. In Settings → Users and Accounts → Privacy, set "Games" and "Trophies" to "Anyone", or "Friends Only" if you are friends with {{onlineId}} (Zerômetro\'s PSN account)',
  "psn.notLinked": "Connect your PSN ID in Settings to sync",
  "psn.idNotFound": "PSN ID not found: {{onlineId}}",
  "psn.authNetwork": "Network error signing in to PlayStation",
  "psn.authHttp": "PlayStation answered HTTP {{status}} during sign-in",
  "psn.serverNotLinked":
    "PlayStation isn't connected on the server: the admin needs to paste the NPSSO in Settings",
  "psn.npssoRejected":
    "Sony rejected this NPSSO. Sign in to playstation.com with the Zerômetro account, open https://ca.account.sony.com/api/v1/ssocookie and copy the value again",

  "coins.insufficient":
    "You need {{missing}} more coins: the item costs {{price}} and you have {{balance}}",

  "invite.invalid": "This link is no longer valid. Ask whoever invited you for a new one.",
  "invite.notFound": "Invite not found",
  "invite.used": "This invite has already been used",
  "profile.notFound": "Profile not found",
  "user.handleTaken": "@{{handle}} is already taken",
  "user.noOwner": "The instance admin doesn't exist",
  "user.cantDisableAdmin": "The admin can't be suspended",
  "group.notMember": "@{{handle}} isn't in the group",

  "game.notFound": "Game {{gameId}} not found",
  "game.notFoundInIgdb": "Game {{igdbId}} not found on IGDB",

  "library.notInLibrary": "Game {{gameId}} isn't in the library",
  "library.nameOrIdRequired": "Enter the game's name or id",
  "library.noMatch": 'No game in the library has "{{ref}}" in its name',
  "library.ambiguous": '"{{ref}}" matches {{total}} games: {{list}}. Use the id.',
  "library.alreadyIn": '"{{name}}" is already in the library ({{status}})',
  "library.syncBeforeAccountTime":
    'Sync "{{name}}" with Steam or PlayStation before using the playtime from there',
  "library.startFuture": "The start date can't be in the future",
  "library.finishFuture": "The finish date can't be in the future",
  "library.finishBeforeStart": "The finish date can't be before the start date",
  "library.hoursNeedsHoursGoal": 'hours only applies with goal "hours"',
  "purchase.dateFuture": "The purchase date can't be in the future",
  "purchase.subscriptionNoPrice":
    "A subscription game has no price paid: uncheck the subscription to enter the price",
  "goal.hoursRequired": "Enter how many hours the goal has",
  "goal.hoursOnlyWithHours": "Goal hours only apply to an hours goal",
  "queue.notBacklogOne": "This game isn't in the Backlog: only Backlog games go in the queue",
  "queue.notBacklogMany": "Some games aren't in the Backlog: only Backlog games go in the queue",
  "queue.wrongStatus": '"{{name}}" is in {{status}}: only Backlog games go in the queue',
  "forecast.deadlinePast": "The deadline can't be in the past",
  "forecast.deadlineOrDays": "Pass deadline or days, not both",

  "timer.alreadyPlaying": "You're already playing {{game}} since {{since}}",
  "timer.startedLater": "{{game}} started at {{since}}, after this start: stop or discard it first",
  "timer.notRunningAnymore": "That timer isn't running anymore",
  "timer.notFound": "Timer not found: it was discarded or deleted",
  "timer.noneRunning": "No timer running",

  "session.notFound": "Session {{id}} not found",
  "session.nothingToNote": "This game has no session to add a note to yet",
  "session.manualNoTimes": "Session {{id}} was logged manually and has no start/end time",
  "session.minOneMinute": "A session must be at least 1 minute long",
  "session.max24h": "A session can last up to 24h: adjust the end time",
  "session.endFuture": "The session end can't be in the future",
  "session.dateFuture": "The session date can't be in the future",
  "session.dayOver24h": "That would be {{hours}}h played on {{day}}, more than 24h in a day",

  "completion.notFound": "Completion {{id}} not found",
  "completion.dateFuture": "The completion date can't be in the future",
  "rating.notFound": "Rating {{id}} not found",
  "rating.completionNotThisGame": "Completion {{id}} isn't from this game",

  "objective.notFound": "Objective {{id}} not found",
  "objective.max": "A game can have at most {{max}} objectives",
  "objective.reorderIncomplete": "The new order must include every objective of the game, once",
  "objective.syncedReadOnly": "Synced achievements can't be edited here",

  "achievement.unrecognizedGame": 'Couldn\'t find a {{source}} game in "{{id}}"',
  "achievement.setNotFollowed": "Game {{gameId}} doesn't follow list {{setId}}",
  "achievement.notInLists": "Achievement {{ids}} isn't in this game's lists",
  "achievement.dateFuture": "The unlock date can't be in the future",
  "achievement.noLists": "This game doesn't follow any achievement list",
  "achievement.nameOrIdRequired": "Enter the achievement's name or id",
  "achievement.noMatch": 'No achievement has "{{ref}}" in its name (use list_achievements)',
  "achievement.ambiguous": '"{{ref}}" matches {{total}} achievements: {{list}}. Use the id.',
  "achievement.sourceHasNone": "{{source}} has no achievements for game {{id}}",

  "theme.notFound": "Theme not found",
  "theme.usesBaseSounds": "This theme uses its base's sounds",
  "theme.notOfficial": "That theme isn't official",
  "theme.lowContrast": "Contrast too low to read (minimum {{min}}:1): {{list}}",
  "theme.lowContrastMore":
    "Contrast too low to read (minimum {{min}}:1): {{list}} and {{more}} more",
  "theme.notAColor": "{{token}} isn't a color of this theme",
  "theme.notAColorOf": "{{token}} isn't a color of {{base}}",
  "theme.nameTaken": "There's already a theme called {{name}}",
  "theme.baseNotFound": "Base theme not found",
  "theme.baseMustBeOfficial": "A theme's base must be an official theme",
  "theme.tooMany":
    "You already have {{max}} draft or for-sale themes: unpublish or delete one first",
  "theme.needsBaseToCreate": "To create from {{base}}, you need to own that theme",
  "theme.publishedImmutable": "A published theme can't change: create a variant to change it",
  "theme.forSaleNeedsPrice": "A theme for sale needs a price",
  "theme.hiddenByAdmin": "The admin removed this theme from the shop",
  "theme.setPriceToPublish": "Set a price to publish",
  "theme.priceRange": "The price goes from {{min}} to {{max}} coins",
  "theme.notForSale": "This theme isn't for sale",
  "theme.onlyDraftDelete":
    "Only drafts can be deleted; unpublish the theme to remove it from the shop",
  "theme.alreadySold": "This theme has already been sold: unpublish it instead of deleting",
  "theme.draftNoVariant": "A draft can still be edited: it doesn't need a variant",
  "soundPack.notFound": "Sound pack not found",
  "shop.yours": "{{name}} is yours",
  "shop.notForSale": "{{name}} isn't for sale",
  "shop.alreadyOwned": "You already own {{name}}",
  "shop.needsBase": "To buy {{name}}, you need the {{base}} theme",
  "settings.needsBaseTheme": "{{name}} needs the {{base}} theme, which you don't own yet",
  "settings.themeNotOwned": "You don't own the {{name}} theme yet",
  "settings.soundPackNotOwned": "You don't own the {{name}} sound pack yet",

  "recap.slideNotFound": "The slide \"{{slide}}\" doesn't exist in this period's recap",
} as const satisfies Messages<typeof ptBR>;
