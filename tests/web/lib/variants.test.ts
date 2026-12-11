import { describe, expect, test } from "bun:test";
import { badgeVariants } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

const buttonVariantNames = [
  "default",
  "destructive",
  "outline",
  "secondary",
  "ghost",
  "link",
] as const;
const buttonSizes = ["default", "sm", "lg", "icon"] as const;
const badgeVariantNames = [
  "default",
  "secondary",
  "outline",
  "brand",
  "playing",
  "endless",
  "finished",
  "backlog",
  "wishlist",
  "paused",
  "dropped",
  "archived",
  "account",
  "full",
] as const;

describe("buttonVariants", () => {
  test("cada combinação gera classes próprias, com a base no começo e o className no fim", () => {
    const seen = new Set<string>();
    for (const variant of buttonVariantNames) {
      for (const size of buttonSizes) {
        const classes = buttonVariants({ variant, size, className: "extra" });
        expect(classes).toStartWith("inline-flex shrink-0");
        expect(classes).toEndWith(" extra");
        seen.add(classes);
      }
    }
    expect(seen.size).toBe(buttonVariantNames.length * buttonSizes.length);
  });

  test("sem argumentos usa variant e size default", () => {
    expect(buttonVariants()).toBe(buttonVariants({ variant: "default", size: "default" }));
    expect(buttonVariants()).toContain("bg-primary");
    expect(buttonVariants()).toContain("h-11");
  });
});

describe("badgeVariants", () => {
  test("cada variante gera classes próprias e default é o padrão", () => {
    const seen = new Set(badgeVariantNames.map((variant) => badgeVariants({ variant })));
    expect(seen.size).toBe(badgeVariantNames.length - 1); // brand == default, de propósito
    expect(badgeVariants()).toBe(badgeVariants({ variant: "default" }));
    expect(badgeVariants({ variant: "playing" })).toContain("bg-status-playing");
  });
});
