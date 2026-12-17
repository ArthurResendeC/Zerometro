import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { YearQuizId, YearRecap } from "@shared/year-recap";
import { yearRecapImageSlideIds } from "@shared/year-recap";
import { type YearSlide, yearRecapSlides } from "@shared/year-recap-text";
import { StoryFrame } from "@/features/recap/story-frame";
import { BracketSlide } from "./bracket-slide";
import { QuizSlide } from "./quiz-slide";
import { ShareYearRecapDialog } from "./share-year-recap-dialog";
import {
  CriticSlide,
  DiscoveriesSlide,
  EmptySlide,
  GamesSlide,
  GenresSlide,
  HoursSlide,
  IntroSlide,
  RhythmSlide,
  ShoppingSlide,
  SummarySlide,
  TrophiesSlide,
  yearSlideTheme,
} from "./year-recap-slides";

// A retrospectiva do ano na moldura dos stories. O quiz guarda as respostas aqui (o placar sai no
// resumo); a pergunta e o mata-mata seguram o story até a pessoa responder ou votar.

const imageSlides: ReadonlySet<string> = new Set(yearRecapImageSlideIds);

export function YearRecapStory({ recap }: { recap: YearRecap }) {
  const { t } = useTranslation("yearRecap");
  const slides = useMemo(() => yearRecapSlides(recap), [recap]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<Record<YearQuizId, number>>>({});
  const [voted, setVoted] = useState(false);
  const [sharing, setSharing] = useState<YearSlide | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const current = slides[Math.min(index, slides.length - 1)]!;
  const onDecided = useCallback((decided: boolean) => setVoted(decided), []);

  const question = current.startsWith("quiz-")
    ? recap.quiz.find((q) => `quiz-${q.id}` === current)
    : undefined;
  const waiting =
    (question !== undefined && answers[question.id] === undefined) ||
    (current === "bracket" && !voted);

  const score = {
    right: recap.quiz.filter((q) => answers[q.id] === q.answer).length,
    total: recap.quiz.length,
  };

  return (
    <>
      <StoryFrame
        slides={slides}
        index={index}
        onIndexChange={setIndex}
        theme={yearSlideTheme}
        title={(id) => t(`slide.${id}`)}
        waiting={waiting}
        held={shareOpen}
        label={t("storyLabel")}
        onImage={
          imageSlides.has(current)
            ? (id) => {
                setSharing(id);
                setShareOpen(true);
              }
            : null
        }
      >
        {question ? (
          <QuizSlide
            recap={recap}
            question={question}
            chosen={answers[question.id]}
            onChoose={(choice) => setAnswers((a) => ({ ...a, [question.id]: choice }))}
          />
        ) : (
          <Slide id={current} recap={recap} score={score} onDecided={onDecided} />
        )}
      </StoryFrame>

      {sharing && (
        <ShareYearRecapDialog
          recap={recap}
          slide={sharing}
          open={shareOpen}
          onOpenChange={setShareOpen}
        />
      )}
    </>
  );
}

function Slide({
  id,
  recap,
  score,
  onDecided,
}: {
  id: YearSlide;
  recap: YearRecap;
  score: { right: number; total: number };
  onDecided: (decided: boolean) => void;
}) {
  switch (id) {
    case "intro":
      return <IntroSlide recap={recap} />;
    case "hours":
      return <HoursSlide recap={recap} />;
    case "rhythm":
      return <RhythmSlide recap={recap} />;
    case "games":
      return <GamesSlide recap={recap} />;
    case "genres":
      return <GenresSlide recap={recap} />;
    case "discoveries":
      return <DiscoveriesSlide recap={recap} />;
    case "trophies":
      return <TrophiesSlide recap={recap} />;
    case "critic":
      return <CriticSlide recap={recap} />;
    case "shopping":
      return <ShoppingSlide recap={recap} />;
    case "bracket":
      return <BracketSlide recap={recap} onDecided={onDecided} />;
    case "summary":
      return <SummarySlide recap={recap} score={score} />;
    case "empty":
      return <EmptySlide recap={recap} />;
    default:
      return null;
  }
}
