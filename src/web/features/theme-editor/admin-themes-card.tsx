import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { ThemeSummary } from "@shared/themes";
import { PlusIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { adminThemesQuery } from "./queries";

/** Só o admin: todos os temas, para editar os oficiais e moderar os do grupo. */
export function AdminThemesCard() {
  const { t } = useTranslation("library");
  const { data: themes = [] } = useQuery(adminThemesQuery());
  const groups: { title: string; items: ThemeSummary[] }[] = [
    { title: t("te.admin.users"), items: themes.filter((th) => th.kind === "user") },
    { title: t("te.admin.houseGroup"), items: themes.filter((th) => th.kind === "house") },
    { title: t("te.admin.official"), items: themes.filter((th) => th.kind === "official") },
  ];

  return (
    <Card className="gap-5">
      <div className="space-y-1">
        <Label>{t("te.admin.title")}</Label>
        <p className="text-sm text-muted-foreground">{t("te.admin.help")}</p>
      </div>
      <Link
        to="/themes/new"
        search={{ base: "cartucho", house: true }}
        className={buttonVariants({ variant: "outline", className: "self-start" })}
      >
        <PlusIcon /> {t("te.admin.house")}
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
                            ? t("te.admin.free")
                            : t("te.admin.coins", { n: theme.listPrice })
                          : [
                              theme.creator && `@${theme.creator.handle}`,
                              t(`te.status.${theme.status}`),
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
