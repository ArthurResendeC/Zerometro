import { createStore, del, entries, set } from "idb-keyval";
import { create } from "zustand";
import { setCustomSound, type SoundName, soundNames } from "./sounds";

// Os arquivos de som que a pessoa importou para tocar no lugar dos do tema. Ficam só neste navegador
// (IndexedDB): nada vai para o servidor nem para os outros aparelhos da conta.

export const CUSTOM_SOUND_MAX_MB = 2;
export const CUSTOM_SOUND_MAX_SECONDS = 10;

/** Por que um arquivo não entrou. */
export type CustomSoundError = "size" | "length" | "decode" | "storage";

interface StoredSound {
  fileName: string;
  bytes: ArrayBuffer;
}

/** Aberto no primeiro uso: um banco à parte do cache offline, que é limpo ao sair da conta. */
let opened: ReturnType<typeof createStore> | null = null;
const store = () => (opened ??= createStore("zerometro-sounds", "files"));

/** O nome do arquivo que vale para cada som importado. */
export const useCustomSounds = create<{ files: Partial<Record<SoundName, string>> }>(() => ({
  files: {},
}));

function activate(name: SoundName, sound: StoredSound | null) {
  setCustomSound(name, sound?.bytes ?? null);
  useCustomSounds.setState(({ files }) => ({ files: { ...files, [name]: sound?.fileName } }));
}

/** Lê os sons guardados neste navegador. Sem IndexedDB, ficam os do tema. */
export async function loadCustomSounds(): Promise<void> {
  try {
    for (const [name, sound] of await entries<SoundName, StoredSound>(store()))
      if (soundNames.includes(name) && sound.bytes instanceof ArrayBuffer) activate(name, sound);
  } catch (error) {
    console.warn("[audio] não deu para ler os sons importados", error);
  }
}

async function decodedSeconds(bytes: ArrayBuffer): Promise<number> {
  const context = new OfflineAudioContext(1, 1, 44_100);
  return (await context.decodeAudioData(bytes.slice(0))).duration;
}

/** Confere, guarda e passa a usar um arquivo. Devolve o motivo se ele não entrar. */
export async function importCustomSound(
  name: SoundName,
  file: File,
): Promise<CustomSoundError | null> {
  if (file.size > CUSTOM_SOUND_MAX_MB * 1024 * 1024) return "size";
  let bytes: ArrayBuffer;
  try {
    bytes = await file.arrayBuffer();
    if ((await decodedSeconds(bytes)) > CUSTOM_SOUND_MAX_SECONDS) return "length";
  } catch {
    return "decode";
  }
  const sound: StoredSound = { fileName: file.name, bytes };
  try {
    await set(name, sound, store());
  } catch {
    return "storage";
  }
  activate(name, sound);
  return null;
}

/** Volta ao som do tema; false = não deu para apagar o arquivo. */
export async function removeCustomSound(name: SoundName): Promise<boolean> {
  try {
    await del(name, store());
  } catch {
    return false;
  }
  activate(name, null);
  return true;
}
