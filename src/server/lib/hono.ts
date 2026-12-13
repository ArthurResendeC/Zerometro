import { type Context, Hono } from "hono";
import type { Locale } from "../../shared/i18n";
import type { AppDeps } from "../app";
import { createContext, type ServiceContext } from "../services/infra/context";
import type { AuthUser } from "../services/users";

/**
 * Variáveis por requisição: o middleware de auth garante `userId` e `user` nas rotas protegidas;
 * `locale` (do Accept-Language) vale em todas.
 */
export interface AppEnv {
  Variables: { userId: string; user: AuthUser; locale: Locale };
}

export const createRouter = () => new Hono<AppEnv>();

/** Contexto de serviço da requisição web (usuário logado, relógio, actor "web"). */
export function webContext(
  deps: Pick<AppDeps, "db" | "clock">,
  c: Context<AppEnv>,
): ServiceContext {
  return createContext(deps.db, deps.clock, "web", c.get("userId"), c.get("locale"));
}
