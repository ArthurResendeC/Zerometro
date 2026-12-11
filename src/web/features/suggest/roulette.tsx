import { useEffect, useRef } from "react";
import type { Suggestion } from "@shared/suggest";
import { GameCover } from "@/components/game-cover";
import { useSound } from "@/features/audio/use-sound";

// Roleta 8 bits: uma faixa de capas que corre e desacelera até parar no jogo sorteado, com um
// tique a cada capa que passa pelo marcador. Com "reduzir movimento", mostra o resultado direto.

/** Largura de uma capa + o espaço entre elas (px): w-16 + gap-2. */
const SLOT = 72;
/** Voltas completas antes de parar. */
const LOOPS = 5;
const DURATION_MS = 3200;

/** Curva cubic-bezier(0.15, 0.85, 0.25, 1): arranca rápido e freia devagar, como uma roleta. */
const easing = cubicBezier(0.15, 0.85, 0.25, 1);

/** Um eixo da curva de Bézier no ponto t (os extremos são 0 e 1). */
function axis(a: number, b: number, t: number) {
  return 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3;
}

/** A função de easing de uma cubic-bezier CSS (progresso do tempo → progresso do valor). */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  return (progress: number) => {
    if (progress <= 0 || progress >= 1) return Math.min(Math.max(progress, 0), 1);
    // Acha o t da curva cujo x é o progresso, por bisseção.
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (axis(x1, x2, mid) < progress) lo = mid;
      else hi = mid;
    }
    return axis(y1, y2, (lo + hi) / 2);
  };
}

interface RouletteProps {
  pool: Suggestion[];
  picked: Suggestion;
  onDone: () => void;
}

export function Roulette({ pool, picked, onDone }: RouletteProps) {
  const { play } = useSound();
  const track = useRef<HTMLUListElement>(null);
  // A faixa: o pool repetido; o alvo é o sorteado na volta LOOPS, com mais uma volta depois
  // para a faixa não acabar à direita do marcador.
  const strip = Array.from({ length: LOOPS + 2 }, (_, loop) =>
    pool.map((suggestion) => ({ key: `${loop}:${suggestion.item.gameId}`, suggestion })),
  ).flat();
  const target = LOOPS * pool.length + pool.indexOf(picked);
  // O onDone pode mudar a cada render do pai: a animação usa sempre o último.
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      play("roulette-win");
      done.current();
      return;
    }
    const list = track.current!;
    const distance = target * SLOT;
    let lastSlot = 0;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - start) / DURATION_MS, 1);
      const x = -distance * easing(t);
      list.style.transform = `translateX(${x}px)`;
      const slot = Math.round(-x / SLOT);
      if (slot !== lastSlot) {
        lastSlot = slot;
        play("roulette-tick");
      }
      if (t < 1) {
        frame = requestAnimationFrame(step);
      } else {
        play("roulette-win");
        done.current();
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // Uma animação por sorteio (o pai troca a `key` para sortear de novo).
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // Só visual: o resultado aparece logo abaixo, em texto, quando a roleta para.
    <div className="relative h-28 overflow-hidden bg-background pixel-frame" aria-hidden>
      {/* O marcador no meio. */}
      <div
        className="absolute inset-y-0 left-1/2 z-10 w-[68px] -translate-x-1/2 border-(length:--rule-thick) border-primary"
        aria-hidden
      />
      <ul
        ref={track}
        className="absolute top-2 left-1/2 flex gap-2"
        // A capa 0 começa centralizada: cada SLOT de x anda uma capa.
        style={{ marginLeft: -32 }}
      >
        {strip.map(({ key, suggestion }) => (
          <li key={key} className="w-16 shrink-0">
            <GameCover
              name={suggestion.item.name}
              imageId={suggestion.item.coverImageId}
              size="cover_small"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
