import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, createFileRoute, useCanGoBack, useRouter } from "@tanstack/react-router";
import { z } from "zod";
import type { IgdbGamePage } from "@shared/game-page";
import { igdbIdSchema } from "@shared/igdb";
import { AddToLibraryButton, defaultAddStatus } from "@/components/add-to-library-button";
import { ArrowLeftIcon } from "@/components/icons";
import { CompletionBadge, completionAddsInfo, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AboutTab } from "@/features/game/about-tab";
import { GameInGroup } from "@/features/group/game-in-group";
import { AchievementsTab } from "@/features/game/achievements-tab";
import { GameHero, type HeroGame } from "@/features/game/game-hero";
import { YearAwardBadge } from "@/features/year-recap/year-award-badge";
import { LastNoteBlock } from "@/components/last-note";
import { MySessions } from "@/features/game/my-sessions";
import {
  type GameTab,
  gameTabs,
  type SessionSection,
  sessionSections,
  TabToggle,
} from "@/features/game/tab-toggle";
import { useNow } from "@/hooks/use-now";
import { ApiError } from "@/lib/api";
import { gamePageQuery, libraryByIgdbQuery } from "@/features/library/queries";

// Página do jogo, aberta pelo id do IGDB (na biblioteca ou não). Abas: "Sobre" (dados do IGDB),
// "Meu jogo" e "Conquistas" (essas duas só para jogos da biblioteca). O cabeçalho é o mesmo.

const searchSchema = z.object({
  /**
   * Sem aba: "my-game" se o jogo estiver na biblioteca, senão "about". Os endereços antigos
   * (?aba=sessoes, ?aba=meu-jogo) são traduzidos em `@shared/legacy-routes`.
   */
  tab: z.enum(gameTabs).optional().catch(undefined),
  /** Subtela de "Meu jogo" (sem ela, "progress"). */
  section: z.enum(sessionSections).optional().catch(undefined),
});

export const Route = createFileRoute("/game/$igdbId/")({
  params: {
    parse: (raw) => ({ igdbId: igdbIdSchema.parse(raw.igdbId) }),
    stringify: ({ igdbId }) => ({ igdbId: String(igdbId) }),
  },
  validateSearch: searchSchema,
  loader: ({ context, params }) => {
    // O IGDB começa a carregar junto, mas a página não espera por ele.
    void context.queryClient.prefetchQuery(gamePageQuery(params.igdbId));
    return context.queryClient.ensureQueryData(libraryByIgdbQuery(params.igdbId));
  },
  component: GamePage,
  errorComponent: GameLoadError,
});

function GameLoadError() {
  const { t } = useTranslation("game");
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">{t("loadError")}</p>
      <Button asChild variant="outline">
        <Link to="/library">{t("backToLibrary")}</Link>
      </Button>
    </div>
  );
}

function GamePage() {
  const { igdbId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: item } = useSuspenseQuery(libraryByIgdbQuery(igdbId));
  const page = useQuery(gamePageQuery(igdbId));

  const tab: GameTab = item ? (search.tab ?? "my-game") : "about";
  // Trocar de aba ou subtela não volta a página para o topo.
  const setTab = (next: GameTab) =>
    void navigate({ search: { tab: next }, replace: true, resetScroll: false });
  const setSection = (next: SessionSection) =>
    void navigate({ search: { tab: "my-game", section: next }, replace: true, resetScroll: false });

  // O básico vem da biblioteca (sem esperar o IGDB, sem pulo quando ele chega); o IGDB
  // completa o banner, os estúdios e o selo de status.
  const base = item ?? page.data;
  if (!base) return <PageFallback error={page.error} loading={page.isPending} />;
  const game: HeroGame = {
    igdbId,
    name: base.name,
    coverImageId: base.coverImageId,
    releaseYear: base.releaseYear,
    genres: base.genres,
    platforms: base.platforms,
    // undefined = ainda carregando (banner vazio); null = sem artwork (capa desfocada).
    heroImageId: page.isError ? null : page.data?.heroImageId,
    developers: page.data?.developers,
    publishers: page.data?.publishers,
    releaseStatus: page.data?.status,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <BackButton fallback={item ? "/library" : "/"} />
        {item ? (
          <TabToggle tab={tab} />
        ) : (
          page.data && <AddButtons game={page.data} onAdded={setTab} />
        )}
      </div>

      <GameHero
        game={game}
        badges={
          item && (
            <>
              <StatusBadge status={item.displayState} />
              {completionAddsInfo(item.status, item.completion) && item.completion && (
                <CompletionBadge completion={item.completion} />
              )}
              <YearAwardBadge igdbId={igdbId} />
            </>
          )
        }
      >
        {item && <LastNoteBlock item={item} />}
      </GameHero>

      <GameInGroup igdbId={igdbId} />

      {tab === "my-game" && item ? (
        <MySessions
          item={item}
          section={search.section ?? "progress"}
          onSectionChange={setSection}
        />
      ) : tab === "achievements" && item ? (
        <AchievementsTab item={item} />
      ) : (
        <AboutTab igdbId={igdbId} item={item} />
      )}
    </div>
  );
}

/**
 * Volta para a tela de onde veio (biblioteca, início, perfil…). Aberta direto pelo link, sem
 * histórico no app, vai para a biblioteca (ou o início, se o jogo não está nela).
 */
function BackButton({ fallback }: { fallback: "/library" | "/" }) {
  const { t } = useTranslation("game");
  const router = useRouter();
  const canGoBack = useCanGoBack();
  if (canGoBack) {
    return (
      <Button variant="ghost" size="sm" className="-ml-2" onClick={() => router.history.back()}>
        <ArrowLeftIcon /> {t("back")}
      </Button>
    );
  }
  return (
    <Button asChild variant="ghost" size="sm" className="-ml-2">
      <Link to={fallback}>
        <ArrowLeftIcon /> {fallback === "/" ? t("backHome") : t("backLibrary")}
      </Link>
    </Button>
  );
}

/**
 * Jogo fora da biblioteca: já lançado → "Próximos" (ou "Jogando", se já começou);
 * por lançar → "Desejos". Começar a jogar leva para a aba "Meu jogo".
 */
function AddButtons({ game, onAdded }: { game: IgdbGamePage; onAdded: (tab: GameTab) => void }) {
  // Datas do IGDB são em UTC.
  const today = new Date(useNow(60 * 60_000)).toISOString().slice(0, 10);
  const status = defaultAddStatus(game.releaseDate, today);
  return (
    <div className="flex flex-wrap justify-end">
      {status === "backlog" && (
        <AddToLibraryButton game={game} status="playing" onAdded={() => onAdded("my-game")} />
      )}
      <AddToLibraryButton
        game={game}
        status={status}
        variant="default"
        onAdded={() => onAdded("about")}
      />
    </div>
  );
}

/** Jogo fora da biblioteca enquanto o IGDB carrega, ou quando ele falha. */
function PageFallback({ error, loading }: { error: Error | null; loading: boolean }) {
  const { t } = useTranslation("game");
  if (loading) {
    return (
      <div className="grid gap-8 md:grid-cols-[220px_minmax(0,1fr)]" aria-busy>
        <Skeleton className="mx-auto aspect-3/4 w-44 md:w-full" />
        <div className="space-y-3">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-5 w-1/3" />
        </div>
      </div>
    );
  }
  const message =
    error instanceof ApiError && error.status === 404
      ? t("igdb.notFound")
      : error instanceof ApiError && error.status === 503
        ? t("igdb.notConfigured")
        : t("igdb.unavailable");
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">{message}</p>
      <Button asChild variant="outline">
        <Link to="/">{t("backToHome")}</Link>
      </Button>
    </div>
  );
}
