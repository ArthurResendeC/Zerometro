import { useEffect, useRef } from "react";
import {
  type Ball,
  ballAt,
  COL,
  createSnow,
  grabBall,
  liftPointer,
  movePointer,
  pileSnapshot,
  releaseBall,
  type Snow,
  step,
} from "@/features/theme-effects/snow-sim";

/** Até quantas bolas existem ao mesmo tempo (uma área de pegar para cada). */
const BALL_SLOTS = 3;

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
 * Neve que cai por cima da página e se acumula no pé da tela; o cursor (ou o dedo) varre o monte e,
 * passando de lado, rola bolas de neve, que se pegam e se arremessam. Um canvas fixo que não pega
 * clique: o que está embaixo da neve continua clicável. Só as bolas pegam o clique, cada uma numa
 * área redonda que acompanha o desenho (BALL_SLOTS áreas, escondidas sem bola). Enquanto está
 * na tela, `data-theme-fx="snow"` no `<html>` esconde a neve do CSS e dá à página um respiro no fim
 * (--fx-pile), para o último conteúdo poder subir acima do monte.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handlesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const handles = [...(handlesRef.current?.children ?? [])] as HTMLElement[];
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

    const seconds = (event: Event) => event.timeStamp / 1000;
    const onPointer = (event: PointerEvent) =>
      movePointer(snow, event.clientX, event.clientY, seconds(event));
    const onTouch = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch) movePointer(snow, touch.clientX, touch.clientY, seconds(event));
    };
    const onUp = (event: PointerEvent) => {
      releaseBall(snow, seconds(event));
      if (event.pointerType !== "mouse") liftPointer(snow);
    };
    const lift = () => liftPointer(snow);
    // Pegar uma bola: a área dela captura o ponteiro até soltar (o arrasto não seleciona texto nem
    // rola a página).
    const onGrab = (event: PointerEvent) => {
      const ball = ballAt(snow, event.clientX, event.clientY);
      if (!ball) return;
      event.preventDefault();
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      grabBall(snow, ball, event.clientX, event.clientY, seconds(event));
    };
    for (const handle of handles) handle.addEventListener("pointerdown", onGrab);
    const save = () => writePile(snow);
    const onVisibility = () => {
      if (document.hidden) save();
    };

    // A cor é relida de tempos em tempos: trocar para um derivado com outra neve, ou mexer nela no
    // editor, muda a cor sem derreter o monte.
    let color = snowColor();
    let colorAt = 0;
    let frame = 0;
    let before = performance.now();
    const draw = (now: number) => {
      // Com a aba escondida o rAF para; ao voltar, nada de um salto de vários segundos.
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      if (now - colorAt > 1000) {
        color = snowColor();
        colorAt = now;
      }
      step(snow, dt);
      paint(ctx, snow, dpr, color);
      placeHandles(handles, snow.balls);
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
      for (const handle of handles) handle.removeEventListener("pointerdown", onGrab);
      document.documentElement.removeEventListener("mouseleave", lift);
      removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onVisibility);
      delete root.dataset.themeFx;
      root.style.removeProperty("--fx-pile");
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        data-testid="theme-snow"
        className="pointer-events-none fixed inset-0 z-30 size-full"
      />
      <div ref={handlesRef} aria-hidden>
        {Array.from({ length: BALL_SLOTS }, (_, i) => (
          <div
            key={i}
            data-testid="snowball"
            className="fixed top-0 left-0 z-30 hidden cursor-grab touch-none rounded-full select-none active:cursor-grabbing"
          />
        ))}
      </div>
    </>
  );
}

/** Põe a área de pegar de cada bola em cima dela (com uma folga de 6 px); as que sobram somem. */
function placeHandles(handles: HTMLElement[], balls: Ball[]) {
  handles.forEach((handle, i) => {
    const ball = balls[i];
    if (!ball) {
      if (handle.style.display !== "none") handle.style.display = "none";
      return;
    }
    const size = ball.r * 2 + 12;
    handle.style.display = "block";
    handle.style.width = `${size}px`;
    handle.style.height = `${size}px`;
    handle.style.transform = `translate(${ball.x - size / 2}px, ${ball.y - size / 2}px)`;
  });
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

  for (const ball of snow.balls) paintBall(ctx, snow, ball, color);

  ctx.fillStyle = color;
  for (const f of snow.flakes) {
    ctx.globalAlpha = f.crumb ? 0.9 : Math.min(0.9, 0.35 + f.r * 0.2);
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** A bola: sombra no chão, luz fixa de cima à esquerda e umas marcas que giram quando ela rola. */
function paintBall(ctx: CanvasRenderingContext2D, snow: Snow, ball: Ball, color: string) {
  const { x, y, r } = ball;
  // A sombra fica no chão, mais fraca quanto mais alto a bola está.
  const ground =
    snow.height - snow.pile[Math.min(snow.pile.length - 1, Math.max(0, Math.round(x / COL)))]!;
  const lift = Math.max(0, ground - (y + r));
  const shadow = Math.max(0, 0.3 - lift / 600);
  if (shadow > 0) {
    ctx.fillStyle = `rgb(10 30 50 / ${shadow})`;
    ctx.beginPath();
    ctx.ellipse(x, ground, r * (1 - Math.min(0.5, lift / 800)), r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  const light = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  light.addColorStop(0, "rgb(255 255 255 / 0.5)");
  light.addColorStop(0.6, "rgb(30 60 90 / 0)");
  light.addColorStop(1, "rgb(30 60 90 / 0.3)");
  ctx.fillStyle = light;
  ctx.fill();
  // Marcas da neve recolhida: giram com a bola.
  ctx.fillStyle = "rgb(30 60 90 / 0.14)";
  for (let n = 0; n < 5; n++) {
    const a = ball.angle + n * 1.9;
    const d = r * (0.35 + ((n * 37) % 5) / 10);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(1, r * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
}
