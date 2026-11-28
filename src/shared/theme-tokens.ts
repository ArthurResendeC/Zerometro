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

export const colorGroupLabels: Record<ColorGroup, string> = {
  base: "Fundo, texto e bordas",
  accent: "Destaques",
  status: "Status dos jogos",
  score: "Notas",
  chart: "Gráficos",
  heat: "Calendário de atividade",
  effects: "Efeitos do tema",
};

/** Rótulo e grupo de cada token de cor (fora os --fx-*). */
export const colorTokenInfo: Record<string, { label: string; group: ColorGroup }> = {
  "--background": { label: "Fundo da página", group: "base" },
  "--foreground": { label: "Texto", group: "base" },
  "--card": { label: "Cards", group: "base" },
  "--card-foreground": { label: "Texto dos cards", group: "base" },
  "--popover": { label: "Menus e janelas", group: "base" },
  "--popover-foreground": { label: "Texto dos menus", group: "base" },
  "--secondary": { label: "Botão secundário", group: "base" },
  "--secondary-foreground": { label: "Texto do botão secundário", group: "base" },
  "--muted": { label: "Áreas apagadas", group: "base" },
  "--muted-foreground": { label: "Texto apagado", group: "base" },
  "--accent": { label: "Realce (passar o mouse)", group: "base" },
  "--accent-foreground": { label: "Texto do realce", group: "base" },
  "--border": { label: "Bordas e molduras", group: "base" },
  "--input": { label: "Bordas dos campos", group: "base" },
  "--ring": { label: "Anel de foco", group: "base" },
  "--pixel-shadow": { label: "Sombras", group: "base" },
  "--primary": { label: "Cor principal", group: "accent" },
  "--primary-foreground": { label: "Texto sobre a principal", group: "accent" },
  "--primary-shade": { label: "Principal escura", group: "accent" },
  "--destructive": { label: "Perigo (apagar)", group: "accent" },
  "--destructive-foreground": { label: "Texto sobre o perigo", group: "accent" },
  "--info": { label: "Informação", group: "accent" },
  "--coin": { label: "Moedas", group: "accent" },
  "--flame": { label: "Chama da ofensiva", group: "accent" },
  "--flame-core": { label: "Miolo da chama", group: "accent" },
  "--status-playing": { label: "Jogando", group: "status" },
  "--status-playing-foreground": { label: "Texto de Jogando", group: "status" },
  "--status-endless": { label: "Sem fim", group: "status" },
  "--status-endless-foreground": { label: "Texto de Sem fim", group: "status" },
  "--status-finished": { label: "Zerado", group: "status" },
  "--status-finished-foreground": { label: "Texto de Zerado", group: "status" },
  "--status-backlog": { label: "Próximos", group: "status" },
  "--status-backlog-foreground": { label: "Texto de Próximos", group: "status" },
  "--status-wishlist": { label: "Desejos", group: "status" },
  "--status-wishlist-foreground": { label: "Texto de Desejos", group: "status" },
  "--status-paused": { label: "Pausado", group: "status" },
  "--status-paused-foreground": { label: "Texto de Pausado", group: "status" },
  "--status-dropped": { label: "Abandonado", group: "status" },
  "--status-dropped-foreground": { label: "Texto de Abandonado", group: "status" },
  "--score-good": { label: "Nota boa", group: "score" },
  "--score-good-foreground": { label: "Texto da nota boa", group: "score" },
  "--score-mixed": { label: "Nota mista", group: "score" },
  "--score-mixed-foreground": { label: "Texto da nota mista", group: "score" },
  "--score-bad": { label: "Nota ruim", group: "score" },
  "--score-bad-foreground": { label: "Texto da nota ruim", group: "score" },
  "--chart-1": { label: "Série 1", group: "chart" },
  "--chart-2": { label: "Série 2", group: "chart" },
  "--chart-3": { label: "Série 3", group: "chart" },
  "--chart-4": { label: "Série 4", group: "chart" },
  "--chart-5": { label: "Série 5", group: "chart" },
  "--heat-0": { label: "Dia sem jogo", group: "heat" },
  "--heat-1": { label: "Pouco", group: "heat" },
  "--heat-2": { label: "Médio", group: "heat" },
  "--heat-3": { label: "Bastante", group: "heat" },
  "--heat-4": { label: "Muito", group: "heat" },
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
): ColorField[] {
  return Object.entries(tokens)
    .map(([token, value]) => {
      const info = colorTokenInfo[token];
      return info
        ? { token, value, label: info.label, group: info.group }
        : { token, value, label: fxLabels[token] ?? token, group: "effects" as const };
    })
    .toSorted((a, b) => colorGroups.indexOf(a.group) - colorGroups.indexOf(b.group));
}
