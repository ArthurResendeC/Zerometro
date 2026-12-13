import type { Env, MiddlewareHandler, ValidationTargets } from "hono";
import { validator } from "hono/validator";
import { z } from "zod";
import { type ApiErrorBody, SchemaValidationError, zodErrorFor } from "../errors";
import { DEFAULT_LOCALE, type Locale, localizeZodError } from "../../shared/i18n";

type ValidatedInput<Target extends keyof ValidationTargets, Schema extends z.ZodType> = {
  in: { [K in Target]: z.input<Schema> };
  out: { [K in Target]: z.output<Schema> };
};

/** Validador do Hono com o mesmo formato de erro do resto da API. */
export function validate<Target extends keyof ValidationTargets, Schema extends z.ZodType>(
  target: Target,
  schema: Schema,
): MiddlewareHandler<Env, string, ValidatedInput<Target, Schema>> {
  return validator(target, (value, c) => {
    const locale = (c.get("locale") as Locale | undefined) ?? DEFAULT_LOCALE;
    const result = schema.safeParse(value, { error: zodErrorFor(locale) });
    if (result.success) return result.data;
    // As mensagens dos schemas do shared vêm em português: aqui trocam para o idioma do pedido.
    const error = localizeZodError(locale, result.error);
    const body: ApiErrorBody = {
      error: {
        code: "invalid_input",
        message: z.prettifyError(error),
        issues: error.issues,
      },
    };
    return c.json(body, 400);
  }) as unknown as MiddlewareHandler<Env, string, ValidatedInput<Target, Schema>>;
}

/** Valida fora do middleware (corpo que depende de outra coisa, como o tipo do tema). */
export function parseOrThrow<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
): z.infer<Schema> {
  const result = schema.safeParse(value);
  if (!result.success) throw new SchemaValidationError(schema, value);
  return result.data;
}
