import { formatScore } from "@shared/ratings";
import { StarIcon } from "@/components/icons";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { YearCandidate, YearRecap } from "@shared/year-recap";
import { bracketStep } from "@shared/year-recap-bracket";
import { yearRecapText } from "@shared/year-recap-text";
import { GameCover } from "@/components/game-cover";
import { Button } from "@/components/ui/button";
import { formatMinutes } from "@/lib/format";
import { currentLocale } from "@/lib/i18n";
import { Kicker } from "@/features/recap/recap-slides";
import { useSetYearAward } from "./queries";

// O mata-mata do jogo do ano: um duelo por vez, toque no que fica. O último duelo salva o voto
// (com um candidato só, o botão de coroar). Com um voto salvo, mostra o campeão e deixa votar de
// novo (o novo voto troca o anterior).

export function BracketSlide({
  recap,
  onDecided,
}: {
  recap: YearRecap;
  /** Avisa a moldura que o slide já pode seguir (voto salvo) ou que voltou a esperar. */
  onDecided: (decided: boolean) => void;
}) {
  const { t } = useTranslation("yearRecap");
  const shared = yearRecapText(currentLocale());
  const { candidates } = recap;
  const [picks, setPicks] = useState<number[]>([]);
  const [revoting, setRevoting] = useState(false);
  const save = useSetYearAward();
  const step = bracketStep(candidates.length, picks);
  const showSaved = recap.award && !revoting;

  const champion = step.kind === "champion" ? candidates[step.winner]! : null;
  const vote = (game: YearCandidate) =>
    save.mutate({ year: recap.year, gameId: game.gameId }, { onSuccess: () => setRevoting(false) });
  /** Escolhe o que fica; o último duelo já salva o voto. */
  const choose = (index: number) => {
    const next = [...picks, index];
    setPicks(next);
    const after = bracketStep(candidates.length, next);
    if (after.kind === "champion") vote(candidates[after.winner]!);
  };

  const decided = Boolean(showSaved);
  useEffect(() => onDecided(decided), [decided, onDecided]);

  if (showSaved) {
    return (
      <>
        <Kicker>{t("bracket.kicker")}</Kicker>
        <p className="mt-2 display-xs opacity-80">{shared("award.kicker")}</p>
        <div className="my-auto flex flex-col items-center py-4 text-center">
          <StarIcon aria-hidden className="size-8" />
          <GameCover
            name={recap.award!.name}
            imageId={recap.award!.coverImageId}
            size="cover_big"
            className="mt-3 w-36"
          />
          <p className="mt-4 display-md">{recap.award!.name}</p>
          {candidates.length === 1 && (
            <p className="mt-2 text-lg opacity-80">{shared("award.walkover")}</p>
          )}
        </div>
        {candidates.length > 1 && (
          <Button
            variant="outline"
            className="self-center border-current bg-transparent text-current"
            onClick={() => {
              setPicks([]);
              setRevoting(true);
            }}
          >
            {t("bracket.revote")}
          </Button>
        )}
      </>
    );
  }

  return (
    <>
      <Kicker>{t("bracket.kicker")}</Kicker>
      <h2 className="mt-2 display-md">{t("bracket.title")}</h2>
      <p className="mt-2 text-lg leading-tight opacity-80">
        {t("bracket.intro", { count: candidates.length })}
      </p>

      {step.kind === "match" ? (
        <div className="my-auto py-3">
          <p className="text-center display-xs opacity-80">
            {t(`bracket.round.${step.round}`)}
            {step.matches > 1 &&
              ` · ${t("bracket.match", { match: step.match + 1, matches: step.matches })}`}
          </p>
          <div className="mt-3 flex items-stretch gap-2">
            <Contender game={candidates[step.a]!} onPick={() => choose(step.a)} />
            <span aria-hidden className="self-center font-pixel text-[14px]">
              {t("bracket.versus")}
            </span>
            <Contender game={candidates[step.b]!} onPick={() => choose(step.b)} />
          </div>
          {picks.length > 0 && !save.isPending && (
            <button
              type="button"
              className="mx-auto mt-4 block text-sm underline underline-offset-4 opacity-80"
              onClick={() => setPicks((p) => p.slice(0, -1))}
            >
              {t("bracket.undo")}
            </button>
          )}
        </div>
      ) : (
        <div className="my-auto flex flex-col items-center py-4 text-center" aria-live="polite">
          <GameCover
            name={champion!.name}
            imageId={champion!.coverImageId}
            size="cover_big"
            className="w-32"
          />
          <p className="mt-3 display-md">{champion!.name}</p>
          {candidates.length === 1 && (
            <>
              <p className="mt-2 text-lg opacity-80">{shared("award.walkover")}</p>
              <Button className="mt-4" disabled={save.isPending} onClick={() => vote(champion!)}>
                {t("bracket.crown", { game: champion!.name })}
              </Button>
            </>
          )}
          {save.isPending && <p className="mt-3 text-sm opacity-80">{t("bracket.saving")}</p>}
          {save.isError && (
            <div className="mt-3 space-y-2">
              <p className="text-sm">{t("bracket.error")}</p>
              <Button
                size="sm"
                variant="outline"
                className="border-current bg-transparent text-current"
                onClick={() => vote(champion!)}
              >
                {t("bracket.retry")}
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Contender({ game, onPick }: { game: YearCandidate; onPick: () => void }) {
  const { t } = useTranslation("yearRecap");
  return (
    <button
      type="button"
      aria-label={t("bracket.pick", { game: game.name })}
      onClick={onPick}
      className="flex min-w-0 flex-1 flex-col items-center border-2 border-current p-2 text-center transition-colors hover:bg-current/15 focus-visible:bg-current/15"
    >
      <GameCover name={game.name} imageId={game.coverImageId} size="cover_big" className="w-full" />
      <span className="mt-2 line-clamp-2 text-base leading-tight">{game.name}</span>
      <span className="mt-1 text-xs leading-tight opacity-80">
        {game.minutes > 0 && t("bracket.played", { time: formatMinutes(game.minutes) })}
      </span>
      <span className="text-xs leading-tight opacity-80">
        {[
          game.finished && t("bracket.finished"),
          game.rating !== null &&
            t("bracket.rating", { rating: formatScore(game.rating, currentLocale()) }),
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </button>
  );
}
