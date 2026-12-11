import { inArray, like } from "drizzle-orm";
import type { LinkPsnInput, PsnProfile, PsnSyncState } from "../../../shared/psn";
import type { DbOrTx } from "../../db/client";
import { kv } from "../../db/schema";
import { resetAccountBaselines } from "../playtime/totals";
import { logActivity } from "../activity";
import type { ServiceContext, UserScope } from "../infra/context";
import { deleteKv, getKv, setKv } from "../infra/kv";
import type { PsnApi } from ".";

// O PSN ID de cada usuário (no `kv`): de onde vêm as horas e os troféus. Público (accountId e
// nome); quem lê é a conta do servidor (`psn/credential.ts`). Mais dois caches que valem para
// todo mundo, porque não dependem da conta: o jogo do IGDB de cada concept da PSN e a lista de
// troféus de cada titleId (CUSA…/PPSA…).

const profileKey = (userId: string) => `psn:profile:${userId}`;
const stateKey = (userId: string) => `psn:state:${userId}`;
const ignoredKey = (userId: string) => `psn:import-ignored:${userId}`;
/** Até quando cada lista de troféus já foi lida (a PSN muda a data a cada troféu ganho). */
const cursorKey = (userId: string) => `psn:trophy-cursor:${userId}`;
const conceptKey = (conceptId: number) => `psn:concept:${conceptId}`;
const titleSetKey = (titleId: string) => `psn:title-set:${titleId}`;

function readJson<T>(db: DbOrTx, key: string): T | null {
  const raw = getKv(db, key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Usuários com PSN ID ligado (para a sincronização de meia em meia hora). */
export function psnLinkedUserIds(db: DbOrTx): string[] {
  const prefix = profileKey("");
  return db
    .select({ key: kv.key })
    .from(kv)
    .where(like(kv.key, `${prefix}%`))
    .all()
    .map((row) => row.key.slice(prefix.length));
}

export const getPsnProfile = ({ db, userId }: UserScope) =>
  readJson<PsnProfile>(db, profileKey(userId));

/** Confere o PSN ID na PSN (existe? qual o accountId?) e guarda. */
export async function linkPsnProfile(
  ctx: ServiceContext,
  psn: PsnApi,
  input: LinkPsnInput,
): Promise<PsnProfile> {
  const found = await psn.findProfile(input.onlineId);
  const profile: PsnProfile = { ...found, linkedAt: ctx.now.toISOString() };
  const previous = getPsnProfile(ctx);
  ctx.db.transaction((tx) => {
    // Outra conta: as horas guardadas são da anterior, a próxima sincronização marca a base.
    if (previous && previous.accountId !== profile.accountId) {
      resetAccountBaselines(tx, ctx.userId, "psn");
    }
    setKv(tx, profileKey(ctx.userId), JSON.stringify(profile));
    deleteKv(tx, stateKey(ctx.userId));
    deleteKv(tx, ignoredKey(ctx.userId));
    deleteKv(tx, cursorKey(ctx.userId));
    logActivity(tx, ctx, "psn.link", { accountId: profile.accountId, onlineId: profile.onlineId });
  });
  return profile;
}

/** Esquece o PSN ID. O que já foi sincronizado (troféus, horas) continua. */
export function unlinkPsnProfile(ctx: ServiceContext): void {
  const profile = getPsnProfile(ctx);
  if (!profile) return;
  ctx.db.transaction((tx) => {
    for (const key of [profileKey, stateKey, ignoredKey, cursorKey]) deleteKv(tx, key(ctx.userId));
    logActivity(tx, ctx, "psn.unlink", { accountId: profile.accountId });
  });
}

export const getPsnSyncState = ({ db, userId }: UserScope) =>
  readJson<PsnSyncState>(db, stateKey(userId));

export function setPsnSyncState({ db, userId }: UserScope, state: PsnSyncState): void {
  setKv(db, stateKey(userId), JSON.stringify(state));
}

/** Concepts que a pessoa deixou de fora ao importar (não vêm marcados de novo). */
export function getIgnoredPsnConcepts({ db, userId }: UserScope): Set<number> {
  const ids = readJson<unknown>(db, ignoredKey(userId));
  return new Set(Array.isArray(ids) ? ids.filter((id) => Number.isSafeInteger(id)) : []);
}

export function setIgnoredPsnConcepts({ db, userId }: UserScope, ids: Set<number>): void {
  if (ids.size === 0) deleteKv(db, ignoredKey(userId));
  else setKv(db, ignoredKey(userId), JSON.stringify([...ids].toSorted((a, b) => a - b)));
}

export const getTrophyCursor = ({ db, userId }: UserScope) =>
  readJson<Record<string, string>>(db, cursorKey(userId)) ?? {};

export function setTrophyCursor({ db, userId }: UserScope, cursor: Record<string, string>): void {
  setKv(db, cursorKey(userId), JSON.stringify(cursor));
}

/** Lê vários valores do kv de uma vez: chave → valor. */
function readMany(db: DbOrTx, keys: string[]): Map<string, string> {
  const found = new Map<string, string>();
  for (let i = 0; i < keys.length; i += 500) {
    const rows = db
      .select({ key: kv.key, value: kv.value })
      .from(kv)
      .where(inArray(kv.key, keys.slice(i, i + 500)))
      .all();
    for (const row of rows) found.set(row.key, row.value);
  }
  return found;
}

/**
 * O jogo do IGDB já conhecido de cada concept: igdbId, null (procurou e não achou) ou ausente
 * (ainda não procurou).
 */
export function getConceptGames(db: DbOrTx, conceptIds: number[]): Map<number, number | null> {
  const stored = readMany(db, conceptIds.map(conceptKey));
  const result = new Map<number, number | null>();
  for (const id of conceptIds) {
    const value = stored.get(conceptKey(id));
    if (value !== undefined) result.set(id, value === "none" ? null : Number(value));
  }
  return result;
}

export function setConceptGame(db: DbOrTx, conceptId: number, igdbId: number | null): void {
  setKv(db, conceptKey(conceptId), igdbId === null ? "none" : String(igdbId));
}

/** A lista de troféus já conhecida de cada titleId: NPWR…, null (não tem) ou ausente. */
export function getTitleSets(db: DbOrTx, titleIds: string[]): Map<string, string | null> {
  const stored = readMany(db, titleIds.map(titleSetKey));
  const result = new Map<string, string | null>();
  for (const id of titleIds) {
    const value = stored.get(titleSetKey(id));
    if (value !== undefined) result.set(id, value === "none" ? null : value);
  }
  return result;
}

export function setTitleSet(db: DbOrTx, titleId: string, npCommunicationId: string | null): void {
  setKv(db, titleSetKey(titleId), npCommunicationId ?? "none");
}
