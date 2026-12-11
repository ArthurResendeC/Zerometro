import type { ColorTokens } from "./theme-colors";

// Contraste das cores de um tema (WCAG): os mesmos pares e mínimos para os temas oficiais (teste)
// e para os dos perfis (a API recusa um tema ilegível).

/** Contraste mínimo de texto (WCAG AA, texto normal). */
export const MIN_TEXT_CONTRAST = 4.5;

/** Cores de destaque que também viram texto (avisos, timer, links, saldo) no fundo e nos cards. */
const ACCENT_TEXT_TOKENS = ["primary", "info", "destructive", "coin"] as const;

function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const full =
    n.length === 3
      ? n
          .split("")
          .map((c) => c + c)
          .join("")
      : n;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = Number.parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** Pares texto/fundo (sem o `--`) que aparecem na interface. */
function textPairs(tokens: ColorTokens): [string, string][] {
  const pairs: [string, string][] = [
    ["foreground", "background"],
    ["muted-foreground", "background"],
    ["muted-foreground", "card"],
    ["card-foreground", "card"],
    ["popover-foreground", "popover"],
  ];
  for (const token of Object.keys(tokens)) {
    const base = token.slice(2);
    if (`${token}-foreground` in tokens) pairs.push([`${base}-foreground`, base]);
  }
  return pairs;
}

export interface ContrastProblem {
  /** "foreground / background" */
  pair: string;
  ratio: number;
  min: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Os pares abaixo do mínimo. `exempt` são destaques liberados do teste como texto (ex.:
 * "primary" no Ladrão Fantasma, cuja identidade é o vermelho).
 */
export function contrastProblems(
  tokens: ColorTokens,
  exempt: readonly string[] = [],
): ContrastProblem[] {
  const pairs: [string, string][] = [
    ...textPairs(tokens),
    ...ACCENT_TEXT_TOKENS.filter((token) => !exempt.includes(token)).flatMap(
      (token) =>
        [
          [token, "background"],
          [token, "card"],
        ] as [string, string][],
    ),
  ];
  return pairs.flatMap(([fg, bg]) => {
    const [a, b] = [tokens[`--${fg}`], tokens[`--${bg}`]];
    if (!a || !b) return [];
    const ratio = round(contrast(a, b));
    return ratio < MIN_TEXT_CONTRAST
      ? [{ pair: `${fg} / ${bg}`, ratio, min: MIN_TEXT_CONTRAST }]
      : [];
  });
}

/** Destaques liberados do teste como texto em cada tema oficial (anteriores ao teste). */
export const officialContrastExemptions: Record<string, readonly string[]> = {
  "ladrao-fantasma": ["primary"],
};
