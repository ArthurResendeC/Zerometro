import { McpServer } from "@modelcontextprotocol/server";
import { registerAchievementsTools } from "./tools/achievements";
import { registerCompletionsTools } from "./tools/completions";
import { registerLibraryTools } from "./tools/library";
import { registerObjectivesTools } from "./tools/objectives";
import { registerPsnTools } from "./tools/psn";
import { registerRatingsTools } from "./tools/ratings";
import { registerSessionsTools } from "./tools/sessions";
import { registerSocialTools } from "./tools/social";
import { registerStatsTools } from "./tools/stats";
import { registerSteamTools } from "./tools/steam";
import { registerThemesTools } from "./tools/themes";
import { registerTimerTools } from "./tools/timer";
import { createToolContext, type McpDeps } from "./lib";

// Servidor MCP do Zerômetro: tools finas por cima dos `services/` (as mesmas regras da API
// REST), sempre no escopo do usuário dono do access token e com actor "mcp". As tools ficam
// em `tools/<domínio>.ts`; aqui só a montagem.

export type { McpDeps };

export function createMcpServer(deps: McpDeps, userId: string): McpServer {
  const tools = createToolContext(deps, userId);
  const server = new McpServer({ name: "zerometro", title: "Zerômetro", version: "1.0.0" });

  registerLibraryTools(server, tools);
  registerSessionsTools(server, tools);
  registerTimerTools(server, tools);
  registerRatingsTools(server, tools);
  registerCompletionsTools(server, tools);
  registerObjectivesTools(server, tools);
  registerAchievementsTools(server, tools);
  registerStatsTools(server, tools);
  registerSocialTools(server, tools);
  registerSteamTools(server, tools);
  registerPsnTools(server, tools);
  registerThemesTools(server, tools);

  return server;
}
