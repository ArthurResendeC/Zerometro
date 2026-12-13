import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LOCALE, type Locale, locales, resolveLocale } from "@shared/i18n";
import { resources } from "@/locales";

// O idioma do site. Antes do login (e enquanto os ajustes não chegam) vale o último usado neste
// aparelho ou o padrão; depois, o dos ajustes da conta (ver `LocaleSync`). Trocar de idioma
// remonta as telas (ver `main.tsx`), então formatar fora do React com `currentLocale()` é seguro.

const STORAGE_KEY = "zerometro:locale";

/**
 * Sem escolha nos ajustes, seguir o idioma do navegador. Desligado enquanto o site não estiver todo
 * traduzido: senão quem tem o navegador em inglês cai num site metade em inglês, com datas em
 * mm/dd/yyyy nas telas em português, sem ter pedido. Ligue quando a última área entrar.
 */
const FOLLOW_BROWSER = false;

/** O idioma do navegador, entre os que o Zerômetro fala. */
function browserLocale(): Locale {
  // Fora do navegador (testes), o padrão.
  if (typeof navigator === "undefined") return DEFAULT_LOCALE;
  return resolveLocale(navigator.languages?.join(",") || navigator.language);
}

/** O idioma de quem não escolheu nenhum nos ajustes. */
export function defaultLocale(): Locale {
  return FOLLOW_BROWSER ? browserLocale() : DEFAULT_LOCALE;
}

/** O idioma do site para o que está nos ajustes (`null` = sem escolha). */
export function siteLocale(chosen: Locale | null): Locale {
  return chosen ?? defaultLocale();
}

function storedLocale(): Locale | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return locales.find((locale) => locale === value) ?? null;
  } catch {
    return null;
  }
}

export const i18n = createInstance();
void i18n.use(initReactI18next).init({
  resources,
  lng: storedLocale() ?? defaultLocale(),
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: locales,
  ns: Object.keys(resources[DEFAULT_LOCALE]),
  defaultNS: "common",
  keySeparator: false,
  nsSeparator: false,
  // O React já escapa o texto.
  interpolation: { escapeValue: false },
  initAsync: false,
});
if (typeof document !== "undefined") document.documentElement.lang = currentLocale();

export function currentLocale(): Locale {
  return locales.find((locale) => locale === i18n.language) ?? DEFAULT_LOCALE;
}

/** O código para `Intl` (datas, números): `en` vira `en-US`. */
export function intlLocale(): string {
  return currentLocale() === "en" ? "en-US" : "pt-BR";
}

/** Troca o idioma (e lembra neste aparelho, para a próxima abertura já começar nele). */
export async function setLocale(locale: Locale): Promise<void> {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Sem armazenamento (aba anônima): vale até fechar.
  }
  if (typeof document !== "undefined") document.documentElement.lang = locale;
  if (locale !== i18n.language) await i18n.changeLanguage(locale);
}
