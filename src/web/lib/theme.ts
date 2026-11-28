// Tema ativo: atributos do <html> (data-theme, data-theme-base, data-mode), o CSS de cores do
// tema (gerado pelo servidor), as fontes e a <meta theme-color>. O tema da conta vem dos ajustes
// (ThemeSync); a visita ao /amigo de alguém mostra o tema dessa pessoa por cima dele, e uma
// prévia (a da loja, a do editor e a de desenvolvimento) vale por cima de tudo até ser encerrada.
// O script inline do index.html aplica o último tema (com o CSS guardado) antes da primeira
// pintura. Contrato: docs/gamificacao/temas-contrato.md.

import { create } from "zustand";
import { packSource, type SoundSource, themeSoundSource } from "@/features/audio/sounds";
import { DEFAULT_SOUND_PACK, type SoundPackId } from "@shared/items";
import {
  DEFAULT_THEME,
  officialThemes,
  THEME_ID_PATTERN,
  type ThemeMode,
  type ThemeSummary,
  themeCssUrl,
} from "@shared/themes";

export type { ThemeMode };

/** O mínimo para aplicar um tema (vem do catálogo, `GET /api/themes`). */
export type ThemeRef = Pick<
  ThemeSummary,
  | "id"
  | "baseId"
  | "name"
  | "mode"
  | "fontsHref"
  | "themeColor"
  | "version"
  | "soundPack"
  | "soundsVersion"
>;

export function toThemeRef(theme: ThemeRef): ThemeRef {
  const { id, baseId, name, mode, fontsHref, themeColor, version, soundPack, soundsVersion } =
    theme;
  return { id, baseId, name, mode, fontsHref, themeColor, version, soundPack, soundsVersion };
}

/** O tema base antes de o catálogo chegar: as cores dele já estão no styles.css. */
const baseDef = officialThemes[DEFAULT_THEME];
export const DEFAULT_THEME_REF: ThemeRef = {
  id: DEFAULT_THEME,
  baseId: DEFAULT_THEME,
  name: baseDef.name,
  mode: baseDef.modes[0]!,
  fontsHref: baseDef.fontsHref,
  themeColor: baseDef.themeColor[baseDef.modes[0]!] ?? null,
  version: "",
  soundPack: baseDef.soundPack,
  soundsVersion: null,
};

/** O que o script inline do index.html lê: já resolvido, para ele não precisar do catálogo. */
export const THEME_STORAGE_KEY = "zerometro:theme";
interface StoredTheme extends ThemeRef {
  /** CSS de cores do tema (gerado pelo servidor), injetado antes da primeira pintura. */
  css: string | null;
  /** Tema da conta guardado junto, para voltar a ele ao fim de uma prévia antes dos ajustes chegarem. */
  account?: ThemeRef;
  /** Este tema é uma prévia (não é o da conta). */
  preview?: boolean;
}

const FONTS_LINK_ID = "theme-fonts";
const TOKENS_STYLE_ID = "theme-tokens";

function isRef(value: unknown): value is ThemeRef {
  const ref = value as Partial<ThemeRef> | null;
  return (
    typeof ref?.id === "string" &&
    THEME_ID_PATTERN.test(ref.id) &&
    typeof ref.baseId === "string" &&
    THEME_ID_PATTERN.test(ref.baseId) &&
    (ref.mode === "dark" || ref.mode === "light")
  );
}

function readStored(): StoredTheme | null {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<StoredTheme>) : null;
    return isRef(parsed)
      ? ({ ...parsed, soundPack: parsed.soundPack ?? DEFAULT_SOUND_PACK } as StoredTheme)
      : null;
  } catch {
    return null;
  }
}

function writeStored(value: StoredTheme | null) {
  try {
    if (value) localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(value));
    else localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Sem armazenamento (aba anônima, bloqueado): o tema vale só até recarregar.
  }
}

// ---------------------------------------------------------------------------------------------
// CSS de cores

/** CSS já baixado, por id e versão. */
const cssCache = new Map<string, string>();
const cacheKey = (ref: Pick<ThemeRef, "id" | "version">) => `${ref.id}@${ref.version}`;

/** O CSS de cores do tema (do cache ou do servidor); null se não deu para baixar. */
async function loadCss(ref: ThemeRef): Promise<string | null> {
  if (!ref.version) return null;
  const cached = cssCache.get(cacheKey(ref));
  if (cached !== undefined) return cached;
  try {
    const res = await fetch(themeCssUrl(ref), { credentials: "same-origin" });
    if (!res.ok) return null;
    const css = await res.text();
    cssCache.set(cacheKey(ref), css);
    return css;
  } catch {
    return null;
  }
}

/** Aplica um tema no documento: CSS de cores, atributos, fontes e cor da barra do navegador. */
function applyToDocument(ref: ThemeRef, css: string | null) {
  const root = document.documentElement;
  let style = document.getElementById(TOKENS_STYLE_ID) as HTMLStyleElement | null;
  if (css) {
    if (!style) {
      style = document.createElement("style");
      style.id = TOKENS_STYLE_ID;
      document.head.append(style);
    }
    if (style.textContent !== css) style.textContent = css;
  } else if (ref.id === DEFAULT_THEME) {
    style?.remove();
  }
  root.dataset.theme = ref.id;
  root.dataset.themeBase = ref.baseId;
  root.dataset.mode = ref.mode;

  let link = document.getElementById(FONTS_LINK_ID) as HTMLLinkElement | null;
  if (ref.fontsHref) {
    if (!link) {
      link = document.createElement("link");
      link.id = FONTS_LINK_ID;
      link.rel = "stylesheet";
      document.head.append(link);
    }
    if (link.href !== ref.fontsHref) link.href = ref.fontsHref;
  } else {
    link?.remove();
  }

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta && ref.themeColor) meta.content = ref.themeColor;
}

// ---------------------------------------------------------------------------------------------
// Estado

interface ThemeState {
  /** Tema dos ajustes da conta. */
  account: ThemeRef;
  /** Pacote de sons escolhido na conta (null = o do tema). */
  accountSoundPack: SoundPackId | null;
  /** Tema em prévia, por cima do da conta (null = sem prévia). */
  preview: ThemeRef | null;
  /** CSS de cores do rascunho em prévia (o editor de temas); null = o do servidor. */
  previewCss: string | null;
  /** Tema de quem está sendo visitado no /amigo (não muda os sons nem é guardado). */
  visit: ThemeRef | null;
  /** O que está na tela: a prévia, se houver; senão a visita; senão o da conta. */
  activeId: string;
  /** Sincroniza com os ajustes da conta (não interrompe uma prévia). */
  setAccount: (theme: ThemeRef, soundPack: SoundPackId | null) => void;
  /**
   * Mostra um tema sem salvar na conta. Com `css`, mostra essas cores (um rascunho do editor, que
   * não é guardado para a próxima visita).
   */
  startPreview: (theme: ThemeRef, css?: string) => void;
  endPreview: () => void;
  /** Mostra o tema de alguém do grupo enquanto o /amigo dele está aberto. */
  startVisit: (theme: ThemeRef) => void;
  endVisit: () => void;
}

type Layers = Pick<ThemeState, "account" | "accountSoundPack" | "preview" | "previewCss" | "visit">;

const sameRef = (a: ThemeRef | null, b: ThemeRef | null) =>
  a === b || (a !== null && b !== null && a.id === b.id && a.version === b.version);

/** Os sons de um tema: os próprios, se ele tiver; senão, o pacote da base. */
function soundsOf(ref: ThemeRef): SoundSource {
  return ref.soundsVersion
    ? themeSoundSource(ref.id, ref.soundsVersion)
    : packSource(ref.soundPack);
}

/**
 * Os sons que valem agora: na prévia, os do tema em prévia; fora dela, o pacote escolhido na
 * conta, ou os do tema da conta.
 */
export function activeSoundSource(state: Layers): SoundSource {
  if (state.preview) return soundsOf(state.preview);
  return state.accountSoundPack ? packSource(state.accountSoundPack) : soundsOf(state.account);
}

/** A última troca pedida: um CSS que chega atrasado não sobrescreve uma troca mais nova. */
let applying = 0;

async function sync(layers: Layers) {
  if (typeof document === "undefined") return;
  const ticket = ++applying;
  const active = layers.preview ?? layers.visit ?? layers.account;
  // Um rascunho do editor: as cores já vêm prontas, e nada vai para o localStorage.
  if (layers.preview && layers.previewCss) {
    applyToDocument(layers.preview, layers.previewCss);
    return;
  }
  // Baixa o CSS antes de trocar os atributos: sem piscar as cores de um tema na forma de outro.
  const css = await loadCss(active);
  if (ticket !== applying) return;
  applyToDocument(active, css);
  // A visita não fica para a próxima abertura: o guardado continua sendo o da conta.
  if (active === layers.visit) return;
  const isBase = active.id === DEFAULT_THEME && !layers.preview && !css;
  writeStored(
    isBase ? null : { ...active, css, account: layers.account, preview: Boolean(layers.preview) },
  );
}

export const useTheme = create<ThemeState>((set, get) => {
  const stored = typeof document === "undefined" ? null : readStored();
  if (stored?.css && stored.version) cssCache.set(cacheKey(stored), stored.css);
  const storedRef = stored && toRef(stored);
  const account = stored?.preview
    ? isRef(stored.account)
      ? stored.account
      : DEFAULT_THEME_REF
    : (storedRef ?? DEFAULT_THEME_REF);
  const preview = stored?.preview ? storedRef : null;

  const update = (patch: Partial<Layers>) => {
    const state = get();
    const next: Layers = {
      account: state.account,
      accountSoundPack: state.accountSoundPack,
      preview: state.preview,
      previewCss: state.previewCss,
      visit: state.visit,
      ...patch,
    };
    set({ ...next, activeId: (next.preview ?? next.visit ?? next.account).id });
    void sync(next);
  };

  return {
    account,
    accountSoundPack: null,
    preview,
    previewCss: null,
    visit: null,
    activeId: (preview ?? account).id,
    setAccount: (theme, soundPack) => {
      const { account: current, accountSoundPack, preview: previewing, previewCss } = get();
      if (sameRef(current, theme) && accountSoundPack === soundPack) return;
      const keep = previewing && !(previewing.id === theme.id && !previewCss);
      update({
        account: theme,
        accountSoundPack: soundPack,
        preview: keep ? previewing : null,
        previewCss: keep ? previewCss : null,
      });
    },
    startPreview: (theme, css) => {
      const same = theme.id === get().account.id && !css;
      update({ preview: same ? null : theme, previewCss: same ? null : (css ?? null) });
    },
    endPreview: () => update({ preview: null, previewCss: null }),
    startVisit: (theme) => {
      if (!sameRef(get().visit, theme)) update({ visit: theme });
    },
    endVisit: () => {
      if (get().visit) update({ visit: null });
    },
  };
});

function toRef(stored: StoredTheme): ThemeRef {
  const { id, baseId, name, mode, fontsHref, themeColor, version, soundPack } = stored;
  const soundsVersion = typeof stored.soundsVersion === "string" ? stored.soundsVersion : null;
  return {
    id,
    baseId,
    name: name ?? id,
    mode,
    fontsHref,
    themeColor,
    version,
    soundPack,
    soundsVersion,
  };
}

/** Modo (claro/escuro) do tema ativo, para o que não lê o CSS (ex.: o sonner). */
export function currentMode(): ThemeMode {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.mode === "light" ? "light" : "dark";
}
