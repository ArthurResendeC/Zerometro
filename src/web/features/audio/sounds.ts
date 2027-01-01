import { type SfxrDefinition, sfxr } from "jsfxr";
import { DEFAULT_SOUND_PACK, isSoundPackId, type SoundPackId } from "@shared/items";
import type { SoundName, SoundPack } from "@shared/sounds";
import { themeSoundsUrl } from "@shared/themes";
import { isChordSound, type OfficialSoundPack, type PackSound, renderChord } from "./chords";
import cartucho from "./packs/cartucho.json";

// Efeitos sonoros sintetizados no navegador (nada de .wav no repo), pelo jsfxr (packs/<id>.json) ou
// em acordes (packs/<id>.ts, chords.ts). O pacote do tema base vai no bundle e os outros chegam sob
// demanda. Um tema criado por um perfil pode ter sons próprios, que vêm do servidor. Cada som é
// gerado uma vez por pacote, no primeiro play, e fica em cache. Por cima de tudo, os arquivos que a
// pessoa importou neste aparelho (custom-sounds.ts).

export { soundNames } from "@shared/sounds";
export type { SoundName, SoundPack };

/** Carregadores dos pacotes (o do tema base já está no bundle). */
export const soundPackLoaders: Record<SoundPackId, () => Promise<OfficialSoundPack>> = {
  cartucho: () => Promise.resolve(cartucho as SoundPack),
  minimal: () => import("./packs/minimal.json").then((m) => m.default as SoundPack),
  "ladrao-fantasma": () =>
    import("./packs/ladrao-fantasma.json").then((m) => m.default as SoundPack),
  vidro: () => import("./packs/vidro").then((m) => m.default),
  colina: () => import("./packs/colina").then((m) => m.default),
  multimidia: () => import("./packs/multimidia").then((m) => m.default),
};

/** Os pacotes em acordes não abrem no editor de sons (que é do jsfxr): ele começa deste. */
const CHORD_PACKS: ReadonlySet<SoundPackId> = new Set(["vidro", "colina", "multimidia"]);
export const editorPack = (id: SoundPackId): SoundPackId => (CHORD_PACKS.has(id) ? "minimal" : id);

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
const loaded = new Map<SoundSource, OfficialSoundPack>();

async function loadSource(source: SoundSource): Promise<OfficialSoundPack> {
  const cached = loaded.get(source);
  if (cached) return cached;
  const [kind, id = "", version = ""] = source.split(":");
  let pack: OfficialSoundPack;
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
let definitions: OfficialSoundPack = cartucho as SoundPack;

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

function synthesize(context: AudioContext, sound: PackSound | SfxrDefinition): AudioBuffer {
  if (isChordSound(sound)) {
    const samples = renderChord(sound, context.sampleRate);
    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.copyToChannel(samples, 0);
    return buffer;
  }
  const { buffer } = sfxr.toWebAudio(sound, context);
  if (!buffer) throw new Error("o jsfxr não gerou o som");
  return buffer;
}

function getBuffer(context: AudioContext, name: SoundName): AudioBuffer {
  const cached = buffers.get(name);
  if (cached) return cached;
  const buffer = synthesize(context, definitions[name]);
  buffers.set(name, buffer);
  return buffer;
}

// ---------------------------------------------------------------------------------------------
// Sons importados neste aparelho (custom-sounds.ts guarda; aqui só tocam)

/** Um arquivo costuma vir no volume máximo; os pacotes ficam em torno de um terço dele. */
const CUSTOM_GAIN = 0.5;
const customFiles = new Map<SoundName, ArrayBuffer>();
const customBuffers = new Map<SoundName, AudioBuffer>();
let customEnabled = true;

/** Põe (ou tira, com null) o arquivo importado que toca no lugar de um som. */
export function setCustomSound(name: SoundName, bytes: ArrayBuffer | null) {
  customBuffers.delete(name);
  if (bytes) customFiles.set(name, bytes);
  else customFiles.delete(name);
}

/** Na prévia de um tema, os importados se calam: a pessoa quer ouvir os sons do tema. */
export function setCustomSoundsEnabled(enabled: boolean) {
  customEnabled = enabled;
}

/** O som importado, pronto para tocar; null = não há, ou o navegador não o decodifica mais. */
async function customBuffer(context: AudioContext, name: SoundName): Promise<AudioBuffer | null> {
  const cached = customBuffers.get(name);
  const bytes = customFiles.get(name);
  if (cached || !bytes) return cached ?? null;
  try {
    // O decode toma posse dos bytes: vai uma cópia.
    const buffer = await context.decodeAudioData(bytes.slice(0));
    if (customFiles.get(name) === bytes) customBuffers.set(name, buffer);
    return buffer;
  } catch (error) {
    reportAudioError(error);
    return null;
  }
}

function start({ context, master }: AudioOutput, buffer: AudioBuffer, gain = 1) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  if (gain === 1) source.connect(master);
  else {
    const node = context.createGain();
    node.gain.value = gain;
    node.connect(master);
    source.connect(node);
  }
  source.start();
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
    if (!customEnabled || !customFiles.has(name)) {
      start(audio, getBuffer(context, name));
      return;
    }
    customBuffer(context, name)
      .then((buffer) =>
        buffer ? start(audio, buffer, CUSTOM_GAIN) : start(audio, getBuffer(context, name)),
      )
      .catch(reportAudioError);
  } catch (error) {
    reportAudioError(error);
  }
}

/** Toca um som avulso (o editor de temas, o "ouvir" da loja), sintetizado na hora. Nunca lança. */
export async function playDefinition(
  definition: PackSound | SfxrDefinition,
  volume: number,
): Promise<void> {
  try {
    const audio = getOutput();
    if (!audio) return;
    const { context, master } = audio;
    if (context.state !== "running") await context.resume();
    master.gain.setValueAtTime(volume, context.currentTime);
    start(audio, synthesize(context, definition));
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

/** O ponto de partida dos sons próprios de um tema, no formato do editor (jsfxr). */
export async function loadEditorPack(id: SoundPackId): Promise<SoundPack> {
  return (await loadSource(packSource(editorPack(id)))) as SoundPack;
}
