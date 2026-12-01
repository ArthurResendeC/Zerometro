import { z } from "zod";

// Valores de domínio compartilhados por banco, API, frontend e MCP.

export const gameStatuses = [
  "playing",
  /** Jogo sem fim (multiplayer, live service): não se zera, nem está pausado ou abandonado. */
  "endless",
  "finished",
  "backlog",
  "wishlist",
  "paused",
  "dropped",
  /**
   * Parado há tanto tempo que nem é pausa nem desistência (ex.: o que veio de uma conta antiga).
   * Fica fora de "Todos" na biblioteca, se a pessoa quiser.
   */
  "archived",
] as const;
export const gameStatusSchema = z.enum(gameStatuses);
export type GameStatus = z.infer<typeof gameStatusSchema>;

export const gameStatusLabels: Record<GameStatus, string> = {
  playing: "Jogando",
  endless: "Sem fim",
  finished: "Zerado",
  backlog: "Próximos",
  wishlist: "Desejos",
  paused: "Pausado",
  dropped: "Abandonado",
  archived: "Arquivado",
};

/** De onde veio a sessão: registrada (manual, timer, MCP) ou a diferença de uma conta ligada. */
export const sessionSources = ["manual", "timer", "mcp", "steam", "psn"] as const;
export const sessionSourceSchema = z.enum(sessionSources);
export type SessionSource = z.infer<typeof sessionSourceSchema>;

/** Plataforma (texto livre, os nomes curtos do IGDB: PC, PS5, Switch…). */
export const platformNameSchema = z.string().trim().min(1).max(50);

/** Contas ligadas: mandam só o total de cada jogo, e a diferença entre sincronizações vira sessão. */
export const accountSources = ["steam", "psn"] as const;
export type AccountSource = (typeof accountSources)[number];

export const accountSourceLabels: Record<AccountSource, string> = {
  steam: "Steam",
  psn: "PlayStation",
};

/** Curtos, para o selo na capa (cabem no card estreito do celular). */
export const accountSourceShortLabels: Record<AccountSource, string> = {
  steam: "Steam",
  psn: "PSN",
};

/**
 * A conta que conta o tempo jogado nessa plataforma: PC (e Steam Deck) na Steam, PS4/PS5 na
 * PlayStation. null: nenhuma (Switch, Xbox…), ou plataforma desconhecida.
 */
export function accountOfPlatform(platform: string | null | undefined): AccountSource | null {
  if (!platform) return null;
  if (/^(pc\b|windows|linux|mac|steam\s*deck)/i.test(platform.trim())) return "steam";
  if (/^(ps\s*[345]|playstation\s*[345])\b/i.test(platform.trim())) return "psn";
  return null;
}

/** Sessão criada pela sincronização de uma conta (horário estimado, não registrado). */
export const isAccountSession = (source: SessionSource): source is AccountSource =>
  (accountSources as readonly string[]).includes(source);

/**
 * A conta que já conta o tempo de uma sessão: a própria (sessão da conta) ou a da plataforma em
 * que foi jogada. Sem plataforma, vale `sole`, a única conta do jogo (se tiver só uma).
 */
export function sessionAccount(
  session: { source: SessionSource; platform: string | null },
  sole: AccountSource | null,
): AccountSource | null {
  if (isAccountSession(session.source)) return session.source;
  return session.platform ? accountOfPlatform(session.platform) : sole;
}

export const activityActors = ["web", "mcp", "job"] as const;
export const activityActorSchema = z.enum(activityActors);
export type ActivityActor = z.infer<typeof activityActorSchema>;

export const ttbSources = ["igdb", "hltb"] as const;

/** Tipos de série do IGDB: `collection` é a série de verdade; `franchise`, mais ampla. */
export const seriesKinds = ["collection", "franchise"] as const;
export type SeriesKind = (typeof seriesKinds)[number];
export type TtbSource = (typeof ttbSources)[number];

/** Até onde cheguei num jogo, do menor para o maior: história, história + extras, 100%. */
export const completionTypes = ["main", "extras", "full"] as const;
export const completionTypeSchema = z.enum(completionTypes);
export type CompletionType = z.infer<typeof completionTypeSchema>;

export const completionTypeLabels: Record<CompletionType, string> = {
  main: "História",
  extras: "História + extras",
  full: "100%",
};

/**
 * De onde vem o tempo jogado de um jogo: das sessões (+ o tempo antes do Zerômetro) ou das contas
 * ligadas (Steam, PlayStation): o total de cada conta + o jogado fora delas. As sessões continuam
 * valendo para ofensiva e estatísticas por dia nos dois casos.
 */
export const playtimeSources = ["sessions", "accounts"] as const;
/** Aceita "steam", o nome antigo de "accounts" (clientes do MCP e do app de antes). */
export const playtimeSourceSchema = z.preprocess(
  (value) => (value === "steam" ? "accounts" : value),
  z.enum(playtimeSources),
);
export type PlaytimeSource = (typeof playtimeSources)[number];

/** Objetivos manuais hoje; conquistas da Steam/RetroAchievements no futuro. */
export const objectiveSources = ["manual", "steam", "retroachievements"] as const;
export const objectiveSourceSchema = z.enum(objectiveSources);
export type ObjectiveSource = z.infer<typeof objectiveSourceSchema>;
