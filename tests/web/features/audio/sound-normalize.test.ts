import { describe, expect, test } from "bun:test";
import { jsfxr, type SfxrPreset, sfxr } from "jsfxr";
import { soundPackIds } from "@shared/items";
import { normalizeSound, SOUND_SECONDS_MAX, sfxrSoundSchema, soundSeconds } from "@shared/sounds";
import { editorPack, loadEditorPack, soundNames } from "@/features/audio/sounds";

// O editor de sons do tema sorteia e muta sons com o jsfxr; o que sai de normalizeSound tem de
// passar no schema do servidor (senão salvar falha) sem mudar o som que a pessoa ouviu.

const presets: SfxrPreset[] = [
  "pickupCoin",
  "laserShoot",
  "explosion",
  "powerUp",
  "hitHurt",
  "jump",
  "blipSelect",
  "synth",
  "tone",
  "click",
  "random",
];

describe("normalizeSound", () => {
  test.each(presets)("%s sorteado e mutado passa no schema do servidor", (preset) => {
    for (let i = 0; i < 40; i++) {
      let sound = normalizeSound(sfxr.generate(preset, { sound_vol: 0.25 }));
      expect(sfxrSoundSchema.safeParse(sound).success).toBe(true);
      // Mutar várias vezes leva os valores para fora da faixa e inventa p_vib_delay.
      for (let j = 0; j < 10; j++)
        sound = normalizeSound(new jsfxr.Params().fromJSON(sound).mutate());
      expect(sfxrSoundSchema.safeParse(sound).error?.issues ?? []).toEqual([]);
    }
  });

  test("encolhe um som longo demais e limita o volume", () => {
    const sound = normalizeSound({
      p_env_attack: 1,
      p_env_sustain: 1,
      p_env_decay: 1,
      sound_vol: 2,
    });
    expect(soundSeconds(sound)).toBeLessThanOrEqual(SOUND_SECONDS_MAX);
    expect(soundSeconds(sound)).toBeGreaterThan(SOUND_SECONDS_MAX * 0.99);
    expect(sound.sound_vol).toBe(0.5);
  });

  test("ignora chaves e valores estranhos", () => {
    const sound = normalizeSound({
      wave_type: 9,
      p_base_freq: "url(x)",
      p_freq_ramp: -5,
      sample_rate: 123,
      extra: 1,
    });
    expect(sound.wave_type).toBe(3);
    expect(sound.p_base_freq).toBe(0.3);
    expect(sound.p_freq_ramp).toBe(-1);
    expect(sound.sample_rate).toBe(44100);
    expect("extra" in sound).toBe(false);
  });

  test.each(soundPackIds.filter((id) => editorPack(id) === id))(
    "o pacote %s quase não muda (ponto de partida dos sons próprios)",
    async (id) => {
      const pack = await loadEditorPack(id);
      for (const name of soundNames) {
        const original = pack[name] as unknown as Record<string, number>;
        const normalized = normalizeSound(original) as unknown as Record<string, number>;
        expect(sfxrSoundSchema.safeParse(normalized).success).toBe(true);
        for (const [key, value] of Object.entries(original)) {
          if (typeof value === "number")
            expect(Math.abs(normalized[key]! - value)).toBeLessThan(1e-4);
        }
      }
    },
  );

  test("todo pacote dá um ponto de partida que o editor edita (os em acordes, o do Minimal)", async () => {
    const packs = await Promise.all(soundPackIds.map(loadEditorPack));
    for (const pack of packs) {
      for (const name of soundNames)
        expect(sfxrSoundSchema.safeParse(normalizeSound(pack[name])).success).toBe(true);
    }
    expect(editorPack("vidro")).toBe("minimal");
  });
});
