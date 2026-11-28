import { z } from "zod";
import { freeThemeIds, isOfficialThemeId, officialThemes } from "./themes";

// Itens da personalização (temas e pacotes de som): o que existe, de onde vem a posse e o que é
// de graça. A posse mora na tabela `user_items`; o que é grátis não precisa de linha.

export const itemKinds = ["theme", "sound_pack"] as const;
export type ItemKind = (typeof itemKinds)[number];
export const itemKindSchema = z.enum(itemKinds);

/**
 * Como o item chegou: comprado na loja, ganho por insígnia, presente de um amigo, bônus de
 * fundador, concedido pelo admin ou criado pelo próprio perfil (os temas que ele fez).
 */
export const itemSources = ["purchase", "badge", "gift", "founder", "grant", "creator"] as const;
export type ItemSource = (typeof itemSources)[number];
export const itemSourceSchema = z.enum(itemSources);

/** Pacotes de som (jsfxr): os de cada tema. O do tema base é o padrão de todo mundo. */
export const soundPackIds = ["cartucho", "minimal", "ladrao-fantasma"] as const;
export type SoundPackId = (typeof soundPackIds)[number];
export const DEFAULT_SOUND_PACK: SoundPackId = "cartucho";

export const soundPacks: Record<
  SoundPackId,
  { id: SoundPackId; name: string; description: string }
> = {
  cartucho: {
    id: "cartucho",
    name: "8 bits do Cartucho",
    description: "Bipes e arpejos de console antigo.",
  },
  minimal: {
    id: "minimal",
    name: "Toques do Minimal",
    description: "Senoides suaves, como notificações discretas.",
  },
  "ladrao-fantasma": {
    id: "ladrao-fantasma",
    name: "Golpes do Ladrão Fantasma",
    description: "Dente de serra seco e graves com impacto.",
  },
};

export function isSoundPackId(value: unknown): value is SoundPackId {
  return typeof value === "string" && (soundPackIds as readonly string[]).includes(value);
}

/** O pacote de som de um tema oficial (o derivado usa o da base, ou os sons próprios). */
export function themeSoundPack(themeId: string): SoundPackId {
  return isOfficialThemeId(themeId) ? officialThemes[themeId].soundPack : DEFAULT_SOUND_PACK;
}

export function isItemId(kind: ItemKind, id: unknown): boolean {
  return kind === "theme" ? isOfficialThemeId(id) : isSoundPackId(id);
}

/** De graça para todo mundo: o tema base (com o pacote de som dele) e o de acessibilidade. */
export function isFreeItem(kind: ItemKind, id: string): boolean {
  return kind === "theme"
    ? (freeThemeIds as readonly string[]).includes(id)
    : id === DEFAULT_SOUND_PACK;
}

/** Item que alguém tem (de graça ou com linha em `user_items`). */
export interface OwnedItem {
  kind: ItemKind;
  itemId: string;
  /** null = de graça. */
  source: ItemSource | null;
  acquiredAt: string | null;
}

export const grantItemSchema = z
  .object({ kind: itemKindSchema, itemId: z.string().min(1).max(64) })
  .refine(({ kind, itemId }) => isItemId(kind, itemId), {
    message: "Item desconhecido",
    path: ["itemId"],
  });
export type GrantItemInput = z.infer<typeof grantItemSchema>;

// ---------------------------------------------------------------------------------------------
// Loja

/**
 * Preço dos pacotes de som; null = não está à venda. O preço dos temas vem do catálogo (seed +
 * edições do admin; veja `ThemeSummary.price`).
 */
export const soundPackPrices: Record<SoundPackId, number | null> = {
  cartucho: null,
  minimal: 80,
  "ladrao-fantasma": 80,
};

/** Um item na vitrine. */
export interface ShopItem {
  kind: ItemKind;
  id: string;
  name: string;
  description: string;
  /** null = não está à venda (só aparece se o perfil já tiver). */
  price: number | null;
  owned: boolean;
}

export interface Shop {
  balance: number;
  items: ShopItem[];
}

/** Compra: o servidor confere se o item existe e está à venda (os temas vêm do catálogo). */
export const purchaseSchema = z.object({
  kind: itemKindSchema,
  itemId: z.string().min(1).max(64),
});
export type PurchaseInput = z.infer<typeof purchaseSchema>;

/** Nome de um pacote de som (o dos temas vem do catálogo). */
export function soundPackName(id: string): string {
  return isSoundPackId(id) ? soundPacks[id].name : id;
}
