// Banco de demonstração para prints do README: `bun run demo` (seed + servidor).
// Recria do zero o banco de DATABASE_PATH (só aceita um arquivo com "demo" no nome, para
// nunca apagar dados de verdade) com jogos reais do IGDB, ~10 meses de sessões, uma ofensiva
// em andamento e um timer rodando. As datas são relativas a hoje, então os gráficos sempre
// parecem atuais. Os dados ficam no dono da instância (`owner`, criado pelas migrations): é só
// entrar com o ZEROMETRO_TOKEN. Três amigos (seed-demo-friends.ts) enchem o ranking do grupo.
import { rmSync } from "node:fs";
import { basename } from "node:path";
import { OWNER_ID } from "../src/server/auth";
import { createDb, runMigrations } from "../src/server/db/client";
import { splitSessionsAtMidnight } from "../src/server/db/data-migrations";
import { eq } from "drizzle-orm";
import {
  type NewGame,
  type NewLibraryEntry,
  type NewPlaySession,
  achievementUnlocks,
  achievements,
  completions,
  games,
  libraryEntries,
  objectives,
  playSessions,
  ratings,
  user,
  userAchievementSets,
} from "../src/server/db/schema";
import { presetWeights, type RatingPreset } from "../src/shared/rating-criteria";
import { BLEND_WEIGHT, computeRating, type RatingScores } from "../src/shared/ratings";
import type { FetchedAchievementSet } from "../src/server/services/achievements/sources";
import { saveSet } from "../src/server/services/achievements/catalog";
import {
  addDays,
  DEFAULT_TIME_ZONE,
  todayIn,
  zonedParts,
  zonedToInstant,
} from "../src/shared/dates";
import type { CompletionType, GameStatus, SessionSource } from "../src/shared/domain";
import type { ProgressGoal } from "../src/shared/completions";
import { type FeedGame, type FeedKey, feedKeys } from "../src/shared/feeds";
import { saveFeedSnapshot } from "../src/server/services/feeds";
import { saveGamePage } from "../src/server/services/game-pages";
import type { IgdbGamePage } from "../src/shared/game-page";
import { GAMES, type GameKey, type GameRow } from "./demo-library";
import { DEMO_PASSWORD, seedDemoFriends } from "./seed-demo-friends";
import { setKv } from "../src/server/services/infra/kv";
import { grantItemIn } from "../src/server/services/items";
import { officialThemeIds } from "../src/shared/themes";
import type { Locale } from "../src/shared/i18n";
import { seedDemoMeta } from "./seed-demo-meta";
// Listas da home (IGDB, nov/2026) congeladas: o demo roda sem credenciais do IGDB.
import demoFeeds from "./demo-feeds.json";
// Páginas de jogo (aba "Sobre") dos jogos do demo e das listas: `bun run demo:capture`.
import demoGamePages from "./demo-game-pages.json";
// Listas de conquistas reais (Steam): `bun run demo:capture-achievements`.
import demoAchievements from "./demo-achievements.json";

const path = process.env.DATABASE_PATH ?? "";
if (!basename(path).includes("demo")) {
  console.error(`Recusado: DATABASE_PATH (${path || "vazio"}) precisa ter "demo" no nome.`);
  process.exit(1);
}

const TZ = DEFAULT_TIME_ZONE;

// DEMO_LOCALE=en: os textos do demo (notas, objetivos, reviews) em inglês e todas as contas com o
// site em inglês, para os prints do README em inglês (`bun run readme:shots --lang en`).
const LOCALE: Locale = process.env.DEMO_LOCALE === "en" ? "en" : "pt-BR";
const tr = (ptBR: string, en: string) => (LOCALE === "en" ? en : ptBR);
const now = new Date();
const today = todayIn(TZ, now);

// Gerador pseudoaleatório com semente fixa (mulberry32): mesmo formato de dados a cada seed.
let seed = 33;
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (min: number, max: number) => Math.round(min + rand() * (max - min));
const roundTo5 = (minutes: number) => Math.max(5, Math.round(minutes / 5) * 5);

// ---------------------------------------------------------------------------
// Biblioteca

interface EntrySpec {
  status: GameStatus;
  platform?: string;
  /** Onde emula (a plataforma continua sendo o console do jogo). */
  emulatedOn?: string;
  /** Meta da barra de progresso (sem ela, a padrão do status). */
  goal?: ProgressGoal;
  notes?: string;
  /** Horas jogadas antes do Zerômetro (sem sessões). */
  priorHours?: number;
  /** Compra: alguns dias antes de começar a jogar, ou `daysAgo` (jogos ainda não jogados). */
  purchase?: { store: string; price?: number; subscription?: boolean; daysAgo?: number };
}

const LIBRARY: Record<GameKey, EntrySpec> = {
  eldenRing: {
    status: "playing",
    platform: "PS5",
    notes: tr(
      "Build de força com Greatsword. Falta a Malenia.",
      "Strength build with a Greatsword. Malenia left.",
    ),
    purchase: { store: "PlayStation Store", price: 229.9 },
  },
  clairObscur: {
    status: "playing",
    platform: "PC",
    purchase: { store: "Game Pass", subscription: true },
  },
  silksong: { status: "playing", platform: "Switch 2", purchase: { store: "eShop", price: 59.99 } },
  persona5: {
    status: "playing",
    platform: "PS5",
    notes: tr("Rota da Makoto.", "Makoto route."),
    purchase: { store: "PlayStation Store", price: 149.9 },
  },
  bg3: {
    status: "playing",
    platform: "PC",
    notes: tr("Campanha co-op, ato 2.", "Co-op campaign, act 2."),
    priorHours: 25,
    purchase: { store: "Steam", price: 199.99 },
  },
  hades: {
    status: "finished",
    platform: "Switch",
    purchase: { store: "eShop", price: 79.99 },
  },
  // Zerada e de volta para os B-sides: pós-jogo.
  celeste: {
    status: "playing",
    platform: "Switch",
    goal: "extras",
    notes: tr("Faltam os B-sides.", "B-sides left."),
    purchase: { store: "eShop", price: 36.99 },
  },
  hollowKnight: { status: "finished", platform: "Switch" },
  outerWilds: {
    status: "finished",
    platform: "PC",
    notes: tr("Jogar sem spoiler, sempre.", "No spoilers, ever."),
  },
  discoElysium: {
    status: "finished",
    platform: "PC",
    purchase: { store: "GOG", price: 23.99 },
  },
  zeldaTotk: {
    status: "finished",
    platform: "Switch",
    emulatedOn: "PC",
    purchase: { store: tr("Mídia física", "Physical copy"), price: 299 },
  },
  stardew: {
    status: "paused",
    platform: "PC",
    notes: tr("Ano 2, primavera. Voltar no co-op.", "Year 2, spring. Back to co-op."),
    purchase: { store: "Steam", price: 24.99 },
  },
  deathStranding: {
    status: "dropped",
    platform: "PS5",
    purchase: { store: "PS Plus", subscription: true },
  },
  witcher3: { status: "backlog", purchase: { store: "Steam", price: 15.99, daysAgo: 70 } },
  rdr2: { status: "backlog", purchase: { store: "Steam", price: 74.99, daysAgo: 12 } },
  sekiro: { status: "backlog" },
  chronoTrigger: { status: "backlog" },
  hades2: { status: "backlog", purchase: { store: "Steam", price: 72.99, daysAgo: 5 } },
  metroidPrime4: { status: "wishlist" },
  gta6: { status: "wishlist" },
};

// ---------------------------------------------------------------------------
// Avaliações guiadas (notas 1–7 na ordem dos critérios, sem o social) e a nota de coração

interface RatingSpec {
  preset: RatingPreset;
  /** controls, goals, feedback, challenge, audiovisual, technical, mastery, curiosity,
   * immersion, autonomy, meaning, narrative. */
  scores: [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  enjoyment: number;
  review?: string;
}

const SCORED = [
  "controls",
  "goals",
  "feedback",
  "challenge",
  "audiovisual",
  "technical",
  "mastery",
  "curiosity",
  "immersion",
  "autonomy",
  "meaning",
  "narrative",
] as const;

const DEMO_RATINGS: Partial<Record<GameKey, RatingSpec>> = {
  hades: {
    preset: "platformer",
    scores: [7, 6, 7, 7, 7, 7, 7, 7, 6, 6, 6, 6],
    enjoyment: 10,
    review: tr(
      "A melhor run é sempre a próxima. Cada morte conta um pouco mais da história.",
      "The best run is always the next one. Every death tells a bit more of the story.",
    ),
  },
  celeste: { preset: "platformer", scores: [7, 6, 6, 7, 6, 7, 7, 6, 6, 3, 7, 6], enjoyment: 9 },
  hollowKnight: {
    preset: "platformer",
    scores: [6, 5, 7, 6, 7, 6, 6, 7, 7, 5, 6, 4],
    enjoyment: 9,
  },
  outerWilds: {
    preset: "default",
    scores: [4, 5, 6, 5, 6, 6, 5, 7, 7, 7, 7, 7],
    enjoyment: 10,
    review: tr(
      "Nenhum jogo me deixou tão curioso. Vou lembrar desse final por muito tempo.",
      "No game ever made me this curious. I'll remember that ending for a long time.",
    ),
  },
  discoElysium: { preset: "rpg", scores: [5, 5, 5, 4, 6, 6, 5, 7, 7, 7, 7, 7], enjoyment: 9 },
  zeldaTotk: { preset: "default", scores: [6, 5, 6, 5, 6, 4, 6, 7, 6, 7, 5, 4], enjoyment: 8 },
  // Abandonado: a calculada fica bem acima do coração (o resumo avisa da divergência).
  deathStranding: { preset: "default", scores: [5, 5, 5, 4, 7, 6, 4, 3, 4, 4, 3, 5], enjoyment: 4 },
};

function demoScores(spec: RatingSpec): RatingScores {
  return { ...Object.fromEntries(SCORED.map((id, i) => [id, spec.scores[i]])), social: null };
}

function demoRating(spec: RatingSpec) {
  return computeRating({
    scores: demoScores(spec),
    weights: presetWeights(spec.preset),
    enjoyment: spec.enjoyment,
    mode: "blend",
    blendWeight: BLEND_WEIGHT.default,
  });
}

// ---------------------------------------------------------------------------
// Sessões

const sessions: (Omit<NewPlaySession, "gameId" | "userId"> & { game: GameKey })[] = [];

/**
 * Sessão encerrada; as de timer ganham início/fim à noite (ou à tarde no fim de semana), ou no
 * horário `at`. A divisão na meia-noite (`nextDayMinutes`) é calculada no fim do seed.
 */
function addSession(
  game: GameKey,
  playedOn: string,
  minutes: number,
  source: SessionSource,
  at?: string,
) {
  const weekend = [0, 6].includes(new Date(`${playedOn}T12:00:00Z`).getUTCDay());
  if (source !== "timer") {
    sessions.push({ game, playedOn, minutes, source });
    return;
  }
  const time =
    at ??
    `${String(weekend ? between(13, 16) : between(19, 21)).padStart(2, "0")}:${String(between(0, 11) * 5).padStart(2, "0")}`;
  const start = zonedToInstant(playedOn, time, TZ);
  const end = new Date(start.getTime() + minutes * 60_000);
  sessions.push({
    game,
    playedOn,
    minutes,
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    source,
  });
}

/** Sessões diárias seguidas, terminando em `lastDay`, até somar `totalMinutes`. */
function addRun(game: GameKey, lastDay: string, totalMinutes: number): string {
  let day = lastDay;
  let left = totalMinutes;
  while (left > 0) {
    if (rand() < 0.75) {
      const minutes = Math.min(left, roundTo5(between(50, 180)));
      addSession(game, day, minutes, rand() < 0.5 ? "timer" : "manual");
      left -= minutes;
    }
    day = addDays(day, -1);
  }
  return addDays(day, 1);
}

const mainMinutes = (key: GameKey) => (GAMES[key][5] ?? 0) / 60;

// Jogos em andamento: últimas 10 semanas, com uma ofensiva de 12 dias até ontem (hoje o
// timer está rodando) e, antes dela, um dia de folga.
const STREAK_DAYS = 12;
const WINDOW_DAYS = 70;
/** Progresso (da história) que cada jogo em andamento deve atingir até hoje. */
const playingTargets: [GameKey, number][] = [
  ["eldenRing", 0.72],
  ["persona5", 0.35],
  ["clairObscur", 0.55],
  ["silksong", 0.45],
  ["bg3", 0.12],
];
const remaining = new Map(playingTargets.map(([key, target]) => [key, mainMinutes(key) * target]));
const firstPlayed = new Map<GameKey, string>();

/** Sorteia um jogo em andamento com chance proporcional ao que falta para a meta dele. */
function pickPlaying(): GameKey {
  const weights = playingTargets.map(([key]) => Math.max(remaining.get(key)!, 30));
  let r = rand() * weights.reduce((sum, w) => sum + w, 0);
  for (const [i, [key]] of playingTargets.entries()) {
    if ((r -= weights[i]!) < 0) return key;
  }
  return playingTargets[0]![0];
}

for (let ago = WINDOW_DAYS; ago >= 1; ago--) {
  const day = addDays(today, -ago);
  const inStreak = ago <= STREAK_DAYS;
  if (ago === STREAK_DAYS + 1) continue;
  if (!inStreak && rand() < 0.3) continue;

  const weekend = [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());
  const total = weekend ? between(120, 300) : between(40, 150);
  const parts = total > 100 && rand() < 0.5 ? 2 : 1;
  for (let i = 0; i < parts; i++) {
    const game = pickPlaying();
    if (!firstPlayed.has(game)) firstPlayed.set(game, day);
    // Algumas sessões registradas pelo Claude (MCP), o resto pelo timer ou à mão.
    const source = rand() < 0.1 ? "mcp" : rand() < 0.75 ? "timer" : "manual";
    const minutes = roundTo5(total / parts);
    remaining.set(game, remaining.get(game)! - minutes);
    addSession(game, day, minutes, source);
  }
}

// Viradas da meia-noite dentro da ofensiva: a parte depois dela conta no dia seguinte (uma longa
// e uma curta, 23:50–00:20, que dá 10 min num dia e 20 no outro).
addSession("eldenRing", addDays(today, -3), 135, "timer", "23:20");
addSession("persona5", addDays(today, -6), 30, "timer", "23:50");

// Zerados: um atrás do outro antes da janela, do mais recente (Hades) ao mais antigo.
const finishedDates = new Map<GameKey, { startedAt: string; finishedAt: string }>();
let cursor = addDays(today, -(WINDOW_DAYS + 4));
for (const key of [
  "hades",
  "celeste",
  "hollowKnight",
  "outerWilds",
  "discoElysium",
  "zeldaTotk",
] as const) {
  const finishedAt = cursor;
  const startedAt = addRun(key, finishedAt, roundTo5(mainMinutes(key) * (1.05 + rand() * 0.3)));
  finishedDates.set(key, { startedAt, finishedAt });
  cursor = addDays(startedAt, -between(3, 12));
}

// Pausado e abandonado: um pouco de tempo jogado lá atrás.
const stardewStart = addRun("stardew", addDays(today, -160), 960);
const deathStrandingStart = addRun("deathStranding", addDays(today, -110), 420);

// ---------------------------------------------------------------------------
// Grava

rmSync(path, { force: true });
rmSync(`${path}-wal`, { force: true });
rmSync(`${path}-shm`, { force: true });
const db = createDb(path);
runMigrations(db);

db.transaction((tx) => {
  const gameIds = new Map<GameKey, number>();
  for (const [key, row] of Object.entries(GAMES) as [GameKey, GameRow][]) {
    const [
      igdbId,
      name,
      slug,
      coverImageId,
      releaseYear,
      main,
      extra,
      complete,
      platforms,
      genres,
    ] = row;
    const values: NewGame = {
      igdbId,
      name,
      slug,
      coverImageId,
      releaseYear,
      platforms,
      genres,
      ttbMainSec: main,
      ttbExtraSec: extra,
      ttbCompleteSec: complete,
      ttbSource: (main ?? extra ?? complete) ? "igdb" : null,
      syncedAt: now.toISOString(),
    };
    gameIds.set(key, tx.insert(games).values(values).returning({ id: games.id }).get().id);
  }
  seedDemoMeta(tx);

  const startedAtOf: Partial<Record<GameKey, string>> = {
    ...Object.fromEntries(firstPlayed),
    stardew: stardewStart,
    deathStranding: deathStrandingStart,
  };
  for (const [key, spec] of Object.entries(LIBRARY) as [GameKey, EntrySpec][]) {
    const dates = finishedDates.get(key);
    const startedAt = dates?.startedAt ?? startedAtOf[key] ?? null;
    const { purchase } = spec;
    const acquiredOn = purchase
      ? purchase.daysAgo !== undefined || !startedAt
        ? addDays(today, -(purchase.daysAgo ?? 30))
        : addDays(startedAt, -between(1, 20))
      : null;
    const entry: NewLibraryEntry = {
      userId: OWNER_ID,
      gameId: gameIds.get(key)!,
      status: spec.status,
      platformPlayed: spec.platform ?? null,
      emulatedOn: spec.emulatedOn ?? null,
      startedAt,
      finishedAt: spec.status === "finished" ? (dates?.finishedAt ?? null) : null,
      rating: DEMO_RATINGS[key] ? demoRating(DEMO_RATINGS[key]).final : null,
      notes: spec.notes ?? null,
      priorMinutes: (spec.priorHours ?? 0) * 60,
      acquiredOn,
      pricePaidCents: purchase?.price === undefined ? null : Math.round(purchase.price * 100),
      store: purchase?.store ?? null,
      viaSubscription: purchase?.subscription ?? false,
      progressGoal: spec.goal ?? null,
    };
    tx.insert(libraryEntries).values(entry).run();
  }

  // "Onde parei": a nota da última sessão de alguns jogos em andamento.
  const lastNotes: Partial<Record<GameKey, string>> = {
    eldenRing: tr("Castelo Tempestade, antes da Margit", "Stormveil Castle, before Margit"),
    persona5: tr("Palácio 3, na sala do cofre", "Palace 3, in the vault room"),
    bg3: tr("Ato 2, Torres da Lua", "Act 2, Moonrise Towers"),
    stardew: tr("Primavera do ano 2, falta o galinheiro", "Spring of year 2, still need the coop"),
  };
  for (const [game, note] of Object.entries(lastNotes) as [GameKey, string][]) {
    const last = sessions
      .filter((session) => session.game === game)
      .reduce((a, b) => (b.playedOn >= a.playedOn ? b : a));
    last.note = note;
  }
  for (const { game, ...session } of sessions) {
    tx.insert(playSessions)
      .values({ ...session, userId: OWNER_ID, gameId: gameIds.get(game)! })
      .run();
  }

  // Conclusões: a história de cada zerado na data em que terminou, mais um 100% (Hades) e um
  // replay em outro ano (Hollow Knight, zerado pela primeira vez uns 13 meses antes).
  const extraCompletions: [GameKey, CompletionType, string][] = [
    ["hades", "full", addDays(finishedDates.get("hades")!.finishedAt, 18)],
    ["hollowKnight", "main", addDays(finishedDates.get("hollowKnight")!.finishedAt, -400)],
  ];
  for (const [key, { finishedAt }] of finishedDates) {
    extraCompletions.push([key, "main", finishedAt]);
  }
  for (const [key, type, completedOn] of extraCompletions) {
    tx.insert(completions)
      .values({ userId: OWNER_ID, gameId: gameIds.get(key)!, type, completedOn })
      .run();
  }

  // Objetivos: Celeste em pós-jogo, o 100% do Hades e as sementes Korok do Zelda.
  const demoObjectives: [GameKey, string, number, number][] = [
    ["celeste", tr("Lados B de todos os capítulos", "B-sides of every chapter"), 8, 3],
    ["celeste", tr("Morangos", "Strawberries"), 175, 142],
    ["celeste", tr("Corações de cristal", "Crystal hearts"), 8, 8],
    ["celeste", tr("Capítulo 9: Adeus", "Chapter 9: Farewell"), 1, 0],
    ["hades", tr("Todas as armas infernais", "All Infernal Arms"), 6, 6],
    ["hades", tr("Epílogo", "Epilogue"), 1, 1],
    ["zeldaTotk", tr("Sementes Korok", "Korok seeds"), 1000, 412],
    ["zeldaTotk", tr("Todos os santuários", "All shrines"), 152, 152],
  ];
  for (const [index, [key, title, target, progress]] of demoObjectives.entries()) {
    tx.insert(objectives)
      .values({
        userId: OWNER_ID,
        gameId: gameIds.get(key)!,
        title,
        target,
        progress,
        unlockedAt: progress >= target ? now.toISOString() : null,
        sortOrder: index,
      })
      .run();
  }

  // Avaliações: um dia depois de zerar (ou de abandonar, no Death Stranding).
  for (const [key, spec] of Object.entries(DEMO_RATINGS) as [GameKey, RatingSpec][]) {
    const computed = demoRating(spec);
    const ratedOn = addDays(finishedDates.get(key)?.finishedAt ?? addDays(today, -20), 1);
    const createdAt = zonedToInstant(ratedOn, "21:30", TZ).toISOString();
    tx.insert(ratings)
      .values({
        userId: OWNER_ID,
        gameId: gameIds.get(key)!,
        scores: demoScores(spec),
        weights: presetWeights(spec.preset),
        preset: spec.preset,
        enjoyment: spec.enjoyment,
        weighted: computed.weighted,
        final: computed.final,
        mode: "blend",
        review: spec.review ?? null,
        createdAt,
        updatedAt: createdAt,
      })
      .run();
  }

  // Timer rodando há 47 minutos no Elden Ring.
  const timerStart = new Date(now.getTime() - 47 * 60_000);
  tx.insert(playSessions)
    .values({
      userId: OWNER_ID,
      gameId: gameIds.get("eldenRing")!,
      playedOn: zonedParts(timerStart, TZ).date,
      startedAt: timerStart.toISOString(),
      source: "timer",
    })
    .run();
});
// Conquistas: a lista real do Celeste (Steam), ligada ao jogo, com as mais comuns (pelo menos
// 25% dos jogadores) desbloqueadas nos últimos dois meses, como quem está no pós-jogo.
for (const { game, set } of demoAchievements as { game: GameKey; set: FetchedAchievementSet }[]) {
  const saved = saveSet(db, set, now);
  const gameId = db
    .select({ id: games.id })
    .from(games)
    .where(eq(games.igdbId, GAMES[game][0]))
    .get()!.id;
  db.insert(userAchievementSets).values({ userId: OWNER_ID, gameId, setId: saved.id }).run();
  const common = db
    .select({ id: achievements.id, rarity: achievements.rarity })
    .from(achievements)
    .where(eq(achievements.setId, saved.id))
    .all()
    .filter((a) => (a.rarity ?? 0) >= 25);
  for (const a of common) {
    const unlockedAt = new Date(now.getTime() - between(1, 60) * 24 * 60 * 60_000);
    db.insert(achievementUnlocks)
      .values({ userId: OWNER_ID, achievementId: a.id, unlockedAt: unlockedAt.toISOString() })
      .run();
  }
}

// Todos os temas oficiais (e os sons deles) já comprados, para testar qualquer um sem a loja:
// inclusive os sazonais fora da época.
for (const itemId of officialThemeIds) {
  grantItemIn(
    db,
    { actor: "job", userId: OWNER_ID, now },
    OWNER_ID,
    { kind: "theme", itemId },
    "grant",
  );
}

const friends = seedDemoFriends(db, { today, now, tz: TZ });
if (LOCALE !== "pt-BR") {
  // O dono vem das migrations como "Dono".
  db.update(user).set({ name: "Owner" }).where(eq(user.id, OWNER_ID)).run();
  for (const { id } of db.select({ id: user.id }).from(user).all()) {
    setKv(db, `settings:${id}`, JSON.stringify({ locale: LOCALE }));
  }
}
// As sessões entraram direto no banco: reparte as que atravessaram a meia-noite.
const crossedMidnight = splitSessionsAtMidnight(db, TZ);

// Valem 24h; depois disso, com credenciais do IGDB, o servidor troca pelas listas de hoje.
for (const key of feedKeys) {
  saveFeedSnapshot(db, key, (demoFeeds as Record<FeedKey, FeedGame[]>)[key], now);
}
for (const page of demoGamePages as IgdbGamePage[]) {
  saveGamePage(db, page, now);
}
db.$client.close();

const totalHours = Math.round(sessions.reduce((sum, s) => sum + (s.minutes ?? 0), 0) / 60);
console.log(
  `Banco de demonstração em ${path}: ${Object.keys(GAMES).length} jogos, ` +
    `${sessions.length} sessões (~${totalHours}h, ${crossedMidnight} passando da meia-noite), ` +
    `ofensiva de ${STREAK_DAYS} dias, timer rodando e ${officialThemeIds.length} temas.`,
);
console.log("Entre com o ZEROMETRO_TOKEN do .env para ver os dados.");
console.log(`Amigos no grupo: ${friends.join(", ")} (senha: ${DEMO_PASSWORD}).`);
