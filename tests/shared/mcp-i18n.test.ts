import { describe, expect, test } from "bun:test";
import { sharedText } from "@shared/i18n";
import { mcp as ptMcp } from "@shared/i18n/locales/pt-BR/mcp";
import { mcp as enMcp } from "@shared/i18n/locales/en/mcp";

// Os textos que o MCP devolve (mensagens, dicas e rótulos) existem nos dois idiomas, com os mesmos
// parâmetros, e o português sai igual ao do catálogo.

const placeholders = (text: string) =>
  [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).toSorted();

describe("textos do MCP", () => {
  test("toda chave do português tem o texto em inglês, e só essas", () => {
    expect(Object.keys(enMcp).toSorted()).toEqual(Object.keys(ptMcp).toSorted());
  });

  test("cada texto em inglês usa os mesmos parâmetros do português", () => {
    for (const key of Object.keys(ptMcp) as (keyof typeof ptMcp)[]) {
      expect(placeholders(enMcp[key])).toEqual(placeholders(ptMcp[key]));
    }
  });

  test("o idioma pedido escolhe o catálogo; o padrão é o português", () => {
    expect(sharedText("mcp")("status.playing")).toBe("Jogando");
    expect(sharedText("mcp", "en")("status.playing")).toBe("Playing");
  });
});
