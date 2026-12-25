import { useEffect, useRef } from "react";
import {
  COL,
  createSnow,
  liftPointer,
  movePointer,
  pileSnapshot,
  type Snow,
  step,
} from "@/features/theme-effects/snow-sim";

/** O monte da aba (alturas de 0 a 1): recarregar ou trocar de tela não derrete a neve. */
const PILE_STORAGE_KEY = "zerometro:snow-pile";

function readPile(): number[] | null {
  try {
    const raw = sessionStorage.getItem(PILE_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.every((v) => typeof v === "number") ? parsed : null;
  } catch {
    return null;
  }
}

function writePile(snow: Snow) {
  try {
    sessionStorage.setItem(PILE_STORAGE_KEY, JSON.stringify(pileSnapshot(snow)));
  } catch {
    // Sem armazenamento: a neve recomeça ao recarregar.
  }
}

/** A cor da neve do tema (--fx-snow, que o editor deixa trocar); branco se não houver. */
function snowColor(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--fx-snow").trim();
  return value || "#ffffff";
}

/**
 * Neve que cai por cima da página e se acumula no pé da tela; o cursor (ou o dedo) varre o monte.
 * Um canvas fixo que não pega clique: o que está embaixo da neve continua clicável. Enquanto está
 * na tela, `data-theme-fx="snow"` no `<html>` esconde a neve do CSS e dá à página um respiro no fim
 * (--fx-pile), para o último conteúdo poder subir acima do monte.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const root = document.documentElement;

    let snow = createSnow(innerWidth, innerHeight, readPile());
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
      if (snow.width !== innerWidth || snow.height !== innerHeight) {
        snow = createSnow(innerWidth, innerHeight, pileSnapshot(snow));
      }
      root.style.setProperty("--fx-pile", `${snow.maxPile}px`);
    };
    resize();
    root.dataset.themeFx = "snow";

    const onPointer = (event: PointerEvent) => movePointer(snow, event.clientX, event.clientY);
    const onTouch = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch) movePointer(snow, touch.clientX, touch.clientY);
    };
    // O dedo levantou: o próximo toque não varre o caminho até ele.
    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") liftPointer(snow);
    };
    const lift = () => liftPointer(snow);
    const save = () => writePile(snow);
    const onVisibility = () => {
      if (document.hidden) save();
    };

    // A cor é relida de tempos em tempos: trocar para um derivado com outra neve, ou mexer nela no
    // editor, muda a cor sem derreter o monte.
    let color = snowColor();
    let colorAt = 0;
    // O que fica em pé na neve (data-snow-anchor, como a árvore): recebe em --fx-ground a altura do
    // monte embaixo dele, suavizada, e sobe ou desce com ela.
    let anchors: { el: HTMLElement; left: number; right: number; ground: number }[] = [];
    const findAnchors = () => {
      anchors = [...document.querySelectorAll<HTMLElement>("[data-snow-anchor]")].map((el) => {
        const rect = el.getBoundingClientRect();
        const ground = anchors.find((a) => a.el === el)?.ground ?? 0;
        return {
          el,
          left: rect.left + rect.width * 0.2,
          right: rect.right - rect.width * 0.2,
          ground,
        };
      });
    };
    let frame = 0;
    let before = performance.now();
    const draw = (now: number) => {
      // Com a aba escondida o rAF para; ao voltar, nada de um salto de vários segundos.
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      if (now - colorAt > 1000) {
        color = snowColor();
        findAnchors();
        colorAt = now;
      }
      step(snow, dt);
      for (const anchor of anchors) {
        const target = pileUnder(snow, anchor.left, anchor.right);
        const ground = anchor.ground + (target - anchor.ground) * Math.min(1, 8 * dt);
        if (Math.abs(ground - anchor.ground) >= 0.25 || ground === 0) {
          anchor.ground = ground;
          anchor.el.style.setProperty("--fx-ground", `${ground.toFixed(1)}px`);
        }
      }
      paint(ctx, snow, dpr, color);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    addEventListener("resize", resize);
    addEventListener("pointermove", onPointer, { passive: true });
    addEventListener("touchmove", onTouch, { passive: true });
    addEventListener("pointerup", onUp, { passive: true });
    addEventListener("pointercancel", onUp, { passive: true });
    addEventListener("touchend", lift, { passive: true });
    document.documentElement.addEventListener("mouseleave", lift);
    addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(frame);
      save();
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onPointer);
      removeEventListener("touchmove", onTouch);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      removeEventListener("touchend", lift);
      document.documentElement.removeEventListener("mouseleave", lift);
      removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const anchor of anchors) anchor.el.style.removeProperty("--fx-ground");
      delete root.dataset.themeFx;
      root.style.removeProperty("--fx-pile");
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-testid="theme-snow"
      className="pointer-events-none fixed inset-0 z-30 size-full"
    />
  );
}

/** Altura média do monte entre `left` e `right` (px de tela). */
function pileUnder(snow: Snow, left: number, right: number): number {
  const first = Math.max(0, Math.floor(left / COL));
  const last = Math.min(snow.pile.length - 1, Math.ceil(right / COL));
  let sum = 0;
  for (let i = first; i <= last; i++) sum += snow.pile[i]!;
  return last >= first ? sum / (last - first + 1) : 0;
}

function paint(ctx: CanvasRenderingContext2D, snow: Snow, dpr: number, color: string) {
  const { width, height, pile } = snow;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = color;

  // O monte: uma curva suave pelos pontos médios das colunas, cada uma na média com as vizinhas (só
  // no desenho: tira a aspereza dos pousos sem mexer na neve).
  const last = pile.length - 1;
  const at = (i: number) =>
    height - (pile[Math.max(0, i - 1)]! + pile[i]! * 2 + pile[Math.min(last, i + 1)]!) / 4;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, at(0));
  for (let i = 1; i <= last; i++) {
    const x0 = (i - 1) * COL;
    const y0 = at(i - 1);
    ctx.quadraticCurveTo(x0, y0, x0 + COL / 2, (y0 + at(i)) / 2);
  }
  ctx.lineTo(width, at(last));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.save();
  ctx.globalAlpha = 0.94;
  ctx.shadowColor = "rgb(0 0 0 / 0.35)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = -2;
  ctx.fill();
  ctx.restore();
  // Sombra por dentro: o pé do monte mais fundo que o topo.
  const shade = ctx.createLinearGradient(0, height - snow.maxPile, 0, height);
  shade.addColorStop(0, "rgb(30 60 90 / 0)");
  shade.addColorStop(1, "rgb(30 60 90 / 0.22)");
  ctx.fillStyle = shade;
  ctx.fill();

  ctx.fillStyle = color;
  for (const f of snow.flakes) {
    ctx.globalAlpha = f.crumb ? 0.9 : Math.min(0.9, 0.35 + f.r * 0.2);
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
