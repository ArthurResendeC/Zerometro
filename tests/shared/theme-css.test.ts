import { describe, expect, test } from "bun:test";
import { officialColors } from "@shared/theme-colors";
import { isColorTokenName, renderThemeCss } from "@shared/theme-css";

// O CSS de cores é montado só com tokens conhecidos e cores em hex: nada vindo de fora vira CSS.

describe("renderThemeCss", () => {
  test("monta o bloco do tema no modo, com as cores normalizadas", () => {
    const css = renderThemeCss("u-12", "dark", { "--background": "#ABC", "--fx-glow": "#112233" });
    expect(css).toBe(
      ':root[data-theme="u-12"][data-mode="dark"] {\n  --background: #aabbcc;\n  --fx-glow: #112233;\n}\n',
    );
  });

  test("aceita as cores dos temas oficiais", () => {
    for (const [id, modes] of Object.entries(officialColors)) {
      for (const [mode, tokens] of Object.entries(modes)) {
        expect(() => renderThemeCss(id, mode as "dark", tokens)).not.toThrow();
      }
    }
  });

  const attempts = [
    "url(https://example.com/x.png)",
    "red; } body { display: none",
    "#fff;",
    "#fff}",
    "@import 'x.css'",
    "expression(alert(1))",
    "var(--primary)",
    "#12345",
    "#ggg",
    "red",
    "#fff !important",
    "",
  ];
  test.each(attempts)("recusa a cor %p", (value) => {
    expect(() => renderThemeCss("u-1", "dark", { "--background": value })).toThrow();
  });

  test.each([
    "background",
    "--background; color: red",
    "--x",
    "--fx-",
    "--fx-Glow",
    "--fx-a_b",
    "--radius",
    "--fx-" + "a".repeat(40),
  ])("recusa o token %p", (name) => {
    expect(isColorTokenName(name)).toBe(false);
    expect(() => renderThemeCss("u-1", "dark", { [name]: "#000" })).toThrow();
  });

  test.each(['u-1"] body', "U-1", "a b", "x".repeat(41)])("recusa o id %p", (id) => {
    expect(() => renderThemeCss(id, "dark", { "--background": "#000" })).toThrow();
  });

  test("recusa um modo desconhecido", () => {
    expect(() => renderThemeCss("u-1", "dim" as "dark", { "--background": "#000" })).toThrow();
  });
});
