import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { gameStatuses, gameStatusSchema } from "@shared/domain";
import { DEFAULT_SETTINGS } from "@shared/settings";
import { type LibrarySort, sortDirectionSchema, sortLibraryItems } from "@shared/library";
import { GameCard, GameGrid } from "@/components/game-card";
import { PlusIcon } from "@/components/icons";
import { SearchInput } from "@/components/search-input";
import { QueryTabs } from "@/components/query-tabs";
import { Button } from "@/components/ui/button";
import { libraryListQuery } from "@/features/library/queries";
import { settingsQuery } from "@/features/settings/queries";
import { cn } from "@/lib/utils";
import { EmptyState, GridSkeleton } from "./-components/library-states";
import { SortControl } from "./-components/sort-control";

/** Critério de ordenação na URL (?sort=started), no formato dos outros endereços. */
const sortParams = {
  "last-session": "last_session",
  started: "started_at",
  rating: "rating",
} as const;
type SortParam = keyof typeof sortParams;
const sortParamOf = Object.fromEntries(
  Object.entries(sortParams).map(([param, sort]) => [sort, param]),
) as Record<LibrarySort, SortParam>;
const DEFAULT_SORT: LibrarySort = "last_session";

// Filtros na URL: dá para favoritar/compartilhar e o "voltar" do navegador funciona.
const searchSchema = z.object({
  status: gameStatusSchema.optional().catch(undefined),
  /** Só pós-jogo (dentro de "Jogando"). */
  state: z.literal("postgame").optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  /** Ordenação (sem: última sessão). A lista vem inteira; ordenar é no cliente. */
  sort: z
    .enum(Object.keys(sortParams) as [SortParam, ...SortParam[]])
    .optional()
    .catch(undefined),
  /** Direção (sem: desc, mais recente/maior nota primeiro). */
  dir: sortDirectionSchema.optional().catch(undefined),
});

export const Route = createFileRoute("/(library)/library")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => toListQuery(search),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(libraryListQuery(deps)),
  component: LibraryPage,
});

/** O filtro de pós-jogo só vale na aba "Jogando". */
function toListQuery({ status, state, q }: z.infer<typeof searchSchema>) {
  return {
    status,
    q,
    ...(status === "playing" && state === "postgame" && { displayState: "postgame" as const }),
  };
}

function LibraryPage() {
  const { t } = useTranslation("library");
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data, isFetching } = useQuery(libraryListQuery(toListQuery(search)));
  const settings = useQuery(settingsQuery()).data ?? DEFAULT_SETTINGS;
  const postgameOnly = search.status === "playing" && search.state === "postgame";
  const sort = search.sort ? sortParams[search.sort] : DEFAULT_SORT;
  const direction = search.dir ?? "desc";
  // "Todos" sem os arquivados (se a pessoa quiser); procurando pelo nome, eles aparecem.
  const archivedOut = settings.libraryHideArchived && !search.status;
  const hideArchived = archivedOut && !search.q;
  const items = useMemo(() => {
    if (!data) return [];
    const list = hideArchived ? data.items.filter((i) => i.status !== "archived") : data.items;
    return sortLibraryItems(list, sort, direction);
  }, [data, sort, direction, hideArchived]);

  const archivedCount = data?.counts.archived ?? 0;
  const total = data
    ? Object.values(data.counts).reduce((a, b) => a + b, 0) -
      (settings.libraryHideArchived ? archivedCount : 0)
    : 0;
  const tabs = [
    { status: undefined, label: t("all"), count: total },
    ...gameStatuses.map((status) => ({
      status,
      label: t(`status.${status}`, { ns: "common" }),
      count: data?.counts[status] ?? 0,
    })),
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="display-lg">{t("title")}</h1>
          {/* O cabeçalho do app tem o "Jogar"; adicionar jogos fica aqui, junto da biblioteca. */}
          <Button asChild size="sm" variant="outline">
            <Link to="/add">
              <PlusIcon /> {t("addGame")}
            </Link>
          </Button>
        </div>
        <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 sm:w-auto">
          <SearchInput
            value={search.q ?? ""}
            onChange={(q) =>
              navigate({ search: (prev) => ({ ...prev, q: q || undefined }), replace: true })
            }
            placeholder={t("filterByName")}
            className="w-full sm:w-64"
          />
          <SortControl
            sort={sort}
            direction={direction}
            onSort={(next) =>
              navigate({
                search: (prev) => ({
                  ...prev,
                  sort: next === DEFAULT_SORT ? undefined : sortParamOf[next],
                }),
              })
            }
            onFlip={() =>
              navigate({
                search: (prev) => ({ ...prev, dir: direction === "desc" ? "asc" : undefined }),
              })
            }
          />
        </div>
      </div>

      <QueryTabs
        label={t("statusTabs")}
        variant="tabs"
        bleed
        // Cada status é uma entrada no histórico: o voltar do navegador volta ao anterior.
        replace={false}
        value={search.status ?? "all"}
        tabs={tabs.map((tab) => ({
          value: tab.status ?? "all",
          search: { status: tab.status, state: undefined },
          label: tab.label,
          extra: (
            <span className="font-sans text-xs text-muted-foreground normal-case">{tab.count}</span>
          ),
        }))}
      />

      {search.status === "playing" && (data?.postgame ?? 0) > 0 && (
        <div className="flex">
          <Link
            to="/library"
            search={(prev) => ({ ...prev, state: postgameOnly ? undefined : "postgame" })}
            aria-pressed={postgameOnly}
            className={cn(
              "m-0.5 inline-flex items-center gap-2 px-2.5 py-1.5 display-xs pixel-frame-thin",
              postgameOnly
                ? "bg-status-playing text-status-playing-foreground [--px-frame-color:var(--status-playing)]"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {t("postgameOnly")}
            <span className="font-sans text-xs normal-case">{data?.postgame}</span>
          </Link>
        </div>
      )}

      {hideArchived && archivedCount > 0 && (
        <p className="text-xs text-muted-foreground">
          {t("archived.hidden", { count: archivedCount })}{" "}
          <Link
            to="/library"
            search={(prev) => ({ ...prev, status: "archived", state: undefined })}
            className="underline underline-offset-2"
          >
            {t("archived.see")}
          </Link>{" "}
          ·{" "}
          <Link
            to="/settings"
            search={{ section: "game" }}
            className="underline underline-offset-2"
          >
            {t("archived.changeInSettings")}
          </Link>
        </p>
      )}

      {!data ? (
        <GridSkeleton />
      ) : items.length === 0 ? (
        <EmptyState filtered={Boolean(search.q || search.status || postgameOnly)} />
      ) : (
        <div className={cn(isFetching && "opacity-60")}>
          <GameGrid>
            {items.map((item) => (
              <GameCard
                key={item.gameId}
                item={item}
                showStatus={!search.status}
                sortBadge={sort}
                platformBadges={settings.libraryPlatformBadges}
              />
            ))}
          </GameGrid>
        </div>
      )}
    </section>
  );
}
