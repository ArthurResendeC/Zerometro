// Movimento do app: cada tema diz, em --page-transition (CSS da base), se a troca de tela é seca
// ("none", a dos temas clássicos) ou com morph ("morph": View Transitions, a capa do jogo voa até a
// página dele). O ajuste "Animações fluidas" (fluidMotion) liga a fluidez nos clássicos com
// data-motion="fluid" no <html>; o script inline do index.html o aplica antes da primeira pintura.
// Com "reduzir movimento" no sistema, nada anima.

const MOTION_STORAGE_KEY = "zerometro:motion";

/**
 * As bases que já trocam de tela com morph (--page-transition: morph no CSS delas; o teste de
 * contrato em tests/web/themes confere). Nelas o ajuste "Animações fluidas" não muda nada, então
 * ele nem aparece. Os derivados seguem a base.
 */
export const FLUID_THEME_BASES: ReadonlySet<string> = new Set([
  "minimal",
  "minimal-claro",
  "ladrao-fantasma",
  "caderno",
  "costa-neon",
  "cinzas",
  "reino-esquecido",
  "noite-neon",
  "submundo",
  "pedra-antiga",
  "mesa-de-cartas",
  "ilha",
  "vidro",
  "vaporwave",
  "platina",
  "abobora",
  "noite-feliz",
]);

/** Liga ou desliga as animações fluidas nos temas clássicos (e lembra para a próxima visita). */
export function setFluidMotion(on: boolean) {
  const root = document.documentElement;
  if (on) root.dataset.motion = "fluid";
  else delete root.dataset.motion;
  try {
    if (on) localStorage.setItem(MOTION_STORAGE_KEY, "fluid");
    else localStorage.removeItem(MOTION_STORAGE_KEY);
  } catch {
    // Sem armazenamento: vale até recarregar.
  }
}

/** Se a troca de tela agora deve animar: o tema (ou o ajuste) pede morph e o sistema deixa. */
export function fluidNavigation(): boolean {
  if (typeof document.startViewTransition !== "function") return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return (
    getComputedStyle(document.documentElement).getPropertyValue("--page-transition").trim() ===
    "morph"
  );
}
