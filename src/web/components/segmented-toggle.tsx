import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Rótulo curto para o celular (padrão: o mesmo). */
  short?: string;
  Icon?: ComponentType;
}

interface SegmentedToggleProps<T extends string> {
  /** Nome do grupo para leitores de tela. */
  legend: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** A moldura que junta as opções. */
export const segmentedFrameClass =
  "frame-space-drop inline-flex bg-background pixel-frame pixel-frame-ink pixel-drop";

/** Uma opção (botão ou link), ativa ou não. */
export function segmentedItemClass(active: boolean) {
  return cn(
    "inline-flex h-9 cursor-pointer items-center gap-2 px-3 display-xs [&_svg]:size-3",
    active
      ? "bg-primary text-primary-foreground"
      : "text-muted-foreground hover:bg-accent hover:text-foreground",
  );
}

/** Ícone e rótulo da opção; no celular, o rótulo curto (se houver). */
export function SegmentedLabel({ label, short, Icon }: Omit<SegmentedOption<string>, "value">) {
  return (
    <>
      {Icon && <Icon />}
      {short ? (
        <>
          <span className="sm:hidden">{short}</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </>
  );
}

/** Botões colados numa moldura só, um ativo por vez (abas, ordem de um ranking…). */
export function SegmentedToggle<T extends string>({
  legend,
  options,
  value,
  onChange,
  className,
}: SegmentedToggleProps<T>) {
  return (
    <fieldset className={cn(segmentedFrameClass, className)}>
      <legend className="sr-only">{legend}</legend>
      {options.map(({ value: option, label, short, Icon }) => {
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className={segmentedItemClass(active)}
          >
            <SegmentedLabel label={label} short={short} Icon={Icon} />
          </button>
        );
      })}
    </fieldset>
  );
}
