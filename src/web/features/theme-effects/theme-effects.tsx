import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useSyncExternalStore } from "react";
import { settingsQuery } from "@/features/settings/queries";
import { useTheme } from "@/lib/theme";
import { THEME_EFFECT_BASES } from "./bases";

// Efeitos de tema: uma camada interativa por cima da página (neve que acumula e o cursor varre,
// no Noite Feliz), além do CSS do tema. Cada efeito é baixado só quando o tema dele está ativo; os
// derivados seguem a base. Desliga com o ajuste "Efeitos do tema" (themeEffects) e com "reduzir
// movimento" no sistema: aí fica só o CSS do tema (a neve do Noite Feliz parada no fundo).

const effects: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  "noite-feliz": lazy(() => import("./snowfall").then((m) => ({ default: m.Snowfall }))),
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

  if (!Effect || reduced || settings?.themeEffects === false) return null;
  return (
    <Suspense fallback={null}>
      <Effect />
    </Suspense>
  );
}
