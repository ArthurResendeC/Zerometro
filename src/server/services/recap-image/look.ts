import { officialColors, type ColorTokens } from "../../../shared/theme-colors";
import type { RecapSlideId } from "../../../shared/recap-slides";
import { DEFAULT_THEME, type OfficialThemeId, officialThemeIds } from "../../../shared/themes";
import { PIXEL_FONT, TEXT_FONT } from "./assets";
import type { Locale } from "../../../shared/i18n";

// O visual das imagens do recap no tema do usuário: as cores saem dos tokens do tema (os mesmos
// do CSS gerado pelo servidor) e a tipografia e a forma, da base dele (src/web/themes/<base>.css).
// Os tamanhos das imagens foram medidos no Cartucho; os outros temas escalam pelo que o CSS deles
// define (display-md e text-base), e o teste confere esta tabela contra os arquivos de CSS.

export interface RecapPalette {
  bg: string;
  fg: string;
  card: string;
  cardFg: string;
  muted: string;
  primary: string;
  /** Trilho das barras e quadro das capas que não vieram. */
  track: string;
  border: string;
  up: string;
  down: string;
  /** A faixa do perfil na imagem geral. */
  band: string;
  bandFg: string;
  /** Fundo e texto de cada slide (o `slideThemes` da web). */
  slides: Record<RecapSlideId, { bg: string; fg: string }>;
}

export interface ThemeFont {
  family: string;
  weight: number;
}

/** Tipografia e forma de uma base, em px da web (como estão no CSS dela). */
export interface BaseTypography {
  display: ThemeFont;
  body: ThemeFont;
  /** --display-md (16 no Cartucho). */
  displayMd: number;
  /** --text-base (22 no Cartucho). */
  textBase: number;
  /** --radius (0 no Cartucho). */
  radius: number;
  /** Espessura da moldura: o degrau do Cartucho (4) ou o anel dos outros (--frame-spread). */
  frame: number;
}

const PIXEL: ThemeFont = { family: PIXEL_FONT, weight: 400 };
const TEXT: ThemeFont = { family: TEXT_FONT, weight: 400 };
const font = (family: string, weight = 400): ThemeFont => ({ family, weight });

const cartucho: BaseTypography = {
  display: PIXEL,
  body: TEXT,
  displayMd: 16,
  textBase: 22,
  radius: 0,
  frame: 4,
};

/**
 * Uma entrada por base. Pesos de display arredondados para a centena (o 650 do Minimal vira 700):
 * a fonte é baixada estática, num peso só.
 */
export const baseTypography: Record<OfficialThemeId, BaseTypography> = {
  cartucho,
  tijolinho: cartucho,
  fliperama: cartucho,
  fosforo: { ...cartucho, display: TEXT, displayMd: 28, frame: 2 },
  minimal: {
    display: font("Inter", 700),
    body: font("Inter"),
    displayMd: 17,
    textBase: 15,
    radius: 12,
    frame: 1,
  },
  "minimal-claro": {
    display: font("Inter", 700),
    body: font("Inter"),
    displayMd: 17,
    textBase: 15,
    radius: 12,
    frame: 1,
  },
  "ladrao-fantasma": {
    display: font("Anton"),
    body: font("Barlow Semi Condensed"),
    displayMd: 22,
    textBase: 17,
    radius: 0,
    frame: 3,
  },
  "janela-azul": {
    display: font("DotGothic16"),
    body: font("DotGothic16"),
    displayMd: 20,
    textBase: 16,
    radius: 6,
    frame: 2,
  },
  vidro: {
    display: font("Open Sans", 600),
    body: font("Open Sans"),
    displayMd: 18,
    textBase: 15,
    radius: 8,
    frame: 1,
  },
  colina: {
    display: font("Fira Sans", 700),
    body: font("Noto Sans"),
    displayMd: 18,
    textBase: 15,
    radius: 6,
    frame: 1,
  },
  "pagina-pessoal": {
    display: font("Comic Neue", 700),
    body: font("Tinos"),
    displayMd: 20,
    textBase: 17,
    radius: 0,
    frame: 2,
  },
  vaporwave: {
    display: font("Space Mono", 700),
    body: font("Space Grotesk"),
    displayMd: 17,
    textBase: 16,
    radius: 0,
    frame: 2,
  },
  "alto-contraste": {
    display: font("Atkinson Hyperlegible", 700),
    body: font("Atkinson Hyperlegible"),
    displayMd: 21,
    textBase: 18,
    radius: 4,
    frame: 2,
  },
  caderno: {
    display: font("Fraunces", 700),
    body: font("Lora"),
    displayMd: 20,
    textBase: 16,
    radius: 4,
    frame: 1,
  },
  "costa-neon": {
    display: font("Bebas Neue"),
    body: font("Manrope"),
    displayMd: 26,
    textBase: 15,
    radius: 18,
    frame: 1,
  },
  cinzas: {
    display: font("Cinzel", 500),
    body: font("EB Garamond"),
    displayMd: 19,
    textBase: 17,
    radius: 0,
    frame: 1,
  },
  "reino-esquecido": {
    display: font("Marcellus SC"),
    body: font("Alegreya Sans"),
    displayMd: 20,
    textBase: 16,
    radius: 2,
    frame: 1,
  },
  "noite-neon": {
    display: font("Rajdhani", 700),
    body: font("Rajdhani"),
    displayMd: 22,
    textBase: 17,
    radius: 0,
    frame: 1,
  },
  submundo: {
    display: font("Forum"),
    body: font("Spectral"),
    displayMd: 22,
    textBase: 16,
    radius: 0,
    frame: 2,
  },
  "pedra-antiga": {
    display: font("Exo 2", 600),
    body: font("Exo 2"),
    displayMd: 18,
    textBase: 16,
    radius: 6,
    frame: 1,
  },
  "mesa-de-cartas": {
    display: font("Thin Sans"),
    body: font("Thin Sans"),
    displayMd: 16,
    textBase: 10,
    radius: 10,
    frame: 2,
  },
  fazendinha: {
    display: font("Pixelify Sans", 700),
    body: font("Merriweather"),
    displayMd: 20,
    textBase: 15,
    radius: 6,
    frame: 3,
  },
  ilha: {
    display: font("Nunito", 900),
    body: font("Nunito"),
    displayMd: 19,
    textBase: 16,
    radius: 22,
    frame: 2,
  },
  platina: {
    display: font("Sora", 700),
    body: font("Sora"),
    displayMd: 17,
    textBase: 15,
    radius: 10,
    frame: 1,
  },
  abobora: {
    display: font("Creepster"),
    body: font("Grandstander"),
    displayMd: 25,
    textBase: 16,
    radius: 12,
    frame: 2,
  },
  "noite-feliz": {
    display: font("Mountains of Christmas", 700),
    body: font("Quicksand"),
    displayMd: 25,
    textBase: 16,
    radius: 14,
    frame: 2,
  },
};

/** O visual pronto para desenhar: cores, as fontes (já carregadas) e as escalas. */
export type RecapTx = (key: string, values?: Record<string, string | number>) => string;

export interface RecapLook {
  /** O idioma das palavras da imagem (sem ele, português). */
  locale: Locale;
  /** O tradutor dos textos do recap (catálogo `recap` do shared). */
  tx: RecapTx;
  c: RecapPalette;
  display: ThemeFont;
  body: ThemeFont;
  /** Multiplica os tamanhos de display medidos no Cartucho. */
  displayScale: number;
  /** Multiplica os tamanhos de texto medidos no Cartucho. */
  textScale: number;
  /** Em px da web. */
  radius: number;
  frame: number;
}

/** O que basta do tema para montar o visual (um `EffectiveTheme` serve). */
export interface LookTheme {
  baseId: string;
  mode: string;
  colors: Partial<Record<string, ColorTokens>>;
}

const DEFAULT_TOKENS = officialColors[DEFAULT_THEME].dark!;

const isOfficial = (id: string): id is OfficialThemeId =>
  (officialThemeIds as readonly string[]).includes(id);

function typographyFor(baseId: string): BaseTypography {
  return isOfficial(baseId) ? baseTypography[baseId] : cartucho;
}

export function paletteFor(tokens: ColorTokens): RecapPalette {
  const t = (name: string) => tokens[name] ?? DEFAULT_TOKENS[name]!;
  const pair = (bg: string, fg: string) => ({ bg: t(bg), fg: t(fg) });
  const card = pair("--card", "--card-foreground");
  return {
    bg: t("--background"),
    fg: t("--foreground"),
    card: card.bg,
    cardFg: card.fg,
    muted: t("--muted-foreground"),
    primary: t("--primary"),
    track: t("--muted"),
    border: t("--border"),
    up: t("--score-good"),
    down: t("--score-bad"),
    band: t("--status-paused"),
    bandFg: t("--status-paused-foreground"),
    slides: {
      intro: pair("--status-playing", "--status-playing-foreground"),
      games: pair("--status-backlog", "--status-backlog-foreground"),
      genres: pair("--status-wishlist", "--status-wishlist-foreground"),
      discoveries: pair("--status-finished", "--status-finished-foreground"),
      moments: card,
      profile: pair("--foreground", "--background"),
      trophies: pair("--status-paused", "--status-paused-foreground"),
      summary: card,
      empty: card,
    },
  };
}

/**
 * O visual de um tema (sem tema, o Cartucho). `loaded` diz quais fontes de fato carregaram: a que
 * faltar volta para a do Cartucho, no tamanho do Cartucho (as escalas dos outros temas, com a fonte
 * pixel, estourariam a imagem).
 */
export function recapLook(
  theme: LookTheme | undefined,
  loaded: (font: ThemeFont) => boolean = () => true,
): Omit<RecapLook, "locale" | "tx"> {
  const type = typographyFor(theme?.baseId ?? DEFAULT_THEME);
  const tokens = (theme && theme.colors[theme.mode]) ?? DEFAULT_TOKENS;
  const display = loaded(type.display) ? type.display : PIXEL;
  const body = loaded(type.body) ? type.body : TEXT;
  return {
    c: paletteFor(tokens),
    display,
    body,
    displayScale: display === type.display ? type.displayMd / cartucho.displayMd : 1,
    textScale: body === type.body ? type.textBase / cartucho.textBase : 1,
    radius: type.radius,
    frame: type.frame,
  };
}

/** As fontes que um tema usa e que não vêm junto com o app (as do Cartucho sempre vêm). */
export function themeFonts(baseId: string): ThemeFont[] {
  const { display, body } = typographyFor(baseId);
  return [display, body]
    .filter((f) => !isBundledFont(f))
    .filter((f, i, all) => all.findIndex((o) => fontKey(o) === fontKey(f)) === i);
}

/** As do Cartucho, que sempre vão junto (assets.ts). */
export const isBundledFont = (f: ThemeFont) => f.family === PIXEL_FONT || f.family === TEXT_FONT;

export const fontKey = (f: ThemeFont) => `${f.family}:${f.weight}`;
