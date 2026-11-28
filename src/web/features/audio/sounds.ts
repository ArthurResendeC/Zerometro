import { type SfxrDefinition, sfxr } from "jsfxr";
import { DEFAULT_SOUND_PACK, isSoundPackId, type SoundPackId } from "@shared/items";
import type { SoundName, SoundPack } from "@shared/sounds";
import { themeSoundsUrl } from "@shared/themes";
import cartucho from "./packs/cartucho.json";

// Efeitos sonoros sintetizados no navegador pelo jsfxr a partir de um pacote JSON (nada de .wav no
// repo). Cada tema oficial tem o seu pacote (packs/<id>.json); o do tema base vai no bundle e os
// outros chegam sob demanda. Um tema criado por um perfil pode ter sons próprios, que vêm do
// servidor. Cada som é gerado uma vez por pacote, no primeiro play, e fica em cache.

export { soundLabels, soundNames } from "@shared/sounds";
export type { SoundName, SoundPack };

/** Carregadores dos pacotes (o do tema base já está no bundle). */
export const soundPackLoaders: Record<SoundPackId, () => Promise<SoundPack>> = {
  cartucho: () => Promise.resolve(cartucho as SoundPack),
  minimal: () => import("./packs/minimal.json").then((m) => m.default as SoundPack),
  "ladrao-fantasma": () =>
    import("./packs/ladrao-fantasma.json").then((m) => m.default as SoundPack),
};

/**
 * De onde vêm os sons, como texto (para comparar sem objeto novo a cada render):
 * `pack:<id>` (um pacote oficial) ou `theme:<id>:<versão>` (os sons próprios de um tema).
 */
export type SoundSource = `pack:${SoundPackId}` | `theme:${string}:${string}`;

export function packSource(id: SoundPackId): SoundSource {
  return `pack:${id}`;
}

export function themeSoundSource(themeId: string, soundsVersion: string): SoundSource {
  return `theme:${themeId}:${soundsVersion}`;
}

/** Pacotes já baixados, por fonte. */
const loaded = new Map<SoundSource, SoundPack>();

async function loadSource(source: SoundSource): Promise<SoundPack> {
  const cached = loaded.get(source);
  if (cached) return cached;
  const [kind, id = "", version = ""] = source.split(":");
  let pack: SoundPack;
  if (kind === "pack" && isSoundPackId(id)) pack = await soundPackLoaders[id]();
  else if (kind === "theme") {
    const res = await fetch(themeSoundsUrl(id, version), { credentials: "same-origin" });
    if (!res.ok) throw new Error(`Sons do tema ${id}: ${res.status}`);
    pack = ((await res.json()) as { sounds: SoundPack }).sounds;
  } else throw new Error(`Fonte de sons desconhecida: ${source}`);
  loaded.set(source, pack);
  return pack;
}

let activeSource: SoundSource = packSource(DEFAULT_SOUND_PACK);
let definitions: SoundPack = cartucho as SoundPack;

/**
 * Troca os sons ativos. Até os novos chegarem, os sons seguem nos anteriores; se eles não
 * carregarem (offline, por exemplo), ficam os anteriores.
 */
export async function setSoundSource(source: SoundSource): Promise<void> {
  if (source === activeSource) return;
  activeSource = source;
  try {
    const pack = await loadSource(source);
    if (activeSource !== source) return; // trocou de novo enquanto carregava
    definitions = pack;
    buffers.clear();
  } catch (error) {
    reportAudioError(error);
  }
}

interface AudioOutput {
  context: AudioContext;
  /** Volume do usuário, aplicado a todos os sons. */
  master: GainNode;
}

let output: AudioOutput | null = null;
const buffers = new Map<SoundName, AudioBuffer>();

// Política de autoplay: o AudioContext só nasce depois de o usuário interagir com a página.
let userHasInteracted = false;
const UNLOCK_EVENTS = ["pointerdown", "keydown"] as const;

function unlock() {
  userHasInteracted = true;
  for (const type of UNLOCK_EVENTS) window.removeEventListener(type, unlock, true);
}

if (typeof window !== "undefined") {
  for (const type of UNLOCK_EVENTS) window.addEventListener(type, unlock, true);
}

function getOutput(): AudioOutput | null {
  if (output) return output;
  if (!userHasInteracted) return null;
  const context = new AudioContext();
  const master = context.createGain();
  master.connect(context.destination);
  output = { context, master };
  return output;
}

function getBuffer(context: AudioContext, name: SoundName): AudioBuffer {
  const cached = buffers.get(name);
  if (cached) return cached;
  const buffer = sfxr.toWebAudio(definitions[name], context).buffer;
  if (!buffer) throw new Error(`jsfxr não gerou o som "${name}"`);
  buffers.set(name, buffer);
  return buffer;
}

function reportAudioError(error: unknown) {
  if (process.env.NODE_ENV !== "production") console.debug("[audio] som ignorado:", error);
}

/**
 * Toca um som com volume de 0 a 1. Nunca lança: sem interação ainda, aba em segundo plano
 * ou qualquer falha do navegador, o som simplesmente não toca.
 */
export function playSound(name: SoundName, volume: number): void {
  try {
    if (document.hidden) return;
    const audio = getOutput();
    if (!audio) return;
    const { context, master } = audio;
    // Suspenso (ex.: celular voltando do bloqueio): o start() abaixo toca assim que retomar.
    if (context.state !== "running") context.resume().catch(reportAudioError);

    master.gain.setValueAtTime(volume, context.currentTime);
    const source = context.createBufferSource();
    source.buffer = getBuffer(context, name);
    source.connect(master);
    source.start();
  } catch (error) {
    reportAudioError(error);
  }
}

/** Toca um som avulso (o editor de temas, o "ouvir" da loja), sintetizado na hora. Nunca lança. */
export async function playDefinition(definition: SfxrDefinition, volume: number): Promise<void> {
  try {
    const audio = getOutput();
    if (!audio) return;
    const { context, master } = audio;
    if (context.state !== "running") await context.resume();
    master.gain.setValueAtTime(volume, context.currentTime);
    const source = sfxr.toWebAudio(definition, context);
    source.connect(master);
    source.start();
  } catch (error) {
    reportAudioError(error);
  }
}

/** Toca um som de um pacote sem trocar os sons ativos (o "ouvir" da loja). Nunca lança. */
export async function previewSound(source: SoundSource, name: SoundName, volume: number) {
  try {
    const pack = await loadSource(source);
    await playDefinition(pack[name], volume);
  } catch (error) {
    reportAudioError(error);
  }
}

/** Um pacote oficial inteiro (o ponto de partida dos sons próprios de um tema). */
export function loadSoundPack(id: SoundPackId): Promise<SoundPack> {
  return loadSource(packSource(id));
}
