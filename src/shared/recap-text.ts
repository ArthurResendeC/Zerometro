import { DEFAULT_LOCALE, type Locale, sharedText } from "./i18n";
import type { DayPart, RecapPeriod, RecapProfile } from "./recap";

const recapTranslator = (locale: Locale) => sharedText("recap", locale);

// Textos do recap, usados pelos slides (web) e pela imagem para compartilhar (servidor). Os
// textos ficam no catálogo `recap` (`./i18n`); sem idioma, vale o português, como o servidor e o
// MCP pedem.

/** Fatia do fim de semana a partir da qual o perfil vira "de fim de semana". */
const WEEKEND_PROFILE_SHARE = 0.6;

/** O código de `Intl` de cada idioma do Zerômetro. */
const intlOf = (locale: Locale) => (locale === "en" ? "en-US" : "pt-BR");

const utc = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

function formatters(locale: Locale) {
  const intl = intlOf(locale);
  return {
    month: new Intl.DateTimeFormat(intl, { month: "long", timeZone: "UTC" }),
    dayMonth: new Intl.DateTimeFormat(intl, { day: "numeric", month: "short", timeZone: "UTC" }),
    weekday: new Intl.DateTimeFormat(intl, { weekday: "long", timeZone: "UTC" }),
  };
}

/** "Sua semana" / "Seu novembro". */
export function recapKicker(
  period: RecapPeriod,
  from: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const t = recapTranslator(locale);
  return period === "week"
    ? t("kicker.week")
    : t("kicker.month", { month: formatters(locale).month.format(utc(from)) });
}

/** "9 a 15 de nov." (mesmo mês), "28 de dez. a 3 de jan." ou "novembro de 2026". */
export function periodLabel(
  period: RecapPeriod,
  from: string,
  to: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const t = recapTranslator(locale);
  const f = formatters(locale);
  if (period === "month") {
    return t("period.month", { month: f.month.format(utc(from)), year: from.slice(0, 4) });
  }
  if (from.slice(0, 7) === to.slice(0, 7)) {
    return t("period.range", { from: Number(from.slice(8)), to: f.dayMonth.format(utc(to)) });
  }
  return t("period.range", {
    from: f.dayMonth.format(utc(from)),
    to: f.dayMonth.format(utc(to)),
  });
}

/** "sexta-feira, 13 de nov." */
export function dayLabel(isoDate: string, locale: Locale = DEFAULT_LOCALE): string {
  const f = formatters(locale);
  return recapTranslator(locale)("day.label", {
    weekday: f.weekday.format(utc(isoDate)),
    date: f.dayMonth.format(utc(isoDate)),
  });
}

/** Comparação com o período anterior: seta e texto. */
export function comparison(
  period: RecapPeriod,
  total: number,
  previous: number,
  locale: Locale = DEFAULT_LOCALE,
): { trend: "up" | "down" | "same"; text: string } {
  const t = recapTranslator(locale);
  const week = period === "week";
  const same = week ? t("compare.sameWeek") : t("compare.sameMonth");
  if (previous === 0) {
    if (total === 0) return { trend: "same", text: same };
    return {
      trend: "up",
      text: week ? t("compare.nothingWeek") : t("compare.nothingMonth"),
    };
  }
  const diff = Math.round(((total - previous) / previous) * 100);
  if (diff === 0) return { trend: "same", text: same };
  const before = week ? t("compare.beforeWeek") : t("compare.beforeMonth");
  return {
    trend: diff > 0 ? "up" : "down",
    text: t(diff > 0 ? "compare.more" : "compare.less", { percent: Math.abs(diff), before }),
  };
}

const dayPartTitle: Record<
  DayPart,
  "profile.dawn" | "profile.morning" | "profile.afternoon" | "profile.night"
> = {
  dawn: "profile.dawn",
  morning: "profile.morning",
  afternoon: "profile.afternoon",
  night: "profile.night",
};

const dayPartIn: Record<
  DayPart,
  "profile.inDawn" | "profile.inMorning" | "profile.inAfternoon" | "profile.inNight"
> = {
  dawn: "profile.inDawn",
  morning: "profile.inMorning",
  afternoon: "profile.inAfternoon",
  night: "profile.inNight",
};

/** O título do perfil, ou null quando não há o que dizer (aí o slide não aparece). */
export function profileTitle(
  profile: RecapProfile,
  locale: Locale = DEFAULT_LOCALE,
): string | null {
  const t = recapTranslator(locale);
  if (profile.dayPart) return t(dayPartTitle[profile.dayPart]);
  if ((profile.weekendShare ?? 0) >= WEEKEND_PROFILE_SHARE) return t("profile.weekend");
  return null;
}

/** As frases que explicam o perfil. */
export function profileFacts(profile: RecapProfile, locale: Locale = DEFAULT_LOCALE): string[] {
  const t = recapTranslator(locale);
  const facts: string[] = [];
  if (profile.dayPart && profile.dayPartShare !== null) {
    facts.push(
      t("profile.dayPartShare", {
        share: percent(profile.dayPartShare),
        part: t(dayPartIn[profile.dayPart]),
      }),
    );
  }
  if (profile.weekendShare !== null) {
    facts.push(t("profile.weekendShare", { share: percent(profile.weekendShare) }));
  }
  return facts;
}

function percent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

/** "1 jogo" / "3 jogos" (só em português: os slides usam as chaves plurais do site). */
export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}
