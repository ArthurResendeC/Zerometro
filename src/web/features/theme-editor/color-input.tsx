import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { HEX_COLOR, normalizeHex } from "@shared/theme-css";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Uma cor: o seletor do sistema (amostra clicável) e o #hex para digitar ou colar. O hex só vale
 * quando completo; enquanto isso, fica marcado como inválido e a cor não muda.
 */
export function ColorInput({
  label,
  value,
  onChange,
  disabled,
  hint,
  className,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  disabled?: boolean;
  hint?: React.ReactNode;
  className?: string;
}) {
  const { t } = useTranslation("library");
  const id = useId();
  // O que está sendo digitado (null = mostra a cor atual).
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? value;
  const valid = HEX_COLOR.test(text);

  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <input
        type="color"
        aria-label={t("te.pickColor", { label })}
        value={normalizeHex(value)}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="size-10 shrink-0 cursor-pointer border-0 bg-transparent p-0 frame-ring disabled:cursor-not-allowed"
      />
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block truncate text-sm">
          {label}
        </label>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </div>
      <Input
        id={id}
        value={text}
        disabled={disabled}
        spellCheck={false}
        maxLength={7}
        aria-invalid={!valid}
        onChange={(e) => {
          const next = e.target.value.trim();
          // "#abc" já vale, mas pode ser o começo de "#abcdef": o texto fica como digitado.
          setDraft(next.length === 7 ? null : next);
          if (HEX_COLOR.test(next)) onChange(normalizeHex(next));
        }}
        onBlur={() => setDraft(null)}
        className="h-9 w-24 shrink-0 font-mono text-sm"
      />
    </div>
  );
}
