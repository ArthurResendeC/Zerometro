import { describe, expect, test } from "bun:test";
import { contrastProblems } from "@shared/theme-contrast";
import { officialColors } from "@shared/theme-colors";
import { deriveColors, seedsOf, themeSeedsSchema } from "@shared/theme-derive";

const caderno = officialColors.caderno.light!;
const cartucho = officialColors.cartucho.dark!;

describe("deriveColors", () => {
  test("sem sementes, é a base", () => {
    expect(deriveColors(cartucho, {})).toEqual(cartucho);
  });

  test("as sementes valem exatamente, e quem segue cada uma anda junto", () => {
    const out = deriveColors(caderno, { primary: "#8A3B12", background: "#f3e6d0" });
    expect(out["--primary"]).toBe("#8a3b12");
    expect(out["--background"]).toBe("#f3e6d0");
    // Seguem as sementes: mudaram.
    expect(out["--primary-shade"]).not.toBe(caderno["--primary-shade"]);
    expect(out["--heat-4"]).not.toBe(caderno["--heat-4"]);
    // Status e notas têm significado: ficam.
    expect(out["--status-playing"]).toBe(caderno["--status-playing"]);
    expect(out["--destructive"]).toBe(caderno["--destructive"]);
    // Os efeitos (--fx-*) também seguem a semente mais próxima.
    expect(Object.keys(out).toSorted()).toEqual(Object.keys(caderno).toSorted());
  });

  test("o texto sobre a principal é o que mais contrasta (texto ou fundo do tema)", () => {
    const light = deriveColors(cartucho, { primary: "#ffe08a" });
    expect(light["--primary-foreground"]).toBe(light["--background"]);
    const dark = deriveColors(cartucho, { primary: "#1b2a6b" });
    expect(dark["--primary-foreground"]).toBe(dark["--foreground"]);
  });

  test("um tema claro a partir de um escuro, com texto escuro, continua legível", () => {
    const out = deriveColors(cartucho, {
      background: "#f6f1e7",
      card: "#ffffff",
      foreground: "#1d1a16",
      primary: "#6b2fd6",
      border: "#5c5249",
    });
    const problems = contrastProblems(out, ["coin", "info", "destructive"]);
    expect(problems.filter((p) => !p.pair.includes("muted"))).toEqual([]);
  });

  test("seedsOf devolve as sementes atuais", () => {
    expect(seedsOf(caderno).primary).toBe(caderno["--primary"]!);
  });

  test("o schema só aceita sementes conhecidas e em hex", () => {
    expect(themeSeedsSchema.safeParse({ primary: "#fff" }).success).toBe(true);
    expect(themeSeedsSchema.safeParse({ primary: "red" }).success).toBe(false);
    expect(themeSeedsSchema.safeParse({ chart: "#fff" }).success).toBe(false);
  });
});
