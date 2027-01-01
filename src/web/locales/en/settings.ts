import type { Messages } from "@shared/i18n/types";
import type { settings as ptBR } from "../pt-BR/settings";

export const settings = {
  title: "Settings",
  subtitle: "Your account and Zerômetro preferences.",
  navLabel: "Settings categories",
  saved: "Settings saved",

  "category.account": "Account",
  "category.account.description": "Name, avatar, password and connected devices.",
  "category.social": "Social",
  "category.social.description": "Showing up in the group and what friends see of your profile.",
  "category.appearance": "Appearance",
  "category.appearance.description": "The language, the interface theme and the sounds.",
  "category.game": "Game",
  "category.game.description":
    "Long session warning, how the library looks and how ratings are calculated.",
  "category.sync": "Sync",
  "category.sync.description":
    "Your Steam and PlayStation accounts: hours, achievements, trophies and game imports.",
  "category.admin": "Admin",
  "category.admin.description":
    "Invites, profiles, the streak minimum, the server's PlayStation and the official themes.",

  "language.title": "🌐 Language",
  "language.description": "The site's language on this and the other devices you sign in to.",
  "language.auto": "Default ({{name}})",
  "language.beta": "English is still being translated: some screens are in Portuguese for now.",

  "library.title": "📚 Library",
  "library.hideArchived": 'Hide archived games in "All"',
  "library.hideArchivedHint":
    '"Archived" is for what has sat untouched for years (not paused, not dropped), like the games from an old account. They stay in their own tab and show up when you search by name. Playing an archived game again brings it back to "Playing".',
  "library.badges": "Show where each game comes from",
  "library.badgesHint":
    "A badge on the corner of the cover with the linked account (Steam, PSN) or, without one, the platform you play on (Switch, PC…).",

  "streak.title": "🔥 Daily minimum for the streak",
  "streak.description":
    "Applies to every profile on the instance: a day only counts toward someone's streak if they play at least this much (adding up all games).",
  "longSession.title": "⏱️ Long session warning",
  "longSession.description":
    'When you stop a timer that has been running longer than this, Zerômetro asks "did you really play all that?" and lets you fix the time you stopped.',

  "audio.title": "🔊 Audio",
  "audio.description":
    "Sounds when you start and stop sessions, finish games and hit milestones, in your theme's style. Turning them on or off and the volume only apply to this device.",
  "audio.enabled": "Sound effects",
  "audio.volume": "Volume",
  "audio.list": "Sounds",
  "audio.listen": "Listen",
  "audio.listenName": "Listen: {{name}}",
  "audio.import": "Import",
  "audio.importName": "Import a sound file: {{name}}",
  "audio.importHint":
    "You can replace each sound with a file of yours (up to {{mb}} MB and {{seconds}} seconds). It stays in this browser only, for every profile that signs in here, and never goes to the server.",
  "audio.remove": "Remove",
  "audio.removeName": "Remove the sound file: {{name}}",
  "audio.importError.size": "The file is larger than {{mb}} MB.",
  "audio.importError.length": "The sound is longer than {{seconds}} seconds.",
  "audio.importError.decode": "This browser couldn't read the file as sound.",
  "audio.importError.storage": "Couldn't store the file in this browser.",
  "audio.sound.session-start": "Started playing",
  "audio.sound.session-stop": "Stopped playing",
  "audio.sound.game-finished": "Game finished",
  "audio.sound.streak-milestone": "Streak milestone",
  "audio.sound.goal-reached": "Yearly goal reached",
  "audio.sound.roulette-tick": "Roulette spinning",
  "audio.sound.roulette-win": "Roulette picked",

  "appearance.title": "🎨 Appearance",
  "appearance.description": "Your account's theme and sounds, on every device.",
  "appearance.moreThemes": "More themes in the shop",
  "appearance.sounds": "Sounds",
  "appearance.themeSounds": "Theme's sounds",
  "appearance.themeOwnSounds": "Theme's own (custom)",
  "appearance.themePackSounds": "Theme's ({{pack}})",
  "appearance.fluidMotion": "Smooth animations on classic themes",
  "appearance.fluidMotionHint":
    "Smooth transitions between screens and windows, like the modern themes. The look stays pixelated.",
  "appearance.themeEffects": "Theme effects",
  "appearance.themeEffectsHint":
    "Snow piles up at the bottom of the screen and your cursor (or finger) sweeps it away. Off, it just falls in the background.",
} as const satisfies Messages<typeof ptBR>;
