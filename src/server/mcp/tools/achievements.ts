import type { McpServer } from "@modelcontextprotocol/server";
import type { Locale } from "../../../shared/i18n";
import { z } from "zod";
import {
  type AchievementItem,
  type AchievementWriteResult,
  achievementSourceSchema,
} from "../../../shared/achievements";
import { isoDateSchema } from "../../../shared/dates";
import {
  findSetCandidates,
  linkSet,
  listGameAchievements,
  resolveAchievement,
  setAchievementUnlocked,
} from "../../services/achievements";
import { resolveLibraryGame } from "../../services/library";
import { gameRefSchema, readOnly, setSummary, type ToolContext, write } from "../lib";
import { mcpText } from "../lib";

export function registerAchievementsTools(
  server: McpServer,
  { deps, ctx, run, locale }: ToolContext,
) {
  server.registerTool(
    "list_achievements",
    {
      title: "Conquistas de um jogo",
      description:
        "Lista as conquistas das listas da Steam/RetroAchievements que o jogo segue, com ids, se já foram desbloqueadas, raridade (% dos jogadores) e pontos (RA). Secretas ainda trancadas vêm sem nome e descrição: não revele, a menos que o usuário peça. Se o jogo não segue nenhuma lista, use link_achievement_set.",
      inputSchema: z.object({
        game: gameRefSchema,
        filter: z
          .enum(["all", "missing", "unlocked"])
          .optional()
          .describe("missing = faltando; unlocked = desbloqueadas (padrão: all)"),
        reveal_secrets: z
          .boolean()
          .optional()
          .describe("true só se o usuário pedir spoiler das conquistas secretas"),
      }),
      annotations: readOnly,
    },
    ({ game, filter = "all", reveal_secrets }) =>
      run(() => {
        const scope = ctx();
        const item = resolveLibraryGame(scope, game);
        const data = listGameAchievements(scope, deps.achievements, item.gameId);
        return {
          gameId: item.gameId,
          name: item.name,
          summary: data.summary,
          sets: data.sets.map((set) => ({
            ...setSummary(set, locale),
            achievements: set.achievements
              .filter((a) => matchesFilter(a, filter))
              .map((a) => achievementSummary(a, reveal_secrets === true)),
          })),
          ...(data.sets.length === 0 && {
            hint: mcpText(locale)("achievements.noListHint"),
          }),
        };
      }),
  );

  server.registerTool(
    "link_achievement_set",
    {
      title: "Ligar lista de conquistas",
      description:
        "Liga ao jogo a lista de conquistas da Steam ou do RetroAchievements. Sem external_id: na Steam liga a do appid que o IGDB conhece; no RA (ou se a Steam não tiver), só devolve as sugestões (busca pelo nome nos consoles do jogo) para o usuário escolher. Com external_id (id ou URL da loja/página do RA), liga essa.",
      inputSchema: z.object({
        game: gameRefSchema,
        source: achievementSourceSchema.describe("steam ou retroachievements"),
        external_id: z
          .string()
          .trim()
          .min(1)
          .max(300)
          .optional()
          .describe("Id ou URL do jogo na fonte (ex.: 504230 ou retroachievements.org/game/1446)"),
        search: z
          .string()
          .trim()
          .min(2)
          .max(100)
          .optional()
          .describe("Outro nome para buscar no RA"),
      }),
      annotations: { ...write, openWorldHint: true },
    },
    ({ game, source, external_id, search }) =>
      run(async () => {
        const scope = ctx();
        const item = resolveLibraryGame(scope, game);
        let id = external_id;
        if (!id) {
          const found = await findSetCandidates(scope, deps.achievements, deps.igdb, item.gameId, {
            ...(search && { q: search }),
          });
          const steam = found.candidates.find((c) => c.source === "steam");
          if (source === "steam" && steam) {
            id = steam.externalId;
          } else {
            return {
              linked: false,
              candidates: found.candidates
                .filter((c) => c.source === source)
                .map(
                  ({ externalId, title, platform, achievementsCount, points, subset, linked }) => ({
                    externalId,
                    title,
                    platform,
                    achievementsCount,
                    points,
                    subset,
                    linked,
                  }),
                ),
              errors: found.errors,
              message: mcpText(locale)("achievements.nothingLinked", {
                source: mcpText(locale)(`source.${source}`),
              }),
            };
          }
        }
        const result = await linkSet(scope, deps.achievements, item.gameId, { source, id });
        return {
          linked: true,
          summary: result.summary,
          sets: result.sets.map((x) => setSummary(x, locale)),
        };
      }),
  );

  server.registerTool(
    "set_achievement",
    {
      title: "Marcar conquista",
      description:
        'Marca (ou desmarca, com unlocked: false) uma conquista das listas do jogo, pelo id (em list_achievements) ou pelo nome aproximado ("peguei a conquista Farewell do Celeste"). Nome ambíguo devolve as opções. Se a resposta trouxer suggestFullCompletion, pergunte se quer marcar o jogo como 100% (mark_completed com full).',
      inputSchema: z.object({
        game: gameRefSchema,
        achievement: z
          .union([z.number().int().positive(), z.string().trim().min(1).max(200)])
          .describe("Id da conquista ou parte do nome"),
        unlocked: z.boolean().default(true),
        date: isoDateSchema.optional().describe("Dia em que desbloqueou (padrão: agora)"),
      }),
      annotations: write,
    },
    ({ game, achievement, unlocked, date }) =>
      run(() => {
        const scope = ctx();
        const item = resolveLibraryGame(scope, game);
        const target = resolveAchievement(scope, deps.achievements, item.gameId, achievement);
        const result = setAchievementUnlocked(scope, deps.achievements, item.gameId, target.id, {
          unlocked,
          ...(date && { unlockedOn: date }),
        });
        return achievementWritten(result, locale);
      }),
  );
}

function matchesFilter(a: AchievementItem, filter: "all" | "missing" | "unlocked") {
  return filter === "all" || (filter === "unlocked") === (a.unlockedAt !== null);
}

/** Secreta ainda trancada vai sem nome e descrição (spoiler), a menos que peçam. */
function achievementSummary(a: AchievementItem, revealSecrets = true) {
  const hide = a.hidden && !a.unlockedAt && !revealSecrets;
  return {
    id: a.id,
    title: hide ? null : a.title,
    description: hide ? null : a.description,
    secret: a.hidden,
    unlocked: a.unlockedAt !== null,
    unlockedAt: a.unlockedAt,
    rarityPercent: a.rarity === null ? null : Math.round(a.rarity * 10) / 10,
    points: a.points,
    ...(a.removed && { removedFromSource: true }),
  };
}

function achievementWritten(result: AchievementWriteResult, locale: Locale) {
  return {
    achievements: result.achievements.map((a) => achievementSummary(a)),
    summary: result.summary,
    allDoneNow: result.allDoneNow,
    suggestFullCompletion: result.suggestFullCompletion,
    ...(result.suggestFullCompletion && {
      hint: mcpText(locale)("achievements.allDoneHint"),
    }),
  };
}
