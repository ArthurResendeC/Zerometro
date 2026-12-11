import { describe, expect, test } from "bun:test";
import {
  daysBetween,
  formatCount,
  formatCountdown,
  formatDayCount,
  formatDaysAgo,
  formatLongDate,
  formatReleaseDate,
} from "@/lib/format";

describe("formatReleaseDate", () => {
  test("usa a precisão que o IGDB conhece", () => {
    expect(formatReleaseDate("2027-02-23", "day")).toBe("23/02/2027");
    expect(formatReleaseDate("2027-02-23", null)).toBe("23/02/2027");
    expect(formatReleaseDate("2027-03-31", "month")).toMatch(/^mar\.? de 2027$/);
    expect(formatReleaseDate("2027-09-30", "quarter")).toBe("3º tri. 2027");
    expect(formatReleaseDate("2028-12-31", "year")).toBe("2028");
  });
});

describe("contagem regressiva", () => {
  test("conta dias entre datas, inclusive virando o ano", () => {
    expect(daysBetween("2026-11-19", "2027-02-23")).toBe(96);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2026-11-19", "2026-11-18")).toBe(-1);
  });

  test("fala como gente", () => {
    expect(formatCountdown(0)).toBe("Sai hoje");
    expect(formatCountdown(1)).toBe("Sai amanhã");
    expect(formatCountdown(96)).toBe("Faltam 96 dias");
    expect(formatCountdown(1200)).toBe("Faltam 1.200 dias");
    expect(formatCount(2351)).toBe("2.351");
  });
});

describe("formatDaysAgo", () => {
  test("hoje, ontem, dias, semanas, meses e anos", () => {
    const today = "2026-11-26";
    expect(formatDaysAgo("2026-11-26", today)).toBe("hoje");
    expect(formatDaysAgo("2026-11-25", today)).toBe("ontem");
    expect(formatDaysAgo("2026-11-23", today)).toBe("há 3 dias");
    expect(formatDaysAgo("2026-11-12", today)).toBe("há 2 semanas");
    expect(formatDaysAgo("2026-08-20", today)).toBe("há 3 meses");
    expect(formatDaysAgo("2025-11-01", today)).toBe("há 1 ano");
  });
});

describe("formatLongDate e formatDayCount", () => {
  test("sem o ano quando é o mesmo de hoje", () => {
    expect(formatLongDate("2026-12-14", "2026-12-02")).toBe("14 de dezembro");
    expect(formatLongDate("2027-03-01", "2026-12-02")).toBe("1 de março de 2027");
  });

  test("dias, meses e anos arredondados", () => {
    expect(formatDayCount(1)).toBe("1 dia");
    expect(formatDayCount(45)).toBe("45 dias");
    expect(formatDayCount(120)).toBe("~4 meses");
    expect(formatDayCount(800)).toBe("~2 anos");
    expect(formatDayCount(950)).toBe("~2,5 anos");
  });
});
