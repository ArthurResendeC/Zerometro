import { localizeMessage } from "@shared/i18n";
import { currentLocale } from "@/lib/i18n";
/** Mensagens de erro de um campo do TanStack Form (strings ou issues do Zod). */
export function FieldErrors({ errors }: { errors: unknown[] }) {
  const locale = currentLocale();
  const messages = [
    ...new Set(
      errors
        .map((e) => (typeof e === "string" ? e : (e as { message?: string } | undefined)?.message))
        .filter((message): message is string => Boolean(message))
        .map((message) => localizeMessage(locale, message)),
    ),
  ];
  if (messages.length === 0) return null;
  return (
    <p className="text-xs text-destructive">
      <span aria-hidden>✕ </span>
      {messages.join(" · ")}
    </p>
  );
}
