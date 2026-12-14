import { describe, expect, test } from "bun:test";
import { completionTypeLabel, completionTypes } from "@shared/domain";
import { feedKeys, feedTitle } from "@shared/feeds";
import {
  gameLinkLabel,
  gameReleaseStatusLabel,
  languageLabel,
  perspectiveLabel,
  themeLabel,
} from "@shared/game-labels";
import { igdb as enIgdb } from "@shared/i18n/locales/en/igdb";
import { labels as enLabels } from "@shared/i18n/locales/en/labels";
import { recap as enRecap } from "@shared/i18n/locales/en/recap";
import { server as enServer } from "@shared/i18n/locales/en/server";
import { store as enStore } from "@shared/i18n/locales/en/store";
import { themeTokens as enThemeTokens } from "@shared/i18n/locales/en/themeTokens";
import { igdb as ptIgdb } from "@shared/i18n/locales/pt-BR/igdb";
import { labels as ptLabels } from "@shared/i18n/locales/pt-BR/labels";
import { recap as ptRecap } from "@shared/i18n/locales/pt-BR/recap";
import { server as ptServer } from "@shared/i18n/locales/pt-BR/server";
import { store as ptStore } from "@shared/i18n/locales/pt-BR/store";
import { themeTokens as ptThemeTokens } from "@shared/i18n/locales/pt-BR/themeTokens";
import { soundPackIds, soundPackName, soundPackText } from "@shared/items";
import { platformLabel, storeSuggestionsIn } from "@shared/library";
import { recapImageFileName } from "@shared/recap";
import { seedLabel, seedNames } from "@shared/theme-derive";
import { userThemePriceProblem } from "@shared/theme-schema";
import {
  officialFxLabels,
  officialThemeIds,
  officialThemes,
  officialThemeText,
} from "@shared/themes";
import { translate } from "@shared/i18n";

// Os textos que saíram de `src/shared/` para os catálogos: os dois idiomas com as mesmas chaves e
// os mesmos parâmetros, e cada rótulo no idioma pedido.

const placeholders = (text: string) =>
  [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).toSorted();

const catalogs = [
  ["igdb", ptIgdb, enIgdb],
  ["store", ptStore, enStore],
  ["labels", ptLabels, enLabels],
  ["themeTokens", ptThemeTokens, enThemeTokens],
  ["recap", ptRecap, enRecap],
  ["server", ptServer, enServer],
] as const;

describe.each(catalogs)("catálogo %s", (_, pt, en) => {
  test("as mesmas chaves nos dois idiomas", () => {
    expect(Object.keys(en).toSorted()).toEqual(Object.keys(pt).toSorted());
  });

  test("os mesmos parâmetros nos dois idiomas", () => {
    for (const [key, text] of Object.entries(pt)) {
      expect(placeholders((en as Record<string, string>)[key]!), key).toEqual(placeholders(text));
    }
  });
});

describe("temas oficiais e pacotes de som", () => {
  test("todo tema tem nome e descrição nos dois idiomas", () => {
    for (const id of officialThemeIds) {
      for (const catalog of [ptStore, enStore] as Record<string, string>[]) {
        expect(catalog[`theme.${id}.name`], id).toBeTruthy();
        expect(catalog[`theme.${id}.description`], id).toBeTruthy();
      }
    }
  });

  test("o seed continua em português, e o inglês sai do catálogo", () => {
    expect(officialThemes["ladrao-fantasma"].name).toBe("Ladrão Fantasma");
    expect(officialThemeText("ladrao-fantasma", "en").name).toBe("Phantom Thief");
  });

  test("toda cor de efeito tem rótulo nos dois idiomas", () => {
    for (const id of officialThemeIds) {
      for (const token of officialThemes[id].fxTokens ?? []) {
        expect((ptStore as Record<string, string>)[`theme.${id}.fx.${token}`], token).toBeTruthy();
        expect((enStore as Record<string, string>)[`theme.${id}.fx.${token}`], token).toBeTruthy();
      }
    }
    expect(officialFxLabels("reino-esquecido", "pt-BR")).toEqual({ "--fx-mist": "Névoa" });
    expect(officialFxLabels("reino-esquecido", "en")).toEqual({ "--fx-mist": "Mist" });
    expect(officialFxLabels("u-3", "en")).toEqual({});
  });

  test("todo pacote de som tem nome e descrição nos dois idiomas", () => {
    for (const id of soundPackIds) {
      expect(soundPackText(id, "pt-BR").name).not.toContain("pack.");
      expect(soundPackText(id, "en").description).not.toContain("pack.");
    }
    expect(soundPackName("minimal", "en")).toBe("Minimal Tones");
    expect(soundPackName("desconhecido", "en")).toBe("desconhecido");
  });
});

describe("rótulos no idioma pedido", () => {
  test("rótulos do IGDB e da página do jogo", () => {
    expect(themeLabel("Science fiction")).toBe("Ficção científica");
    expect(themeLabel("Science fiction", "en")).toBe("Science fiction");
    expect(perspectiveLabel("Side view", "pt-BR")).toBe("Visão lateral");
    expect(languageLabel("English", "pt-BR")).toBe("Inglês");
    expect(languageLabel("Klingon", "pt-BR")).toBe("Klingon");
    expect(gameReleaseStatusLabel("early_access", "en")).toBe("Early access");
    expect(gameLinkLabel("wikipedia", "pt-BR")).toBe("Wikipédia");
    expect(gameLinkLabel("wikipedia", "en")).toBe("Wikipedia");
  });

  test("tipos de conclusão, listas e sementes", () => {
    for (const type of completionTypes) expect(completionTypeLabel(type, "en")).toBeTruthy();
    expect(completionTypeLabel("extras", "en")).toBe("Story + extras");
    for (const key of feedKeys) expect(feedTitle(key, "en")).not.toContain("feed.");
    expect(feedTitle("upcoming")).toBe("Próximos lançamentos");
    for (const seed of seedNames) expect(seedLabel(seed, "en")).not.toContain("seed.");
    expect(seedLabel("primary")).toBe("Cor principal");
  });

  test("a sugestão de mídia física", () => {
    expect(storeSuggestionsIn("pt-BR")).toContain("Mídia física");
    expect(storeSuggestionsIn("en")).toContain("Physical copy");
  });

  test("onde o jogo foi emulado", () => {
    const emulated = { platformPlayed: "Switch", emulatedOn: "PC" };
    expect(platformLabel(emulated, "en")).toBe("Switch (emulated on PC)");
    expect(platformLabel({ platformPlayed: null, emulatedOn: "Retroid Pocket" }, "en")).toBe(
      "Emulated on Retroid Pocket",
    );
  });

  test("o nome do arquivo do recap", () => {
    const recap = { period: "week" as const, from: "2026-11-09" };
    expect(recapImageFileName(recap, "story")).toBe("zerometro-recap-semana-2026-11-09-story.png");
    expect(recapImageFileName(recap, "story", "en")).toBe(
      "zerometro-recap-week-2026-11-09-story.png",
    );
  });

  test("o problema de preço de um tema de perfil", () => {
    const problem = userThemePriceProblem(1_000_000);
    expect(problem).not.toBeNull();
    expect(translate("en", problem!)).toMatch(/^The price goes from \d+ to \d+ coins$/);
    expect(translate("pt-BR", userThemePriceProblem(null)!)).toBe("Defina um preço para publicar");
  });
});
