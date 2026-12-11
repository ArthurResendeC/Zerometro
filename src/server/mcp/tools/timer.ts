import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { localTimeSchema } from "../../../shared/dates";
import { noteSchema } from "../../../shared/sessions";
import { resolveLibraryGame } from "../../services/library";
import { getActiveSession, startTimer, stopTimer } from "../../services/timer";
import {
  gameRefSchema,
  platformArg,
  readOnly,
  run,
  sessionLogged,
  type ToolContext,
  write,
} from "../lib";

export function registerTimerTools(server: McpServer, { ctx }: ToolContext) {
  server.registerTool(
    "get_active_session",
    {
      title: "Timer rodando",
      description:
        'O timer de sessão ligado agora ("comecei a jogar"), com o jogo e há quantos minutos está rodando. null se nenhum.',
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    () =>
      run(() => {
        const scope = ctx();
        const active = getActiveSession(scope);
        if (!active) return { active: null };
        const elapsedMinutes = Math.floor(
          (scope.now.getTime() - Date.parse(active.startedAt)) / 60_000,
        );
        return { active: { ...active, elapsedMinutes } };
      }),
  );

  // -------------------------------------------------------------------------
  // Escrita (sem apagar nada; remoções e edições de sessão ficam para depois, com confirmação)

  server.registerTool(
    "start_session",
    {
      title: "Comecei a jogar",
      description:
        'Liga o timer de sessão de um jogo da biblioteca ("comecei a jogar X"). O tempo conta no servidor até stop_session; aparece também no site. Se o mesmo jogo já está rodando, não muda nada. Se outro jogo está rodando, dá erro: pergunte ao usuário e, se ele quiser trocar, chame de novo com replaceActive: true (a sessão anterior é encerrada e registrada). Jogo em Próximos/Desejos/Pausado passa para Jogando.',
      inputSchema: z.object({
        game: gameRefSchema,
        replaceActive: z
          .boolean()
          .optional()
          .describe("Encerra o timer de outro jogo que esteja rodando e começa este"),
        platform: platformArg,
      }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, replaceActive, platform }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        const result = startTimer(scope, { gameId, replaceActive, platform });
        return {
          active: result.active,
          alreadyRunning: result.alreadyRunning,
          statusChangedTo: result.statusChangedTo,
          stoppedPrevious: result.stopped,
        };
      }),
  );

  server.registerTool(
    "stop_session",
    {
      title: "Parei de jogar",
      description:
        'Desliga o timer rodando e registra a sessão no dia em que começou ("parei"); se passou da meia-noite, a parte depois dela (nextDayMinutes) conta para o dia seguinte na ofensiva e nas estatísticas. Se o usuário esqueceu o timer ligado, passe endTime com o horário local em que parou (HH:MM; se for antes do início, é no dia seguinte). Menos de 1 minuto sem endTime é descartado. Erro se nenhum timer estiver rodando. Se o usuário disser onde parou ("parei, tô no Palácio 3"), passe em note: vira o "onde parei" do jogo.',
      inputSchema: z.object({
        endTime: localTimeSchema.optional().describe("Horário local em que parou (HH:MM)"),
        note: noteSchema.optional().describe("Anotação curta sobre a sessão"),
      }),
      annotations: write,
    },
    ({ endTime, note }) =>
      run(() => {
        const result = stopTimer(ctx(), { endTime, note });
        return result.discarded ? result : { discarded: false, ...sessionLogged(result) };
      }),
  );
}
