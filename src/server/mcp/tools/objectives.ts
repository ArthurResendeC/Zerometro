import type { McpServer } from "@modelcontextprotocol/server";
import type { Locale } from "../../../shared/i18n";
import { z } from "zod";
import {
  addObjectiveSchema,
  MAX_OBJECTIVE_TARGET,
  type ObjectiveWriteResult,
} from "../../../shared/objectives";
import { resolveLibraryGame } from "../../services/library";
import {
  addObjective,
  deleteObjective,
  getObjective,
  incrementObjective,
  listObjectives,
  setObjectiveDone,
  updateObjective,
} from "../../services/objectives";
import {
  confirmationNeeded,
  confirmSchema,
  destructive,
  gameRefSchema,
  objectiveSummary,
  readOnly,
  type ToolContext,
  write,
} from "../lib";
import { mcpText } from "../lib";

export function registerObjectivesTools(server: McpServer, { ctx, run, locale }: ToolContext) {
  server.registerTool(
    "list_objectives",
    {
      title: "Objetivos de um jogo",
      description:
        "Lista os objetivos de um jogo (checkbox ou contador, ex.: 900 sementes Korok), com ids e progresso. Use antes de update_objective para achar o id.",
      inputSchema: z.object({ game: gameRefSchema }),
      annotations: readOnly,
    },
    ({ game }) =>
      run(() => {
        const scope = ctx();
        const item = resolveLibraryGame(scope, game);
        return {
          gameId: item.gameId,
          name: item.name,
          objectives: listObjectives(scope, item.gameId).map(objectiveSummary),
          summary: item.objectives ?? { total: 0, unlocked: 0 },
        };
      }),
  );

  server.registerTool(
    "add_objective",
    {
      title: "Adicionar objetivo",
      description:
        'Cria um objetivo num jogo ("adiciona o objetivo 900 sementes Korok no BotW"): target 1 (padrão) é um checkbox; maior que 1, um contador que começa em 0.',
      inputSchema: z.object({
        game: gameRefSchema,
        title: addObjectiveSchema.shape.title.describe("Ex.: Sementes Korok"),
        target: z.number().int().min(1).max(MAX_OBJECTIVE_TARGET).optional(),
        description: z.string().trim().max(500).optional(),
      }),
      annotations: write,
    },
    ({ game, title, target, description }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        return objectiveWritten(
          addObjective(scope, gameId, { title, target, description }),
          locale,
        );
      }),
  );

  server.registerTool(
    "update_objective",
    {
      title: "Atualizar objetivo",
      description:
        'Atualiza um objetivo (id em list_objectives): increment soma ao progresso ("peguei mais 3 sementes" → increment 3; negativo desfaz), progress define o valor, done marca/desmarca de vez. Use só um dos três. Também renomeia (title) ou muda o alvo (target). O progresso fica entre 0 e o alvo. Se a resposta trouxer suggestFullCompletion, pergunte se quer marcar o jogo como 100% (mark_completed com full).',
      inputSchema: z
        .object({
          objective_id: z.number().int().positive(),
          increment: z
            .number()
            .int()
            .min(-MAX_OBJECTIVE_TARGET)
            .max(MAX_OBJECTIVE_TARGET)
            .optional(),
          progress: z.number().int().min(0).optional(),
          done: z.boolean().optional(),
          title: addObjectiveSchema.shape.title.optional(),
          target: z.number().int().min(1).max(MAX_OBJECTIVE_TARGET).optional(),
          description: z.string().trim().max(500).nullable().optional(),
        })
        .refine(
          (v) => [v.increment, v.progress, v.done].filter((x) => x !== undefined).length <= 1,
          "Use só um entre increment, progress e done",
        )
        .refine((v) => Object.keys(v).some((key) => key !== "objective_id"), "Nada para atualizar"),
      annotations: write,
    },
    ({ objective_id: id, increment, progress, done, title, target, description }) =>
      run(() => {
        const scope = ctx();
        let result: ObjectiveWriteResult | null = null;
        const patch = {
          ...(title !== undefined && { title }),
          ...(target !== undefined && { target }),
          ...(description !== undefined && { description }),
          ...(progress !== undefined && { progress }),
        };
        if (Object.keys(patch).length > 0) result = updateObjective(scope, id, patch);
        if (increment !== undefined) result = incrementObjective(scope, id, increment);
        if (done !== undefined) result = setObjectiveDone(scope, id, done);
        return objectiveWritten(result ?? updateObjective(scope, id, {}), locale);
      }),
  );

  server.registerTool(
    "delete_objective",
    {
      title: "Apagar objetivo",
      description:
        "Apaga um objetivo (id em list_objectives). Sem confirm: true, só mostra o que seria apagado: confirme com o usuário antes.",
      inputSchema: z.object({
        objective_id: z.number().int().positive(),
        confirm: confirmSchema,
      }),
      annotations: destructive,
    },
    ({ objective_id, confirm }) =>
      run(() => {
        const scope = ctx();
        if (confirm !== true) {
          return confirmationNeeded(objectiveSummary(getObjective(scope, objective_id)), locale);
        }
        const { deleted, summary } = deleteObjective(scope, objective_id);
        return { deleted: objectiveSummary(deleted), summary };
      }),
  );
}

function objectiveWritten(result: ObjectiveWriteResult, locale: Locale) {
  return {
    objective: objectiveSummary(result.objective),
    summary: result.summary,
    allDoneNow: result.allDoneNow,
    suggestFullCompletion: result.suggestFullCompletion,
    ...(result.suggestFullCompletion && {
      hint: mcpText(locale)("objectives.allDoneHint"),
    }),
  };
}
