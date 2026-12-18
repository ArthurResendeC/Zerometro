import { createLazyFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon, UploadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { yearRecapQuery } from "@/features/year-recap/queries";
import { YearRecapStory } from "@/features/year-recap/year-recap-story";
import { ShareYearRecapDialog } from "@/features/year-recap/share-year-recap-dialog";

export const Route = createLazyFileRoute("/(profile)/year-recap")({ component: YearRecapPage });

/** Tela cheia por cima do app, como o recap: a moldura usa toda a altura que sobra. */
function YearRecapPage() {
  const { t } = useTranslation("yearRecap");
  const search = Route.useSearch();
  const { data: recap } = useSuspenseQuery(yearRecapQuery(search.year));
  const navigate = Route.useNavigate();
  const [sharing, setSharing] = useState(false);
  useCloseOnEscape();

  // Os anos vêm do mais recente ao mais antigo.
  const position = recap.years.indexOf(recap.year);
  const older = position >= 0 ? recap.years[position + 1] : undefined;
  const newer = position > 0 ? recap.years[position - 1] : undefined;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <header className="mx-auto w-full max-w-xl px-4 pt-3">
        {/* No celular os anos descem para uma linha só deles: na mesma linha do título, eles
            empurravam o compartilhar e o fechar para fora da tela. */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h1 className="display-sm">{t("title")}</h1>
          <div className="order-last flex w-full items-center justify-center gap-1 sm:order-none sm:w-auto">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("prevYear")}
              disabled={older === undefined}
              onClick={() => older && navigate({ search: { year: older } })}
            >
              <ArrowLeftIcon />
            </Button>
            <p className="min-w-16 text-center text-lg tabular-nums" aria-live="polite">
              {recap.year}
              {recap.inProgress && <span className="sr-only"> {t("inProgress")}</span>}
            </p>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("nextYear")}
              disabled={newer === undefined}
              onClick={() => newer && navigate({ search: { year: newer } })}
            >
              <ArrowRightIcon />
            </Button>
          </div>
          <div className="flex shrink-0 items-center">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("shareImage")}
              onClick={() => setSharing(true)}
            >
              <UploadIcon />
            </Button>
            <Button asChild variant="ghost" size="icon" aria-label={t("close")}>
              <Link to="/stats">
                <CloseIcon />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <YearRecapStory key={recap.year} recap={recap} />
      <ShareYearRecapDialog recap={recap} open={sharing} onOpenChange={setSharing} />
    </div>
  );
}

/** Esc fecha a retrospectiva e volta para as estatísticas. */
function useCloseOnEscape() {
  const navigate = useNavigate();
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector('[role="dialog"]')) {
        void navigate({ to: "/stats" });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);
}
