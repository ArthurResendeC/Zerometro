import type { ThemeSummary } from "@shared/themes";
import { cn } from "@/lib/utils";
import { themeName, themeDescription } from "@/lib/labels";

/** Um tema para escolher: nome e descrição, com a moldura na cor primária quando ativo. */
export function ThemeOption({
  theme,
  active,
  disabled,
  onSelect,
}: {
  theme: Pick<ThemeSummary, "id" | "name" | "description">;
  active: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "frame-space flex h-full w-[calc(100%-2*var(--frame-gap))] cursor-pointer flex-col gap-1 bg-background p-3 text-left pixel-frame-thin hover:bg-accent disabled:cursor-wait",
        active && "[--px-frame-color:var(--primary)] bg-accent",
      )}
    >
      <span className="display-xs">{themeName(theme)}</span>
      <span className="text-sm text-muted-foreground">{themeDescription(theme)}</span>
    </button>
  );
}
