// Demo da integração com a PlayStation (issue #12): `bun run psn:demo` (seed + servidor; só a seed: `psn:seed`).
// Recria do zero data/psn-demo.db com o dono (entra com o ZEROMETRO_TOKEN) e uma amiga (@lu,
// senha "demo-senha"), cada um com a "conta PSN" importada como seria no app:
//
// - jogo do IGDB pelo concept id da PSN (`external_games`, fonte 36), e por nome se não houver;
// - plataforma pela `category`, loja/assinatura pelo `service`;
// - o tempo total da PSN entra como "antes do Zerômetro" (igual à primeira sincronização da
//   Steam: daí em diante, a diferença entre duas sincronizações viraria sessão);
// - troféus viram conquistas (com raridade, pontos por grau e a data real de cada desbloqueio),
//   numa lista com `source: "psn"` (fonte que o app ainda não conhece:
//   o rótulo fica vazio e o link aponta para o RetroAchievements).
//
// Dados: scripts/demo-psn.json (exemplo). Com uma captura real (`bun run psn:smoke --save`),
// o dono usa data/psn/capture-me.json; para a amiga, `PSN_DEMO_FRIEND=<onlineId>` usa
// data/psn/capture-<onlineId>.json. Precisa de IGDB_CLIENT_ID/SECRET (capas, tempo para zerar).
import { existsSync, rmSync } from "node:fs";
import { basename } from "node:path";
import { and, eq } from "drizzle-orm";
import { OWNER_ID } from "../src/server/auth";
import { createDb, runMigrations } from "../src/server/db/client";
import {
  achievements,
  achievementUnlocks,
  completions,
  libraryEntries,
  user,
  userAchievementSets,
} from "../src/server/db/schema";
import type { AchievementSource } from "../src/shared/achievements";
import { DEFAULT_TIME_ZONE, todayIn } from "../src/shared/dates";
import { saveSet } from "../src/server/services/achievements/catalog";
import { createContext } from "../src/server/services/infra/context";
import { saveGame } from "../src/server/services/games";
import { createIgdbApi } from "../src/server/services/igdb";
import { createIgdbClient, createKvTokenStore } from "../src/server/services/igdb/client";
import { insertLibraryEntry } from "../src/server/services/library";
import fixture from "./demo-psn.json";
import {
  earnedTrophies,
  groupByConcept,
  hours,
  isApp,
  normalizeName,
  type PsnCapture,
  type PsnConceptGame,
  serviceToPurchase,
  suggestedStatus,
  toFetchedAchievements,
} from "./psn-map";

const path = process.env.DATABASE_PATH ?? "";
if (!basename(path).includes("demo")) {
  console.error(`Recusado: DATABASE_PATH (${path || "vazio"}) precisa ter "demo" no nome.`);
  process.exit(1);
}
const { IGDB_CLIENT_ID: clientId, IGDB_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error("A seed da PSN precisa do IGDB (IGDB_CLIENT_ID/IGDB_CLIENT_SECRET no .env).");
  process.exit(1);
}

const now = new Date();
const TZ = DEFAULT_TIME_ZONE;
const PSN = "psn" as AchievementSource; // fonte nova: ver a explicação no topo
const FRIEND_ID = "demo-lu";

/** Captura real se existir; senão o exemplo, com as datas trazidas para hoje. */
async function loadCapture(file: string, example: unknown): Promise<PsnCapture> {
  if (existsSync(file)) {
    console.log(`Usando a captura real ${file}`);
    return (await Bun.file(file).json()) as PsnCapture;
  }
  const raw = JSON.stringify(example);
  const shift = now.getTime() - Date.parse((example as PsnCapture).capturedAt);
  // Todas as datas ISO do exemplo andam junto (o "jogou há 2 dias" continua há 2 dias).
  return JSON.parse(
    raw.replaceAll(/"(\d{4}-\d\d-\d\dT[\d:.]+Z)"/g, (_, d: string) =>
      JSON.stringify(new Date(Date.parse(d) + shift).toISOString()),
    ),
  ) as PsnCapture;
}

const friendOnlineId = process.env.PSN_DEMO_FRIEND;
const owner = await loadCapture("data/psn/capture-me.json", fixture.owner);
const friend = await loadCapture(
  friendOnlineId ? `data/psn/capture-${friendOnlineId}.json` : "",
  fixture.friend,
);

rmSync(path, { force: true });
rmSync(`${path}-wal`, { force: true });
rmSync(`${path}-shm`, { force: true });
const db = createDb(path);
runMigrations(db);
const igdbClient = createIgdbClient({ clientId, clientSecret, tokenStore: createKvTokenStore(db) });
const igdb = createIgdbApi(igdbClient);

db.update(user).set({ name: "Dono", handle: "dono" }).where(eq(user.id, OWNER_ID)).run();
db.insert(user)
  .values({
    id: FRIEND_ID,
    name: "Lu",
    email: `${FRIEND_ID}@zerometro.invalid`,
    handle: "lu",
    avatar: "cat",
    passwordHash: Bun.password.hashSync("demo-senha"),
  })
  .run();

/** concept id da PSN → jogo do IGDB (o mesmo papel do `findBySteamAppIds`), em lotes. */
async function igdbByConcept(concepts: number[]): Promise<Map<number, number>> {
  const found = new Map<number, number>();
  const unique = [...new Set(concepts)];
  for (let i = 0; i < unique.length; i += 200) {
    const uids = unique.slice(i, i + 200).map((c) => `"${c}"`);
    // oxlint-disable-next-line no-await-in-loop
    const rows = await igdbClient.query<{ uid: string; game: number }[]>(
      "external_games",
      `fields uid, game; where external_game_source = 36 & uid = (${uids.join(",")}); limit 500;`,
    );
    for (const r of rows) found.set(Number(r.uid), r.game);
  }
  return found;
}

/** Nome da PSN → termo de busca (sem ®/™ e "DIRECTOR'S CUT"-e-afins, que o IGDB não tem). */
const searchTerm = (name: string) =>
  name
    .replaceAll(/[®™]/g, "")
    .replace(/\s+(director's cut|remastered|ps4 & ps5|ps5)$/i, "")
    .trim();

/**
 * Busca por nome, só quando o IGDB não conhece o concept. Aceita só nome igual (normalizado):
 * o primeiro resultado sozinho já casou "YouTube" com "Youtubers Life". O resto ficaria numa
 * tela de revisão no app.
 */
async function igdbByName(name: string): Promise<{ igdbId: number } | { guess: string | null }> {
  const term = searchTerm(name);
  const hits = await igdb.searchGames(term, 5);
  const same = hits.find((h) => normalizeName(h.name) === normalizeName(term));
  return same ? { igdbId: same.igdbId } : { guess: hits[0]?.name ?? null };
}

interface Resolved extends PsnConceptGame {
  igdbId: number;
  how: "concept" | "nome";
}

/** Concepts diferentes que caem no mesmo jogo do IGDB (ex.: edições) viram uma entrada só. */
function mergeByIgdb(resolved: Resolved[]): Resolved[] {
  const merged = new Map<number, Resolved>();
  for (const r of resolved.toSorted((a, b) => b.minutes - a.minutes)) {
    const prev = merged.get(r.igdbId);
    merged.set(
      r.igdbId,
      prev
        ? {
            ...prev,
            titleIds: [...prev.titleIds, ...r.titleIds],
            minutes: prev.minutes + r.minutes,
            firstPlayedDateTime: [prev.firstPlayedDateTime, r.firstPlayedDateTime].toSorted()[0]!,
            lastPlayedDateTime: [prev.lastPlayedDateTime, r.lastPlayedDateTime].toSorted()[1]!,
          }
        : r,
    );
  }
  return [...merged.values()];
}

async function importAccount(userId: string, capture: PsnCapture) {
  const ctx = createContext(db, { now: () => now, timeZone: TZ }, "job", userId);
  const handle = userId === OWNER_ID ? "dono" : "lu";
  console.log(`\n${capture.profile.onlineId} → @${handle}`);

  // 1. Agrupa as versões de cada jogo e deixa os apps de fora.
  const apps = capture.playedGames.filter(isApp);
  const groups = groupByConcept(capture.playedGames);
  console.log(
    `  ${capture.playedGames.length} títulos → ${groups.length} jogos ` +
      `(${capture.playedGames.length - apps.length - groups.length} versões repetidas somadas; ` +
      `${apps.length} apps fora: ${apps.map((a) => a.name).join(", ") || "nenhum"})`,
  );

  // 2. Jogo do IGDB: concept id primeiro, nome igual depois.
  const byConcept = await igdbByConcept(groups.map((g) => g.conceptId));
  const resolved: Resolved[] = [];
  const review: string[] = [];
  for (const g of groups) {
    const igdbId = byConcept.get(g.conceptId);
    if (igdbId !== undefined) {
      resolved.push({ ...g, igdbId, how: "concept" });
      continue;
    }
    // oxlint-disable-next-line no-await-in-loop
    const hit = await igdbByName(g.name);
    if ("igdbId" in hit) resolved.push({ ...g, igdbId: hit.igdbId, how: "nome" });
    else review.push(`${g.name} (${hours(g.minutes)}; palpite do IGDB: ${hit.guess ?? "nenhum"})`);
  }
  const library = mergeByIgdb(resolved);
  const details = new Map(
    (await igdb.getGames(library.map((g) => g.igdbId))).map((d) => [d.igdbId, d]),
  );

  // 3. Lista de troféus: pelo link titleId → npCommunicationId, ou pelo nome.
  const trophiesByComm = new Map(capture.trophyTitles.map((t) => [t.npCommunicationId, t]));
  const trophiesByName = new Map(
    capture.trophyTitles.map((t) => [normalizeName(t.trophyTitleName), t]),
  );
  const lists = { link: 0, nome: 0 };

  for (const g of library.toSorted((a, b) => b.minutes - a.minutes)) {
    const detail = details.get(g.igdbId);
    if (!detail) continue;
    const game = saveGame(db, detail);
    let comms = [...new Set(g.titleIds.flatMap((t) => capture.titleLinks[t] ?? []))];
    if (comms.length > 0) lists.link++;
    else {
      const named =
        trophiesByName.get(normalizeName(g.name)) ?? trophiesByName.get(normalizeName(game.name));
      if (named) {
        comms = [named.npCommunicationId];
        lists.nome++;
      }
    }
    // Mais de uma lista (PS4 e PS5): o status olha a mais adiantada.
    const trophies = comms
      .flatMap((c) => trophiesByComm.get(c) ?? [])
      .toSorted((a, b) => b.progress - a.progress)[0];
    const status = suggestedStatus(g, trophies, now);
    const buy = serviceToPurchase(g.service);
    const finishedOn = trophies && todayIn(TZ, new Date(trophies.lastUpdatedDateTime));

    db.transaction((tx) => {
      insertLibraryEntry(
        tx,
        ctx,
        game,
        { status, platformPlayed: g.platform, priorMinutes: g.minutes },
        { source: "psn", titleIds: g.titleIds, conceptId: g.conceptId },
      );
      tx.update(libraryEntries)
        .set({
          startedAt: todayIn(TZ, new Date(g.firstPlayedDateTime)),
          store: buy.store,
          viaSubscription: buy.subscription,
          ...(status === "finished" && finishedOn && { finishedAt: finishedOn }),
        })
        .where(and(eq(libraryEntries.userId, userId), eq(libraryEntries.gameId, game.id)))
        .run();
      // Zerado = 100% dos troféus: a data é a do último troféu, e o tipo é "full".
      if (status === "finished" && finishedOn) {
        tx.update(completions)
          .set({ type: "full", completedOn: finishedOn })
          .where(and(eq(completions.userId, userId), eq(completions.gameId, game.id)))
          .run();
      }
    });

    // As listas completas que a captura trouxe (o smoke traz só algumas: --trophies N).
    let unlocked = 0;
    for (const comm of comms) {
      const set = capture.trophySets[comm];
      if (!set) continue;
      const summary = trophiesByComm.get(comm);
      const saved = saveSet(
        db,
        {
          source: PSN,
          externalId: comm,
          title: summary?.trophyTitleName ?? g.name,
          platform: summary?.trophyTitlePlatform ?? null,
          achievements: toFetchedAchievements(set),
        },
        now,
      );
      db.insert(userAchievementSets).values({ userId, gameId: game.id, setId: saved.id }).run();
      const ids = new Map(
        db
          .select({ id: achievements.id, externalId: achievements.externalId })
          .from(achievements)
          .where(eq(achievements.setId, saved.id))
          .all()
          .map((a) => [a.externalId, a.id]),
      );
      for (const t of earnedTrophies(set)) {
        const achievementId = ids.get(t.externalId);
        if (achievementId === undefined) continue;
        db.insert(achievementUnlocks)
          .values({ userId, achievementId, unlockedAt: t.at, origin: "sync" })
          .run();
        unlocked++;
      }
    }

    const trophyInfo = trophies
      ? `${trophies.progress}% troféus${unlocked ? ` (${unlocked} com data)` : ""}`
      : "sem troféus";
    const versions = g.titleIds.length > 1 ? ` [${g.titleIds.length} versões]` : "";
    console.log(
      `  ✓ [${g.how.padEnd(7)}] ${hours(g.minutes).padStart(8)} ${(g.platform ?? "—").padEnd(4)} ` +
        `${game.name}${versions} · ${status} · ${trophyInfo}`,
    );
  }

  const byHow = (how: Resolved["how"]) => resolved.filter((r) => r.how === how).length;
  console.log(
    `  → ${library.length} na biblioteca · IGDB: ${byHow("concept")} pelo concept, ${byHow("nome")} pelo nome · ` +
      `troféus: ${lists.link} pelo link, ${lists.nome} pelo nome`,
  );
  if (review.length > 0) {
    console.log(`  ✗ ${review.length} para revisão (o app pediria para escolher):`);
    for (const r of review) console.log(`      ${r}`);
  }
}

await importAccount(OWNER_ID, owner);
await importAccount(FRIEND_ID, friend);
console.log(`\nPronto: ${path}. Entre com o ZEROMETRO_TOKEN (dono) ou @lu / demo-senha (amiga).`);
