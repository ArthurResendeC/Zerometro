import { eq } from "drizzle-orm";
import {
  type PsnImportCandidate,
  type PsnImportInput,
  type PsnImportPreview,
  type PsnImportResult,
  psnImportSchema,
} from "../../shared/psn";
import { games, libraryEntries } from "../db/schema";
import type { ServiceContext } from "./context";
import { saveGame } from "./games";
import { insertLibraryEntry } from "./library";
import { getIgnoredPsnConcepts, getTitleSets, setIgnoredPsnConcepts } from "./psn-account";
import { type PsnAccount, type PsnSyncDeps, readPsnAccount, requirePsnProfile } from "./psn-sync";
import {
  normalizeName,
  type PsnConceptGame,
  type PsnTrophyTitle,
  suggestedStatus,
} from "./psn/map";

// Importar os jogos da PSN: os da conta que ainda não estão no Zerômetro entram com o tempo da
// PSN como "antes" (o jogado daqui em diante vira sessão). Quem joga há anos escolhe o que entra;
// os desmarcados ficam ignorados (não vêm marcados de novo). Os troféus vêm na sincronização que
// o app começa logo depois.

function libraryKeys(ctx: ServiceContext) {
  const rows = ctx.db
    .select({ igdbId: games.igdbId, name: games.name })
    .from(libraryEntries)
    .innerJoin(games, eq(games.id, libraryEntries.gameId))
    .where(eq(libraryEntries.userId, ctx.userId))
    .all();
  return {
    igdbIds: new Set(rows.map((r) => r.igdbId)),
    names: new Set(rows.map((r) => normalizeName(r.name))),
  };
}

/** A lista de troféus do jogo (pelo titleId já conhecido ou pelo nome), para sugerir "Zerado". */
function trophiesOf(ctx: ServiceContext, account: PsnAccount, concept: PsnConceptGame) {
  const byComm = new Map(account.trophyTitles.map((t) => [t.npCommunicationId, t]));
  const sets = getTitleSets(ctx.db, concept.titleIds);
  for (const id of concept.titleIds) {
    const title = byComm.get(sets.get(id) ?? "");
    if (title) return title;
  }
  const name = normalizeName(concept.name);
  return account.trophyTitles.find((t) => normalizeName(t.trophyTitleName) === name);
}

const byMinutesThenName = (a: PsnImportCandidate, b: PsnImportCandidate) =>
  b.minutes - a.minutes || a.name.localeCompare(b.name, "pt-BR");

/** Os jogos da conta que ainda não estão na biblioteca, com o jogo do IGDB de cada um. */
export async function previewPsnImport(
  ctx: ServiceContext,
  deps: PsnSyncDeps,
): Promise<PsnImportPreview> {
  const profile = requirePsnProfile(ctx, deps.psn);
  const account = await readPsnAccount(ctx, deps, profile);
  const library = libraryKeys(ctx);
  const ignored = getIgnoredPsnConcepts(ctx);
  const outside = account.concepts.filter((c) => {
    const igdbId = account.igdbOf.get(c.conceptId);
    return (
      !(igdbId != null && library.igdbIds.has(igdbId)) && !library.names.has(normalizeName(c.name))
    );
  });
  const igdbIds = outside.flatMap((c) => account.igdbOf.get(c.conceptId) ?? []);
  const details = new Map(
    (await deps.igdb.getGames([...new Set(igdbIds)])).map((d) => [d.igdbId, d] as const),
  );

  const unmatched: PsnImportPreview["unmatched"] = [];
  const byIgdb = new Map<number, PsnImportCandidate>();
  for (const concept of outside) {
    const igdbId = account.igdbOf.get(concept.conceptId);
    const detail = igdbId == null ? undefined : details.get(igdbId);
    if (!detail) {
      unmatched.push({
        conceptId: concept.conceptId,
        name: concept.name,
        minutes: concept.minutes,
      });
      continue;
    }
    // Dois concepts do mesmo jogo (edições): fica o mais jogado.
    const current = byIgdb.get(detail.igdbId);
    if (current && current.minutes >= concept.minutes) continue;
    const trophies: PsnTrophyTitle | undefined = trophiesOf(ctx, account, concept);
    byIgdb.set(detail.igdbId, {
      conceptId: concept.conceptId,
      igdbId: detail.igdbId,
      name: detail.name,
      psnName: normalizeName(concept.name) === normalizeName(detail.name) ? null : concept.name,
      coverImageId: detail.coverImageId,
      releaseYear: detail.releaseYear,
      minutes: concept.minutes,
      platform: concept.platform,
      lastPlayedAt: concept.lastPlayedAt,
      trophyProgress: trophies?.progress ?? null,
      suggestedStatus: suggestedStatus(concept, trophies, ctx.now),
      ignored: ignored.has(concept.conceptId),
    });
  }

  return {
    candidates: [...byIgdb.values()].toSorted(byMinutesThenName),
    unmatched: unmatched.toSorted((a, b) => b.minutes - a.minutes),
    inLibrary: account.concepts.length - outside.length,
  };
}

/**
 * Põe na biblioteca os jogos escolhidos, com o tempo da PSN como "antes", e guarda os
 * desmarcados como ignorados. Confere de novo a conta e a biblioteca (a prévia pode ser antiga).
 */
export async function importPsnGames(
  ctx: ServiceContext,
  deps: PsnSyncDeps,
  rawInput: PsnImportInput,
): Promise<PsnImportResult> {
  const input = psnImportSchema.parse(rawInput);
  const profile = requirePsnProfile(ctx, deps.psn);
  const account = await readPsnAccount(ctx, deps, profile);
  const concepts = new Map(account.concepts.map((c) => [c.conceptId, c]));
  const library = libraryKeys(ctx);
  const skipped: PsnImportResult["skipped"] = [];

  const wanted = new Map<number, { concept: PsnConceptGame; igdbId: number }>();
  const chosen = new Set<number>();
  for (const choice of input.games) {
    const concept = concepts.get(choice.conceptId);
    const igdbId = account.igdbOf.get(choice.conceptId);
    const reason = !concept
      ? "Não está na sua conta da PSN"
      : igdbId == null
        ? "O IGDB não conhece esse jogo"
        : library.igdbIds.has(igdbId) || library.names.has(normalizeName(concept.name))
          ? "Já está na biblioteca"
          : chosen.has(igdbId)
            ? "Outra versão do mesmo jogo já foi escolhida"
            : null;
    if (reason || !concept || igdbId == null) {
      skipped.push({
        conceptId: choice.conceptId,
        reason: reason ?? "O IGDB não conhece esse jogo",
      });
      continue;
    }
    chosen.add(igdbId);
    wanted.set(choice.conceptId, { concept, igdbId });
  }

  const details = new Map(
    (await deps.igdb.getGames([...chosen])).map((d) => [d.igdbId, d] as const),
  );
  const added: PsnImportResult["added"] = [];
  ctx.db.transaction((tx) => {
    for (const [conceptId, { concept, igdbId }] of wanted) {
      const detail = details.get(igdbId);
      if (!detail) {
        skipped.push({ conceptId, reason: "O IGDB não conhece esse jogo" });
        continue;
      }
      const game = saveGame(tx, detail);
      const choice = input.games.find((g) => g.conceptId === conceptId);
      const status =
        choice?.status ?? suggestedStatus(concept, trophiesOf(ctx, account, concept), ctx.now);
      insertLibraryEntry(
        tx,
        ctx,
        game,
        {
          status,
          platformPlayed: concept.platform,
          playtimeSource: "accounts",
          // Zerado na importação: zerou em algum momento, não hoje (a conclusão fica sem data).
          finishedOn: null,
          // Sem data de sincronização (`seedAccountTotal`): a rodada seguinte marca a base.
          account: { source: "psn", minutes: concept.minutes },
        },
        { source: "psn", conceptId },
      );
      added.push({ gameId: game.id, conceptId, name: game.name, status });
    }
    const ignored = getIgnoredPsnConcepts({ db: tx, userId: ctx.userId });
    for (const id of input.ignore) ignored.add(id);
    for (const { conceptId } of added) ignored.delete(conceptId);
    setIgnoredPsnConcepts({ db: tx, userId: ctx.userId }, ignored);
  });

  return { added, skipped, ignored: getIgnoredPsnConcepts(ctx).size };
}
