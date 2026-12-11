import type * as React from "react";
import { cn } from "@/lib/utils";

interface SwitchProps extends Omit<
  React.ComponentProps<"button">,
  "onChange" | "role" | "type" | "value"
> {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

/** Interruptor pixelado: trilho com moldura fina e cursor quadrado que pula de um lado ao outro. */
function Switch({ className, checked = false, onCheckedChange, onClick, ...props }: SwitchProps) {
  const state = checked ? "checked" : "unchecked";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-slot="switch"
      data-state={state}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onCheckedChange?.(!checked);
      }}
      className={cn(
        "peer m-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-control bg-muted p-0.5 pixel-frame-thin [--px-frame-color:var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary",
        className,
      )}
      {...props}
    >
      <span
        data-slot="switch-thumb"
        data-state={state}
        className="pointer-events-none block size-5 rounded-control bg-foreground transition-transform ease-(--ease-ui) data-[state=checked]:translate-x-5 data-[state=checked]:bg-primary-foreground"
      />
    </button>
  );
}

export { Switch };
