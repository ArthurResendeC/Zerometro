// Teste manual contra a PSN real (issue #12): `mise run psn:smoke [-- <onlineId>] [-- --save]`.
// Usa PSN_NPSSO do .env (o cookie `npsso` de https://ca.account.sony.com/api/v1/ssocookie, depois
// de entrar no playstation.com). O NPSSO vale como a senha: só no .env, nunca no repo.
//
// Sem argumento: a conta do próprio NPSSO ("me"). Com um onlineId (PSN ID de um amigo): testa o
// caminho do app com vários usuários, em que a credencial do servidor lê o perfil de outra
// pessoa (funciona se a privacidade dela deixar: troféus e jogos visíveis).
// --save grava tudo em data/psn/capture-<onlineId>.json (fora do git), e a seed `psn:demo` usa.
// --trophies N: quantos jogos trazem a lista completa de troféus (padrão: 5; com --save, todos).
// Com --save, as listas que não mudaram desde a captura anterior são reaproveitadas.
import { existsSync, mkdirSync } from "node:fs";
import {
  exchangeAccessCodeForAuthTokens,
  exchangeNpssoForAccessCode,
  exchangeRefreshTokenForAuthTokens,
  getProfileFromUserName,
  getTitleTrophies,
  getUserPlayedGames,
  getUserTitles,
  getUserTrophiesEarnedForTitle,
  getUserTrophiesForSpecificTitle,
  getUserTrophyProfileSummary,
} from "psn-api";
import { createIgdbClient, createMemoryTokenStore } from "../src/server/services/igdb/client";
import {
  durationToMinutes,
  hours,
  isApp,
  platformOf,
  type PsnCapture,
  serviceToPurchase,
} from "./psn-map";

const args = process.argv.slice(2);
const save = args.includes("--save");
const trophiesIdx = args.indexOf("--trophies");
const trophyLimit = trophiesIdx === -1 ? (save ? Infinity : 5) : Number(args[trophiesIdx + 1] ?? 5);
const target =
  args.find((a, i) => !a.startsWith("--") && (trophiesIdx === -1 || i !== trophiesIdx + 1)) ?? "me";
const lang = { headerOverrides: { "Accept-Language": "pt-BR" } };

const npsso = process.env.PSN_NPSSO?.trim();
if (!npsso) {
  console.error(
    "Falta PSN_NPSSO no .env.\n" +
      "1. Entre em https://www.playstation.com\n" +
      "2. Abra https://ca.account.sony.com/api/v1/ssocookie e copie o valor de `npsso` (64 caracteres)\n" +
      "3. echo 'PSN_NPSSO=<valor>' >> .env",
  );
  process.exit(1);
}

const step = (title: string) =>
  console.log(`\n── ${title} ${"─".repeat(Math.max(0, 70 - title.length))}`);
const ago = (iso: string) => `${Math.round((Date.now() - Date.parse(iso)) / 86_400_000)}d atrás`;

// 1. Autenticação ------------------------------------------------------------------------------
step("Autenticação: NPSSO → access code → tokens");
const code = await exchangeNpssoForAccessCode(npsso).catch(() => {
  console.error(
    "A Sony recusou o NPSSO (inválido ou vencido). Entre de novo no playstation.com e copie um novo.",
  );
  process.exit(1);
});
const tokens = await exchangeAccessCodeForAuthTokens(code);
const auth = { accessToken: tokens.accessToken };
console.log(`access token: vale ${Math.round(tokens.expiresIn / 60)} min`);
console.log(
  `refresh token: vale ${Math.round(tokens.refreshTokenExpiresIn / 86_400)} dias (é o que o servidor guardaria)`,
);
const refreshed = await exchangeRefreshTokenForAuthTokens(tokens.refreshToken);
console.log(`refresh → access token novo: ok (vale ${Math.round(refreshed.expiresIn / 60)} min)`);

// 2. Perfil ------------------------------------------------------------------------------------
step(`Perfil (${target})`);
let accountId = "me";
let profile: PsnCapture["profile"];
if (target === "me") {
  const summary = await getUserTrophyProfileSummary(auth, "me");
  accountId = summary.accountId;
  profile = {
    onlineId: "me",
    accountId,
    avatarUrl: null,
    plus: false,
    trophyLevel: Number(summary.trophyLevel),
  };
  console.log(`accountId ${accountId} · nível de troféus ${summary.trophyLevel}`);
  console.log(`troféus: ${JSON.stringify(summary.earnedTrophies)}`);
} else {
  const { profile: p } = await getProfileFromUserName(auth, target);
  accountId = p.accountId;
  profile = {
    onlineId: p.onlineId,
    accountId,
    avatarUrl: p.avatarUrls.at(-1)?.avatarUrl ?? null,
    plus: p.plus === 1,
    trophyLevel: p.trophySummary.level,
  };
  console.log(`${p.onlineId} · accountId ${accountId} · PS Plus: ${p.plus ? "sim" : "não"}`);
  console.log(`nível ${p.trophySummary.level} · ${JSON.stringify(p.trophySummary.earnedTrophies)}`);
}

// 3. Jogos com tempo jogado --------------------------------------------------------------------
step("Jogos jogados (getUserPlayedGames): é daqui que vem o tempo");
const played: PsnCapture["playedGames"] = [];
try {
  for (let offset = 0; ; offset += 200) {
    // oxlint-disable-next-line no-await-in-loop
    const page = await getUserPlayedGames(auth, accountId, { limit: 200, offset });
    played.push(...page.titles);
    if (played.length >= page.totalItemCount || page.titles.length === 0) break;
  }
} catch (error) {
  console.log(`ERRO (privacidade? "Jogos que você joga" precisa estar visível): ${String(error)}`);
}
const totalMin = played.reduce((sum, g) => sum + durationToMinutes(g.playDuration), 0);
console.log(`${played.length} jogos · ${hours(totalMin)} no total`);
for (const g of played.slice(0, 12)) {
  const buy = serviceToPurchase(g.service);
  console.log(
    `  ${hours(durationToMinutes(g.playDuration)).padStart(8)}  ${g.name.slice(0, 38).padEnd(38)} ` +
      `${(platformOf(g) ?? g.category).padEnd(5)} ${g.titleId}  concept ${g.concept.id}` +
      `  ${buy.store ?? "—"}  ·  últ. ${ago(g.lastPlayedDateTime)} · ${g.playCount}x`,
  );
}
if (played[0]) {
  console.log("\nUm item cru (sem `media`/`concept.media`, que são só imagens):");
  const { media: _m, concept, ...rest } = played[0];
  console.log(JSON.stringify({ ...rest, concept: { ...concept, media: "…" } }, null, 2));
}

// 4. Troféus por jogo --------------------------------------------------------------------------
step("Listas de troféus (getUserTitles)");
let trophyTitles: PsnCapture["trophyTitles"] = [];
try {
  trophyTitles = (await getUserTitles(auth, accountId, { limit: 800 })).trophyTitles;
} catch (error) {
  console.log(`ERRO (privacidade? "Troféus" precisa estar visível): ${String(error)}`);
}
console.log(`${trophyTitles.length} listas`);
for (const t of trophyTitles.slice(0, 8)) {
  const e = t.earnedTrophies;
  console.log(
    `  ${String(t.progress).padStart(3)}%  ${t.trophyTitleName.slice(0, 40).padEnd(40)} ` +
      `${t.trophyTitlePlatform.padEnd(8)} ${t.npCommunicationId}  P${e.platinum} G${e.gold} S${e.silver} B${e.bronze}`,
  );
}

// 5. Ligar jogo (titleId) ↔ lista de troféus (npCommunicationId) --------------------------------
step("Jogo ↔ lista de troféus (getUserTrophiesForSpecificTitle, 5 por chamada)");
const titleLinks: Record<string, string> = {};
// Todos menos os apps: metade dos jogos vem com category "unknown".
const withTrophies = played.filter((g) => !isApp(g));
for (let i = 0; i < withTrophies.length; i += 5) {
  const ids = withTrophies.slice(i, i + 5).map((g) => g.titleId);
  try {
    // oxlint-disable-next-line no-await-in-loop
    const res = await getUserTrophiesForSpecificTitle(auth, accountId, {
      npTitleIds: ids.join(","),
    });
    for (const t of res.titles) {
      const set = t.trophyTitles[0];
      if (set) titleLinks[t.npTitleId] = set.npCommunicationId;
    }
  } catch (error) {
    console.log(`  ${ids.join(",")}: ${String(error)}`);
  }
}
console.log(`${Object.keys(titleLinks).length} de ${withTrophies.length} ligados`);

// 6. Listas completas -------------------------------------------------------------------------
// Pela lista de troféus da conta (getUserTitles), não pelo link com o jogo: assim vêm todas,
// inclusive as dos jogos que a PSN não ligou ao titleId (a seed casa essas pelo nome).
const captureFile = `data/psn/capture-${target}.json`;
const previous: PsnCapture | null =
  save && existsSync(captureFile) ? ((await Bun.file(captureFile).json()) as PsnCapture) : null;
const toFetch = trophyTitles.slice(0, trophyLimit);
step(`Listas completas de troféus (${toFetch.length} de ${trophyTitles.length})`);
const trophySets: PsnCapture["trophySets"] = {};
const counts = { fetched: 0, reused: 0, failed: 0 };
for (const title of toFetch) {
  const comm = title.npCommunicationId;
  // Nada mudou desde a captura anterior (a PSN atualiza a data a cada troféu): reaproveita.
  const old = previous?.trophySets[comm];
  if (old && previous && title.lastUpdatedDateTime <= previous.capturedAt) {
    trophySets[comm] = old;
    counts.reused++;
    continue;
  }
  const { npServiceName } = title;
  try {
    // oxlint-disable-next-line no-await-in-loop
    const [defs, earned] = await Promise.all([
      getTitleTrophies(auth, comm, "all", { npServiceName, ...lang }),
      getUserTrophiesEarnedForTitle(auth, accountId, comm, "all", { npServiceName, ...lang }),
    ]);
    trophySets[comm] = { npServiceName, definitions: defs.trophies, earned: earned.trophies };
    counts.fetched++;
    if (counts.fetched === 1) {
      const sample = defs.trophies.find((t) => !t.trophyHidden);
      const mine = earned.trophies.find((t) => t.trophyId === sample?.trophyId);
      console.log(`Um troféu cru (${title.trophyTitleName}, definição + desbloqueio):`);
      console.log(JSON.stringify({ ...sample, ...mine }, null, 2));
    }
  } catch (error) {
    counts.failed++;
    console.log(`  ${title.trophyTitleName}: ${String(error)}`);
    // Muitas falhas seguidas: provavelmente o limite da Sony. Para e grava o que já veio.
    if (counts.failed >= 5) {
      console.log("  Parando: falhas demais (limite de requisições?). Rode de novo mais tarde.");
      break;
    }
  }
  const done = counts.fetched + counts.reused + counts.failed;
  if (done % 25 === 0) console.log(`  ${done}/${toFetch.length}…`);
  // oxlint-disable-next-line no-await-in-loop
  await Bun.sleep(200); // sem pressa: o limite da API não é documentado
}
console.log(
  `${counts.fetched} baixadas, ${counts.reused} reaproveitadas da captura anterior, ${counts.failed} com erro`,
);

// 7. IGDB pelo concept id ----------------------------------------------------------------------
step("IGDB: casar pelo concept id (external_games, fonte 36 = PlayStation Store)");
const { IGDB_CLIENT_ID: clientId, IGDB_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.log("Sem IGDB_CLIENT_ID/SECRET: pulando.");
} else if (played.length > 0) {
  const igdb = createIgdbClient({ clientId, clientSecret, tokenStore: createMemoryTokenStore() });
  const concepts = [...new Set(played.map((g) => String(g.concept.id)))];
  const found = new Map<string, { game: number; name: string }>();
  for (let i = 0; i < concepts.length; i += 200) {
    const uids = concepts.slice(i, i + 200).map((c) => `"${c}"`);
    // oxlint-disable-next-line no-await-in-loop
    const rows = await igdb.query<{ uid: string; game: number; name: string }[]>(
      "external_games",
      `fields uid, game, name; where external_game_source = 36 & uid = (${uids.join(",")}); limit 500;`,
    );
    for (const r of rows) found.set(r.uid, r);
  }
  console.log(`${found.size} de ${concepts.length} conceitos com jogo no IGDB`);
  for (const g of played.filter((p) => !found.has(String(p.concept.id))).slice(0, 10)) {
    console.log(`  sem match (iria para busca por nome): ${g.name} (concept ${g.concept.id})`);
  }
}

if (save) {
  mkdirSync("data/psn", { recursive: true });
  const capture: PsnCapture = {
    capturedAt: new Date().toISOString(),
    profile,
    playedGames: played,
    trophyTitles,
    titleLinks,
    trophySets,
  };
  await Bun.write(captureFile, JSON.stringify(capture, null, 2));
  console.log(`\nGravado em ${captureFile} (dados pessoais: fica fora do git).`);
}
