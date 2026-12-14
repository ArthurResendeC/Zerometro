import { createLazyFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeftIcon } from "@/components/icons";
import { NativeSelect } from "@/components/ui/native-select";
import { themeTemplateQuery } from "@/features/theme-editor/queries";
import { ThemeEditor } from "@/features/theme-editor/theme-editor";
import { themesQuery } from "@/features/theme/queries";
import { sessionQuery } from "@/lib/auth";
import { themeName } from "@/lib/labels";

export const Route = createLazyFileRoute("/(shop)/themes/new")({ component: NewThemePage });

function NewThemePage() {
  const { t } = useTranslation("library");
  const search = Route.useSearch();
  const { base } = search;
  const navigate = useNavigate({ from: "/themes/new" });
  const { data: session } = useSuspenseQuery(sessionQuery());
  const { data: catalog } = useSuspenseQuery(themesQuery());
  const { data: template } = useSuspenseQuery(themeTemplateQuery(base));
  const admin = session?.role === "admin";
  const house = admin && search.house === true;
  // Um perfil cria a partir dos oficiais que tem; o admin, num da casa, de qualquer um.
  const bases = catalog.filter((th) => th.kind === "official" && (house || th.owned));
  const owned = house || bases.some((th) => th.id === base);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeftIcon /> {t("te.shop")}
        </Link>
        <h1 className="mt-2 display-lg">{house ? t("te.houseTitle") : t("te.newTitle")}</h1>
        <p className="mt-2 text-muted-foreground">{t("te.newSub")}</p>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm">{t("te.base")}</span>
        <NativeSelect
          value={base}
          onChange={(e) => void navigate({ search: { base: e.target.value, house: search.house } })}
        >
          {bases.map((th) => (
            <option key={th.id} value={th.id}>
              {themeName(th)}
            </option>
          ))}
          {!owned && (
            <option value={base}>{t("te.notOwned", { name: themeName(template.theme) })}</option>
          )}
        </NativeSelect>
      </label>
      {owned ? (
        <ThemeEditor key={base} editor={template} mode="new" admin={admin} house={house} />
      ) : (
        <p className="text-muted-foreground">
          {t("te.needBase", { name: themeName(template.theme) })}{" "}
          <Link to="/shop" className="underline">
            {t("te.seeShop")}
          </Link>
        </p>
      )}
    </div>
  );
}
