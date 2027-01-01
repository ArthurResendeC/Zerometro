import { DEFAULT_LOCALE, type Locale, sharedText } from "./i18n";
import { vmsg } from "./i18n/validation";
import { z } from "zod";
import { freeThemeIds, isOfficialThemeId, officialThemes } from "./themes";

// Itens da personalização (temas e pacotes de som): o que existe, de onde vem a posse e o que é
// de graça. A posse mora na tabela `user_items`; o que é grátis não precisa de linha.

export const itemKinds = ["theme", "sound_pack"] as const;
export type ItemKind = (typeof itemKinds)[number];
const itemKindSchema = z.enum(itemKinds);

/**
 * Como o item chegou: comprado na loja, ganho por insígnia, presente de um amigo, bônus de
 * fundador, concedido pelo admin ou criado pelo próprio perfil (os temas que ele fez).
 */
export const itemSources = ["purchase", "badge", "gift", "founder", "grant", "creator"] as const;
export type ItemSource = (typeof itemSources)[number];

/** Pacotes de som: os de cada tema. O do tema base é o padrão de todo mundo. */
export const soundPackIds = [
  "cartucho",
  "minimal",
  "ladrao-fantasma",
  "vidro",
  "colina",
  "multimidia",
] as const;
export type SoundPackId = (typeof soundPackIds)[number];
export const DEFAULT_SOUND_PACK: SoundPackId = "cartucho";

/** Nome e descrição de um pacote de som no idioma pedido (catálogo `store`). */
export function soundPackText(id: SoundPackId, locale: Locale = DEFAULT_LOCALE) {
  const t = sharedText("store", locale);
  return { name: t(`pack.${id}.name`), description: t(`pack.${id}.description`) };
}

export function isSoundPackId(value: unknown): value is SoundPackId {
  return typeof value === "string" && (soundPackIds as readonly string[]).includes(value);
}

/** O pacote de som de um tema oficial (o derivado usa o da base, ou os sons próprios). */
export function themeSoundPack(themeId: string): SoundPackId {
  return isOfficialThemeId(themeId) ? officialThemes[themeId].soundPack : DEFAULT_SOUND_PACK;
}

function isItemId(kind: ItemKind, id: unknown): boolean {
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
    message: vmsg("item.unknown"),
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
  vidro: 80,
  colina: 80,
  multimidia: 80,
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

/** Nome de um pacote de som no idioma pedido (o dos temas vem do catálogo de temas). */
export function soundPackName(id: string, locale: Locale = DEFAULT_LOCALE): string {
  return isSoundPackId(id) ? soundPackText(id, locale).name : id;
}
