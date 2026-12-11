import { describe, expect, test } from "bun:test";
import { groupSectionsSchema } from "@shared/group-sections";

describe("groupSectionsSchema", () => {
  test("seção que deixou de existir é descartada sem perder as outras escolhas", () => {
    const parsed = groupSectionsSchema.safeParse({
      purchases: true,
      publishers: false,
      perspectives: false,
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data).toEqual({ purchases: true });
  });

  test("valor que não é booleano continua inválido", () => {
    expect(groupSectionsSchema.safeParse({ genres: "sim" }).success).toBe(false);
  });
});
