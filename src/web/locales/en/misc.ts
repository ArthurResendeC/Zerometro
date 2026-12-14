import type { Messages } from "@shared/i18n/types";
import type { misc as ptBR } from "../pt-BR/misc";

export const misc = {
  "theme.publish": "Theme on sale in the shop",
  "theme.unpublish": "Theme out of the shop (buyers keep it)",
  "theme.variant": "Variant created as a draft",
  "theme.reset": "Theme back to the repo default",
  "theme.hide": "Theme hidden from the shop",
  "theme.unhide": "Theme visible again (unpublished)",
  "theme.variantOwnerOnly": "A variant belongs to its creator",
  "theme.adminOnly": "Admins only",
  "theme.draftDeleted": "Draft deleted",
  "theme.openFailed": "Couldn't open the theme.",
  "theme.previewTitle": "🧪 Theme preview (development)",
  "theme.previewHelp":
    "Only shows outside production. Shows the theme without saving it to the account, until you go back.",

  "psn.trophiesNone": "no new trophies",
  "psn.trophies_one": "1 new trophy",
  "psn.trophies_other": "{{count}} new trophies",
  "psn.linked_one": "{{count}} trophy list linked",
  "psn.linked_other": "{{count}} trophy lists linked",
  "psn.sessions": "+{{time}} in PlayStation sessions",
  "psn.failed": "{{count}} with errors ({{names}})",
  "psn.syncFailed": "The PlayStation sync failed",
  "psn.importNone": "No games imported",
  "psn.importCount_one": "{{count}} game imported from PlayStation",
  "psn.importCount_other": "{{count}} games imported from PlayStation",
  "psn.trophiesComing": "Trophies are coming in now, in the background",
  "psn.skipped_one": "{{count}} was left out ({{reasons}})",
  "psn.skipped_other": "{{count}} were left out ({{reasons}})",

  "timer.activeError": "You're already playing {{game}} since {{since}}",
  "timer.discarded": "Less than 1 minute of {{game}}: session discarded",

  "steam.restarted": "The server restarted during the sync. Try again.",
  "steam.syncFailed": "The Steam sync failed",

  "shop.ownedInUse": "{{name}} is yours, and it's already in use",
  "shop.ownedPick": "{{name}} is yours: pick it in Settings → Appearance",

  "profile.passwordChanged": "Password changed. Other devices will ask you to sign in again.",
  "profile.onlyThisDevice": "Done: only this device stays signed in.",

  "game.notInLibrary": "This game isn't in the library.",
  "game.loadFailed": "Couldn't load the game.",
  "game.backToLibrary": "Back to the library",
  "timer.none": "No timer running",
  "api.error": "Error {{status}}",
  "game.fallbackName": "Game",
  "rate.openFailed": "Couldn't open the rating.",
  "friend.notInGroup": "This person isn't in the group (or left the ranking).",

  "rating.deleted": "Rating deleted",
  "rating.promptHelp": "Takes about 2 minutes, one criterion at a time.",
  "completion.deleted": "Completion deleted",
  "library.offlineOrder": "No connection: the queue order only changes online",

  "sortBadge.last_session": "Last session",
  "sortBadge.started_at": "Started playing",
  "sortBadge.rating": "Your rating",
  "carousel.prev": "Previous",
  "carousel.next": "Next",
  "avatar.label": "Avatar",
  "avatar.flame": "Flame",
  "avatar.ghost": "Ghost",
  "avatar.slime": "Slime",
  "avatar.sword": "Sword",
  "avatar.potion": "Potion",
  "avatar.mushroom": "Mushroom",
  "avatar.skull": "Skull",
  "avatar.cat": "Cat",
  "avatar.star": "Star",
  "avatar.heart": "Heart",
  "avatar.controller": "Controller",
  "avatar.crown": "Crown",

  // Temas oficiais e pacotes de som (nomes e descrições).
  "theme.cartucho.name": "Cartridge",
  "theme.cartucho.description":
    "The classic Zerômetro look: stepped frame, pixel font and cartridge orange.",
  "theme.minimal.name": "Minimal",
  "theme.minimal.description":
    "Clean and modern: rounded corners, soft shadows and sans-serif type.",
  "theme.ladrao-fantasma.name": "Phantom Thief",
  "theme.ladrao-fantasma.description":
    "Red, black and white, cut-out panels and slanted titles. Steal the show.",
  "theme.fosforo.name": "Phosphor",
  "theme.fosforo.description": "CRT monitor: phosphor green on black, scanlines and glowing text.",
  "theme.tijolinho.name": "Brick",
  "theme.tijolinho.description": "Just four olive-green tones, like the 1989 handheld screen.",
  "theme.fliperama.name": "Arcade",
  "theme.fliperama.description":
    "Pink and cyan neon in the dark cabinet, with glowing frames. Insert a coin.",
  "theme.janela-azul.name": "Blue Window",
  "theme.janela-azul.description":
    "Blue gradient menu boxes with white borders, like classic RPGs.",
  "theme.minimal-claro.name": "Light Minimal",
  "theme.minimal-claro.description":
    "Minimal by day: light background, rounded corners and soft shadows.",
  "theme.alto-contraste.name": "High Contrast",
  "theme.alto-contraste.description":
    "Black, white and yellow, with large text and a font made to be easy to read. Free.",
  "theme.caderno.name": "Notebook",
  "theme.caderno.description": "Game diary: ruled paper, blue ink and serif type.",
  "theme.costa-neon.name": "Neon Coast",
  "theme.costa-neon.description":
    "Tropical sunset: pink and orange gradient, frosted glass and rounded corners.",
  "theme.cinzas.name": "Ashes",
  "theme.cinzas.description":
    "Old gold in the dark, carved-stone letters and no hurry. Get ready to give up.",
  "theme.reino-esquecido.name": "Forgotten Realm",
  "theme.reino-esquecido.description":
    "An underground kingdom: bluish black, pale white and thin, delicate frames.",
  "theme.noite-neon.name": "Neon Night",
  "theme.noite-neon.description":
    "Future city: warning yellow, cyan, cut corners and glitched titles.",
  "theme.submundo.name": "Underworld",
  "theme.submundo.description": "Flee the underworld: ember red, gold and Greek key borders.",
  "theme.pedra-antiga.name": "Ancient Stone",
  "theme.pedra-antiga.description": "Ancestral technology: dark slate and glowing turquoise lines.",
  "theme.mesa-de-cartas.name": "Card Table",
  "theme.mesa-de-cartas.description":
    "Teal felt, playing-card suits, red and blue chips and a pixel font.",
  "theme.fazendinha.name": "Little Farm",
  "theme.fazendinha.description":
    "Country life: parchment, wooden frames and warm late-afternoon tones.",
  "theme.ilha.name": "Island",
  "theme.ilha.description": "Island holiday: pastels, everything round and buttons that bounce.",
  "theme.platina.name": "Platinum",
  "theme.platina.description":
    "For platinum hunters: polished silver, trophies and a metallic shine on the frames.",
  "theme.abobora.name": "Pumpkin",
  "theme.abobora.description":
    "Halloween theme: pumpkin orange, witch purple and potion green. October only.",
  "theme.noite-feliz.name": "Silent Night",
  "theme.noite-feliz.description":
    "Christmas theme: pine green, bow red, gold and falling snow. December only.",
  "pack.cartucho.name": "8-bit Cartridge",
  "pack.cartucho.description": "Beeps and arpeggios of an old console.",
  "pack.minimal.name": "Minimal Tones",
  "pack.minimal.description": "Soft sine waves, like discreet notifications.",
  "pack.ladrao-fantasma.name": "Phantom Thief Sounds",
  "pack.ladrao-fantasma.description": "Dry sawtooth and heavy bass with impact.",
} as const satisfies Messages<typeof ptBR>;
