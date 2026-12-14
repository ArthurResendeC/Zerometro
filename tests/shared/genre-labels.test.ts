import { describe, expect, test } from "bun:test";
import { gameModeLabel } from "@shared/game-labels";
import { genreLabel } from "@shared/genres";

describe("gêneros e modos do IGDB por idioma", () => {
  test("em português, traduz o nome do IGDB", () => {
    expect(genreLabel("Role-playing (RPG)")).toBe("RPG");
    expect(genreLabel("Role-playing (RPG)", "pt-BR")).toBe("RPG");
    expect(genreLabel("Puzzle", "pt-BR")).toBe("Quebra-cabeça");
    expect(gameModeLabel("Co-operative", "pt-BR")).toBe("Cooperativo");
  });

  test("em inglês, devolve o nome do IGDB", () => {
    expect(genreLabel("Puzzle", "en")).toBe("Puzzle");
    expect(genreLabel("Role-playing (RPG)", "en")).toBe("Role-playing (RPG)");
    expect(gameModeLabel("Co-operative", "en")).toBe("Co-operative");
    expect(gameModeLabel("Battle Royale", "en")).toBe("Battle Royale");
  });

  test("nome que não está no catálogo passa como veio", () => {
    expect(genreLabel("Novo gênero", "pt-BR")).toBe("Novo gênero");
    expect(gameModeLabel("Novo modo", "en")).toBe("Novo modo");
  });
});
