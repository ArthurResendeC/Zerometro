import { createLazyFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeftIcon } from "@/components/icons";
import { NativeSelect } from "@/components/ui/native-select";
import { themeTemplateQuery } from "@/features/theme-editor/queries";
import { ThemeEditor } from "@/features/theme-editor/theme-editor";
import { themesQuery } from "@/features/theme/queries";
import { sessionQuery } from "@/lib/auth";

export const Route = createLazyFileRoute("/(shop)/themes/new")({ component: NewThemePage });

function NewThemePage() {
  const search = Route.useSearch();
  const { base } = search;
  const navigate = useNavigate({ from: "/themes/new" });
  const { data: session } = useSuspenseQuery(sessionQuery());
  const { data: catalog } = useSuspenseQuery(themesQuery());
  const { data: template } = useSuspenseQuery(themeTemplateQuery(base));
  const admin = session?.role === "admin";
  const house = admin && search.house === true;
  // Um perfil cria a partir dos oficiais que tem; o admin, num da casa, de qualquer um.
  const bases = catalog.filter((t) => t.kind === "official" && (house || t.owned));
  const owned = house || bases.some((t) => t.id === base);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeftIcon /> Loja
        </Link>
        <h1 className="mt-2 display-lg">{house ? "Tema da casa" : "Criar um tema"}</h1>
        <p className="mt-2 text-muted-foreground">
          Parta de um tema oficial: ele dá a forma, as fontes e os efeitos; você escolhe as cores.
        </p>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm">Tema de base</span>
        <NativeSelect
          value={base}
          onChange={(e) => void navigate({ search: { base: e.target.value, house: search.house } })}
        >
          {bases.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
          {!owned && <option value={base}>{template.theme.name} (você não tem)</option>}
        </NativeSelect>
      </label>
      {owned ? (
        <ThemeEditor key={base} editor={template} mode="new" admin={admin} house={house} />
      ) : (
        <p className="text-muted-foreground">
          Para criar a partir de {template.theme.name}, você precisa ter esse tema.{" "}
          <Link to="/shop" className="underline">
            Ver na loja
          </Link>
        </p>
      )}
    </div>
  );
}
