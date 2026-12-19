import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { officialColors } from "@shared/theme-colors";
import { contrastProblems, officialContrastExemptions } from "@shared/theme-contrast";
import { colorTokenNames, FX_TOKEN, HEX_COLOR } from "@shared/theme-css";
import { officialThemeIds, officialThemes } from "@shared/themes";
import { FLUID_THEME_BASES } from "@/lib/motion";

// Contrato de temas (docs/gamificacao/temas-contrato.md §6 e §9): todo tema oficial tem CSS
// importado (forma, tipografia e efeitos, em [data-theme-base]; os de paleta podem não ter), o seed
// define todas as cores em cada modo que o tema declara, e elas passam no contraste mínimo. As cores
// não ficam no CSS: o servidor gera a partir do seed (src/shared/theme-colors.ts).

const WEB = join(import.meta.dir, "../../../src/web");
const baseCss = readFileSync(join(WEB, "styles.css"), "utf8");

/** Declarações (--nome: valor) do primeiro bloco cujo seletor é exatamente `selector`. */
function block(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(`\n${selector} {`);
  if (start === -1) return new Map();
  const body = css.slice(start + selector.length + 3, css.indexOf("\n}", start + 1));
  const decls = new Map<string, string>();
  for (const m of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) decls.set(m[1]!, m[2]!.trim());
  return decls;
}

/** O CSS do tema; "" num tema de paleta sem CSS (só cores, o resto é do Cartucho). */
function cssFor(id: string): string {
  if (id === "cartucho") return baseCss;
  const file = join(WEB, "themes", `${id}.css`);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

test("há tokens de cor no tema base", () => {
  expect(colorTokenNames.length).toBeGreaterThan(40);
});

test("as cores do Cartucho no styles.css (primeira pintura) são as do seed", () => {
  const dark = Object.fromEntries(block(baseCss, '[data-mode="dark"]'));
  const light = Object.fromEntries(
    [...block(baseCss, ":root")].filter(([name]) => colorTokenNames.includes(name)),
  );
  expect(officialColors.cartucho.dark).toEqual(dark);
  expect(officialColors.cartucho.light).toEqual(light);
});

describe.each([...officialThemeIds])("tema %s", (id) => {
  const def = officialThemes[id];
  const css = cssFor(id);

  test("o CSS existe (fora os de paleta), está importado e usa data-theme-base", () => {
    if (id === "cartucho") return;
    if (!css) {
      expect(def.tier).toBe("palette");
      expect(baseCss).not.toContain(`@import "./themes/${id}.css";`);
      return;
    }
    expect(baseCss).toContain(`@import "./themes/${id}.css";`);
    expect(css).toContain(`[data-theme-base="${id}"]`);
    expect(css).not.toContain("[data-theme=");
  });

  test("o CSS não define cores de tema (vêm do seed)", () => {
    if (id === "cartucho") return;
    const defined = [...css.matchAll(/(--[\w-]+):/g)].map((m) => m[1]!);
    const colors = defined.filter((name) => colorTokenNames.includes(name) || FX_TOKEN.test(name));
    expect(colors).toEqual([]);
  });

  test("o seed só tem os modos do tema", () => {
    expect(Object.keys(officialColors[id]).toSorted()).toEqual([...def.modes].toSorted());
  });

  test.each([...def.modes])("define todas as cores no modo %s, em hex", (mode) => {
    const tokens = officialColors[id][mode]!;
    expect(colorTokenNames.filter((name) => !(name in tokens))).toEqual([]);
    const invalid = Object.entries(tokens).filter(([, value]) => !HEX_COLOR.test(value));
    expect(invalid).toEqual([]);
  });

  test("cada --fx-* usado no CSS existe no seed e tem rótulo", () => {
    const used = new Set([...css.matchAll(/var\((--fx-[\w-]+)\)/g)].map((m) => m[1]!));
    const tokens = officialColors[id][def.modes[0]!]!;
    const fx = Object.keys(tokens).filter((name) => FX_TOKEN.test(name));
    expect(fx.toSorted()).toEqual([...used].toSorted());
    expect([...(def.fxTokens ?? [])].toSorted()).toEqual([...used].toSorted());
  });

  test.each([...def.modes])("contraste de texto de pelo menos 4.5:1 no modo %s", (mode) => {
    // Exceções anteriores a este teste: o vermelho do Ladrão Fantasma (a identidade dele) e a
    // moeda do Cartucho claro (modo que ainda não se escolhe).
    const exempt = [
      ...(officialContrastExemptions[id] ?? []),
      ...(id === "cartucho" && mode === "light" ? ["coin"] : []),
    ];
    expect(contrastProblems(officialColors[id][mode]!, exempt)).toEqual([]);
  });

  test("tem cor da barra do navegador em cada modo", () => {
    for (const mode of def.modes) expect(def.themeColor[mode]).toMatch(/^#[\da-f]{6}$/i);
  });
});

// Troca de tela (§3.5): quem se move em curvas troca de tela com morph e abre modais com zoom; quem
// se move em degraus troca seco (só o ajuste "Animações fluidas" muda isso, em data-motion).
describe("--page-transition segue a curva do tema", () => {
  test("o Cartucho troca de tela seco", () => {
    // A primeira declaração de cada um é a do :root (a de data-motion="fluid" vem depois).
    expect(baseCss.match(/--page-transition:\s*([^;]+);/)?.[1]).toBe("none");
    expect(baseCss.match(/--dialog-scale:\s*([^;]+);/)?.[1]).toBe("1");
  });

  for (const id of officialThemeIds) {
    const css = cssFor(id);
    const ease = css.match(/--ease-ui:\s*([^;]+);/)?.[1]?.trim();
    if (!ease || id === "cartucho") continue;
    const transition = css.match(/--page-transition:\s*([^;]+);/)?.[1]?.trim();
    test(id, () => {
      if (ease.startsWith("cubic-bezier")) {
        expect(transition).toBe("morph");
        expect(css).toMatch(/--dialog-scale:\s*0\.96;/);
      } else {
        expect(transition).toBeUndefined();
      }
    });
  }
});

test("FLUID_THEME_BASES (o switch de Aparência) são as bases que declaram morph no CSS", () => {
  const morph = new Set<string>();
  for (const id of officialThemeIds) {
    for (const [, selector, body] of cssFor(id).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/--page-transition:\s*morph;/.test(body!)) continue;
      for (const [, base] of selector!.matchAll(/data-theme-base="([\w-]+)"/g)) morph.add(base!);
    }
  }
  expect([...morph].toSorted()).toEqual([...FLUID_THEME_BASES].toSorted());
});
