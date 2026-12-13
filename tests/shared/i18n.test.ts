import { describe, expect, test } from "bun:test";
import { type Locale, msg, resolveLocale, translate } from "@shared/i18n";

describe("resolveLocale", () => {
  const cases: [string | undefined, Locale][] = [
    [undefined, "pt-BR"],
    ["", "pt-BR"],
    ["en", "en"],
    ["en-US,en;q=0.9", "en"],
    ["pt-BR,pt;q=0.9,en;q=0.8", "pt-BR"],
    ["pt-PT", "pt-BR"],
    ["fr-FR, de;q=0.8", "pt-BR"],
    ["fr-FR, en;q=0.5", "en"],
    ["pt-BR;q=0.2, en;q=0.9", "en"],
    ["en;q=0, pt", "pt-BR"],
  ];
  test("o idioma de maior peso que falamos; senão, o português", () => {
    for (const [header, locale] of cases) expect(resolveLocale(header)).toBe(locale);
  });
});

describe("translate", () => {
  test("a mesma mensagem nos dois idiomas, com os parâmetros", () => {
    const message = msg("timer.alreadyPlaying", { game: "Celeste", since: "14:05" });
    expect(translate("pt-BR", message)).toBe("Você já está jogando Celeste desde 14:05");
    expect(translate("en", message)).toBe("You're already playing Celeste since 14:05");
  });

  test("um parâmetro pode ser outra mensagem (o status, o nome da fonte)", () => {
    const message = msg("library.alreadyIn", { name: "Hades", status: msg("status.backlog") });
    expect(translate("pt-BR", message)).toBe('"Hades" já está na biblioteca (Próximos)');
    expect(translate("en", message)).toBe('"Hades" is already in the library (Backlog)');
  });

  test("texto com aspas e barras sai como está (JSON, não HTML)", () => {
    const message = msg("library.noMatch", { ref: "<b>&/" });
    expect(translate("en", message)).toBe('No game in the library has "<b>&/" in its name');
  });
});
