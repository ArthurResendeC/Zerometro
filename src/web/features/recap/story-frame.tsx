import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  DownloadIcon,
  PauseIcon,
  PlayIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// A moldura dos stories (recap e retrospectiva do ano): barras de progresso no topo, toque à
// esquerda volta e à direita avança, segurar pausa. Cada slide dura o tempo da animação
// `recap-fill` (8s) e o fim dela avança. Com movimento reduzido, a animação não roda
// (styles.css), então nada avança sozinho.
//
// Um slide interativo (o quiz, o mata-mata) diz `waiting`: enquanto espera a resposta, a barra
// não corre e o toque não avança (os botões de baixo continuam pulando). Toques em botões dentro do
// slide são do slide, não da moldura.
//
// A moldura acompanha a tela (cabe na largura e na altura que sobram), mas o slide precisa de um
// mínimo para o texto caber: abaixo de SLIDE_MIN_WIDTH, ele é montado nesse tamanho e encolhido
// por inteiro (useSlideScale), como uma foto, em vez de cortar o rodapé num celular baixo.

/** Toque mais curto que isso navega; mais longo só pausou. */
const TAP_MS = 300;

/**
 * A menor largura em que os slides são montados (a altura segue o 9:16). É a largura da moldura
 * da retrospectiva numa tela de 1280×800, onde tests/e2e/recap-themes confere o texto de cada
 * tema: assim o pior caso de qualquer tela é o caso testado.
 */
const SLIDE_MIN_WIDTH = 350;

/**
 * O tamanho em que o slide é montado e a escala para caber na moldura: 1 quando a moldura tem
 * pelo menos SLIDE_MIN_WIDTH; menos que isso, o slide fica nesse mínimo e é reduzido.
 */
function useSlideScale(frame: RefObject<HTMLElement | null>): CSSProperties | undefined {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [frame]);
  if (!size || size.width === 0 || size.width >= SLIDE_MIN_WIDTH) return undefined;
  const scale = size.width / SLIDE_MIN_WIDTH;
  return {
    width: SLIDE_MIN_WIDTH,
    height: size.height / scale,
    transform: `scale(${scale})`,
    transformOrigin: "top left",
  };
}

/** O toque começou num controle do slide (botão, link): não é da moldura. */
const onControl = (target: EventTarget) =>
  target instanceof Element && target.closest("button, a, input, label") !== null;

interface StoryFrameProps<Id extends string> {
  slides: readonly Id[];
  index: number;
  onIndexChange: (index: number) => void;
  /** As classes de fundo e de texto do slide. */
  theme: (id: Id) => string;
  /** O nome do slide (contador e leitores de tela). */
  title: (id: Id) => string;
  children: ReactNode;
  /** O slide espera uma resposta: não avança sozinho nem com o toque. */
  waiting?: boolean;
  /** Algo por cima (um diálogo) segura o story. */
  held?: boolean;
  /** O botão de imagem do slide; sem ele (ou com null), o botão não aparece. */
  onImage?: ((id: Id) => void) | null;
  label: string;
}

export function StoryFrame<Id extends string>({
  slides,
  index,
  onIndexChange,
  theme,
  title,
  children,
  waiting = false,
  held: heldOutside = false,
  onImage,
  label,
}: StoryFrameProps<Id>) {
  const { t } = useTranslation("recap");
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const press = useRef<number | null>(null);
  const frame = useRef<HTMLElement>(null);
  const slideScale = useSlideScale(frame);
  const last = slides.length - 1;
  const current = slides[Math.min(index, last)]!;

  const go = useCallback(
    (delta: number) => onIndexChange(Math.min(Math.max(index + delta, 0), last)),
    [index, last, onIndexChange],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest("input, select, textarea")) {
        return;
      }
      // Diálogo aberto (ex.: compartilhar): as teclas são dele.
      if (document.querySelector('[role="dialog"]')) return;
      if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
      else if (event.key === " " && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        setPaused((p) => !p);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const running = !paused && !held && !heldOutside && !waiting;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center px-4 pt-3 pb-4">
      {/* A moldura cabe no espaço que sobra (largura e altura), com folga para a sombra. */}
      <div className="flex min-h-0 w-full flex-1 items-center justify-center [container-type:size]">
        <section
          ref={frame}
          aria-roledescription="carrossel"
          aria-label={label}
          className={cn(
            "relative aspect-9/16 w-[min(calc(100cqw-16px),calc((100cqh-16px)*9/16),440px)] touch-manipulation overflow-hidden select-none pixel-frame pixel-frame-ink pixel-drop",
            theme(current),
          )}
          onPointerDown={(e) => {
            if (e.button !== 0 || onControl(e.target)) return;
            press.current = e.timeStamp;
            setHeld(true);
          }}
          onPointerUp={(e) => {
            setHeld(false);
            const started = press.current;
            press.current = null;
            if (started === null || e.timeStamp - started > TAP_MS) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const back = e.clientX < rect.left + rect.width / 3;
            if (back) go(-1);
            else if (!waiting) go(1);
          }}
          onPointerLeave={() => {
            press.current = null;
            setHeld(false);
          }}
          onPointerCancel={() => {
            press.current = null;
            setHeld(false);
          }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-scanlines opacity-25"
          />

          <div className="absolute inset-x-4 top-4 z-10 flex gap-1" aria-hidden>
            {slides.map((id, i) => (
              <div key={id} className="h-1 flex-1 bg-current/25">
                {i === index ? (
                  <div
                    key={`${id}-current-${waiting}`}
                    className={cn(
                      "h-full bg-current",
                      waiting ? "w-0" : "w-full animate-recap-fill",
                    )}
                    style={{ animationPlayState: running ? "running" : "paused" }}
                    onAnimationEnd={() => go(1)}
                  />
                ) : (
                  <div className={cn("h-full bg-current", i < index ? "w-full" : "w-0")} />
                )}
              </div>
            ))}
          </div>

          {/* A escala fica fora do slide: a animação de entrada dele também mexe no transform. */}
          <div className="relative h-full" style={slideScale}>
            <div
              key={current}
              aria-live="polite"
              className="relative flex h-full flex-col px-5 pt-11 pb-6 duration-300 animate-in fade-in"
            >
              {children}
            </div>
          </div>
        </section>
      </div>

      <div className="mt-3 flex w-full max-w-[440px] items-center justify-between gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={t("story.prev")}
          disabled={index === 0}
          onClick={() => go(-1)}
        >
          <ArrowLeftIcon />
        </Button>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Button
            variant="ghost"
            size="icon"
            aria-label={paused ? t("story.resume") : t("story.pause")}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
          </Button>
          <span className="tabular-nums">
            <span className="max-sm:hidden">{title(current)} · </span>
            {index + 1}/{slides.length}
          </span>
          {onImage ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("story.imageOf", { title: title(current) })}
              title={t("story.imageTitle")}
              onClick={() => onImage(current)}
            >
              <DownloadIcon />
            </Button>
          ) : (
            // Mantém o contador no meio quando o slide não vira imagem.
            <span className="size-9" aria-hidden />
          )}
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label={t("story.next")}
          disabled={index === last}
          onClick={() => go(1)}
        >
          <ArrowRightIcon />
        </Button>
      </div>
    </div>
  );
}
