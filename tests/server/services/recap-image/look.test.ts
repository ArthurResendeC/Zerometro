import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { officialColors } from "@shared/theme-colors";
import { officialThemeIds } from "@shared/themes";
import { PIXEL_FONT, TEXT_FONT } from "@server/services/recap-image/assets";
import {
  baseTypography,
  paletteFor,
  recapLook,
  themeFonts,
} from "@server/services/recap-image/look";

const THEMES_DIR = join(import.meta.dir, "../../../../src/web/themes");

/** O CSS de forma e tipografia da base ("" quando ela usa a do Cartucho). */
function baseCss(id: string): string {
  // O Minimal Claro mora no minimal.css (mesma forma e tipografia).
  const file = join(THEMES_DIR, `${id === "minimal-claro" ? "minimal" : id}.css`);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

const decl = (css: string, name: string) =>
  css.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim();
const firstFamily = (value?: string) => value?.match(/^"([^"]+)"/)?.[1];
const px = (value?: string) => (value === undefined ? undefined : Number.parseFloat(value));

describe("visual das imagens do recap", () => {
  test("a tipografia e a forma de cada base batem com o CSS dela", () => {
    const cartucho = baseTypography.cartucho;
    for (const id of officialThemeIds) {
      const css = baseCss(id);
      const type = baseTypography[id];
      const weight = px(decl(css, "--display-weight"));
      const actual = {
        display: firstFamily(decl(css, "--display-font")) ?? PIXEL_FONT,
        body: firstFamily(decl(css, "--body-font")) ?? TEXT_FONT,
        // Arredondado para a centena: a fonte é baixada num peso estático.
        weight: weight === undefined ? 400 : Math.round(weight / 100) * 100,
        displayMd: px(decl(css, "--display-md")) ?? cartucho.displayMd,
        textBase: px(decl(css, "--text-base")) ?? cartucho.textBase,
        radius: px(decl(css, "--radius")) ?? cartucho.radius,
        frame: px(decl(css, "--frame-spread")) || cartucho.frame,
      };
      expect({ id, ...actual }).toEqual({
        id,
        display: type.display.family,
        body: type.body.family,
        weight: type.display.weight,
        displayMd: type.displayMd,
        textBase: type.textBase,
        radius: type.radius,
        frame: type.frame,
      });
    }
  });

  test("cores dos tokens do tema; slides com as cores do slideThemes da web", () => {
    const tokens = officialColors.minimal.dark!;
    const palette = paletteFor(tokens);
    expect(palette.bg).toBe(tokens["--background"]!);
    expect(palette.primary).toBe(tokens["--primary"]!);
    expect(palette.slides.intro).toEqual({
      bg: tokens["--status-playing"]!,
      fg: tokens["--status-playing-foreground"]!,
    });
    expect(palette.slides.profile).toEqual({
      bg: tokens["--foreground"]!,
      fg: tokens["--background"]!,
    });
    // Um token que faltar vem do Cartucho.
    expect(paletteFor({}).bg).toBe(officialColors.cartucho.dark!["--background"]!);
  });

  test("escala pelos tamanhos do tema; fonte que não carregou volta para a do Cartucho", () => {
    const minimal = { baseId: "minimal", mode: "dark", colors: officialColors.minimal };
    const look = recapLook(minimal);
    expect(look.display.family).toBe("Inter");
    expect(look.displayScale).toBeCloseTo(17 / 16);
    expect(look.textScale).toBeCloseTo(15 / 22);

    const offline = recapLook(minimal, () => false);
    expect(offline.display.family).toBe(PIXEL_FONT);
    expect(offline.body.family).toBe(TEXT_FONT);
    expect([offline.displayScale, offline.textScale]).toEqual([1, 1]);
    // As cores continuam as do tema.
    expect(offline.c.bg).toBe(officialColors.minimal.dark!["--background"]!);

    // Sem tema (ou base desconhecida), o Cartucho.
    expect(recapLook(undefined).c.bg).toBe(officialColors.cartucho.dark!["--background"]!);
    expect(themeFonts("cartucho")).toEqual([]);
    expect(themeFonts("u-12")).toEqual([]);
    expect(themeFonts("minimal").map((f) => `${f.family} ${f.weight}`)).toEqual([
      "Inter 700",
      "Inter 400",
    ]);
  });
});
