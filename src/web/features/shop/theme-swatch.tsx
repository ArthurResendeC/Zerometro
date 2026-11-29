/** Amostra do tema: fundo, superfície e destaque, em faixas. */
export function ThemeSwatch({ colors }: { colors: readonly [string, string, string] }) {
  const [bg, surface, accent] = colors;
  return (
    <div
      aria-hidden
      className="flex h-16 items-end gap-2 p-3 frame-ring"
      style={{ backgroundColor: bg }}
    >
      <span className="h-6 w-16" style={{ backgroundColor: surface }} />
      <span className="h-10 w-10" style={{ backgroundColor: accent }} />
      <span className="h-4 flex-1" style={{ backgroundColor: surface, opacity: 0.5 }} />
    </div>
  );
}
