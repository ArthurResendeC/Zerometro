import { describe, expect, test } from "bun:test";
import { sfxr } from "jsfxr";
import { soundPackIds } from "@shared/items";
import { officialThemeIds, officialThemes } from "@shared/themes";
import { soundNames, soundPackLoaders } from "@/features/audio/sounds";

// Todo pacote de som tem todos os sons, e cada um sintetiza algo audível e curto.

describe.each([...soundPackIds])("pacote %s", (id) => {
  test("tem exatamente os sons do app", async () => {
    const pack = await soundPackLoaders[id]();
    expect(Object.keys(pack).toSorted()).toEqual([...soundNames].toSorted());
  });

  test.each([...soundNames])("%s sintetiza um som curto (até 3s)", async (name) => {
    const pack = await soundPackLoaders[id]();
    const samples = sfxr.toBuffer(pack[name]);
    const seconds = samples.length / pack[name].sample_rate;
    expect(seconds).toBeGreaterThan(0.002); // o tique da roleta tem ~8ms
    expect(seconds).toBeLessThan(3);
  });
});

test("todo tema tem um pacote de som que existe", () => {
  for (const id of officialThemeIds) expect(soundPackIds).toContain(officialThemes[id].soundPack);
});
