import type { Messages } from "../../types";
import type { store as ptBR } from "../pt-BR/store";

export const store = {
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
  "theme.janela-azul.fx.--fx-bar-top": "Window gradient (top)",
  "theme.janela-azul.fx.--fx-bar-bottom": "Window gradient (bottom)",

  "theme.vidro.name": "Glass",
  "theme.vidro.description":
    "Blue glass windows, glossy buttons and a taskbar with a clock, like a 2009 computer.",
  "theme.vidro.fx.--fx-sky": "Blue background light",
  "theme.vidro.fx.--fx-leaf": "Green background light",
  "theme.vidro.fx.--fx-glass": "Window glass",
  "theme.vidro.fx.--fx-shine": "Shine",

  "theme.colina.name": "Hillside",
  "theme.colina.description":
    "Blue title bars, a green button and a hill under the sky, like the family computer in 2001.",
  "theme.colina.fx.--fx-bar-top": "Window bar (top)",
  "theme.colina.fx.--fx-bar-bottom": "Window bar (bottom)",
  "theme.colina.fx.--fx-close": "Close button",
  "theme.colina.fx.--fx-hill": "Front hill",
  "theme.colina.fx.--fx-hill-far": "Far hill",
  "theme.colina.fx.--fx-cloud": "Clouds",

  "theme.pagina-pessoal.name": "Personal Page",
  "theme.pagina-pessoal.description":
    "Tiled background, blue links, raised buttons and a visitor counter. Always under construction.",
  "theme.pagina-pessoal.fx.--fx-tile": "Background tile",
  "theme.pagina-pessoal.fx.--fx-face": "Button face",
  "theme.pagina-pessoal.fx.--fx-light": "Bevel light",
  "theme.pagina-pessoal.fx.--fx-hazard": "Construction stripe",
  "theme.pagina-pessoal.fx.--fx-led": "Counter digits",

  "theme.vaporwave.name": "Vaporwave",
  "theme.vaporwave.description":
    "Lilac and cyan, 90s windows and an endless grid under a striped sun.",
  "theme.vaporwave.fx.--fx-grid": "Grid",
  "theme.vaporwave.fx.--fx-sun-top": "Sun (top)",
  "theme.vaporwave.fx.--fx-sun-bottom": "Sun (bottom)",
  "theme.vaporwave.fx.--fx-bar-start": "Window bar (start)",
  "theme.vaporwave.fx.--fx-bar-end": "Window bar (end)",
  "theme.vaporwave.fx.--fx-face": "Window buttons",

  "theme.minimal-claro.name": "Light Minimal",
  "theme.minimal-claro.description":
    "Minimal by day: light background, rounded corners and soft shadows.",
  "theme.minimal-claro.fx.--fx-shadow": "Shadows",

  "theme.alto-contraste.name": "High Contrast",
  "theme.alto-contraste.description":
    "Black, white and yellow, with large text and a font made to be easy to read. Free.",

  "theme.caderno.name": "Notebook",
  "theme.caderno.description": "Game diary: ruled paper, blue ink and serif type.",
  "theme.caderno.fx.--fx-margin": "Margin line",
  "theme.caderno.fx.--fx-highlight": "Highlighter",

  "theme.costa-neon.name": "Neon Coast",
  "theme.costa-neon.description":
    "Tropical sunset: pink and orange gradient, frosted glass and rounded corners.",
  "theme.costa-neon.fx.--fx-sunset-1": "Sunset: orange",
  "theme.costa-neon.fx.--fx-sunset-2": "Sunset: yellow",
  "theme.costa-neon.fx.--fx-sunset-3": "Sunset: coral",
  "theme.costa-neon.fx.--fx-sunset-4": "Sunset: peach",

  "theme.cinzas.name": "Ashes",
  "theme.cinzas.description":
    "Old gold in the dark, carved-stone letters and no hurry. Get ready to give up.",

  "theme.reino-esquecido.name": "Forgotten Realm",
  "theme.reino-esquecido.description":
    "An underground kingdom: bluish black, pale white and thin, delicate frames.",
  "theme.reino-esquecido.fx.--fx-mist": "Mist",

  "theme.noite-neon.name": "Neon Night",
  "theme.noite-neon.description":
    "Future city: warning yellow, cyan, cut corners and glitched titles.",
  "theme.noite-neon.fx.--fx-glitch": "Title glitch",

  "theme.submundo.name": "Underworld",
  "theme.submundo.description": "Flee the underworld: ember red, gold and Greek key borders.",
  "theme.submundo.fx.--fx-ember": "Embers",

  "theme.pedra-antiga.name": "Ancient Stone",
  "theme.pedra-antiga.description": "Ancestral technology: dark slate and glowing turquoise lines.",

  "theme.mesa-de-cartas.name": "Card Table",
  "theme.mesa-de-cartas.description":
    "Teal felt, playing-card suits, red and blue chips and a pixel font.",
  "theme.mesa-de-cartas.fx.--fx-shadow": "Shadows",

  "theme.fazendinha.name": "Little Farm",
  "theme.fazendinha.description":
    "Country life: parchment, wooden frames and warm late-afternoon tones.",
  "theme.fazendinha.fx.--fx-wood": "Wood grain",

  "theme.ilha.name": "Island",
  "theme.ilha.description": "Island holiday: pastels, everything round and buttons that bounce.",
  "theme.ilha.fx.--fx-dots-1": "Dots (1)",
  "theme.ilha.fx.--fx-dots-2": "Dots (2)",

  "theme.platina.name": "Platinum",
  "theme.platina.description":
    "For platinum hunters: polished silver, trophies and a metallic shine on the frames.",
  "theme.platina.fx.--fx-shine": "Metal shine",
  "theme.platina.fx.--fx-sheen": "Sheen",
  "theme.platina.fx.--fx-metal-dark": "Dark metal",

  "theme.abobora.name": "Pumpkin",
  "theme.abobora.description":
    "Halloween theme: pumpkin orange, witch purple and potion green. October only.",
  "theme.abobora.fx.--fx-glow": "Purple glow",
  "theme.abobora.fx.--fx-sparkle": "Sparkles",

  "theme.noite-feliz.name": "Silent Night",
  "theme.noite-feliz.description":
    "Christmas theme: pine green, bow red, gold and falling snow. December only.",
  "theme.noite-feliz.fx.--fx-gold": "Gold",
  "theme.noite-feliz.fx.--fx-snow": "Snow and stripes",

  "pack.cartucho.name": "8-bit Cartridge",
  "pack.cartucho.description": "Beeps and arpeggios of an old console.",
  "pack.minimal.name": "Minimal Tones",
  "pack.minimal.description": "Soft sine waves, like discreet notifications.",
  "pack.ladrao-fantasma.name": "Phantom Thief Sounds",
  "pack.ladrao-fantasma.description": "Dry sawtooth and heavy bass with impact.",
  "pack.vidro.name": "Glass Bells",
  "pack.vidro.description": "Clear bells over a soft layer, like a computer starting up.",
  "pack.colina.name": "Hillside Piano",
  "pack.colina.description": "Piano and strings, like an afternoon at the family computer.",
  "pack.multimidia.name": "Multimedia Kit",
  "pack.multimidia.description":
    "Brass from a 90s sound card, with a fanfare when you finish a game.",
} as const satisfies Messages<typeof ptBR>;
