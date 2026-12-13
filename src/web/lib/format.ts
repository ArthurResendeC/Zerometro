// Formatação para exibição, no idioma do site (`currentLocale`): datas em dd/mm/aaaa no português
// e mm/dd/yyyy no inglês, números com a vírgula ou o ponto de cada um.

import { isoDateSchema } from "@shared/dates";
import type { ReleasePrecision } from "@shared/feeds";
import { currentLocale, i18n, intlLocale } from "@/lib/i18n";

export { formatMinutes } from "@shared/format";

const formatters = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();

/** Um `Intl.NumberFormat` do idioma atual, criado uma vez por idioma e opções. */
function numberFormat(options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const key = `n:${intlLocale()}:${JSON.stringify(options)}`;
  let format = formatters.get(key);
  if (!format) formatters.set(key, (format = new Intl.NumberFormat(intlLocale(), options)));
  return format as Intl.NumberFormat;
}

/** Um `Intl.DateTimeFormat` do idioma atual, criado uma vez por idioma e opções. */
function dateTimeFormat(options: Intl.DateTimeFormatOptions = {}): Intl.DateTimeFormat {
  const key = `d:${intlLocale()}:${JSON.stringify(options)}`;
  let format = formatters.get(key);
  if (!format) formatters.set(key, (format = new Intl.DateTimeFormat(intlLocale(), options)));
  return format as Intl.DateTimeFormat;
}

const oneDecimal = () => numberFormat({ maximumFractionDigits: 1 });

/** Segundos → "87,5h" ("87.5h" em inglês). */
export function formatHoursFromSeconds(seconds: number): string {
  return `${oneDecimal().format(seconds / 3600)}h`;
}

/**
 * "História em 19/11/2026", ou "História (sem data)" para a conclusão de quem não lembra quando
 * zerou.
 */
export function formatCompletion(typeLabel: string, completedOn: string | null): string {
  return completedOn
    ? i18n.t("date.on", { label: typeLabel, date: formatDate(completedOn) })
    : i18n.t("date.undated", { label: typeLabel });
}

/** "2026-11-19" → "19/11/2026" ("11/19/2026" em inglês): toda data exibida passa por aqui. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return currentLocale() === "en" ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
}

const DISPLAY_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

/** "19/11/2026" → "2026-11-19" (na ordem do idioma); null se não for uma data completa e existente. */
export function parseDisplayDate(text: string): string | null {
  const match = DISPLAY_DATE.exec(text.trim());
  if (!match) return null;
  const [, first, second, year] = match;
  const [day, month] = currentLocale() === "en" ? [second, first] : [first, second];
  const iso = `${year}-${month}-${day}`;
  return isoDateSchema.safeParse(iso).success ? iso : null;
}

export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

/**
 * Data de lançamento com a precisão que o IGDB conhece:
 * "23/02/2027", "fev. de 2027", "3º tri. 2027" ou só "2027" (o IGDB guarda 31/12 nesse caso).
 */
export function formatReleaseDate(isoDate: string, precision: ReleasePrecision | null): string {
  const [year, month] = isoDate.split("-");
  switch (precision) {
    case "year":
      return year ?? isoDate;
    case "quarter":
      return i18n.t("date.quarter", { quarter: Math.ceil(Number(month) / 3), year: year ?? "" });
    case "month":
      return dateTimeFormat({ month: "short", year: "numeric", timeZone: "UTC" }).format(
        new Date(`${isoDate}T00:00:00Z`),
      );
    default:
      return formatDate(isoDate);
  }
}

/** 2351 → "2.351" ("2,351" em inglês). */
export function formatCount(value: number): string {
  return numberFormat().format(value);
}

/** Dias de `from` até `to` (datas YYYY-MM-DD); negativo se `to` já passou. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Contagem regressiva para um lançamento: "Sai hoje", "Sai amanhã", "Faltam 96 dias". */
export function formatCountdown(days: number): string {
  if (days <= 0) return i18n.t("countdown.today");
  if (days === 1) return i18n.t("countdown.tomorrow");
  return i18n.t("countdown.days", { days: formatCount(days) });
}

/** Quanto tempo atrás foi um dia: "hoje", "ontem", "há 3 dias", "há 2 semanas", "há 3 meses". */
export function formatDaysAgo(isoDate: string, today: string): string {
  const days = daysBetween(isoDate, today);
  if (days <= 0) return i18n.t("ago.today");
  if (days === 1) return i18n.t("ago.yesterday");
  if (days < 14) return i18n.t("ago.days", { count: days });
  if (days < 60) return i18n.t("ago.weeks", { count: Math.floor(days / 7) });
  if (days < 365) return i18n.t("ago.months", { count: Math.floor(days / 30) });
  return i18n.t("ago.years", { count: Math.floor(days / 365) });
}

/** "2027-03-14" → "14 de março" no ano de `today`; em outro ano, "14 de março de 2027". */
export function formatLongDate(isoDate: string, today: string): string {
  const sameYear = isoDate.slice(0, 4) === today.slice(0, 4);
  return dateTimeFormat({
    day: "numeric",
    month: "long",
    ...(!sameYear && { year: "numeric" }),
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/** Uma duração em dias, arredondada como se fala: "1 dia", "45 dias", "~4 meses", "~2 anos". */
export function formatDayCount(days: number): string {
  if (days < 90) return i18n.t("dayCount.days", { count: days, days: formatCount(days) });
  if (days < 540) return i18n.t("dayCount.months", { count: Math.round(days / 30) });
  const years = Math.round((days / 365) * 2) / 2;
  return i18n.t("dayCount.years", { years: oneDecimal().format(years) });
}
