import { describe, expect, test } from "bun:test";
import type { Recap } from "../../shared/recap";
import type { InstanceSettings } from "../../shared/instance-settings";
import type { Heatmap, PeriodBreakdown, Records, Rhythm, Stats } from "../../shared/stats";
import { createTestApp } from "../testing";

function patch(body: unknown): RequestInit {
  return {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

describe("/api/admin/settings e /api/stats", () => {
  test("o mínimo da ofensiva aceita de 10min a 12h", async () => {
    const { request } = await createTestApp();

    const invalid = await Promise.all(
      [9, 721, 30.5, undefined].map((streakMinMinutes) =>
        request("/api/admin/settings", patch({ streakMinMinutes })),
      ),
    );
    expect(invalid.map((res) => res.status)).toEqual([400, 400, 400, 400]);

    const ok = await request("/api/admin/settings", patch({ streakMinMinutes: 720 }));
    expect(((await ok.json()) as { settings: InstanceSettings }).settings.streakMinMinutes).toBe(
      720,
    );
  });

  test("stats usam o mínimo configurado", async () => {
    const { request } = await createTestApp();
    await request("/api/admin/settings", patch({ streakMinMinutes: 15 }));

    const res = await request("/api/stats");
    expect(res.status).toBe(200);
    const stats = (await res.json()) as Stats;
    expect(stats.streak).toMatchObject({ minMinutes: 15, current: 0, todayRemainingMinutes: 15 });
  });

  test("heatmap aceita um ano opcional", async () => {
    const { request } = await createTestApp();

    const rolling = (await (await request("/api/stats/heatmap")).json()) as Heatmap;
    expect(rolling).toMatchObject({ year: null, from: "2025-11-17", days: [] });

    const year = (await (await request("/api/stats/heatmap?year=2025")).json()) as Heatmap;
    expect(year).toMatchObject({ year: 2025, from: "2025-01-01", to: "2025-12-31" });

    expect((await request("/api/stats/heatmap?year=abc")).status).toBe(400);
  });

  test("detalhamento do período", async () => {
    const { request } = await createTestApp();
    const res = await request("/api/stats/breakdown?year=2026");
    expect(res.status).toBe(200);
    expect((await res.json()) as PeriodBreakdown).toMatchObject({
      year: 2026,
      genres: [],
      games: [],
      totalMinutes: 0,
    });
    expect((await request("/api/stats/breakdown?year=1999")).status).toBe(400);
  });

  test("ritmo", async () => {
    const { request } = await createTestApp();
    const rhythm = (await (await request("/api/stats/rhythm")).json()) as Rhythm;
    expect(rhythm.weekdays).toHaveLength(7);
    expect(rhythm.hours).toHaveLength(24);
    expect(rhythm).toMatchObject({ sessions: 0, sessionLengths: [0, 0, 0, 0, 0] });
  });

  test("recordes", async () => {
    const { request } = await createTestApp();
    const records = (await (await request("/api/stats/records?year=2026")).json()) as Records;
    expect(records).toMatchObject({ year: 2026, longestSession: null, finished: [] });
    expect(records.finishedByMonth).toHaveLength(11); // até novembro (hoje)
  });

  test("recap: semana passada por padrão, mês com data; período e data validados", async () => {
    const { request } = await createTestApp();

    const week = (await (await request("/api/stats/recap?period=week")).json()) as Recap;
    expect(week).toMatchObject({ period: "week", from: "2026-11-09", to: "2026-11-15" });

    const month = (await (
      await request("/api/stats/recap?period=month&date=2026-11-19")
    ).json()) as Recap;
    expect(month).toMatchObject({ from: "2026-11-01", to: "2026-11-30", inProgress: true });

    expect((await request("/api/stats/recap")).status).toBe(400);
    expect((await request("/api/stats/recap?period=year")).status).toBe(400);
    expect((await request("/api/stats/recap?period=week&date=2026-02-30")).status).toBe(400);
  });

  test("imagem do recap: PNG nos dois formatos; formato inválido é 400", async () => {
    const { request } = await createTestApp();

    const story = await request("/api/stats/recap/image?period=week");
    expect(story.status).toBe(200);
    expect(story.headers.get("content-type")).toBe("image/png");
    expect(story.headers.get("content-disposition")).toBe(
      'inline; filename="zerometro-recap-semana-2026-11-09-story.png"',
    );
    const png = new Uint8Array(await story.arrayBuffer());
    expect(new DataView(png.buffer).getUint32(16)).toBe(1080);

    const wide = await request("/api/stats/recap/image?period=month&format=wide");
    expect(wide.status).toBe(200);
    expect(new DataView(await wide.arrayBuffer()).getUint32(16)).toBe(1920);

    expect((await request("/api/stats/recap/image?period=week&format=gif")).status).toBe(400);

    // Um tema que o perfil não tem cai no dos ajustes; um id malformado é 400.
    expect((await request("/api/stats/recap/image?period=week&theme=minimal")).status).toBe(200);
    expect((await request("/api/stats/recap/image?period=week&theme=Nope!")).status).toBe(400);
  });

  test("imagem de um slide: stories; slide sem dados no período é 404", async () => {
    const { request } = await createTestApp();

    // Semana passada sem sessões: o recap só tem o slide vazio.
    const empty = await request("/api/stats/recap/image?period=week&slide=empty&format=wide");
    expect(empty.status).toBe(200);
    expect(empty.headers.get("content-disposition")).toBe(
      'inline; filename="zerometro-recap-semana-2026-11-09-empty.png"',
    );
    const png = new DataView(await empty.arrayBuffer());
    expect([png.getUint32(16), png.getUint32(20)]).toEqual([1080, 1920]);

    expect((await request("/api/stats/recap/image?period=week&slide=games")).status).toBe(404);
    expect((await request("/api/stats/recap/image?period=week&slide=capa")).status).toBe(400);
  });
});
