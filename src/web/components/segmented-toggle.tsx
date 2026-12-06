import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";
import { type CarouselApi, Carousel, CarouselContent } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Rótulo curto para o celular (padrão: o mesmo). */
  short?: string;
  Icon?: ComponentType;
}

interface SegmentedToggleProps<T extends string> {
  /** Nome do grupo para leitores de tela. */
  legend: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** A moldura que junta as opções. */
const segmentedFrameClass =
  "frame-space-drop inline-flex bg-background pixel-frame pixel-frame-ink pixel-drop";

// Sem espaço para todas as opções numa linha, a fileira vira carrossel de arrasto livre (como a
// barra de abas) em vez de quebrar os rótulos em duas linhas.
const segmentedOpts = {
  align: "start",
  dragFree: true,
  containScroll: "keepSnaps",
  inViewThreshold: 1,
} as const;

interface SegmentedFrameProps {
  /** fieldset (botões, com legenda) ou nav (links, com aria-label). */
  as: "fieldset" | "nav";
  /** Nome do grupo para leitores de tela. */
  label: string;
  /** Índice da opção ativa, para mantê-la à vista. */
  activeIndex: number;
  className?: string;
  children: ReactNode;
}

/** A moldura das opções; quando não cabem, rolam de lado dentro dela. */
export function SegmentedFrame({
  as: Tag,
  label,
  activeIndex,
  className,
  children,
}: SegmentedFrameProps) {
  const [api, setApi] = useState<CarouselApi>();
  // Na primeira vez pula direto (sem animação) para a opção ativa; depois, rola suave.
  const jumped = useRef(false);

  useEffect(() => {
    if (!api || activeIndex < 0) return;
    const reveal = () => {
      const slide = api.slideNodes()[activeIndex];
      if (!slide) return;
      // Se a ativa cabe sem rolar, a fileira fica no começo; senão, rola até ela.
      const fitsAtStart = slide.offsetLeft + slide.offsetWidth <= api.rootNode().clientWidth;
      if (fitsAtStart) {
        if (api.selectedScrollSnap() !== 0) api.scrollTo(0, !jumped.current);
      } else if (!api.slidesInView().includes(activeIndex)) {
        api.scrollTo(activeIndex, !jumped.current);
      }
    };
    reveal();
    jumped.current = true;
    // As larguras mudam depois (a fonte pixelada carrega, a tela gira): confere de novo.
    api.on("reInit", reveal);
    return () => {
      api.off("reInit", reveal);
    };
  }, [api, activeIndex]);

  return (
    <Tag
      aria-label={Tag === "nav" ? label : undefined}
      className={cn(
        segmentedFrameClass,
        // A margem da moldura conta: o máximo é a largura disponível menos ela.
        "min-w-0 max-w-[calc(100%-var(--frame-gap)-var(--drop-gap))]",
        className,
      )}
    >
      {Tag === "fieldset" && <legend className="sr-only">{label}</legend>}
      <Carousel opts={segmentedOpts} setApi={setApi} className="min-w-0">
        <CarouselContent className="ml-0">{children}</CarouselContent>
      </Carousel>
    </Tag>
  );
}

/** Uma opção (botão ou link), ativa ou não. */
export function segmentedItemClass(active: boolean) {
  return cn(
    "inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 px-3 whitespace-nowrap display-xs [&_svg]:size-3",
    active
      ? "bg-primary text-primary-foreground"
      : "text-muted-foreground hover:bg-accent hover:text-foreground",
  );
}

/** Ícone e rótulo da opção; no celular, o rótulo curto (se houver). */
export function SegmentedLabel({ label, short, Icon }: Omit<SegmentedOption<string>, "value">) {
  return (
    <>
      {Icon && <Icon />}
      {short ? (
        <>
          <span className="sm:hidden">{short}</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </>
  );
}

/** Botões colados numa moldura só, um ativo por vez (abas, ordem de um ranking…). */
export function SegmentedToggle<T extends string>({
  legend,
  options,
  value,
  onChange,
  className,
}: SegmentedToggleProps<T>) {
  return (
    <SegmentedFrame
      as="fieldset"
      label={legend}
      activeIndex={options.findIndex((option) => option.value === value)}
      className={className}
    >
      {options.map(({ value: option, label, short, Icon }) => {
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className={segmentedItemClass(active)}
          >
            <SegmentedLabel label={label} short={short} Icon={Icon} />
          </button>
        );
      })}
    </SegmentedFrame>
  );
}
