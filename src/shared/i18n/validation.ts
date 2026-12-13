import { validation as ptBR } from "./locales/pt-BR/validation";

// Mensagens de validação dos schemas do shared. O schema guarda o texto em português (o padrão,
// que é o que o MCP e os testes veem). Quem mostra o erro num idioma diferente procura o texto no
// catálogo em português e o troca pelo do idioma pedido (`localizeMessage` em `@shared/i18n`).

export type ValidationKey = keyof typeof ptBR;

const PLACEHOLDER = /\{\{(\w+)\}\}/g;

/** O texto de uma chave em português, com os parâmetros no lugar dos `{{nome}}`. */
export function vmsg(key: ValidationKey, params?: Record<string, string | number>): string {
  return ptBR[key].replace(PLACEHOLDER, (_, name: string) => String(params?.[name] ?? ""));
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Um regex por mensagem do catálogo, para reconhecer o texto de um erro. */
const MATCHERS = (Object.keys(ptBR) as ValidationKey[]).map((key) => {
  const text = ptBR[key];
  const names = [...text.matchAll(PLACEHOLDER)].map((m) => m[1] ?? "");
  const pattern = text
    .split(PLACEHOLDER)
    .map((part, index) => (index % 2 === 1 ? "(.+?)" : escapeRegExp(part)))
    .join("");
  return { key, names, regex: new RegExp(`^${pattern}$`, "u") };
});

/** A chave e os parâmetros de um texto do catálogo em português; `null` se não for um deles. */
export function matchValidationMessage(
  message: string,
): { key: ValidationKey; params: Record<string, string> } | null {
  for (const { key, names, regex } of MATCHERS) {
    const found = regex.exec(message);
    if (found) {
      return {
        key,
        params: Object.fromEntries(names.map((name, i) => [name, found[i + 1] ?? ""])),
      };
    }
  }
  return null;
}
