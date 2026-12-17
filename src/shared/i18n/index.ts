import { createInstance } from "i18next";
import { personality as enPersonality } from "./locales/en/personality";
import { mcp as enMcp } from "./locales/en/mcp";
import { criteria as enCriteria } from "./locales/en/criteria";
import { ratings as enRatings } from "./locales/en/ratings";
import { recap as enRecap } from "./locales/en/recap";
import { yearRecap as enYearRecap } from "./locales/en/yearRecap";
import { suggest as enSuggest } from "./locales/en/suggest";
import { themeTokens as enThemeTokens } from "./locales/en/themeTokens";
import { server as enServer } from "./locales/en/server";
import { validation as enValidation } from "./locales/en/validation";
import { igdb as enIgdb } from "./locales/en/igdb";
import { labels as enLabels } from "./locales/en/labels";
import { store as enStore } from "./locales/en/store";
import { personality as ptPersonality } from "./locales/pt-BR/personality";
import { mcp as ptMcp } from "./locales/pt-BR/mcp";
import { criteria as ptCriteria } from "./locales/pt-BR/criteria";
import { ratings as ptRatings } from "./locales/pt-BR/ratings";
import { recap as ptRecap } from "./locales/pt-BR/recap";
import { yearRecap as ptYearRecap } from "./locales/pt-BR/yearRecap";
import { suggest as ptSuggest } from "./locales/pt-BR/suggest";
import { themeTokens as ptThemeTokens } from "./locales/pt-BR/themeTokens";
import { server as ptServer } from "./locales/pt-BR/server";
import { validation as ptValidation } from "./locales/pt-BR/validation";
import { igdb as ptIgdb } from "./locales/pt-BR/igdb";
import { labels as ptLabels } from "./locales/pt-BR/labels";
import { store as ptStore } from "./locales/pt-BR/store";
import { matchValidationMessage } from "./validation";
import { z } from "zod";

// Idiomas do Zerômetro. O português é a fonte da verdade (e o padrão de quem não pede outro); o
// inglês é tipado a partir dele. Aqui ficam as mensagens da API; as do site, em `src/web/locales`.

export const locales = ["pt-BR", "en"] as const;
export type Locale = (typeof locales)[number];
export const DEFAULT_LOCALE: Locale = "pt-BR";

/** O nome de cada idioma nele mesmo (o seletor dos ajustes). */
export const localeNames: Record<Locale, string> = { "pt-BR": "Português (Brasil)", en: "English" };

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
  resources: {
    "pt-BR": {
      server: ptServer,
      validation: ptValidation,
      recap: ptRecap,
      yearRecap: ptYearRecap,
      suggest: ptSuggest,
      personality: ptPersonality,
      themeTokens: ptThemeTokens,
      ratings: ptRatings,
      mcp: ptMcp,
      criteria: ptCriteria,
      igdb: ptIgdb,
      labels: ptLabels,
      store: ptStore,
    },
    en: {
      server: enServer,
      validation: enValidation,
      recap: enRecap,
      yearRecap: enYearRecap,
      suggest: enSuggest,
      personality: enPersonality,
      themeTokens: enThemeTokens,
      ratings: enRatings,
      mcp: enMcp,
      criteria: enCriteria,
      igdb: enIgdb,
      labels: enLabels,
      store: enStore,
    },
  },
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  ns: [
    "server",
    "validation",
    "recap",
    "yearRecap",
    "suggest",
    "personality",
    "themeTokens",
    "ratings",
    "mcp",
    "criteria",
    "igdb",
    "labels",
    "store",
  ],
  defaultNS: "server",
  // Chaves planas ("theme.notFound"), sem aninhar nem separar namespace por ":".
  keySeparator: false,
  nsSeparator: false,
  // O texto vai em JSON, não em HTML.
  interpolation: { escapeValue: false },
  initAsync: false,
});

/** O texto da mensagem no idioma pedido. */
export function translate(locale: Locale, message: Message): string {
  const params: Record<string, string | number> = {};
  for (const [name, value] of Object.entries(message.params ?? {})) {
    params[name] = typeof value === "object" ? translate(locale, value) : value;
  }
  // A chave vem de uma mensagem montada em outro lugar: os parâmetros não dá para conferir aqui.
  const t = i18n.getFixedT(locale, "server") as (key: string, values: object) => string;
  return t(message.key, params);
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

/**
 * O texto de uma mensagem de validação (de `vmsg`) no idioma pedido; um texto que não é do catálogo volta igual.
 * Quem mostra o erro de um schema do shared passa a mensagem por aqui.
 */
export function localizeMessage(locale: Locale, message: string): string {
  const matched = matchValidationMessage(message);
  if (!matched) return message;
  const t = i18n.getFixedT(locale, "validation") as (key: string, values: object) => string;
  return t(matched.key, matched.params);
}

/** O mesmo erro do Zod com as mensagens no idioma pedido (para o `prettifyError` e as `issues`). */
export function localizeZodError(locale: Locale, error: z.ZodError): z.ZodError {
  return new z.ZodError(
    error.issues.map((issue) => ({ ...issue, message: localizeMessage(locale, issue.message) })),
  );
}

/** Os catálogos de texto do shared (os que também saem no servidor e no MCP). */
export type SharedTextNs =
  | "recap"
  | "yearRecap"
  | "suggest"
  | "personality"
  | "themeTokens"
  | "ratings"
  | "mcp"
  | "criteria"
  | "igdb"
  | "labels"
  | "store";

/**
 * Um tradutor dos textos do shared no idioma pedido (o padrão é o português, como o servidor e o
 * MCP usam). Os nomes das chaves ficam nos catálogos de cada área.
 */
export function sharedText(ns: SharedTextNs, locale: Locale = DEFAULT_LOCALE) {
  const t = i18n.t as unknown as (key: string, options: object) => string;
  return (key: string, values?: Record<string, string | number>) =>
    t(key, { ns, lng: locale, ...values });
}
