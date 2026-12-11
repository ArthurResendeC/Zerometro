import { describe, expect, test } from "bun:test";
import { criteriaHighlights, MIN_CRITERION_GAMES } from "@shared/profile";
import type { CriterionAverage } from "@shared/ratings";
import type { CriterionId } from "@shared/rating-criteria";

const avg = (criterion: CriterionId, average: number, count: number): CriterionAverage => ({
  criterion,
  average,
  count,
  averageWeight: 10,
  best: null,
  worst: null,
});

describe("criteriaHighlights", () => {
  test("critério com poucos jogos não entra no destaque nem no ponto fraco", () => {
    const { top, weakest } = criteriaHighlights([
      avg("social", 7, 1),
      avg("controls", 6.4, 9),
      avg("mastery", 6.4, 8),
      avg("audiovisual", 6.3, 9),
      avg("challenge", 4.1, 9),
      avg("autonomy", 2, MIN_CRITERION_GAMES - 1),
    ]);
    expect(top.map((c) => c.criterion)).toEqual(["controls", "mastery", "audiovisual"]);
    expect(weakest?.criterion).toBe("challenge");
  });

  test("sem ponto fraco quando todos cabem no destaque", () => {
    const { top, weakest } = criteriaHighlights([avg("controls", 6, 3), avg("challenge", 4, 3)]);
    expect(top).toHaveLength(2);
    expect(weakest).toBeNull();
  });

  test("nada a mostrar quando nenhum critério tem jogos o bastante", () => {
    expect(criteriaHighlights([avg("social", 7, 1)])).toEqual({ top: [], weakest: null });
  });
});
