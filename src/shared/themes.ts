import { vmsg } from "./i18n/validation";
// Temas do Zerômetro. Os oficiais nascem aqui (o seed): o servidor grava cada um no banco no
// boot (`syncOfficialThemes`), e o admin pode sobrescrever preço, textos e cores sem deploy. Os
// temas dos perfis são derivados de um oficial (a base) e moram só no banco. O que vale para cada
// tema (seed + edições) sai da API (`GET /api/themes`). Contrato: docs/gamificacao/temas-contrato.md.
//
// Camadas: as cores (tokens, inclusive os --fx-* dos efeitos) são dados, e o servidor monta o CSS
// delas (src/shared/theme-css.ts); forma, tipografia e efeitos ficam no CSS da base
// (src/web/themes/<base>.css, em [data-theme-base]), que todo derivado herda.

import { z } from "zod";
import type { SoundPackId } from "./items";

export const officialThemeIds = [
  "cartucho",
  "minimal",
  "ladrao-fantasma",
  // retrô
  "fosforo",
  "tijolinho",
  "fliperama",
  "janela-azul",
  // modernos
  "minimal-claro",
  "alto-contraste",
  "caderno",
  // icônicos (homenagens: só paleta e atitude, sem nomes, logos, artes, sons ou fontes dos jogos)
  "costa-neon",
  "cinzas",
  "reino-esquecido",
  "noite-neon",
  "submundo",
  "pedra-antiga",
  "mesa-de-cartas",
  "fazendinha",
  "ilha",
  // exclusivos
  "platina",
  "abobora",
  "noite-feliz",
] as const;
export type OfficialThemeId = (typeof officialThemeIds)[number];

/** Id de qualquer tema: o slug de um oficial ou `u-<n>` (dos perfis e da casa). */
export type ThemeId = string;
export const THEME_ID_PATTERN = /^[a-z0-9-]{1,40}$/;
export const themeIdSchema = z.string().regex(THEME_ID_PATTERN, vmsg("theme.invalid"));

export const DEFAULT_THEME: OfficialThemeId = "cartucho";

export const themeCategories = ["retro", "modern", "iconic", "exclusive"] as const;
export type ThemeCategory = (typeof themeCategories)[number];
/** Título de cada categoria na loja. */
export const themeCategoryLabels: Record<ThemeCategory, string> = {
  retro: "Retrô",
  modern: "Modernos",
  iconic: "Inspirados em jogos",
  exclusive: "Exclusivos",
};
/** Paleta: só cores. Completo: cores, fonte, forma, textura e sons. Lendário: + microtexto e celebrações. */
export type ThemeTier = "palette" | "complete" | "legendary";
export const themeModes = ["dark", "light"] as const;
export type ThemeMode = (typeof themeModes)[number];

/** Metadados de um tema oficial (o que o admin pode sobrescrever, menos `id`, `modes` e `fontsHref`). */
export interface OfficialThemeDef {
  id: OfficialThemeId;
  name: string;
  description: string;
  category: ThemeCategory;
  tier: ThemeTier;
  /** Modos que o tema define; o primeiro é o que o app usa. */
  modes: readonly ThemeMode[];
  /** Cor da barra do navegador (<meta name="theme-color">) em cada modo. */
  themeColor: Partial<Record<ThemeMode, string>>;
  /** Amostra para a loja: fundo, superfície e destaque. */
  swatch: readonly [string, string, string];
  /** Folha de fontes (Google Fonts) carregada só quando o tema está ativo; null = as do tema base. */
  fontsHref: string | null;
  /** Tema sazonal: só fica à venda nestes meses (1 = janeiro). Quem comprou continua com ele. */
  season?: readonly number[];
  /** Preço em moedas; null = não está à venda (grátis para todos, ou exclusivo de insígnia). */
  price: number | null;
  /** O pacote de som que acompanha o tema (quem tem o tema leva o pacote junto). */
  soundPack: SoundPackId;
  /** Rótulo, no editor, de cada cor de efeito (--fx-*) do tema. */
  fxLabels?: Record<string, string>;
}

const gf = (families: string) => `https://fonts.googleapis.com/css2?${families}&display=swap`;

// Preços: jogando no ritmo do demo rende ~18 moedas por dia, então 250 ≈ duas semanas. Só cores
// (paleta) custa menos; os icônicos, mais. Os sazonais só ficam à venda na temporada. O Platina vai
// ser prêmio de insígnia (platinar jogos); por ora, só concedido pelo admin. Os pacotes de som:
// bipes para os retrô, senoides para os sóbrios e graves secos para os dramáticos.
export const officialThemes: Record<OfficialThemeId, OfficialThemeDef> = {
  cartucho: {
    id: "cartucho",
    name: "Cartucho",
    description:
      "O clássico do Zerômetro: moldura em degrau, fonte pixelada e laranja de cartucho.",
    category: "retro",
    tier: "complete",
    modes: ["dark", "light"],
    themeColor: { dark: "#0f0e17", light: "#f6efdf" },
    swatch: ["#0f0e17", "#7a7396", "#ff7a1a"],
    fontsHref: null,
    price: null,
    soundPack: "cartucho",
  },
  minimal: {
    id: "minimal",
    name: "Minimal",
    description: "Limpo e moderno: cantos arredondados, sombras suaves e tipografia sem serifa.",
    category: "modern",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#0e0f13" },
    swatch: ["#0e0f13", "#2e323c", "#7b88ff"],
    fontsHref:
      "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap",
    price: 250,
    soundPack: "minimal",
  },
  "ladrao-fantasma": {
    id: "ladrao-fantasma",
    name: "Ladrão Fantasma",
    description: "Vermelho, preto e branco, painéis recortados e títulos inclinados. Roube a cena.",
    category: "iconic",
    tier: "legendary",
    modes: ["dark"],
    themeColor: { dark: "#0a0a0a" },
    swatch: ["#0b0b0b", "#f4f4f4", "#e5191c"],
    fontsHref:
      "https://fonts.googleapis.com/css2?family=Anton&family=Barlow+Semi+Condensed:wght@400;500;600;700&display=swap",
    price: 400,
    soundPack: "ladrao-fantasma",
  },
  fosforo: {
    id: "fosforo",
    name: "Fósforo",
    description:
      "Monitor de tubo: verde fosforescente no preto, linhas de varredura e brilho no texto.",
    category: "retro",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#030a05" },
    swatch: ["#030a05", "#0b2a14", "#39ff7a"],
    fontsHref: null,
    price: 250,
    soundPack: "cartucho",
  },
  // Só cores (sem CSS próprio): forma, fontes e movimento são os do Cartucho; os tons extras
  // ficam só nos gráficos e no calor, onde quatro tons não bastam para separar as séries.
  tijolinho: {
    id: "tijolinho",
    name: "Tijolinho",
    description: "Só quatro tons de verde-oliva, como a telinha do portátil de 1989.",
    category: "retro",
    tier: "palette",
    modes: ["light"],
    themeColor: { light: "#9bbc0f" },
    swatch: ["#9bbc0f", "#8bac0f", "#0f380f"],
    fontsHref: null,
    price: 150,
    soundPack: "cartucho",
  },
  fliperama: {
    id: "fliperama",
    name: "Fliperama",
    description: "Neon rosa e ciano no gabinete escuro, com brilho nas molduras. Insira uma ficha.",
    category: "retro",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#07040f" },
    swatch: ["#07040f", "#1a0f33", "#ff2bd6"],
    fontsHref: null,
    price: 250,
    soundPack: "cartucho",
  },
  "janela-azul": {
    id: "janela-azul",
    name: "Janela Azul",
    description: "Caixas de menu em degradê azul com borda branca, como nos RPGs clássicos.",
    category: "retro",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#050a24" },
    swatch: ["#050a24", "#2a46b8", "#ffffff"],
    fontsHref: gf("family=DotGothic16"),
    price: 250,
    soundPack: "cartucho",
    fxLabels: {
      "--fx-bar-top": "Degradê das janelas (topo)",
      "--fx-bar-bottom": "Degradê das janelas (base)",
    },
  },
  "minimal-claro": {
    id: "minimal-claro",
    name: "Minimal Claro",
    description: "O Minimal de dia: fundo claro, cantos arredondados e sombras suaves.",
    category: "modern",
    tier: "palette",
    modes: ["light"],
    themeColor: { light: "#f5f6f8" },
    swatch: ["#f5f6f8", "#ffffff", "#4f5bd5"],
    fontsHref: gf("family=Inter:wght@400;500;600;700;800"),
    price: 150,
    soundPack: "minimal",
    fxLabels: {
      "--fx-shadow": "Sombras",
    },
  },
  "alto-contraste": {
    id: "alto-contraste",
    name: "Alto Contraste",
    description: "Preto, branco e amarelo, com letra grande e fonte feita para ler fácil. Grátis.",
    category: "modern",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#000000" },
    swatch: ["#000000", "#ffffff", "#ffe600"],
    fontsHref: gf("family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400"),
    price: null,
    soundPack: "minimal",
  },
  caderno: {
    id: "caderno",
    name: "Caderno",
    description: "Diário de jogos: papel pautado, tinta azul e letra serifada.",
    category: "modern",
    tier: "complete",
    modes: ["light"],
    themeColor: { light: "#f4efe3" },
    swatch: ["#f4efe3", "#fffdf7", "#2445a8"],
    fontsHref: gf(
      "family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Lora:ital,wght@0,400;0,600;1,400",
    ),
    price: 250,
    soundPack: "minimal",
    fxLabels: {
      "--fx-margin": "Linha da margem",
      "--fx-highlight": "Marca-texto",
    },
  },
  "costa-neon": {
    id: "costa-neon",
    name: "Costa Neon",
    description:
      "Pôr do sol tropical: degradê rosa e laranja, vidro fosco e cantos bem arredondados.",
    category: "iconic",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#120a24" },
    swatch: ["#120a24", "#2a1846", "#ff4f9a"],
    fontsHref: gf("family=Bebas+Neue&family=Manrope:wght@400;500;600;700;800"),
    price: 400,
    soundPack: "ladrao-fantasma",
    fxLabels: {
      "--fx-sunset-1": "Pôr do sol: laranja",
      "--fx-sunset-2": "Pôr do sol: amarelo",
      "--fx-sunset-3": "Pôr do sol: coral",
      "--fx-sunset-4": "Pôr do sol: pêssego",
    },
  },
  cinzas: {
    id: "cinzas",
    name: "Cinzas",
    description:
      "Ouro velho no escuro, letras de pedra gravada e nenhuma pressa. Prepare-se para desistir.",
    category: "iconic",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#0c0b09" },
    swatch: ["#0c0b09", "#1a1814", "#c9a54a"],
    fontsHref: gf("family=Cinzel:wght@500;700&family=EB+Garamond:ital,wght@0,400;0,600;1,400"),
    price: 400,
    soundPack: "ladrao-fantasma",
  },
  "reino-esquecido": {
    id: "reino-esquecido",
    name: "Reino Esquecido",
    description: "Um reino subterrâneo: preto azulado, branco pálido e molduras finas e delicadas.",
    category: "iconic",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#070a11" },
    swatch: ["#070a11", "#121826", "#dfe8f5"],
    fontsHref: gf("family=Marcellus+SC&family=Alegreya+Sans:ital,wght@0,400;0,500;0,700;1,400"),
    price: 400,
    soundPack: "minimal",
    fxLabels: {
      "--fx-mist": "Névoa",
    },
  },
  "noite-neon": {
    id: "noite-neon",
    name: "Noite Neon",
    description: "Cidade do futuro: amarelo de alerta, ciano, cantos cortados e títulos com falha.",
    category: "iconic",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#08080e" },
    swatch: ["#08080e", "#14141f", "#fcee0a"],
    fontsHref: gf("family=Rajdhani:wght@500;600;700"),
    price: 400,
    soundPack: "ladrao-fantasma",
    fxLabels: {
      "--fx-glitch": "Falha dos títulos",
    },
  },
  submundo: {
    id: "submundo",
    name: "Submundo",
    description: "Fuja do submundo: vermelho de brasa, dourado e gregas nas bordas.",
    category: "iconic",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#120608" },
    swatch: ["#120608", "#24100f", "#ff5a36"],
    fontsHref: gf("family=Forum&family=Spectral:ital,wght@0,400;0,600;1,400"),
    price: 400,
    soundPack: "ladrao-fantasma",
    fxLabels: {
      "--fx-ember": "Brasas",
    },
  },
  "pedra-antiga": {
    id: "pedra-antiga",
    name: "Pedra Antiga",
    description: "Tecnologia ancestral: ardósia escura e traços turquesa que brilham.",
    category: "iconic",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#0a1216" },
    swatch: ["#0a1216", "#122028", "#4fe3f0"],
    fontsHref: gf("family=Exo+2:ital,wght@0,400;0,500;0,600;0,700;1,400"),
    price: 400,
    soundPack: "minimal",
  },
  "mesa-de-cartas": {
    id: "mesa-de-cartas",
    name: "Mesa de Cartas",
    description:
      "Feltro verde-azulado, naipes de baralho, fichas vermelhas e azuis e fonte de pixel.",
    category: "iconic",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#16302e" },
    swatch: ["#16302e", "#2a4645", "#fe5f55"],
    // Fonte própria (Thin Sans, CC0), declarada no CSS do tema: não vem do Google Fonts.
    fontsHref: null,
    price: 400,
    soundPack: "cartucho",
    fxLabels: {
      "--fx-shadow": "Sombras",
    },
  },
  fazendinha: {
    id: "fazendinha",
    name: "Fazendinha",
    description: "Vida no campo: pergaminho, molduras de madeira e tons quentes de fim de tarde.",
    category: "iconic",
    tier: "complete",
    modes: ["light"],
    themeColor: { light: "#e9c891" },
    swatch: ["#e9c891", "#fbe8c0", "#b8541c"],
    fontsHref: gf(
      "family=Pixelify+Sans:wght@500;600;700&family=Merriweather:ital,wght@0,400;0,700;1,400",
    ),
    price: 400,
    soundPack: "cartucho",
    fxLabels: {
      "--fx-wood": "Veios da madeira",
    },
  },
  ilha: {
    id: "ilha",
    name: "Ilha",
    description: "Férias na ilha: pastel, tudo redondinho e botões que quicam.",
    category: "iconic",
    tier: "complete",
    modes: ["light"],
    themeColor: { light: "#f7f1df" },
    swatch: ["#f7f1df", "#fffcf2", "#0d7f6e"],
    fontsHref: gf("family=Nunito:ital,wght@0,500;0,700;0,800;0,900;1,500"),
    price: 400,
    soundPack: "minimal",
    fxLabels: {
      "--fx-dots-1": "Bolinhas (1)",
      "--fx-dots-2": "Bolinhas (2)",
    },
  },
  platina: {
    id: "platina",
    name: "Platina",
    description: "Para quem platina: prata polida, troféus e um brilho metálico nas molduras.",
    category: "exclusive",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#0b0d12" },
    swatch: ["#0b0d12", "#1b1f29", "#d9e1ee"],
    fontsHref: gf("family=Sora:wght@400;500;600;700;800"),
    price: null,
    soundPack: "minimal",
    fxLabels: {
      "--fx-shine": "Brilho do metal",
      "--fx-sheen": "Reflexo",
      "--fx-metal-dark": "Metal escuro",
    },
  },
  abobora: {
    id: "abobora",
    name: "Abóbora",
    description:
      "Tema de Halloween: laranja de abóbora, roxo de bruxa e verde de poção. Só em outubro.",
    category: "exclusive",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#0f0a14" },
    swatch: ["#0f0a14", "#22172d", "#ff8a1f"],
    fontsHref: gf("family=Creepster&family=Grandstander:wght@400;500;600;700"),
    season: [10],
    price: 300,
    soundPack: "cartucho",
    fxLabels: {
      "--fx-glow": "Brilho roxo",
      "--fx-sparkle": "Pontinhos de luz",
    },
  },
  "noite-feliz": {
    id: "noite-feliz",
    name: "Noite Feliz",
    description:
      "Tema de Natal: verde pinheiro, vermelho de laço, dourado e neve caindo. Só em dezembro.",
    category: "exclusive",
    tier: "complete",
    modes: ["dark"],
    themeColor: { dark: "#06140e" },
    swatch: ["#06140e", "#0e2a1d", "#e8343f"],
    fontsHref: gf("family=Mountains+of+Christmas:wght@700&family=Quicksand:wght@400;500;600;700"),
    season: [12],
    price: 300,
    soundPack: "minimal",
    fxLabels: {
      "--fx-gold": "Dourado",
      "--fx-snow": "Neve e listras",
    },
  },
};
export function isOfficialThemeId(value: unknown): value is OfficialThemeId {
  return typeof value === "string" && (officialThemeIds as readonly string[]).includes(value);
}

/** Temas de graça para todo mundo: o base e o de acessibilidade. */
export const freeThemeIds: readonly OfficialThemeId[] = [DEFAULT_THEME, "alto-contraste"];

/** O mês de `now` (1 a 12) no fuso do perfil. */
function monthIn(now: Date, timeZone?: string): number {
  return Number(new Intl.DateTimeFormat("en-US", { month: "numeric", timeZone }).format(now));
}

/** Uma temporada (meses) inclui `now`, no fuso do perfil? Sem temporada, sempre. */
export function inSeason(
  season: readonly number[] | null | undefined,
  now: Date,
  timeZone?: string,
): boolean {
  return !season || season.length === 0 || season.includes(monthIn(now, timeZone));
}

// ---------------------------------------------------------------------------------------------
// O que a API devolve

/** Quem fez um tema (os oficiais e os da casa não têm). */
export interface ThemeCreator {
  handle: string;
  name: string;
}

/** Um tema como a interface vê: o que vale agora (seed + edições), com a posse e o preço. */
export interface ThemeSummary {
  id: ThemeId;
  kind: "official" | "house" | "user";
  /** Rascunho, publicado, despublicado ou oculto (os oficiais ficam sempre "published"). */
  status: "draft" | "published" | "unpublished" | "hidden";
  /** O tema oficial de onde vêm forma, tipografia e efeitos (o próprio, nos oficiais). */
  baseId: OfficialThemeId;
  /** Numa variante: o tema publicado de onde ela saiu. */
  variantOf: ThemeId | null;
  name: string;
  description: string;
  /** Categoria na loja (os derivados ficam em "Do grupo"). */
  category: ThemeCategory | null;
  tier: ThemeTier;
  /** O modo que o app usa. */
  mode: ThemeMode;
  themeColor: string | null;
  swatch: readonly [string, string, string];
  fontsHref: string | null;
  season: readonly number[] | null;
  /** O pacote de sons da base (usado quando o tema não tem sons próprios). */
  soundPack: SoundPackId;
  /** O tema tem sons próprios (em `/api/themes/<id>/sounds`). */
  customSounds: boolean;
  /** Muda quando os sons próprios mudam (null = sem sons próprios): vai na URL dos sons. */
  soundsVersion: string | null;
  /** Preço de tabela, sem olhar temporada nem status (o que o editor mostra). */
  listPrice: number | null;
  /** Preço agora (fora da temporada, null); null = não está à venda. */
  price: number | null;
  owned: boolean;
  /** O perfil que está vendo é quem criou. */
  mine: boolean;
  creator: ThemeCreator | null;
  /** Muda quando o CSS do tema muda: vai na URL do CSS (`/api/themes/<id>.css?v=`). */
  version: string;
}

export interface ThemeCatalog {
  themes: ThemeSummary[];
}

/** URL do CSS de cores de um tema (gerado pelo servidor). */
export function themeCssUrl(theme: Pick<ThemeSummary, "id" | "version">): string {
  return `/api/themes/${theme.id}.css?v=${theme.version}`;
}

/** Os sons próprios de um tema (só quando `soundsVersion` não é null). */
export function themeSoundsUrl(id: string, soundsVersion: string): string {
  return `/api/themes/${id}/sounds?v=${soundsVersion}`;
}
