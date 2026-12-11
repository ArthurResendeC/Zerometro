import { describe, expect, test } from "bun:test";
import { nextDayMinutes, sessionDays } from "@shared/sessions";

const SP = "America/Sao_Paulo";
// Horários em São Paulo (UTC-3).
const at = (local: string) => new Date(`${local}:00-03:00`);

describe("nextDayMinutes", () => {
  test("divide na meia-noite do fuso, literalmente", () => {
    expect(nextDayMinutes(at("2026-11-28T23:50"), 130, SP)).toBe(120);
    expect(nextDayMinutes(at("2026-11-28T23:50"), 30, SP)).toBe(20);
    expect(nextDayMinutes(at("2026-11-28T23:50"), 10, SP)).toBe(0); // termina à meia-noite
  });

  test("sessão dentro do dia, ou começando à meia-noite, não reparte", () => {
    expect(nextDayMinutes(at("2026-11-28T19:00"), 120, SP)).toBe(0);
    expect(nextDayMinutes(at("2026-11-29T00:00"), 120, SP)).toBe(0);
  });

  test("meia-noite em UTC não é meia-noite em São Paulo", () => {
    // 21:00 às 23:30 locais = 00:00 às 02:30 UTC do dia seguinte.
    expect(nextDayMinutes(new Date("2026-11-29T00:00:00Z"), 150, SP)).toBe(0);
  });

  test("24h inteiras: tudo depois da meia-noite vai para o segundo dia", () => {
    expect(nextDayMinutes(at("2026-11-28T10:00"), 24 * 60, SP)).toBe(10 * 60);
  });

  test("fuso com horário de verão: a meia-noite local vale", () => {
    // Nova York, 31/10/2026 23:00 (EDT, UTC-4): meia-noite uma hora depois.
    const start = new Date("2026-11-01T03:00:00Z");
    expect(nextDayMinutes(start, 120, "America/New_York")).toBe(60);
  });
});

describe("sessionDays", () => {
  test("um dia, ou dois quando passou da meia-noite", () => {
    expect(sessionDays({ playedOn: "2026-11-28", minutes: 60, nextDayMinutes: 0 })).toEqual([
      { day: "2026-11-28", minutes: 60 },
    ]);
    expect(sessionDays({ playedOn: "2026-11-30", minutes: 130, nextDayMinutes: 120 })).toEqual([
      { day: "2026-11-30", minutes: 10 },
      { day: "2026-12-01", minutes: 120 },
    ]);
  });

  test("começo arredondado para 0 min no primeiro dia: só o segundo", () => {
    expect(sessionDays({ playedOn: "2026-11-28", minutes: 30, nextDayMinutes: 30 })).toEqual([
      { day: "2026-11-29", minutes: 30 },
    ]);
  });
});
