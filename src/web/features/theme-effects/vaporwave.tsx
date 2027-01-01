// O horizonte do Vaporwave: o sol listrado e a grade em perspectiva que vem na direção de quem olha,
// atrás da página. O movimento é do CSS (vaporwave.css), que para com "reduzir movimento".
export function Vaporwave() {
  return (
    <div aria-hidden data-testid="theme-horizon" className="zm-horizon">
      <div className="zm-horizon-sun" />
      <div className="zm-horizon-floor">
        <div className="zm-horizon-grid" />
      </div>
    </div>
  );
}
