import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { genreLabel } from "../../../shared/genres";
import { gameModeLabel } from "../../../shared/game-labels";
import {
  MIN_RATED_GAMES,
  type ProfileSection,
  profileSortSchema,
  type ProfileRow,
  sortProfileRows,
} from "../../../shared/profile";
import { type CriterionAverage } from "../../../shared/ratings";
import type { GamerPersonality, PersonalityTrait } from "../../../shared/personality";
import { getProfile } from "../../services/profile";
import { getLeaderboard, getMemberGamerProfile, getMemberProfile } from "../../services/group";
import { type GroupMemberGame, groupMetrics, groupPeriods } from "../../../shared/group";
import { criterionText, minutesToHours, readOnly, round1, type ToolContext } from "../lib";
import type { Locale } from "../../../shared/i18n";

export function registerSocialTools(server: McpServer, { ctx, run, locale }: ToolContext) {
  server.registerTool(
    "get_profile",
    {
      title: "Perfil de gamer",
      description:
        'O "meu gosto" calculado pela biblioteca inteira (sem recorte de período): desenvolvedoras favoritas (só quem desenvolveu; publishers não entram), franquias, gêneros, modos de jogo e plataformas em que joguei. Cada linha traz horas, jogos, zerados, nota média e os jogos mais jogados. personality traz a personalidade de gamer (o arquétipo que mais combina, como "Completista", "Autêntico" ou "Coruja", e até 3 traços, cada um com o fato que o explica). criteriaAverages traz a média de cada critério da avaliação guiada (imersão, narrativa, desafio…) com o número de jogos e o jogo de maior e menor nota: diz onde os jogos jogados foram bem ou mal, não o quanto eu valorizo o critério, e média de poucos jogos (games) não é representativa. Ex.: "que franquia eu mais joguei?", "de que dev eu gosto mais?", "que tipo de jogador eu sou?" (sort: "rating"). Só entram jogos com tempo jogado ou conclusão.',
      inputSchema: z.object({
        sort: profileSortSchema
          .default("minutes")
          .describe(
            `minutes = mais horas; finished = mais zerados; rating = maior nota média (só com ${MIN_RATED_GAMES}+ jogos com nota)`,
          ),
        limit: z.number().int().min(1).max(30).default(5).describe("Linhas por ranking"),
      }),
      annotations: readOnly,
    },
    ({ sort, limit }) =>
      run(() => {
        const profile = getProfile(ctx(), ctx());
        const top = (section: ProfileSection, label: (name: string) => string = (n) => n) =>
          sortProfileRows(profile[section], sort)
            .slice(0, limit)
            .map((row) => ({
              name: label(row.name),
              hours: Math.round((row.minutes / 60) * 10) / 10,
              games: row.games,
              finished: row.finished,
              avgRating: row.avgRating,
              ratedGames: row.ratedGames,
              topGames: row.topGames.map((g) => g.name),
            }));
        return {
          sort,
          gamesCounted: profile.gamesCounted,
          totalHours: Math.round((profile.totalMinutes / 60) * 10) / 10,
          developers: top("developers"),
          franchises: top("franchises"),
          genres: top("genres", (n) => genreLabel(n, locale)),
          gameModes: top("gameModes", (n) => gameModeLabel(n, locale)),
          platforms: top("platforms"),
          /** Média 1–7 de cada critério da avaliação guiada (onde os jogos se destacam). */
          criteriaAverages: profile.criteria.map((a) => criterionAverageSummary(a, locale)),
          personality: personalitySummary(profile.personality),
        };
      }),
  );

  server.registerTool(
    "get_group_leaderboard",
    {
      title: "Ranking do grupo",
      description:
        'O ranking entre os amigos desta instância (quem deixou "Aparecer no grupo" ligado) num período: horas jogadas (pelas sessões; em "all", o total da biblioteca), dias jogados, jogos zerados pela primeira vez, 100%, conquistas desbloqueadas (e a mais rara), ofensiva atual, o mais jogado e o que está jogando agora. Ex.: "quem jogou mais esse mês?", "quem zerou mais esse ano?", "quem pegou mais conquistas na semana?". isMe marca o usuário. meHidden: o usuário saiu do ranking.',
      inputSchema: z.object({
        period: z
          .enum(groupPeriods)
          .default("month")
          .describe(
            "week = semana atual (desde segunda); month = mês atual; year = ano atual; all = sempre",
          ),
        sortBy: z
          .enum(groupMetrics)
          .default("minutes")
          .describe(
            "minutes = horas; finished = zerados; achievements = conquistas; streak = ofensiva",
          ),
      }),
      annotations: readOnly,
    },
    ({ period, sortBy }) =>
      run(() => {
        const board = getLeaderboard(ctx(), period);
        return {
          period,
          from: board.from,
          to: board.to,
          meHidden: board.meHidden,
          ranking: board.members
            .toSorted((a, b) => b[sortBy] - a[sortBy])
            .map((m, i) => ({
              position: i + 1,
              name: m.name,
              handle: m.handle,
              isMe: m.isMe,
              hours: minutesToHours(m.minutes),
              playedDays: m.playedDays,
              finished: m.finished,
              fullCompletions: m.fullCompletions,
              achievements: m.achievements,
              rarestAchievement: m.rarestAchievement
                ? `${m.rarestAchievement.title} (${m.rarestAchievement.name}, ${m.rarestAchievement.rarity}% dos jogadores)`
                : null,
              streakDays: m.streak,
              topGame: m.topGame?.name ?? null,
              playingNow: m.playingNow?.name ?? null,
              gameOfYear: m.gameOfYear?.name ?? null,
            })),
        };
      }),
  );

  server.registerTool(
    "get_friend_profile",
    {
      title: "Perfil de um amigo",
      description:
        'O perfil público de alguém do grupo, pelo @apelido (veja get_group_leaderboard): o que está jogando, as últimas conclusões, a nota de cada jogo, os totais (horas, zerados, 100%, conquistas, ofensiva) os gêneros, franquias e desenvolvedoras favoritos e a personalidade de gamer. Cada um escolhe o que compartilha: o que vier null a pessoa não mostra ao grupo (sharedSections lista o que ela mostra). Ex.: "o que a @ana anda jogando?", "o que o joao zerou por último?".',
      inputSchema: z.object({
        handle: z.string().trim().min(1).describe("@apelido do amigo (com ou sem @)"),
      }),
      annotations: readOnly,
    },
    ({ handle }) =>
      run(() => {
        const friend = handle.replace(/^@/, "").toLowerCase();
        const profile = getMemberProfile(ctx(), friend);
        const gamer = getMemberGamerProfile(ctx(), friend);
        const totals = (t: NonNullable<typeof profile.totals>) => {
          const { minutes, ...rest } = t;
          return { ...rest, hours: minutesToHours(minutes) };
        };
        return {
          name: profile.member.name,
          handle: profile.member.handle,
          playingNow: profile.playingNow?.name ?? null,
          sharedSections: profile.sections,
          totals: profile.totals && totals(profile.totals),
          playing: profile.playing?.map(friendGame) ?? null,
          recentlyFinished:
            profile.recentlyFinished?.map((g) => ({
              ...friendGame(g),
              type: g.type,
              completedOn: g.completedOn,
            })) ?? null,
          ratings: profile.ratings?.map((g) => ({ name: g.name, rating: g.rating })) ?? null,
          genres: friendRows(gamer.genres, (n) => genreLabel(n, locale)),
          franchises: friendRows(gamer.franchises),
          personality: gamer.personality && personalitySummary(gamer.personality),
          developers: friendRows(gamer.developers),
        };
      }),
  );
}

/** Um jogo de um amigo para o modelo. */
const friendGame = (g: GroupMemberGame) => ({
  name: g.name,
  status: g.status,
  hours: minutesToHours(g.minutesPlayed),
  completion: g.completion?.best ?? null,
  rating: g.rating,
});

/** Os 5 primeiros de um ranking de um amigo; null = a pessoa não compartilha. */
const friendRows = (list: ProfileRow[] | null, label: (name: string) => string = (n) => n) =>
  list?.slice(0, 5).map((row) => ({
    name: label(row.name),
    hours: minutesToHours(row.minutes),
    games: row.games,
  })) ?? null;

function criterionAverageSummary(a: CriterionAverage, locale: Locale) {
  return {
    criterion: a.criterion,
    label: criterionText(locale)(`${a.criterion}.label`),
    average: round1(a.average),
    games: a.count,
    best: a.best && `${a.best.name}: ${a.best.score}`,
    worst: a.worst && `${a.worst.name}: ${a.worst.score}`,
  };
}

/** A personalidade para a IA: o arquétipo principal e os traços, sem a força interna. */
function personalitySummary({ main, traits }: GamerPersonality) {
  return { main: main && traitSummary(main), traits: traits.map(traitSummary) };
}

function traitSummary({ title, description, fact }: PersonalityTrait) {
  return { title, description, fact };
}
