import { describe, expect, test } from "bun:test";
import { sfxr } from "jsfxr";
import { soundPackIds } from "@shared/items";
import { officialThemeIds, officialThemes } from "@shared/themes";
import { isChordSound, renderChord } from "@/features/audio/chords";
import { editorPack, soundNames, soundPackLoaders } from "@/features/audio/sounds";

// Todo pacote de som tem todos os sons, e cada um sintetiza algo audível e curto.

describe.each([...soundPackIds])("pacote %s", (id) => {
  test("tem exatamente os sons do app", async () => {
    const pack = await soundPackLoaders[id]();
    expect(Object.keys(pack).toSorted()).toEqual([...soundNames].toSorted());
  });

  test.each([...soundNames])("%s sintetiza um som curto (até 3s)", async (name) => {
    const pack = await soundPackLoaders[id]();
    const sound = pack[name];
    expect(isChordSound(sound)).toBe(editorPack(id) !== id);
    if (isChordSound(sound)) {
      const samples = renderChord(sound, 44_100);
      const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
      expect(peak).toBeCloseTo(sound.volume, 3); // audível e longe de estourar
      expect(sound.volume).toBeLessThanOrEqual(0.5);
      expect(Math.abs(samples.at(-1)!)).toBeLessThan(0.01); // termina sem estalo
      expect(samples.length / 44_100).toBeLessThan(3);
      return;
    }
    const samples = sfxr.toBuffer(sound);
    const seconds = samples.length / sound.sample_rate;
    expect(seconds).toBeGreaterThan(0.002); // o tique da roleta tem ~8ms
    expect(seconds).toBeLessThan(3);
  });
});

test("todo tema tem um pacote de som que existe", () => {
  for (const id of officialThemeIds) expect(soundPackIds).toContain(officialThemes[id].soundPack);
});
