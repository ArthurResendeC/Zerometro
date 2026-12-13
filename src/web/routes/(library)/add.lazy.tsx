import { createLazyFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { type GameStatus, gameStatuses } from "@shared/domain";
import type { IgdbGameSummary } from "@shared/igdb";
import type { LibraryItem } from "@shared/library";
import { GameCover } from "@/components/game-cover";
import { PlusIcon } from "@/components/icons";
import { SearchInput } from "@/components/search-input";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { igdbSearchQuery, libraryListQuery, useAddToLibrary } from "@/features/library/queries";
import { cn } from "@/lib/utils";

export const Route = createLazyFileRoute("/(library)/add")({ component: AddGamePage });

function AddGamePage() {
  const { t } = useTranslation("library");
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const search = useQuery(igdbSearchQuery(q));
  const library = useQuery(libraryListQuery());

  // igdbId → item da biblioteca, para marcar o que já foi adicionado.
  const inLibrary = new Map(library.data?.items.map((item) => [item.igdbId, item]));
  const tooShort = q.trim().length < 2;

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="display-lg">{t("add.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("add.hint")}</p>
      </div>

      <SearchInput
        value={q}
        onChange={(next) => navigate({ search: { q: next || undefined }, replace: true })}
        placeholder={t("add.placeholder")}
      />

      {tooShort ? (
        <p className="text-sm text-muted-foreground">{t("add.tooShort")}</p>
      ) : search.isError ? (
        <p className="text-sm text-destructive">✕ {search.error.message}</p>
      ) : !search.data ? (
        <ResultsSkeleton />
      ) : search.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("add.nothingFor", { q })}</p>
      ) : (
        <ul
          className={cn(
            "frame-space bg-card pixel-frame [&>li+li]:border-t-(length:--rule) [&>li+li]:border-dashed [&>li+li]:border-muted",
            search.isFetching && "opacity-60",
          )}
        >
          {search.data.map((game) => (
            <ResultRow key={game.igdbId} game={game} existing={inLibrary.get(game.igdbId)} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ResultRow({ game, existing }: { game: IgdbGameSummary; existing?: LibraryItem }) {
  const { t } = useTranslation("library");
  const { t: tc } = useTranslation("common");
  const [status, setStatus] = useState<GameStatus>("backlog");
  const add = useAddToLibrary();
  const meta = [game.releaseYear, game.gameType, game.platforms.join(", ")].filter(Boolean);

  return (
    <li className="flex items-center gap-4 p-3">
      {/* Capa e nome abrem a página do jogo, para ver antes de adicionar. */}
      <Link
        to="/game/$igdbId"
        params={{ igdbId: game.igdbId }}
        className="group flex min-w-0 flex-1 items-center gap-4"
      >
        <GameCover
          name={game.name}
          imageId={game.coverImageId}
          size="cover_small"
          className="w-12 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg leading-6 group-hover:underline group-hover:underline-offset-4">
            {game.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">{meta.join(" · ")}</p>
        </div>
      </Link>

      {existing ? (
        <Link to="/game/$igdbId" params={{ igdbId: existing.igdbId }}>
          <StatusBadge status={existing.status} />
        </Link>
      ) : (
        <div className="flex shrink-0 items-center gap-1">
          <NativeSelect
            aria-label={t("add.statusOf", { game: game.name })}
            value={status}
            onChange={(e) => setStatus(e.target.value as GameStatus)}
            className="hidden w-40 sm:block"
          >
            {gameStatuses.map((s) => (
              <option key={s} value={s}>
                {tc(`status.${s}`)}
              </option>
            ))}
          </NativeSelect>
          <Button
            size="sm"
            disabled={add.isPending}
            onClick={() => add.mutate({ igdbId: game.igdbId, status })}
          >
            <PlusIcon /> {t("add.add")}
          </Button>
        </div>
      )}
    </li>
  );
}

function ResultsSkeleton() {
  return (
    <div className="frame-space bg-card pixel-frame">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-3">
          <Skeleton className="aspect-3/4 w-12" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
