import { createInstance } from "i18next";
import { server as enServer } from "./locales/en/server";
import { server as ptServer } from "./locales/pt-BR/server";

// Idiomas do Zerômetro. O português é a fonte da verdade (e o padrão de quem não pede outro); o
// inglês é tipado a partir dele. Por enquanto só a API usa (mensagens de erro); o site entra depois.

export type Locale = "pt-BR" | "en";
export const DEFAULT_LOCALE: Locale = "pt-BR";

export type ServerMessageKey = keyof typeof ptServer;
type Param = string | number | Message;

/** Uma mensagem a traduzir: a chave e os parâmetros (que podem ser outras mensagens, como um status). */
export interface Message {
  key: ServerMessageKey;
  params?: Readonly<Record<string, Param>>;
}

export const msg = (key: ServerMessageKey, params?: Message["params"]): Message => ({
  key,
  ...(params && { params }),
});

const i18n = createInstance();
void i18n.init({
  resources: { "pt-BR": { server: ptServer }, en: { server: enServer } },
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  ns: ["server"],
  defaultNS: "server",
  // Chaves planas ("theme.notFound"), sem aninhar nem separar namespace por ":".
  keySeparator: false,
  nsSeparator: false,
  // O texto vai em JSON, não em HTML.
  interpolation: { escapeValue: false },
  initAsync: false,
  showSupportNotice: false,
});

/** O texto da mensagem no idioma pedido. */
export function translate(locale: Locale, message: Message): string {
  const params: Record<string, string | number> = {};
  for (const [name, value] of Object.entries(message.params ?? {})) {
    params[name] = typeof value === "object" ? translate(locale, value) : value;
  }
  return i18n.getFixedT(locale)(message.key, params);
}

/**
 * O idioma de um header Accept-Language ("en-US,en;q=0.9,pt-BR;q=0.8"): o de maior peso que o
 * Zerômetro fala; sem header ou sem nenhum conhecido, o português.
 */
export function resolveLocale(acceptLanguage: string | null | undefined): Locale {
  const ranges = (acceptLanguage ?? "")
    .split(",")
    .map((part, index) => {
      const [tag = "", ...rest] = part.trim().split(";");
      const q = rest.map((p) => /^\s*q=([\d.]+)\s*$/.exec(p)?.[1]).find(Boolean);
      return { tag: tag.trim().toLowerCase(), q: q === undefined ? 1 : Number(q), index };
    })
    .filter((range) => range.tag && range.q > 0)
    .toSorted((a, b) => b.q - a.q || a.index - b.index);
  for (const { tag } of ranges) {
    if (tag === "pt" || tag.startsWith("pt-")) return "pt-BR";
    if (tag === "en" || tag.startsWith("en-")) return "en";
  }
  return DEFAULT_LOCALE;
}
