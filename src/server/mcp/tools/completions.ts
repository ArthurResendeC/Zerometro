import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { isoDateSchema } from "../../../shared/dates";
import { completionTypeSchema } from "../../../shared/domain";
import { getCompletion, markCompleted, removeCompletion } from "../../services/completions";
import { resolveLibraryGame } from "../../services/library";
import {
  completionSummary,
  confirmationNeeded,
  confirmSchema,
  destructive,
  gameRefSchema,
  gameSummary,
  type ToolContext,
  write,
} from "../lib";
import { mcpText } from "../lib";

export function registerCompletionsTools(server: McpServer, { ctx, run, locale }: ToolContext) {
  // -------------------------------------------------------------------------
  // Conclusões e objetivos

  server.registerTool(
    "mark_completed",
    {
      title: "Zerei",
      description:
        'Registra que o usuário zerou um jogo: type main = história ("zerei o Persona"), extras = história + extras, full = 100%/platina ("platinei", "fiz 100%"). Replays viram outra conclusão. Não muda o status por padrão: um jogo em "jogando" fica em pós-jogo ("zerei o Ocarina mas vou continuar jogando"). Se o usuário disser que terminou de vez, passe move_to_finished: true; se não ficar claro, registre e pergunte. Data padrão: hoje (YYYY-MM-DD, nunca no futuro). Se o usuário não lembrar quando zerou ("zerei há anos", "não lembro quando"), passe date: null: a conclusão fica sem data, fora das estatísticas por período; não invente uma data.',
      inputSchema: z.object({
        game: gameRefSchema,
        type: completionTypeSchema.default("main"),
        date: isoDateSchema
          .nullable()
          .optional()
          .describe("Quando zerou (YYYY-MM-DD); padrão hoje; null = não lembra quando"),
        note: z.string().trim().max(500).optional().describe("Ex.: final verdadeiro, NG+"),
        move_to_finished: z
          .boolean()
          .optional()
          .describe("Também move o jogo para Zerados (finished)"),
      }),
      annotations: write,
    },
    ({ game, type, date, note, move_to_finished }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        const { completion, item, previousStatus } = markCompleted(scope, gameId, {
          type,
          date,
          note,
          moveToFinished: move_to_finished,
        });
        return {
          completion: completionSummary(completion, locale),
          game: gameSummary(item, locale),
          previousStatus,
          ...(item.displayState === "postgame" && {
            hint: mcpText(locale)("completion.stillPlayingHint"),
          }),
        };
      }),
  );

  server.registerTool(
    "remove_completion",
    {
      title: "Apagar conclusão",
      description:
        "Apaga uma conclusão registrada por engano (o status do jogo não muda). Pegue o id em get_game. Sem confirm: true, só mostra o que seria apagado: confirme com o usuário antes.",
      inputSchema: z.object({
        completion_id: z.number().int().positive(),
        confirm: confirmSchema,
      }),
      annotations: destructive,
    },
    ({ completion_id, confirm }) =>
      run(() => {
        const scope = ctx();
        if (confirm !== true)
          return confirmationNeeded(getCompletion(scope, completion_id), locale);
        const { removed, item } = removeCompletion(scope, completion_id);
        return { removed: completionSummary(removed, locale), game: gameSummary(item, locale) };
      }),
  );
}
