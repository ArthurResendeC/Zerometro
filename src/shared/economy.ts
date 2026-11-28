// Economia de moedas: as regras de ganho, iguais para servidor (que lança no livro-razão) e
// interface (que explica como ganhar). Ajustar um número aqui e recalcular a carteira
// (`reconcileWallet`) lança a diferença como ajuste; nada é apagado.

/** Por que entrou ou saiu moeda. */
export const coinReasons = [
  "playtime",
  "achievement",
  "purchase",
  "grant",
  "theme_create",
  "theme_sale",
] as const;
export type CoinReason = (typeof coinReasons)[number];

/** Motivos calculados a partir dos dados (sessões, conquistas): recalculáveis a qualquer hora. */
export const derivedReasons = ["playtime", "achievement"] as const satisfies readonly CoinReason[];

// ---------------------------------------------------------------------------------------------
// Horas jogadas

/** Moedas por hora jogada. */
export const COINS_PER_HOUR = 10;
/** Teto de minutos que rendem moedas num dia (somando todos os jogos). */
export const DAILY_PLAYTIME_CAP_MINUTES = 6 * 60;

/** Moedas de um dia com `minutes` jogados (todas as fontes de sessão; o "antes do Zerômetro" não é sessão). */
export function playtimeCoins(minutes: number): number {
  const counted = Math.min(Math.max(minutes, 0), DAILY_PLAYTIME_CAP_MINUTES);
  return Math.floor((counted * COINS_PER_HOUR) / 60);
}

// ---------------------------------------------------------------------------------------------
// Conquistas (só as da Steam vindas da sincronização: dá para comprovar)

/** Faixas de raridade (% global de quem desbloqueou), da mais rara para a mais comum. */
export const achievementTiers = [
  { maxRarity: 5, coins: 50, label: "Ultra rara (até 5%)" },
  { maxRarity: 10, coins: 30, label: "Muito rara (até 10%)" },
  { maxRarity: 25, coins: 15, label: "Rara (até 25%)" },
  { maxRarity: 50, coins: 10, label: "Incomum (até 50%)" },
  { maxRarity: 100, coins: 5, label: "Comum" },
] as const;

/** Moedas de uma conquista pela raridade; sem raridade conhecida, vale como comum. */
export function achievementCoins(rarity: number | null): number {
  if (rarity === null || !Number.isFinite(rarity)) return 5;
  return (achievementTiers.find((tier) => rarity <= tier.maxRarity) ?? achievementTiers.at(-1)!)
    .coins;
}

// ---------------------------------------------------------------------------------------------
// Temas dos perfis (docs/gamificacao/economia.md): criar custa uma taxa, cobrada ao criar o
// rascunho (e de novo em cada variante); cada venda repassa uma parte ao criador e o resto sai de
// circulação.

/** Taxa para criar um tema (ou uma variante). */
export const THEME_CREATE_FEE = 200;
/** Parte do preço que vai para o criador a cada venda. */
export const THEME_CREATOR_SHARE = 0.7;
/** Faixa de preço de um tema de perfil. */
export const THEME_PRICE = { min: 50, max: 400 } as const;
/** Temas em rascunho ou à venda que um perfil pode ter ao mesmo tempo. */
export const MAX_ACTIVE_THEMES = 10;

/** Moedas que o criador recebe numa venda (arredonda para baixo). */
export function creatorShare(price: number): number {
  return Math.floor(price * THEME_CREATOR_SHARE);
}

// ---------------------------------------------------------------------------------------------
// Carteira (o que a API devolve)

/** Detalhes de um lançamento, para a interface descrever ("2h de jogo em 27/11"). */
export interface CoinEntryDetails {
  /** playtime: o dia (YYYY-MM-DD) e o total de minutos do dia quando lançou. */
  day?: string;
  minutes?: number;
  /** achievement: título, jogo e raridade. */
  title?: string;
  game?: string | null;
  rarity?: number | null;
  /** Ajuste de um lançamento anterior (sessão editada/apagada, regra mudou). */
  adjustment?: boolean;
  /** theme_sale: quem comprou (@apelido ou nome). */
  buyer?: string | null;
}

export interface CoinEntry {
  id: number;
  amount: number;
  reason: CoinReason;
  details: CoinEntryDetails;
  createdAt: string;
}

export interface Wallet {
  balance: number;
  /** Total ganho (só entradas positivas de horas e conquistas, menos ajustes). */
  earned: { playtime: number; achievement: number };
  /** Desde quando rende (o cadastro), YYYY-MM-DD no fuso do usuário. */
  since: string;
  entries: CoinEntry[];
}

export const WALLET_PAGE_SIZE = 50;
