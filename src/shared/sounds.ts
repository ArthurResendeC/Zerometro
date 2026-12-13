import { vmsg } from "./i18n/validation";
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
const sfxrSoundShape = z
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
  .strict();

export const sfxrSoundSchema = sfxrSoundShape.refine(
  (sound) => soundSeconds(sound) <= SOUND_SECONDS_MAX,
  {
    message: vmsg("sound.maxSeconds", { max: SOUND_SECONDS_MAX }),
  },
);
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

/** Os valores de um som novo no jsfxr (`new Params()`), para completar o que faltar. */
const sfxrDefaults: SfxrSound = {
  oldParams: true,
  wave_type: 0,
  p_env_attack: 0,
  p_env_sustain: 0.3,
  p_env_punch: 0,
  p_env_decay: 0.4,
  p_base_freq: 0.3,
  p_freq_limit: 0,
  p_freq_ramp: 0,
  p_freq_dramp: 0,
  p_vib_strength: 0,
  p_vib_speed: 0,
  p_arp_mod: 0,
  p_arp_speed: 0,
  p_duty: 0,
  p_duty_ramp: 0,
  p_repeat_speed: 0,
  p_pha_offset: 0,
  p_pha_ramp: 0,
  p_lpf_freq: 1,
  p_lpf_ramp: 0,
  p_lpf_resonance: 0,
  p_hpf_freq: 0,
  p_hpf_ramp: 0,
  sound_vol: 0.25,
  sample_rate: 44100,
  sample_size: 8,
};

const signedParams = new Set<string>([
  "p_freq_ramp",
  "p_freq_dramp",
  "p_arp_mod",
  "p_duty_ramp",
  "p_pha_offset",
  "p_pha_ramp",
  "p_lpf_ramp",
  "p_hpf_ramp",
]);

const round = (value: number) => Math.round(value * 10_000) / 10_000;

/**
 * Deixa um som do jsfxr dentro do que o servidor aceita: só as chaves conhecidas (o `mutate` do
 * jsfxr inventa `p_vib_delay`), cada número na faixa, o volume até o máximo e a duração até
 * `SOUND_SECONDS_MAX` (o envelope encolhe por igual). O que faltar vem do padrão do jsfxr.
 */
export function normalizeSound(raw: Readonly<Record<string, unknown>>): SfxrSound {
  const sound = { ...sfxrDefaults };
  const numbers = sound as unknown as Record<string, number>;
  for (const key of Object.keys(sfxrDefaults)) {
    const value = raw[key];
    if (key === "oldParams" || typeof value !== "number" || !Number.isFinite(value)) continue;
    if (key === "wave_type") sound.wave_type = Math.min(3, Math.max(0, Math.round(value)));
    else if (key === "sample_rate" || key === "sample_size") {
      const parsed = sfxrSoundShape.shape[key].safeParse(value);
      if (parsed.success) numbers[key] = parsed.data;
    } else if (key === "sound_vol")
      sound.sound_vol = round(Math.min(SOUND_VOLUME_MAX, Math.max(0, value)));
    else numbers[key] = round(Math.min(1, Math.max(signedParams.has(key) ? -1 : 0, value)));
  }
  const seconds = soundSeconds(sound);
  if (seconds > SOUND_SECONDS_MAX) {
    // Duração cresce com o quadrado de cada fase: encolher todas por √(máx/atual) acerta o total.
    const scale = Math.sqrt(SOUND_SECONDS_MAX / seconds) * 0.999;
    sound.p_env_attack = round(sound.p_env_attack * scale);
    sound.p_env_sustain = round(sound.p_env_sustain * scale);
    sound.p_env_decay = round(sound.p_env_decay * scale);
  }
  return sound;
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
