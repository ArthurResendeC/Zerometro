import type { AchievementSource } from "../../../shared/achievements";

// Formato comum do que os clientes da Steam, do RetroAchievements e da PlayStation devolvem: a lista de
// conquistas de um jogo na fonte, pronta para gravar em `achievement_sets`/`achievements`.

export interface FetchedAchievement {
  /** apiname na Steam; id numérico (em texto) no RA. */
  externalId: string;
  title: string;
  description: string | null;
  iconUrl: string | null;
  /** Ícone cinza (ainda não desbloqueada). */
  iconLockedUrl: string | null;
  /** % global de quem desbloqueou (0..100). */
  rarity: number | null;
  /** Pontos (só RA). */
  points: number | null;
  /** Conquista secreta: a interface esconde até pedir para ver. */
  hidden: boolean;
  sortOrder: number;
}

export interface FetchedAchievementSet {
  source: AchievementSource;
  /** appid na Steam; id do jogo no RA; id da lista de troféus na PSN (NPWR12345_00). */
  externalId: string;
  /** Nome do jogo na fonte (null quando a fonte não dá um nome confiável). */
  title: string | null;
  /** Console no RA (null na Steam). */
  platform: string | null;
  achievements: FetchedAchievement[];
}

/** Um cliente de fonte: `enabled` falso = sem chave, a interface esconde a fonte. */
export interface AchievementSourceApi {
  readonly enabled: boolean;
  /** A lista de conquistas do jogo na fonte; null se o jogo não existir ou não tiver conquistas. */
  getAchievementSet(externalId: number): Promise<FetchedAchievementSet | null>;
}

/**
 * Troféus da PlayStation: o id da lista é texto (`NPWR12345_00`), e a fonte liga e desliga com a
 * credencial do servidor (no banco, não no ambiente), então `enabled` pode mudar com o app no ar.
 */
export interface PsnTrophySource {
  readonly enabled: boolean;
  getAchievementSet(npCommunicationId: string): Promise<FetchedAchievementSet | null>;
}

/** Sem a credencial da PSN (enquanto a integração não existe ou o admin não ligou). */
export const disabledPsnTrophies: PsnTrophySource = {
  enabled: false,
  getAchievementSet: () => Promise.resolve(null),
};
