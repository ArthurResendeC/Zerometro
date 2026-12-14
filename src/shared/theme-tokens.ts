import { DEFAULT_LOCALE, type Locale, sharedText } from "./i18n";

// Os tokens de cor de um tema, agrupados e com rótulo, para o editor (admin e criadores) e para o
// MCP. A lista completa (e a ordem) é a do Cartucho; os --fx-* de cada base vêm do `fxLabels` dela.

export const colorGroups = [
  "base",
  "accent",
  "status",
  "score",
  "chart",
  "heat",
  "effects",
] as const;
export type ColorGroup = (typeof colorGroups)[number];

/** O nome de um grupo de cores, no idioma pedido. */
export const colorGroupLabel = (group: ColorGroup, locale: Locale = DEFAULT_LOCALE) =>
  sharedText("themeTokens", locale)(`group.${group}`);

/** O nome de um token de cor (fora os --fx-*, que vêm da base), no idioma pedido. */
export const colorTokenLabel = (token: string, locale: Locale = DEFAULT_LOCALE) =>
  sharedText("themeTokens", locale)(`token.${token}`);

/** Grupo de cada token de cor (fora os --fx-*); o nome vem de `colorTokenLabel`. */
export const colorTokenInfo: Record<string, { group: ColorGroup }> = {
  "--background": { group: "base" },
  "--foreground": { group: "base" },
  "--card": { group: "base" },
  "--card-foreground": { group: "base" },
  "--popover": { group: "base" },
  "--popover-foreground": { group: "base" },
  "--secondary": { group: "base" },
  "--secondary-foreground": { group: "base" },
  "--muted": { group: "base" },
  "--muted-foreground": { group: "base" },
  "--accent": { group: "base" },
  "--accent-foreground": { group: "base" },
  "--border": { group: "base" },
  "--input": { group: "base" },
  "--ring": { group: "base" },
  "--pixel-shadow": { group: "base" },
  "--primary": { group: "accent" },
  "--primary-foreground": { group: "accent" },
  "--primary-shade": { group: "accent" },
  "--destructive": { group: "accent" },
  "--destructive-foreground": { group: "accent" },
  "--info": { group: "accent" },
  "--coin": { group: "accent" },
  "--flame": { group: "accent" },
  "--flame-core": { group: "accent" },
  "--status-playing": { group: "status" },
  "--status-playing-foreground": { group: "status" },
  "--status-endless": { group: "status" },
  "--status-endless-foreground": { group: "status" },
  "--status-finished": { group: "status" },
  "--status-finished-foreground": { group: "status" },
  "--status-backlog": { group: "status" },
  "--status-backlog-foreground": { group: "status" },
  "--status-wishlist": { group: "status" },
  "--status-wishlist-foreground": { group: "status" },
  "--status-paused": { group: "status" },
  "--status-paused-foreground": { group: "status" },
  "--status-dropped": { group: "status" },
  "--status-dropped-foreground": { group: "status" },
  "--score-good": { group: "score" },
  "--score-good-foreground": { group: "score" },
  "--score-mixed": { group: "score" },
  "--score-mixed-foreground": { group: "score" },
  "--score-bad": { group: "score" },
  "--score-bad-foreground": { group: "score" },
  "--chart-1": { group: "chart" },
  "--chart-2": { group: "chart" },
  "--chart-3": { group: "chart" },
  "--chart-4": { group: "chart" },
  "--chart-5": { group: "chart" },
  "--heat-0": { group: "heat" },
  "--heat-1": { group: "heat" },
  "--heat-2": { group: "heat" },
  "--heat-3": { group: "heat" },
  "--heat-4": { group: "heat" },
};

/** Uma cor no editor: o token, o rótulo, o grupo e o valor. */
export interface ColorField {
  token: string;
  label: string;
  group: ColorGroup;
  value: string;
}

/** As cores de um tema na ordem do editor, com rótulos (os --fx-* com o rótulo da base). */
export function colorFields(
  tokens: Record<string, string>,
  fxLabels: Record<string, string> = {},
  locale: Locale = DEFAULT_LOCALE,
): ColorField[] {
  return Object.entries(tokens)
    .map(([token, value]) => {
      const info = colorTokenInfo[token];
      return info
        ? { token, value, label: colorTokenLabel(token, locale), group: info.group }
        : { token, value, label: fxLabels[token] ?? token, group: "effects" as const };
    })
    .toSorted((a, b) => colorGroups.indexOf(a.group) - colorGroups.indexOf(b.group));
}
