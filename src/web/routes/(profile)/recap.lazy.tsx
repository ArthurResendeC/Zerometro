import { createLazyFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon, UploadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { RecapStory } from "@/features/recap/recap-story";
import { ShareRecapDialog } from "@/features/recap/share-recap-dialog";
import { recapPeriods } from "@shared/recap";
import { periodLabel } from "@shared/recap-text";
import { recapQuery } from "@/features/recap/queries";
import { currentLocale } from "@/lib/i18n";

export const Route = createLazyFileRoute("/(profile)/recap")({ component: RecapPage });

/** Tela cheia por cima do app, como os stories: a moldura usa toda a altura que sobra. */
function RecapPage() {
  const { t } = useTranslation("recap");
  const search = Route.useSearch();
  const period = search.period ?? "week";
  const { data: recap } = useSuspenseQuery(recapQuery(period, search.date));
  const navigate = Route.useNavigate();
  const goTo = (date: string | null) => date && navigate({ search: { period, date } });
  const [sharing, setSharing] = useState(false);
  useCloseOnEscape();

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <header className="mx-auto w-full max-w-xl px-4 pt-3">
        <div className="flex items-center justify-between gap-3">
          {/* No celular o título só fica para leitores de tela: com ele, o fechar saía da tela. */}
          <h1 className="display-sm max-sm:sr-only">{t("title")}</h1>
          <fieldset className="flex shrink-0 gap-3">
            <legend className="sr-only">{t("periodLabel")}</legend>
            {recapPeriods.map((param) => (
              <Button
                key={param}
                size="sm"
                variant={param === period ? "default" : "outline"}
                aria-pressed={param === period}
                onClick={() => navigate({ search: { period: param } })}
              >
                {param === "week" ? t("week") : t("month")}
              </Button>
            ))}
          </fieldset>
          <div className="flex shrink-0 items-center">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("shareImage")}
              onClick={() => setSharing(true)}
            >
              <UploadIcon />
            </Button>
            <Button asChild variant="ghost" size="icon" aria-label={t("closeRecap")}>
              <Link to="/stats">
                <CloseIcon />
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-1 flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={period === "week" ? t("prevWeek") : t("prevMonth")}
            disabled={!recap.previous}
            onClick={() => goTo(recap.previous)}
          >
            <ArrowLeftIcon />
          </Button>
          <p className="min-w-0 text-center text-lg" aria-live="polite">
            {periodLabel(recap.period, recap.from, recap.to, currentLocale())}
            {recap.inProgress && <span className="text-muted-foreground"> {t("inProgress")}</span>}
          </p>
          <Button
            variant="ghost"
            size="icon"
            aria-label={period === "week" ? t("nextWeek") : t("nextMonth")}
            disabled={!recap.next}
            onClick={() => goTo(recap.next)}
          >
            <ArrowRightIcon />
          </Button>
        </div>
      </header>

      <RecapStory key={`${recap.period}-${recap.from}`} recap={recap} />
      <ShareRecapDialog recap={recap} open={sharing} onOpenChange={setSharing} />
    </div>
  );
}

/** Esc fecha o recap e volta para as estatísticas. */
function useCloseOnEscape() {
  const navigate = useNavigate();
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      // Com um diálogo aberto, o Esc é dele (fecha o diálogo, não o recap).
      if (event.key === "Escape" && !document.querySelector('[role="dialog"]')) {
        void navigate({ to: "/stats" });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);
}
