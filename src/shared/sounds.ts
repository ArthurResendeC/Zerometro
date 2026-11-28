import { z } from "zod";

// Sons do app (sintetizados no navegador pelo jsfxr): os nomes de cada momento e o formato de um
// pacote. Ficam em shared porque o servidor valida os sons que um criador põe no tema.

export const soundNames = [
  "session-start",
  "session-stop",
  "game-finished",
  "streak-milestone",
  "goal-reached",
  "roulette-tick",
  "roulette-win",
] as const;
export type SoundName = (typeof soundNames)[number];

/** Nome de cada som na tela de ajustes e no editor. */
export const soundLabels: Record<SoundName, string> = {
  "session-start": "Começou a jogar",
  "session-stop": "Parou de jogar",
  "game-finished": "Jogo zerado",
  "streak-milestone": "Marco da ofensiva",
  "goal-reached": "Meta do ano batida",
  "roulette-tick": "Roleta girando",
  "roulette-win": "Roleta escolheu",
};

/** Volume máximo de um som (os pacotes do app ficam entre 0,1 e 0,3). */
export const SOUND_VOLUME_MAX = 0.5;
/** Duração máxima de um som, em segundos. */
export const SOUND_SECONDS_MAX = 3;

const unit = z.number().min(0).max(1);
const signed = z.number().min(-1).max(1);

/**
 * Um som no formato JSON do jsfxr ("oldParams"): só números em faixa, nada de texto. Recusa chaves
 * desconhecidas.
 */
export const sfxrSoundSchema = z
  .object({
    oldParams: z.literal(true),
    /** 0 quadrada, 1 dente de serra, 2 senoide, 3 ruído. */
    wave_type: z.number().int().min(0).max(3),
    p_env_attack: unit,
    p_env_sustain: unit,
    p_env_punch: unit,
    p_env_decay: unit,
    p_base_freq: unit,
    p_freq_limit: unit,
    p_freq_ramp: signed,
    p_freq_dramp: signed,
    p_vib_strength: unit,
    p_vib_speed: unit,
    p_arp_mod: signed,
    p_arp_speed: unit,
    p_duty: unit,
    p_duty_ramp: signed,
    p_repeat_speed: unit,
    p_pha_offset: signed,
    p_pha_ramp: signed,
    p_lpf_freq: unit,
    p_lpf_ramp: signed,
    p_lpf_resonance: unit,
    p_hpf_freq: unit,
    p_hpf_ramp: signed,
    sound_vol: z.number().min(0).max(SOUND_VOLUME_MAX),
    sample_rate: z.union([z.literal(44100), z.literal(22050), z.literal(11025), z.literal(5512)]),
    sample_size: z.union([z.literal(8), z.literal(16)]),
  })
  .strict()
  .refine((sound) => soundSeconds(sound) <= SOUND_SECONDS_MAX, {
    message: `Um som vai até ${SOUND_SECONDS_MAX}s (ataque + sustentação + queda)`,
  });
export type SfxrSound = z.infer<typeof sfxrSoundSchema>;

/** Duração de um som: o envelope do jsfxr (cada fase dura p² × 100000 amostras a 44,1kHz). */
export function soundSeconds(sound: {
  p_env_attack: number;
  p_env_sustain: number;
  p_env_decay: number;
}): number {
  const samples =
    (sound.p_env_attack ** 2 + sound.p_env_sustain ** 2 + sound.p_env_decay ** 2) * 100_000;
  return samples / 44_100;
}

/** Um pacote: um som para cada momento do app. */
export const soundPackSchema = z
  .object(
    Object.fromEntries(soundNames.map((name) => [name, sfxrSoundSchema])) as Record<
      SoundName,
      typeof sfxrSoundSchema
    >,
  )
  .strict();
export type SoundPack = z.infer<typeof soundPackSchema>;
