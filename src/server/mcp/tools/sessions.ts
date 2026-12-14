import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { isoDateSchema } from "../../../shared/dates";
import { noteSchema, updateSessionSchema } from "../../../shared/sessions";
import { resolveLibraryGame } from "../../services/library";
import {
  deleteSession,
  getSession,
  listSessions,
  logSession,
  noteLastSession,
  updateSession,
} from "../../services/sessions";
import {
  confirmationNeeded,
  confirmSchema,
  destructive,
  gameRefSchema,
  platformArg,
  readOnly,
  sessionLogged,
  type ToolContext,
  write,
} from "../lib";

export function registerSessionsTools(server: McpServer, { ctx, run, locale }: ToolContext) {
  server.registerTool(
    "list_sessions",
    {
      title: "Listar sessões",
      description:
        "Sessões de jogo encerradas, das mais recentes para as mais antigas. Filtre por jogo (id ou nome) e por período (datas YYYY-MM-DD no fuso do usuário). playedOn é o dia em que a sessão começou; nextDayMinutes > 0 quer dizer que ela passou da meia-noite e esses minutos contam no dia seguinte (o período inclui a sessão da véspera que entrou nele).",
      inputSchema: z.object({
        game: gameRefSchema.optional(),
        from: isoDateSchema.optional().describe("Data inicial (YYYY-MM-DD), inclusive"),
        to: isoDateSchema.optional().describe("Data final (YYYY-MM-DD), inclusive"),
        limit: z.number().int().min(1).max(200).default(50),
      }),
      annotations: readOnly,
    },
    ({ game, from, to, limit }) =>
      run(() => {
        const scope = ctx();
        const gameId = game === undefined ? undefined : resolveLibraryGame(scope, game).gameId;
        return { today: scope.today, sessions: listSessions(scope, { gameId, from, to, limit }) };
      }),
  );

  server.registerTool(
    "update_session",
    {
      title: "Corrigir sessão",
      description:
        'Corrige uma sessão encerrada (id em list_sessions): dia (playedOn), duração em minutos, nota (vazia apaga), plataforma e, só em sessões de timer (as que têm startedAt), horário de início e fim no fuso do usuário (HH:MM; fim antes do início = passou da meia-noite). Sessão registrada manualmente não tem horário: mande só playedOn/minutes. Nada pode ficar no futuro e o dia não passa de 24h somando todos os jogos. Para a nota da última sessão de um jogo ("onde parei"), set_session_note é mais simples.',
      inputSchema: z
        .object({
          session_id: z.number().int().positive(),
          playedOn: updateSessionSchema.shape.playedOn.describe(
            "Dia em que a sessão começou (YYYY-MM-DD)",
          ),
          minutes: updateSessionSchema.shape.minutes.describe("Duração em minutos"),
          note: updateSessionSchema.shape.note.describe("Anotação; vazia ou null apaga"),
          startTime: updateSessionSchema.shape.startTime.describe(
            "Só sessão de timer: início (HH:MM)",
          ),
          endTime: updateSessionSchema.shape.endTime.describe("Só sessão de timer: fim (HH:MM)"),
          platform: updateSessionSchema.shape.platform.describe(
            "Onde jogou (PC, PS5, Switch…); null apaga",
          ),
        })
        .refine((v) => Object.keys(v).some((key) => key !== "session_id"), "Nada para atualizar"),
      annotations: { ...write, idempotentHint: true },
    },
    ({ session_id, ...patch }) => run(() => ({ session: updateSession(ctx(), session_id, patch) })),
  );

  server.registerTool(
    "delete_session",
    {
      title: "Apagar sessão",
      description:
        "Apaga uma sessão encerrada (id em list_sessions), por exemplo uma registrada em duplicidade ou no jogo errado; devolve o que foi apagado (jogo, dia, minutos). Para corrigir duração, dia, horário ou nota, use update_session em vez de apagar. As moedas do dia são ajustadas na carteira. Sem confirm: true, só mostra o que seria apagado: confirme com o usuário antes. Uma sessão por chamada: não apague várias em sequência (ex.: desfazer um backfill) sem o usuário pedir isso explicitamente e confirmar a lista.",
      inputSchema: z.object({
        session_id: z.number().int().positive(),
        confirm: confirmSchema,
      }),
      annotations: destructive,
    },
    ({ session_id, confirm }) =>
      run(() => {
        const scope = ctx();
        if (confirm !== true) return confirmationNeeded(getSession(scope, session_id), locale);
        return { deleted: deleteSession(scope, session_id) };
      }),
  );

  server.registerTool(
    "set_session_note",
    {
      title: "Anotar onde parei",
      description:
        'Grava a nota da última sessão encerrada de um jogo, o "onde parei" que aparece no card e na página do jogo ("anota que parei no Palácio 3"). Use depois de stop_session sem nota ou para corrigir a nota. Nota vazia apaga. Erro se o jogo não tem sessão.',
      inputSchema: z.object({
        game: gameRefSchema,
        note: noteSchema.describe('Onde parou, curto (ex.: "Palácio 3, antes do chefe")'),
      }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ game, note }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        const { id, playedOn, minutes, note: saved } = noteLastSession(scope, gameId, note);
        return { sessionId: id, playedOn, minutes, note: saved };
      }),
  );

  server.registerTool(
    "log_session",
    {
      title: "Registrar sessão",
      description:
        'Registra uma sessão já jogada, sem timer ("joguei 2h de Persona ontem"). Converta a duração para minutos. playedOn é a data local (YYYY-MM-DD), padrão hoje; não pode ser no futuro e o dia não passa de 24h somando todos os jogos. Jogo em Próximos/Desejos/Pausado passa para Jogando. Cada chamada cria uma sessão nova: não repita se a primeira deu certo. Para horas jogadas antes de usar o Zerômetro, sem dia certo ("já tenho 39h disso"), use set_prior_playtime em vez de inventar sessões.',
      inputSchema: z.object({
        game: gameRefSchema,
        minutes: z.number().int().min(1).max(1440).describe("Duração em minutos"),
        playedOn: isoDateSchema.optional().describe("Dia em que jogou (YYYY-MM-DD); padrão hoje"),
        note: noteSchema.optional().describe("Anotação curta sobre a sessão"),
        platform: platformArg,
      }),
      annotations: { ...write, idempotentHint: false },
    },
    ({ game, minutes, playedOn, note, platform }) =>
      run(() => {
        const scope = ctx();
        const { gameId } = resolveLibraryGame(scope, game);
        return sessionLogged(logSession(scope, { gameId, minutes, playedOn, note, platform }));
      }),
  );
}
