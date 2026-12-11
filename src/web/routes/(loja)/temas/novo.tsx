import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { THEME_ID_PATTERN } from "@shared/themes";
import { ArrowLeftIcon } from "@/components/icons";
import { NativeSelect } from "@/components/ui/native-select";
import { themeTemplateQuery } from "@/features/theme-editor/queries";
import { ThemeEditor } from "@/features/theme-editor/theme-editor";
import { sessionQuery, themesQuery } from "@/lib/queries";

// Tema novo a partir de um oficial: monta com prévia ao vivo e só paga ao criar. ?casa=1 (só o
// admin) cria um tema da casa, sem taxa.

const searchSchema = z.object({
  base: z.string().regex(THEME_ID_PATTERN).catch("cartucho").default("cartucho"),
  casa: z.coerce.boolean().optional().catch(undefined),
});

export const Route = createFileRoute("/(loja)/temas/novo")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ base: search.base }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(sessionQuery()),
      context.queryClient.ensureQueryData(themesQuery()),
      context.queryClient.ensureQueryData(themeTemplateQuery(deps.base)),
    ]),
  component: NewThemePage,
});

function NewThemePage() {
  const { base, casa } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { data: session } = useSuspenseQuery(sessionQuery());
  const { data: catalog } = useSuspenseQuery(themesQuery());
  const { data: template } = useSuspenseQuery(themeTemplateQuery(base));
  const admin = session?.role === "admin";
  const house = admin && casa === true;
  // Um perfil cria a partir dos oficiais que tem; o admin, num da casa, de qualquer um.
  const bases = catalog.filter((t) => t.kind === "official" && (house || t.owned));
  const owned = house || bases.some((t) => t.id === base);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Link to="/loja" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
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
          onChange={(e) => void navigate({ search: { base: e.target.value, casa } })}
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
          <Link to="/loja" className="underline">
            Ver na loja
          </Link>
        </p>
      )}
    </div>
  );
}
