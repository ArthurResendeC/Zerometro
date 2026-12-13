import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ThemeSummary } from "@shared/themes";
import { PlusIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { adminThemesQuery } from "./queries";
import { themeStatusLabels } from "./status";

/** Só o admin: todos os temas, para editar os oficiais e moderar os do grupo. */
export function AdminThemesCard() {
  const { data: themes = [] } = useQuery(adminThemesQuery());
  const groups: { title: string; items: ThemeSummary[] }[] = [
    { title: "Dos perfis", items: themes.filter((t) => t.kind === "user") },
    { title: "Da casa", items: themes.filter((t) => t.kind === "house") },
    { title: "Oficiais", items: themes.filter((t) => t.kind === "official") },
  ];

  return (
    <Card className="gap-5">
      <div className="space-y-1">
        <Label>🎨 Temas</Label>
        <p className="text-sm text-muted-foreground">
          Mude preço, textos, temporada e cores dos oficiais sem deploy (vale para todo mundo), crie
          temas da casa e cuide dos que os perfis puseram à venda.
        </p>
      </div>
      <Link
        to="/themes/new"
        search={{ base: "cartucho", house: true }}
        className={buttonVariants({ variant: "outline", className: "self-start" })}
      >
        <PlusIcon /> Criar tema da casa
      </Link>
      {groups.map(
        ({ title, items }) =>
          items.length > 0 && (
            <section key={title} className="space-y-2">
              <h3 className="display-xs text-muted-foreground">{title}</h3>
              <ul className="divide-y divide-border">
                {items.map((theme) => (
                  <li key={theme.id}>
                    <Link
                      to="/themes/$id"
                      params={{ id: theme.id }}
                      className="flex items-center gap-3 py-2 hover:bg-accent"
                    >
                      <span
                        aria-hidden
                        className="size-6 shrink-0 frame-ring"
                        style={{ background: theme.swatch[2], borderColor: theme.swatch[0] }}
                      />
                      <span className="min-w-0 flex-1 truncate">{theme.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {theme.kind === "official"
                          ? theme.listPrice === null
                            ? "grátis"
                            : `${theme.listPrice} moedas`
                          : [
                              theme.creator && `@${theme.creator.handle}`,
                              themeStatusLabels[theme.status],
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
    </Card>
  );
}
