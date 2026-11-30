// Demo da integração com a PlayStation (issue #12): `mise run psn:demo` (seed + servidor; só a seed: `psn:seed`).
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
// Dados: scripts/demo-psn.json (exemplo). Com uma captura real (`mise run psn:smoke -- --save`),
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
import { saveSet } from "../src/server/services/achievement-catalog";
import { createContext } from "../src/server/services/context";
import { saveGame } from "../src/server/services/games";
import { createIgdbApi } from "../src/server/services/igdb";
import { createIgdbClient, createKvTokenStore } from "../src/server/services/igdb/client";
import { insertLibraryEntry } from "../src/server/services/library";
import fixture from "./demo-psn.json";
import {
  categoryToPlatform,
  durationToMinutes,
  earnedTrophies,
  hours,
  type PsnCapture,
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

/** concept id da PSN → jogo do IGDB (o mesmo papel do `findBySteamAppIds`). */
async function igdbByConcept(concepts: number[]): Promise<Map<number, number>> {
  const uids = [...new Set(concepts)].map((c) => `"${c}"`).join(",");
  const rows = await igdbClient.query<{ uid: string; game: number }[]>(
    "external_games",
    `fields uid, game; where external_game_source = 36 & uid = (${uids}); limit 500;`,
  );
  return new Map(rows.map((r) => [Number(r.uid), r.game]));
}

/** Nome da PSN → termo de busca (sem ®/™ e "DIRECTOR'S CUT"-e-afins, que o IGDB não tem). */
const searchTerm = (name: string) =>
  name
    .replaceAll(/[®™]/g, "")
    .replace(/\s+(director's cut|remastered|ps4 & ps5|ps5)$/i, "")
    .trim();

async function importAccount(userId: string, capture: PsnCapture) {
  const ctx = createContext(db, { now: () => now, timeZone: TZ }, "job", userId);
  const byConcept = await igdbByConcept(capture.playedGames.map((g) => g.concept.id));
  const trophiesByComm = new Map(capture.trophyTitles.map((t) => [t.npCommunicationId, t]));
  console.log(`\n${capture.profile.onlineId} → @${userId === OWNER_ID ? "dono" : "lu"}`);

  for (const g of capture.playedGames) {
    let igdbId = byConcept.get(g.concept.id);
    let how = "concept";
    if (igdbId === undefined) {
      // oxlint-disable-next-line no-await-in-loop
      const [hit] = await igdb.searchGames(searchTerm(g.name), 1);
      if (!hit) {
        console.log(`  ✗ ${g.name}: nem pelo concept nem pelo nome (ficaria para revisão)`);
        continue;
      }
      igdbId = hit.igdbId;
      how = "nome ";
    }
    // oxlint-disable-next-line no-await-in-loop
    const details = await igdb.getGame(igdbId);
    if (!details) continue;
    const game = saveGame(db, details);
    const comm = capture.titleLinks[g.titleId];
    const trophies = comm ? trophiesByComm.get(comm) : undefined;
    const status = suggestedStatus(g, trophies, now);
    const minutes = durationToMinutes(g.playDuration);
    const buy = serviceToPurchase(g.service);

    db.transaction((tx) => {
      insertLibraryEntry(
        tx,
        ctx,
        game,
        { status, platformPlayed: categoryToPlatform(g.category), priorMinutes: minutes },
        { source: "psn", titleId: g.titleId, conceptId: g.concept.id },
      );
      tx.update(libraryEntries)
        .set({
          startedAt: todayIn(TZ, new Date(g.firstPlayedDateTime)),
          store: buy.store,
          viaSubscription: buy.subscription,
          ...(status === "finished" &&
            trophies && { finishedAt: todayIn(TZ, new Date(trophies.lastUpdatedDateTime)) }),
        })
        .where(and(eq(libraryEntries.userId, userId), eq(libraryEntries.gameId, game.id)))
        .run();
      // Zerado = 100% dos troféus: a data é a do último troféu, e o tipo é "full".
      if (status === "finished" && trophies) {
        tx.update(completions)
          .set({
            type: "full",
            completedOn: todayIn(TZ, new Date(trophies.lastUpdatedDateTime)),
          })
          .where(and(eq(completions.userId, userId), eq(completions.gameId, game.id)))
          .run();
      }
    });

    const set = comm ? capture.trophySets[comm] : undefined;
    let unlocked = 0;
    if (comm && set) {
      const saved = saveSet(
        db,
        {
          source: PSN,
          externalId: comm,
          title: trophies?.trophyTitleName ?? g.name,
          platform: trophies?.trophyTitlePlatform ?? null,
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
      ? `${trophies.progress}% troféus${set ? ` (${unlocked} desbloqueios com data)` : ""}`
      : "sem troféus";
    console.log(
      `  ✓ [${how}] ${g.name.padEnd(34)} → ${game.name.padEnd(34)} ${hours(minutes).padStart(8)} · ${status.padEnd(8)} · ${trophyInfo}`,
    );
  }
}

await importAccount(OWNER_ID, owner);
await importAccount(FRIEND_ID, friend);
console.log(`\nPronto: ${path}. Entre com o ZEROMETRO_TOKEN (dono) ou @lu / demo-senha (amiga).`);
