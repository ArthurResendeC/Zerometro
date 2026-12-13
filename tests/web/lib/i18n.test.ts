import { afterAll, describe, expect, test } from "bun:test";

// Um navegador em inglês, antes de carregar o módulo (o idioma inicial sai daqui).
const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { language: "en-US", languages: ["en-US", "en"] },
});
const { currentLocale, siteLocale } = await import("@/lib/i18n");

afterAll(() => {
  if (original) Object.defineProperty(globalThis, "navigator", original);
});

describe("idioma do site", () => {
  test("sem escolha nos ajustes, o português, mesmo com o navegador em inglês", () => {
    expect(siteLocale(null)).toBe("pt-BR");
    expect(currentLocale()).toBe("pt-BR");
  });

  test("com escolha, a escolhida", () => {
    expect(siteLocale("en")).toBe("en");
    expect(siteLocale("pt-BR")).toBe("pt-BR");
  });
});
