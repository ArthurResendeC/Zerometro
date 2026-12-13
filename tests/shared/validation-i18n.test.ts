import { describe, expect, test } from "bun:test";
import { localizeMessage, localizeZodError } from "@shared/i18n";
import { validation as ptBR } from "@shared/i18n/locales/pt-BR/validation";
import { validation as en } from "@shared/i18n/locales/en/validation";
import { vmsg, type ValidationKey } from "@shared/i18n/validation";
import { localTimeSchema } from "@shared/dates";
import { themeIdSchema } from "@shared/themes";

// Os schemas do shared guardam o texto em português. A tradução acontece na exibição: cada texto
// do catálogo em português tem de voltar ao texto em inglês.

const paramsOf = (text: string) =>
  Object.fromEntries([...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => [m[1] ?? "", "7"]));

describe("mensagens de validação do shared", () => {
  test("toda chave do catálogo tem o texto em inglês", () => {
    expect(Object.keys(en).toSorted()).toEqual(Object.keys(ptBR).toSorted());
  });

  test("o português passa sem mudar", () => {
    for (const key of Object.keys(ptBR) as ValidationKey[]) {
      const message = vmsg(key, paramsOf(ptBR[key]));
      expect(localizeMessage("pt-BR", message)).toBe(message);
    }
  });

  test("cada texto do catálogo traduz para o inglês", () => {
    for (const key of Object.keys(ptBR) as ValidationKey[]) {
      const params = paramsOf(ptBR[key]);
      const message = vmsg(key, params);
      const expected = en[key].replace(/\{\{(\w+)\}\}/g, (_, name: string) => params[name] ?? "");
      expect(localizeMessage("en", message)).toBe(expected);
    }
  });

  test("texto que não é do catálogo volta igual", () => {
    expect(localizeMessage("en", "Qualquer outra coisa")).toBe("Qualquer outra coisa");
  });

  test("um erro de schema sai no idioma pedido", () => {
    const parsed = localTimeSchema.safeParse("25h");
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const localized = localizeZodError("en", parsed.error);
    expect(localized.issues[0]?.message).toBe("Use the format HH:MM");
  });

  test("o schema continua em português sem o idioma (o MCP e os testes veem isso)", () => {
    const parsed = themeIdSchema.safeParse("Tema Errado!");
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(parsed.error.issues[0]?.message).toBe("Tema inválido");
  });
});
