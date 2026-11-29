import type { ReactNode } from "react";

interface ShopShelfProps {
  title: string;
  /** Link ou botão à direita do título. */
  action?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}

/** Uma prateleira da loja: título, explicação opcional e os cards em grade. */
export function ShopShelf({ title, action, description, children }: ShopShelfProps) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="mr-auto display-xs text-muted-foreground">{title}</h2>
        {action}
      </div>
      {description && <p className="-mt-1 text-sm text-muted-foreground">{description}</p>}
      {children}
    </section>
  );
}

/**
 * A grade dos cards: quantas colunas couberem (3 no PC). Com o mínimo de 21rem e o p-3 dos cards,
 * "Experimentar" e "Faltam 400" cabem na mesma linha; mais estreito, os botões quebram.
 */
export function ShopGrid({ children }: { children: ReactNode }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))] gap-3 [&>li]:min-w-0">
      {children}
    </ul>
  );
}
