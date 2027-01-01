import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useSyncExternalStore } from "react";
import { settingsQuery } from "@/features/settings/queries";
import { useTheme } from "@/lib/theme";
import { THEME_EFFECT_BASES } from "./bases";

// Efeitos de tema: uma camada por cima da página, além do CSS do tema (no Noite Feliz, a neve que
// acumula e o cursor varre, os pisca-piscas e a árvore). Cada efeito é baixado só quando o tema
// dele está ativo; os derivados seguem a base. O ajuste "Efeitos do tema" (themeEffects) desliga
// tudo, e fica só o CSS. Com "reduzir movimento" no sistema, o efeito recebe `reducedMotion` e
// tira o que se mexe (a neve volta a ser a do CSS, parada; as luzes ficam acesas).

export interface ThemeEffectProps {
  reducedMotion: boolean;
}

const effects: Record<string, React.LazyExoticComponent<React.ComponentType<ThemeEffectProps>>> = {
  "noite-feliz": lazy(() => import("./noite-feliz").then((m) => ({ default: m.NoiteFeliz }))),
  vidro: lazy(() => import("./desktop").then((m) => ({ default: m.Vidro }))),
  colina: lazy(() => import("./desktop").then((m) => ({ default: m.Colina }))),
  "pagina-pessoal": lazy(() =>
    import("./pagina-pessoal").then((m) => ({ default: m.PaginaPessoal })),
  ),
  vaporwave: lazy(() => import("./vaporwave").then((m) => ({ default: m.Vaporwave }))),
};

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (onChange: () => void) => {
  const query = matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const reducedMotion = () => matchMedia(REDUCED_MOTION).matches;

export function ThemeEffects() {
  const { data: settings } = useQuery(settingsQuery());
  const baseId = useTheme((state) => (state.preview ?? state.visit ?? state.account).baseId);
  const reduced = useSyncExternalStore(subscribeMotion, reducedMotion);
  const Effect = THEME_EFFECT_BASES.has(baseId) ? effects[baseId] : undefined;

  if (!Effect || settings?.themeEffects === false) return null;
  return (
    <Suspense fallback={null}>
      <Effect reducedMotion={reduced} />
    </Suspense>
  );
}
