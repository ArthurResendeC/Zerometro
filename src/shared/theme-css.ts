import { officialColors, type ColorTokens } from "./theme-colors";
import { THEME_ID_PATTERN, type ThemeMode, themeModes } from "./themes";

// CSS de cores de um tema, montado a partir de dados validados: só tokens conhecidos e só cores
// em hex. Nada vindo de fora entra no CSS sem passar por aqui (é o que impede um tema de levar
// `url(`, `}`, `@import` etc.).

/** Cor aceita num token: #rgb ou #rrggbb. */
export const HEX_COLOR = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

/** Os tokens de cor que todo tema define (os do Cartucho escuro). */
export const colorTokenNames: readonly string[] = Object.keys(officialColors.cartucho.dark!);
const baseTokens = new Set(colorTokenNames);

/** Cores dos efeitos de cada base (`--fx-glow`, `--fx-sunset-1`…). */
export const FX_TOKEN = /^--fx-[a-z\d]+(?:-[a-z\d]+)*$/;

export function isColorTokenName(name: string): boolean {
  return baseTokens.has(name) || (name.length <= 32 && FX_TOKEN.test(name));
}

/** "#ABC" → "#aabbcc". */
export function normalizeHex(value: string): string {
  const hex = value.slice(1).toLowerCase();
  return `#${
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex
  }`;
}

/**
 * O bloco de cores de um tema num modo: `:root[data-theme="<id>"][data-mode="<modo>"] {…}`.
 * Lança se o id, o modo, algum token ou alguma cor não forem válidos.
 */
export function renderThemeCss(id: string, mode: ThemeMode, tokens: ColorTokens): string {
  if (!THEME_ID_PATTERN.test(id)) throw new Error(`Id de tema inválido: ${id}`);
  if (!themeModes.includes(mode)) throw new Error(`Modo inválido: ${mode}`);
  const lines = Object.entries(tokens).map(([name, value]) => {
    if (!isColorTokenName(name)) throw new Error(`Token desconhecido: ${name}`);
    if (!HEX_COLOR.test(value)) throw new Error(`Cor inválida em ${name}: ${value}`);
    return `  ${name}: ${normalizeHex(value)};`;
  });
  return `:root[data-theme="${id}"][data-mode="${mode}"] {\n${lines.join("\n")}\n}\n`;
}
