import type { SfxrSound, SoundName } from "@shared/sounds";

// Sons em acordes: o jsfxr toca uma voz por vez, então não faz um sino com camadas nem uma fanfarra.
// Aqui um som é uma lista de notas, cada uma com o seu timbre, somadas em amostras. Só os pacotes
// oficiais usam (packs/*.ts): os sons próprios dos temas dos perfis continuam no formato do jsfxr.

export type Timbre = "bell" | "piano" | "strings" | "brass" | "click";

export interface Note {
  /** Quando começa, em segundos. */
  at: number;
  /** Altura em MIDI (60 = dó central). */
  midi: number;
  /** Quanto dura, já com a queda. */
  seconds: number;
  /** Volume em relação às outras notas do som (1 se não disser). */
  gain?: number;
  timbre: Timbre;
}

export interface ChordSound {
  /** O pico do som pronto, de 0 a 1. */
  volume: number;
  notes: readonly Note[];
}

/** Um som de um pacote oficial: do jsfxr ou em acordes. */
export type PackSound = SfxrSound | ChordSound;
export type OfficialSoundPack = Record<SoundName, PackSound>;

export const isChordSound = (sound: object): sound is ChordSound => "notes" in sound;

interface Voice {
  /** [múltiplo da fundamental, volume, quantas vezes mais rápido ele some] */
  partials: readonly (readonly [number, number, number])[];
  attack: number;
  /** Queda exponencial por segundo; 0 = sustenta até soltar. */
  decay: number;
  /** Segundos do fim em que a nota some. */
  release: number;
  /** Vozes desafinadas em torno da nota, em cents (o corpo das cordas e dos metais). */
  detune: readonly number[];
}

const harmonics = (count: number, slope: number) =>
  Array.from({ length: count }, (_, i) => [i + 1, 1 / (i + 1) ** slope, 0] as const);

const voices: Record<Timbre, Voice> = {
  // Parciais fora da série harmônica: é o que soa a vidro e metal.
  bell: {
    partials: [
      [1, 1, 1],
      [2, 0.45, 1.5],
      [3.01, 0.22, 2.4],
      [5.43, 0.1, 4],
    ],
    attack: 0.004,
    decay: 3.2,
    release: 0.12,
    detune: [0],
  },
  piano: {
    partials: [
      [1, 1, 1],
      [2, 0.5, 1.4],
      [3, 0.28, 1.9],
      [4, 0.14, 2.5],
      [5, 0.07, 3.2],
    ],
    attack: 0.005,
    decay: 2.6,
    release: 0.15,
    detune: [-2, 2],
  },
  strings: {
    partials: harmonics(7, 1.5),
    attack: 0.14,
    decay: 0,
    release: 0.5,
    detune: [-7, 0, 7],
  },
  brass: {
    partials: harmonics(10, 1.05),
    attack: 0.022,
    decay: 0.7,
    release: 0.14,
    detune: [-5, 5],
  },
  click: {
    partials: [
      [1, 1, 1],
      [2.7, 0.5, 2],
    ],
    attack: 0.001,
    decay: 90,
    release: 0.01,
    detune: [0],
  },
};

const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

const chordSeconds = (sound: ChordSound) =>
  Math.max(...sound.notes.map((note) => note.at + note.seconds));

function addNote(out: Float32Array, note: Note, sampleRate: number) {
  const voice = voices[note.timbre];
  const start = Math.round(note.at * sampleRate);
  const length = Math.min(Math.round(note.seconds * sampleRate), out.length - start);
  const gain = (note.gain ?? 1) / voice.detune.length;
  for (const cents of voice.detune) {
    for (const [ratio, level, speed] of voice.partials) {
      const hertz = frequency(note.midi + cents / 100) * ratio;
      if (hertz > sampleRate * 0.45) continue; // acima disso viraria um chiado (aliasing)
      const step = (2 * Math.PI * hertz) / sampleRate;
      const fade = Math.exp((-voice.decay * speed) / sampleRate);
      let body = level * gain;
      for (let i = 0; i < length; i++) {
        const envelope =
          Math.min(1, i / sampleRate / voice.attack) *
          Math.min(1, (length - i) / sampleRate / voice.release);
        out[start + i]! += Math.sin(step * i) * body * envelope;
        body *= fade;
      }
    }
  }
}

/** Sintetiza um som em acordes: amostras mono, com o pico em `volume`. */
export function renderChord(sound: ChordSound, sampleRate: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.ceil(chordSeconds(sound) * sampleRate));
  for (const note of sound.notes) addNote(out, note, sampleRate);
  let peak = 0;
  for (const sample of out) peak = Math.max(peak, Math.abs(sample));
  if (peak > 0) for (let i = 0; i < out.length; i++) out[i]! *= sound.volume / peak;
  return out;
}

/** Um acorde: as mesmas marcações para várias alturas. `strum` separa as notas, em segundos. */
export function chord(
  timbre: Timbre,
  at: number,
  seconds: number,
  midis: readonly number[],
  { gain = 1, strum = 0 }: { gain?: number; strum?: number } = {},
): Note[] {
  return midis.map((midi, i) => ({ timbre, at: at + i * strum, seconds, midi, gain }));
}
