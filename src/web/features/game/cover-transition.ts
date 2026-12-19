import { useLayoutEffect, useRef } from "react";

// A capa que voa do card até a página do jogo (e volta) na troca de tela com View Transitions
// (src/web/lib/motion.ts). O nome da transição precisa ser único na tela, e o mesmo jogo pode
// estar em dois carrosséis: por isso só um card por vez leva o nome, e o hero leva o mesmo.
// - No clique, o card clicado pega o nome (e tira de quem tinha).
// - Na volta, o primeiro card daquele jogo a montar pega o nome (no layout effect: antes do
//   snapshot da tela nova), e a capa faz o caminho inverso. Se o jogo não estiver na tela, a
//   página só faz o fade. (Não dá para lembrar o card exato: num app só de cliente, o `useId`
//   muda a cada montagem.)
// O nome vai direto no elemento, fora do React: o `style` do card não passa por ele.

export const COVER_TRANSITION_NAME = "game-cover";
const MARK = "data-cover-transition";

/** O jogo aberto pelo último card clicado. */
let openedIgdbId: number | null = null;

function claim(el: HTMLElement) {
  for (const other of document.querySelectorAll<HTMLElement>(`[${MARK}]`)) {
    if (other === el) continue;
    other.style.viewTransitionName = "";
    other.removeAttribute(MARK);
  }
  el.style.viewTransitionName = COVER_TRANSITION_NAME;
  el.setAttribute(MARK, "");
}

/** Para o quadro da capa de um card que abre a página do jogo. */
export function useCoverTransition<T extends HTMLElement>(igdbId: number) {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && igdbId === openedIgdbId && !document.querySelector(`[${MARK}]`)) claim(el);
  }, [igdbId]);

  return {
    ref,
    onClick: () => {
      openedIgdbId = igdbId;
      if (ref.current) claim(ref.current);
    },
  };
}
