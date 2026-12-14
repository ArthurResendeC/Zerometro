import { describe, expect, test } from "bun:test";
import { sharedText } from "@shared/i18n";
import { criteria as enCriteria } from "@shared/i18n/locales/en/criteria";
import { criteria as ptCriteria } from "@shared/i18n/locales/pt-BR/criteria";
import { criterionIds, ratingCriteria } from "@shared/rating-criteria";

// Os critérios da avaliação existem nos dois idiomas, com as mesmas chaves e os mesmos
// parâmetros, e todo critério tem os seis textos (rótulo, pergunta, 1, 7, por que e exemplo).

const placeholders = (text: string) =>
  [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).toSorted();

const fields = ["label", "question", "low", "high", "why", "example"] as const;

describe("critérios da avaliação", () => {
  test("toda chave do português tem o texto em inglês, e só essas", () => {
    expect(Object.keys(enCriteria).toSorted()).toEqual(Object.keys(ptCriteria).toSorted());
  });

  test("cada critério tem os seis textos nos dois idiomas", () => {
    for (const id of criterionIds) {
      for (const field of fields) {
        const key = `${id}.${field}` as const;
        expect(ptCriteria[key], key).toBeTruthy();
        expect(enCriteria[key], key).toBeTruthy();
      }
    }
  });

  test("cada texto em inglês usa os mesmos parâmetros do português", () => {
    for (const key of Object.keys(ptCriteria) as (keyof typeof ptCriteria)[]) {
      expect(placeholders(enCriteria[key])).toEqual(placeholders(ptCriteria[key]));
    }
  });

  test("os critérios da lista são todos os do catálogo", () => {
    expect(ratingCriteria.map((c) => c.id)).toEqual([...criterionIds]);
  });

  test("o idioma pedido escolhe o texto", () => {
    expect(sharedText("criteria")("controls.label")).toBe("Controles");
    expect(sharedText("criteria", "en")("controls.label")).toBe("Controls");
  });
});
