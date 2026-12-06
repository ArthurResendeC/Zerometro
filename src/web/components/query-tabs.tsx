import { Link } from "@tanstack/react-router";
import type { ComponentType, ReactNode } from "react";
import {
  SegmentedLabel,
  segmentedFrameClass,
  segmentedItemClass,
} from "@/components/segmented-toggle";
import { TabsCarousel, tabsItemClass } from "@/components/tabs-carousel";
import { cn } from "@/lib/utils";

// Abas que vivem na URL (?aba=…, ?status=…). Cada aba é um link para a mesma página com outros
// parâmetros: dá para abrir em outra guia e o voltar do navegador funciona. Trocar de aba não
// volta a página para o topo (resetScroll: false), como na página do jogo.

/** Parâmetros que a aba põe na URL; undefined tira o parâmetro. */
export type QuerySearch = Record<string, unknown>;

export interface QueryTab<T extends string> {
  /** Identifica a aba (a ativa é a de value igual ao value do componente). */
  value: T;
  /** Os parâmetros da aba, mesclados aos que já estão na URL. */
  search: QuerySearch;
  /** O que aparece para a pessoa. */
  label: string;
  /** Rótulo curto para o celular (só no estilo "segmented"). */
  short?: string;
  Icon?: ComponentType;
  /** Algo depois do rótulo, como uma contagem (só no estilo "tabs"). */
  extra?: ReactNode;
}

interface QueryTabsProps<T extends string> {
  /** Nome da navegação para leitores de tela. */
  label: string;
  tabs: readonly QueryTab<T>[];
  /** A aba ativa. */
  value: T;
  /**
   * "segmented": botões colados numa moldura (abas do jogo, ordem de um ranking…).
   * "tabs": barra de abas em carrossel (status da biblioteca, subtelas de "Meu jogo").
   */
  variant?: "segmented" | "tabs";
  /** Troca a entrada do histórico em vez de empilhar uma nova (padrão: true). */
  replace?: boolean;
  /** Só no estilo "tabs": sangra até a borda da tela. */
  bleed?: boolean;
  className?: string;
}

export function QueryTabs<T extends string>({
  label,
  tabs,
  value,
  variant = "segmented",
  replace = true,
  bleed,
  className,
}: QueryTabsProps<T>) {
  const links = tabs.map((tab) => {
    const active = tab.value === value;
    return (
      <Link
        key={tab.value}
        to="."
        // As abas servem a qualquer rota: quem passa os parâmetros garante que são da página.
        search={(prev) => ({ ...prev, ...tab.search }) as typeof prev}
        replace={replace}
        resetScroll={false}
        aria-current={active ? "page" : undefined}
        className={variant === "tabs" ? tabsItemClass(active) : segmentedItemClass(active)}
      >
        {variant === "tabs" ? (
          <>
            {tab.Icon && <tab.Icon />}
            {tab.label}
            {tab.extra}
          </>
        ) : (
          <SegmentedLabel label={tab.label} short={tab.short} Icon={tab.Icon} />
        )}
      </Link>
    );
  });

  if (variant === "tabs") {
    return (
      <TabsCarousel
        label={label}
        activeIndex={tabs.findIndex((tab) => tab.value === value)}
        bleed={bleed}
        className={className}
      >
        {links}
      </TabsCarousel>
    );
  }
  return (
    <nav aria-label={label} className={cn(segmentedFrameClass, className)}>
      {links}
    </nav>
  );
}
