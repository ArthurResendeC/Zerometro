import { useTranslation } from "react-i18next";
import { pick, type YearQuizQuestion, type YearRecap } from "@shared/year-recap";
import { monthName, weekdayName } from "@shared/year-recap-text";
import { GameCover } from "@/components/game-cover";
import { currentLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Kicker } from "@/features/recap/recap-slides";

// Uma pergunta do quiz: 4 opções; ao escolher, revela a certa e uma reação (com humor). Até a
// resposta, o story fica parado (StoryFrame `waiting`).

const RIGHT = ["quiz.right.1", "quiz.right.2", "quiz.right.3"] as const;
const WRONG = ["quiz.wrong.1", "quiz.wrong.2", "quiz.wrong.3"] as const;

export function QuizSlide({
  recap,
  question,
  chosen,
  onChoose,
}: {
  recap: YearRecap;
  question: YearQuizQuestion;
  /** O índice escolhido; undefined enquanto não respondeu. */
  chosen: number | undefined;
  onChoose: (index: number) => void;
}) {
  const { t } = useTranslation("yearRecap");
  const answered = chosen !== undefined;
  const right = chosen === question.answer;
  const label = (index: number) => optionLabel(question, index, t);

  return (
    <>
      <Kicker>{t("quiz.kicker")}</Kicker>
      <h2 className="mt-2 display-md">{t(`quiz.${question.id}`, { year: recap.year })}</h2>

      <fieldset className="my-auto py-4">
        <legend className="sr-only">{t("quiz.options")}</legend>
        <div className="grid gap-3">
          {question.options.map((_, index) => {
            const isAnswer = index === question.answer;
            const isChosen = index === chosen;
            return (
              <button
                // oxlint-disable-next-line react/no-array-index-key -- as opções não mudam de lugar
                key={index}
                type="button"
                disabled={answered}
                aria-pressed={isChosen}
                onClick={() => onChoose(index)}
                className={cn(
                  "flex min-h-12 items-center gap-3 border-2 border-current p-2 text-left text-lg leading-tight transition-colors",
                  !answered && "hover:bg-current/15 focus-visible:bg-current/15",
                  answered && isAnswer && "bg-current/25",
                  answered && !isAnswer && !isChosen && "opacity-50",
                  answered && isChosen && !isAnswer && "line-through",
                )}
              >
                {question.id === "topGame" && (
                  <GameCover
                    name={question.options[index]!.name}
                    imageId={question.options[index]!.coverImageId}
                    size="thumb"
                    className="w-8 shrink-0"
                  />
                )}
                <span className="line-clamp-2">{label(index)}</span>
                {answered && isAnswer && (
                  <span aria-hidden className="ml-auto font-pixel text-[12px]">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="min-h-16" aria-live="polite">
        {answered && (
          <>
            <p className="display-sm">{t(pick(right ? RIGHT : WRONG, recap.seed, question.id))}</p>
            {!right && (
              <p className="mt-1 text-lg leading-tight opacity-80">
                {t("quiz.answer", { answer: label(question.answer) })}
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}

function optionLabel(
  question: YearQuizQuestion,
  index: number,
  t: ReturnType<typeof useTranslation<"yearRecap">>["t"],
): string {
  const locale = currentLocale();
  switch (question.id) {
    case "hours": {
      const range = question.options[index]!;
      return t("quiz.hoursRange", { min: range.min, max: range.max });
    }
    case "topGame":
      return question.options[index]!.name;
    case "month":
      return capitalize(monthName(question.options[index]!, locale));
    case "weekday":
      return capitalize(weekdayName(question.options[index]!, locale));
    case "finished":
      return String(question.options[index]!);
  }
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}
