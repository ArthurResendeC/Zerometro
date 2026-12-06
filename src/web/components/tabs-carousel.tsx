import { type ReactNode, useEffect, useRef, useState } from "react";
import { type CarouselApi, Carousel, CarouselContent } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

// Barra de abas (status da biblioteca, subtelas de "Meu jogo") em carrossel: arrasto livre
// (sem setas, sem barra de rolagem e sem travar de aba em aba). As abas são os próprios slides (sem
// CarouselItem), para continuarem links/botões de navegação e não "slides" para o leitor de tela.

const tabsOpts = {
  align: "start",
  dragFree: true,
  // keepSnaps: um snap por aba, para scrollTo(índice da aba) funcionar mesmo perto do fim.
  containScroll: "keepSnaps",
  // Só conta como visível a aba inteira, para rolar até a ativa se ela estiver cortada.
  inViewThreshold: 1,
} as const;

/** Uma aba da barra (link ou botão), ativa ou não. */
export function tabsItemClass(active: boolean) {
  return cn(
    "relative flex shrink-0 cursor-pointer items-center gap-2 px-4 pt-3.5 pb-3 display-xs",
    active
      ? "mx-1 bg-card text-foreground tab-frame after:absolute after:inset-x-0 after:top-0 after:h-1 after:bg-primary"
      : "text-muted-foreground hover:bg-accent hover:text-foreground",
  );
}

interface TabsCarouselProps {
  /** Nome da navegação para leitores de tela. */
  label: string;
  /** Índice da aba ativa, para mantê-la à vista. */
  activeIndex: number;
  /** Sangra até a borda da tela (a página tem px-4): a nav recebe -mx-4 e as abas, o recuo. */
  bleed?: boolean;
  className?: string;
  children: ReactNode;
}

export function TabsCarousel({
  label,
  activeIndex,
  bleed = false,
  className,
  children,
}: TabsCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  // Na primeira vez pula direto (sem animação) para a aba ativa; depois, rola suave.
  const jumped = useRef(false);

  useEffect(() => {
    if (!api || activeIndex < 0) return;
    if (!api.slidesInView().includes(activeIndex)) api.scrollTo(activeIndex, !jumped.current);
    jumped.current = true;
  }, [api, activeIndex]);

  return (
    <nav
      aria-label={label}
      className={cn("border-b-(length:--rule-thick) border-border", bleed && "-mx-4", className)}
    >
      <Carousel opts={tabsOpts} setApi={setApi}>
        {/* A moldura da aba ativa é box-shadow e cobre a linha de baixo da barra; o -mb/pb
            estende a área visível do carrossel sobre a linha para a sombra não ser cortada. */}
        <div className="-mb-(--rule-thick)">
          <CarouselContent className={cn("ml-0 pt-1 pb-(--rule-thick)", bleed && "pl-4")}>
            {children}
            {/* O Embla mede slides, não o padding final: a folga do fim é um slide vazio. */}
            {bleed && <div aria-hidden className="w-4 shrink-0" />}
          </CarouselContent>
        </div>
      </Carousel>
    </nav>
  );
}
