import type * as React from "react";
import { cn } from "@/lib/utils";

const base =
  "m-0.5 inline-flex w-fit shrink-0 items-center gap-1.5 overflow-hidden rounded-control px-1.5 py-1 display-xs whitespace-nowrap pixel-frame-thin [&>svg]:pointer-events-none [&>svg]:size-2.5";

const variants = {
  default: "bg-primary text-primary-foreground [--px-frame-color:var(--primary)]",
  secondary: "bg-secondary text-secondary-foreground [--px-frame-color:var(--secondary)]",
  outline: "text-foreground",
  brand: "bg-primary text-primary-foreground [--px-frame-color:var(--primary)]",
  playing:
    "bg-status-playing text-status-playing-foreground [--px-frame-color:var(--status-playing)]",
  endless:
    "bg-status-endless text-status-endless-foreground [--px-frame-color:var(--status-endless)]",
  finished:
    "bg-status-finished text-status-finished-foreground [--px-frame-color:var(--status-finished)]",
  backlog:
    "bg-status-backlog text-status-backlog-foreground [--px-frame-color:var(--status-backlog)]",
  wishlist:
    "bg-status-wishlist text-status-wishlist-foreground [--px-frame-color:var(--status-wishlist)]",
  paused: "bg-status-paused text-status-paused-foreground [--px-frame-color:var(--status-paused)]",
  dropped:
    "bg-status-dropped text-status-dropped-foreground [--px-frame-color:var(--status-dropped)]",
  /** Arquivado: apagado de propósito (guardado, sem cor de status própria nos temas). */
  archived: "bg-muted text-muted-foreground [--px-frame-color:var(--border)]",
  /** Conquista de uma conta (Steam, PlayStation) ou a plataforma, no card da biblioteca. */
  account: "bg-card text-card-foreground [--px-frame-color:var(--border)]",
  /** Conclusão 100% (dourado). */
  full: "bg-score-mixed text-score-mixed-foreground [--px-frame-color:var(--score-mixed)]",
} as const;

type BadgeVariant = keyof typeof variants;

function badgeVariants({ variant }: { variant?: BadgeVariant | null } = {}): string {
  return `${base} ${variants[variant ?? "default"]}`;
}

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & Parameters<typeof badgeVariants>[0]) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
