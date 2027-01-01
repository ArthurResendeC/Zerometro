import { expect, test } from "bun:test";
import { inBannerSeason } from "@/features/year-recap/banner-season";

test.each([
  ["2026-11-30", false],
  ["2026-12-01", true],
  ["2026-12-31", true],
  ["2027-01-01", true],
  ["2027-01-04", true],
  ["2027-01-05", false],
  ["2027-07-01", false],
])("o convite da retrospectiva em %s: %p", (today, visible) => {
  expect(inBannerSeason(today)).toBe(visible);
});
