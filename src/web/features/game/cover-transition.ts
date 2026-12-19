import { useLayoutEffect, useRef } from "react";

// A capa que voa do card até a página do jogo na troca de tela com View Transitions
// (src/web/lib/motion.ts). Só na ida: ao sair da página do jogo (voltar ou ir para outra tela,
// mesmo uma em que o card do jogo apareça), a página toda faz um fade, sem a capa.
// - No clique, o card clicado pega o nome e marca o jogo que está sendo aberto.
// - O hero da página desse jogo pega o nome ao montar (layout effect: antes do snapshot da tela
//   nova), e o jogo deixa de estar "sendo aberto".
// - Toda navegação que não saiu de um card tira o nome de quem o tinha antes de a troca começar
//   (`releaseCoverUnlessOpening`, chamado pelo router).
// O nome precisa ser único na tela: só um elemento por vez o leva. Ele vai direto no elemento,
// fora do React.

const COVER_TRANSITION_NAME = "game-cover";
const MARK = "data-cover-transition";

/** O jogo cujo card acabou de ser clicado, até o hero dele montar. */
let opening: number | null = null;

function release(except?: HTMLElement) {
  for (const el of document.querySelectorAll<HTMLElement>(`[${MARK}]`)) {
    if (el === except) continue;
    el.style.viewTransitionName = "";
    el.removeAttribute(MARK);
  }
}

function claim(el: HTMLElement) {
  release(el);
  el.style.viewTransitionName = COVER_TRANSITION_NAME;
  el.setAttribute(MARK, "");
}

/** Antes de cada navegação: se ela não saiu de um card, ninguém leva a capa (só o fade). */
export function releaseCoverUnlessOpening() {
  if (opening === null) release();
}

/** Para o quadro da capa de um card que abre a página do jogo. */
export function useCoverTransition<T extends HTMLElement>(igdbId: number) {
  const ref = useRef<T>(null);
  return {
    ref,
    onClick: () => {
      if (!ref.current) return;
      opening = igdbId;
      claim(ref.current);
    },
  };
}

/** Para o quadro da capa no hero da página do jogo: recebe a capa do card clicado. */
export function useHeroCoverTransition<T extends HTMLElement>(igdbId: number) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    if (ref.current && opening === igdbId) {
      claim(ref.current);
      opening = null;
    }
  }, [igdbId]);
  return ref;
}
