import type { SoundPack } from "./sounds";
import type { ColorTokens } from "./theme-colors";
import type { ColorGroup } from "./theme-tokens";
import type { OfficialThemeDef, ThemeMode, ThemeSummary } from "./themes";

// O que a tabela `themes` guarda em JSON. Os oficiais têm o `seed` (reescrito a cada boot a partir
// do repo) e as edições do admin em `data`; os derivados (da casa e dos perfis) têm tudo em `data`.

/** De onde vem o tema: do repo, do admin (sem dono) ou de um perfil. */
export const themeKinds = ["official", "house", "user"] as const;
export type ThemeKind = (typeof themeKinds)[number];

/**
 * Rascunho (só o criador vê e usa), publicado (à venda), despublicado (o criador tirou da loja) ou
 * oculto (o admin tirou da loja). Quem já tem o tema continua com ele em qualquer caso.
 */
export const themeStatuses = ["draft", "published", "unpublished", "hidden"] as const;
export type ThemeStatus = (typeof themeStatuses)[number];

/** Seed de um oficial: os metadados e as cores de cada modo, como estão no repo. */
export interface OfficialThemeSeed {
  def: OfficialThemeDef;
  colors: Partial<Record<ThemeMode, ColorTokens>>;
}

/** Uma cor editada pelo admin, com o valor do repo na hora (para avisar se o repo mudou depois). */
export interface ColorOverride {
  value: string;
  seedWas: string;
}

/** Edições do admin num oficial: só o que mudou. Vale por cima do seed, e "restaurar" apaga. */
export interface OfficialThemeOverrides {
  name?: string;
  description?: string;
  price?: number | null;
  season?: number[] | null;
  /** Cores do modo que o app usa. */
  colors?: Record<string, ColorOverride>;
}

/**
 * Conteúdo de um tema derivado (da casa ou de um perfil). As cores são o conjunto completo do modo
 * da base na hora da criação: se o repo acrescentar uma cor nova na base depois, ela vem da base.
 */
export interface DerivedThemeData {
  name: string;
  description: string;
  /** null = sem preço (rascunho de um tema da casa, por exemplo). */
  price: number | null;
  colors: ColorTokens;
  /** Sons próprios (os 7 do app); null = os da base. */
  sounds: SoundPack | null;
}

/** Uma cor no editor, com o padrão do repo (nos oficiais) para mostrar o que foi editado. */
export interface ThemeEditorColor {
  token: string;
  label: string;
  group: ColorGroup;
  value: string;
  /** O valor do repo (oficiais) ou da base (derivados). */
  defaultValue: string | null;
  edited: boolean;
  /** Editado pelo admin, mas o repo mudou o padrão depois da edição. */
  defaultChanged: boolean;
}

/** O que o editor precisa para abrir um tema. */
export interface ThemeEditor {
  theme: ThemeSummary;
  status: ThemeStatus;
  colors: ThemeEditorColor[];
  /** Os metadados do repo (só nos oficiais), para "restaurar padrão" campo a campo. */
  defaults: {
    name: string;
    description: string;
    price: number | null;
    season: number[] | null;
  } | null;
  /** Destaques liberados do teste de contraste como texto (ex.: o vermelho do Ladrão Fantasma). */
  contrastExempt: string[];
  /** Sons próprios do tema (null = os da base). */
  sounds: SoundPack | null;
}

/** Aviso ao criador: alguém comprou um tema dele. */
export interface ThemeSaleNotice {
  id: number;
  themeId: string;
  themeName: string;
  /** "@bia" (ou o nome, sem @apelido). */
  buyer: string;
  /** Moedas que o criador recebeu. */
  coins: number;
  at: string;
}
