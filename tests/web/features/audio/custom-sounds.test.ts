import { afterAll, beforeEach, expect, test } from "bun:test";
import type { SoundName } from "@shared/sounds";

// A ordem dos sons (importado > pacote) e a recusa de arquivos. O Bun não tem Web Audio: um de
// mentira, em que o "decode" aceita bytes que começam com 1 e anota o que tocou.

interface FakeBuffer {
  duration: number;
  custom?: boolean;
}
const played: FakeBuffer[] = [];
const node = () => ({ gain: { value: 1, setValueAtTime() {} }, connect() {} });

class FakeContext {
  state = "running";
  currentTime = 0;
  sampleRate = 44_100;
  destination = {};
  createGain = node;
  createBuffer = (_: number, length: number): FakeBuffer & { copyToChannel: () => void } => ({
    duration: length / 44_100,
    copyToChannel() {},
  });
  createBufferSource = () => ({
    buffer: null as FakeBuffer | null,
    connect() {},
    start() {
      if (this.buffer) played.push(this.buffer);
    },
  });
  decodeAudioData = async (bytes: ArrayBuffer): Promise<FakeBuffer> => {
    const [ok, seconds = 1] = new Uint8Array(bytes);
    if (ok !== 1) throw new Error("não é som");
    return { duration: seconds, custom: true };
  };
}

const globals = globalThis as unknown as Record<string, unknown>;
const before = Object.fromEntries(
  ["window", "document", "AudioContext", "OfflineAudioContext"].map((key) => [key, globals[key]]),
);
const listeners: (() => void)[] = [];
globals["window"] = {
  addEventListener: (_: string, listener: () => void) => listeners.push(listener),
  removeEventListener() {},
};
globals["document"] = { hidden: false };
globals["AudioContext"] = FakeContext;
globals["OfflineAudioContext"] = FakeContext;

// Com query, um módulo só deste teste: o de outro arquivo nasceu sem `window`.
const sounds = (await import(
  `${import.meta.dir}/../../../../src/web/features/audio/sounds.ts?custom`
)) as typeof import("@/features/audio/sounds");
const { importCustomSound, CUSTOM_SOUND_MAX_MB } = await import("@/features/audio/custom-sounds");

afterAll(() => {
  for (const [key, value] of Object.entries(before)) {
    if (value === undefined) delete globals[key];
    else globals[key] = value;
  }
});

const name: SoundName = "game-finished";
const file = (content: ArrayBuffer) => new File([content], "som.wav");
const bytes = (...values: number[]) => new Uint8Array(values).buffer;

async function play() {
  played.length = 0;
  sounds.playSound(name, 1);
  await Bun.sleep(1);
  return played.map((buffer) => Boolean(buffer.custom));
}

beforeEach(async () => {
  for (const unlock of listeners) unlock();
  sounds.setCustomSound(name, null);
  sounds.setCustomSoundsEnabled(true);
  await sounds.setSoundSource("pack:multimidia");
});

test("o importado toca no lugar do pacote, e removê-lo devolve o do pacote", async () => {
  expect(await play()).toEqual([false]);
  sounds.setCustomSound(name, bytes(1));
  expect(await play()).toEqual([true]);
  sounds.setCustomSound(name, null);
  expect(await play()).toEqual([false]);
});

test("trocar de pacote não tira o importado; a prévia de um tema o cala", async () => {
  sounds.setCustomSound(name, bytes(1));
  await sounds.setSoundSource("pack:vidro");
  expect(await play()).toEqual([true]);
  sounds.setCustomSoundsEnabled(false);
  expect(await play()).toEqual([false]);
});

test("um importado que não decodifica cai no som do pacote", async () => {
  sounds.setCustomSound(name, bytes(0));
  expect(await play()).toEqual([false]);
});

test("recusa arquivo grande, longo ou que não é som, e avisa se não der para guardar", async () => {
  const big = new ArrayBuffer(CUSTOM_SOUND_MAX_MB * 1024 * 1024 + 1);
  expect(await importCustomSound(name, file(big))).toBe("size");
  expect(await importCustomSound(name, file(bytes(1, 11)))).toBe("length");
  expect(await importCustomSound(name, file(bytes(0)))).toBe("decode");
  expect(await importCustomSound(name, file(bytes(1, 2)))).toBe("storage"); // sem IndexedDB aqui
});
