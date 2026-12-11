import { describe, expect, test } from "bun:test";
import { accountOfPlatform, isAccountSession } from "@shared/domain";

describe("accountOfPlatform", () => {
  test("PC e Steam Deck na Steam; PS4/PS5 na PlayStation", () => {
    expect(accountOfPlatform("PC")).toBe("steam");
    expect(accountOfPlatform("PC (Microsoft Windows)")).toBe("steam");
    expect(accountOfPlatform("Steam Deck")).toBe("steam");
    expect(accountOfPlatform("Linux")).toBe("steam");
    expect(accountOfPlatform("PS5")).toBe("psn");
    expect(accountOfPlatform("PS4")).toBe("psn");
    expect(accountOfPlatform("PlayStation 5")).toBe("psn");
  });

  test("sem conta: outros consoles, desconhecida ou parecida", () => {
    expect(accountOfPlatform("Switch")).toBeNull();
    expect(accountOfPlatform("Xbox Series X|S")).toBeNull();
    expect(accountOfPlatform("PS2")).toBeNull();
    expect(accountOfPlatform("PCE")).toBeNull();
    expect(accountOfPlatform(null)).toBeNull();
    expect(accountOfPlatform("")).toBeNull();
  });
});

test("isAccountSession", () => {
  expect(isAccountSession("steam")).toBe(true);
  expect(isAccountSession("psn")).toBe(true);
  expect(isAccountSession("timer")).toBe(false);
});
