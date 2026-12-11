import { expect, test } from "bun:test";
import { createSecretBox } from "@server/secret-box";

test("cifra e abre; outra chave, outro uso ou texto mexido não abrem", () => {
  const box = createSecretBox("segredo", "psn");
  const sealed = box.seal("npsso-123");
  expect(sealed).not.toContain("npsso");
  expect(box.seal("npsso-123")).not.toBe(sealed); // iv aleatório
  expect(box.open(sealed)).toBe("npsso-123");
  expect(createSecretBox("outro", "psn").open(sealed)).toBeNull();
  expect(createSecretBox("segredo", "outro-uso").open(sealed)).toBeNull();
  expect(box.open(`${sealed.slice(0, -2)}AA`)).toBeNull();
  expect(box.open("lixo")).toBeNull();
});
