import type { ContentfulStatusCode } from "hono/utils/http-status";
import { z } from "zod";
import type { AchievementSource } from "../shared/achievements";
import {
  DEFAULT_LOCALE,
  type Locale,
  localizeZodError,
  type Message,
  msg,
  translate,
} from "../shared/i18n";

/**
 * O texto de um erro: uma mensagem do catálogo (traduzida para o idioma de quem pediu) ou um
 * texto pronto, para o que vem de fora (a resposta de outro serviço) ou ainda não tem chave.
 */
export type ErrorText = string | Message;

/** Erro de domínio com status HTTP e código estável (usado pela API e pelas tools do MCP). */
export class AppError extends Error {
  /** A mensagem do catálogo; sem ela, o texto pronto em `message`. */
  readonly text: Message | undefined;

  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    text: ErrorText,
    options?: ErrorOptions,
  ) {
    // `message` fica no idioma padrão: é o que vai para o log, o MCP e os jobs.
    super(typeof text === "string" ? text : translate(DEFAULT_LOCALE, text), options);
    this.text = typeof text === "string" ? undefined : text;
    this.name = new.target.name;
  }

  /** A mensagem no idioma de quem pediu (a API usa o do Accept-Language). */
  messageIn(locale: Locale): string {
    return this.text ? translate(locale, this.text) : this.message;
  }
}

/** A mensagem de um erro qualquer no idioma pedido (o genérico, se não for um `AppError`). */
export function errorMessage(error: unknown, locale: Locale, fallback: Message): string {
  return error instanceof AppError ? error.messageIn(locale) : translate(locale, fallback);
}

export class NotFoundError extends AppError {
  constructor(message: ErrorText) {
    super(404, "not_found", message);
  }
}

export class ConflictError extends AppError {
  constructor(message: ErrorText) {
    super(409, "conflict", message);
  }
}

/** Já existe um timer rodando em outro jogo (o cliente pode oferecer a troca). */
export class TimerActiveError extends AppError {
  constructor(message: ErrorText) {
    super(409, "timer_active", message);
  }
}

/** O nome do jogo bate com mais de um da biblioteca: quem chamou precisa escolher. */
export class AmbiguousGameError extends AppError {
  constructor(
    message: ErrorText,
    readonly options: { gameId: number; name: string }[],
  ) {
    super(409, "ambiguous_game", message);
  }
}

export class ValidationError extends AppError {
  constructor(message: ErrorText) {
    super(400, "invalid_input", message);
  }
}

/** Tema ou pacote de som que o perfil não tem (ainda não comprou ou ganhou). */
export class ItemNotOwnedError extends AppError {
  constructor(message: ErrorText) {
    super(403, "item_not_owned", message);
  }
}

/** Saldo insuficiente para a compra. */
export class InsufficientCoinsError extends AppError {
  constructor(
    readonly price: number,
    readonly balance: number,
  ) {
    super(
      409,
      "insufficient_coins",
      msg("coins.insufficient", { missing: price - balance, price, balance }),
    );
  }
}

export class IgdbError extends AppError {
  constructor(message: ErrorText, options?: ErrorOptions) {
    super(502, "igdb_error", message, options);
  }
}

export class IgdbNotConfiguredError extends AppError {
  constructor() {
    super(503, "igdb_not_configured", msg("igdb.notConfigured"));
  }
}

export interface ApiErrorBody {
  error: { code: string; message: string; issues?: unknown };
}

/** Steam ou RetroAchievements falhou (rede, HTTP de erro ou resposta inesperada). */
export class AchievementSourceError extends AppError {
  constructor(message: ErrorText, options?: ErrorOptions) {
    super(502, "achievements_source_error", message, options);
  }
}

/**
 * A fonte (Steam, RetroAchievements) recusou por excesso de chamadas: a instância para de chamar
 * até `until`, para todos os perfis (ver `infra/rate-gate.ts`).
 */
export class SourceRateLimitedError extends AppError {
  constructor(
    source: AchievementSource,
    readonly until: Date,
  ) {
    const time = until.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    super(
      503,
      "source_rate_limited",
      msg("source.rateLimited", { source: msg(`sourceNameStart.${source}`), time }),
    );
  }
}

/** A fonte de conquistas não tem chave configurada nesta instância. */
export class AchievementSourceNotConfiguredError extends AppError {
  /** `fix`: o que fazer, ex. `msg("source.fix.setEnv", { name: "STEAM_WEB_API_KEY" })`. */
  constructor(sourceLabel: string, fix: Message) {
    super(
      503,
      "achievements_source_not_configured",
      msg("source.notConfigured", { source: sourceLabel, fix }),
    );
  }
}

/** O perfil da Steam não mostra os jogos (privacidade): a mensagem diz o que mudar. */
export class SteamProfilePrivateError extends AppError {
  constructor() {
    super(409, "steam_profile_private", msg("steam.profilePrivate"));
  }
}

/** Sincronizar sem perfil da Steam ligado. */
export class SteamNotLinkedError extends AppError {
  constructor() {
    super(409, "steam_not_linked", msg("steam.notLinked"));
  }
}

/** O perfil da PSN não mostra os jogos ou os troféus (privacidade): a mensagem diz o que mudar. */
export class PsnProfilePrivateError extends AppError {
  constructor(serverOnlineId: string | null) {
    super(
      409,
      "psn_profile_private",
      serverOnlineId
        ? msg("psn.profilePrivateFriend", { onlineId: serverOnlineId })
        : msg("psn.profilePrivate"),
    );
  }
}

/** Sincronizar sem PSN ID ligado. */
export class PsnNotLinkedError extends AppError {
  constructor() {
    super(409, "psn_not_linked", msg("psn.notLinked"));
  }
}

/**
 * A credencial da PSN do servidor (o NPSSO que o admin colou) venceu ou foi recusada: só o admin
 * resolve, colando um novo.
 */
export class PsnCredentialError extends AppError {
  /** 503 quando a credencial guardada parou de valer; 422 quando o admin colou um NPSSO recusado. */
  constructor(message: ErrorText, status: 422 | 503 = 503) {
    super(status, "psn_credential", message);
  }
}

/** Os erros do Zod no idioma de quem pediu (as mensagens próprias dos schemas seguem como estão). */
const zodErrors = { "pt-BR": z.locales.pt().localeError, en: z.locales.en().localeError };

/** Entrada que não passou no schema: o texto é refeito no idioma pedido. */
export class SchemaValidationError extends ValidationError {
  constructor(
    private readonly schema: z.ZodType,
    private readonly input: unknown,
  ) {
    super(validationMessage(schema, input, DEFAULT_LOCALE));
  }

  override messageIn(locale: Locale): string {
    return validationMessage(this.schema, this.input, locale);
  }
}

/** O resumo dos problemas de `input` contra `schema`, no idioma pedido. */
function validationMessage(schema: z.ZodType, input: unknown, locale: Locale): string {
  const result = schema.safeParse(input, { error: zodErrors[locale] });
  return result.success ? "" : z.prettifyError(localizeZodError(locale, result.error));
}

/** O mesmo, a partir de um erro do Zod já pronto (sem precisar validar de novo). */
export function zodErrorFor(locale: Locale) {
  return zodErrors[locale];
}
