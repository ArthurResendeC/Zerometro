import type * as React from "react";
import { cn } from "@/lib/utils";

interface SliderProps extends Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> {
  /** Um valor só: o app não usa slider de intervalo. Mantém o formato `[valor]` do Radix. */
  value: number[];
  min?: number;
  max?: number;
  step?: number;
  onValueChange?: (value: number[]) => void;
  /** Dispara ao soltar o cursor ou ao terminar um toque de teclado. */
  onValueCommit?: (value: number[]) => void;
  /** Nome acessível do cursor. */
  thumbLabel?: string;
}

/** Slider pixelado sobre o `<input type="range">`: setas, Home/End e PageUp/PageDown já vêm do navegador. */
function Slider({
  className,
  value,
  min = 0,
  max = 100,
  step = 1,
  thumbLabel,
  onValueChange,
  onValueCommit,
  style,
  ...props
}: SliderProps) {
  const current = value[0] ?? min;
  const pct = max > min ? ((Math.min(max, Math.max(min, current)) - min) / (max - min)) * 100 : 0;
  const commit = (event: React.SyntheticEvent<HTMLInputElement>) =>
    onValueCommit?.([Number(event.currentTarget.value)]);

  return (
    <input
      {...props}
      type="range"
      data-slot="slider"
      aria-label={thumbLabel ?? props["aria-label"]}
      min={min}
      max={max}
      step={step}
      value={current}
      onChange={(event) => onValueChange?.([Number(event.currentTarget.value)])}
      onPointerUp={(event) => {
        props.onPointerUp?.(event);
        commit(event);
      }}
      onKeyUp={(event) => {
        props.onKeyUp?.(event);
        if (
          [
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "ArrowDown",
            "Home",
            "End",
            "PageUp",
            "PageDown",
          ].includes(event.key)
        )
          commit(event);
      }}
      className={cn("pixel-slider", className)}
      style={{ ...style, "--slider-pct": `${pct}%` } as React.CSSProperties}
    />
  );
}

export { Slider };
