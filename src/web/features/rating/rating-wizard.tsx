import { useForm, useStore } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useId, useState } from "react";
import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import type { CompletionItem } from "@shared/completions";
import type { LibraryItem } from "@shared/library";
import {
  type Criterion,
  type CriterionId,
  type CriterionWeights,
  presetNotApplicable,
  presetWeights,
  ratingCriteria,
  type RatingPreset,
  ratingPresets,
} from "@shared/rating-criteria";
import {
  computeRating,
  formatScore,
  MIN_APPLICABLE_CRITERIA,
  type RatingInput,
  type RatingMode,
  ratingModes,
  type RatingTemplate,
} from "@shared/ratings";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, StarIcon } from "@/components/icons";
import { SegmentedToggle } from "@/components/segmented-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { XpBar } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { formatCompletion } from "@/lib/format";
import { currentLocale } from "@/lib/i18n";
import { useUpdateSettings } from "@/features/settings/queries";
import { cn } from "@/lib/utils";
import {
  draftScores,
  draftToInput,
  ENJOYMENT_STEP,
  initialDraft,
  INTRO_STEP,
  SUMMARY_STEP,
} from "./rating-draft";
import { type RatingDraft, useRatingDrafts } from "./rating-draft-store";
import { RatingRadar } from "./rating-radar";
import { ScoreScale } from "./score-scale";

// Avaliação guiada em passos: introdução (preset e playthrough), um passo por critério, a nota
// de coração e o resumo (radar, as três notas, pesos e review). O estado fica no TanStack Form
// e o rascunho, neste aparelho (fechar a aba não perde o que já foi respondido).

/** Máximo do slider de peso (a API aceita até `MAX_CRITERION_WEIGHT`). */
const WEIGHT_SLIDER_MAX = 30;

const criterionAt = (step: number): Criterion | undefined => ratingCriteria[step - 1];

type RatingT = TFunction<"library">;

const numberText = (value: number) =>
  value.toLocaleString(currentLocale() === "en" ? "en-US" : "pt-BR");

interface RatingWizardProps {
  item: LibraryItem;
  template: RatingTemplate;
  completions: CompletionItem[];
  /** Começa direto na nota de coração ("Só quero dar uma nota"). */
  quickStart?: boolean;
  saving: boolean;
  onSave: (input: RatingInput) => Promise<unknown>;
}

export function RatingWizard({
  item,
  template,
  completions,
  quickStart = false,
  saving,
  onSave,
}: RatingWizardProps) {
  const { t } = useTranslation("library");
  const saved = useRatingDrafts((s) => s.drafts[item.gameId]);
  const saveDraft = useRatingDrafts((s) => s.save);
  const discardDraft = useRatingDrafts((s) => s.discard);
  // O rascunho só vale na primeira montagem (depois, quem manda é o formulário).
  const [restored] = useState(() => (quickStart ? undefined : saved));
  const fresh = () => {
    const base = initialDraft(template, completions);
    return quickStart ? { ...base, quick: true, step: ENJOYMENT_STEP } : base;
  };

  const form = useForm({
    defaultValues: restored ?? fresh(),
    onSubmit: async ({ value }) => {
      await onSave(draftToInput(value));
      discardDraft(item.gameId);
    },
  });
  const values = useStore(form.store, (s) => s.values);
  const set = <K extends keyof RatingDraft>(key: K, value: RatingDraft[K]) =>
    form.setFieldValue(key, value as never);

  // Só vira rascunho depois de começar (abrir e fechar a introdução não deixa nada para trás).
  useEffect(() => {
    if (values.step !== INTRO_STEP) saveDraft(item.gameId, values);
  }, [item.gameId, values, saveDraft]);

  const step = values.step;
  const goTo = (next: number) => {
    set("step", next);
    window.scrollTo({ top: 0 });
  };
  const next = () => goTo(values.quick && step === INTRO_STEP ? ENJOYMENT_STEP : step + 1);
  const back = () => goTo(values.quick && step === ENJOYMENT_STEP ? INTRO_STEP : step - 1);

  function restart() {
    discardDraft(item.gameId);
    form.reset(fresh());
  }

  const criterion = criterionAt(step);
  const totalSteps = values.quick ? 2 : SUMMARY_STEP;
  const progressStep = values.quick ? (step === INTRO_STEP ? 0 : 1) : step;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
      className="space-y-5"
    >
      <div className="flex items-center gap-3">
        <XpBar
          value={(progressStep / totalSteps) * 100}
          cells={values.quick ? 2 : 15}
          label={t("rt.progress")}
        />
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {criterion ? t("rt.stepOf", { step, total: ratingCriteria.length }) : stepTitle(step, t)}
        </span>
      </div>

      {restored && step > INTRO_STEP && (
        <p className="text-xs text-muted-foreground">
          {t("rt.draftRecovered")}{" "}
          <button type="button" onClick={restart} className="cursor-pointer text-info underline">
            {t("rt.restart")}
          </button>
        </p>
      )}

      {step === INTRO_STEP && (
        <IntroStep
          item={item}
          template={template}
          completions={completions}
          draft={values}
          onPreset={(preset) => {
            set("preset", preset);
            set("weights", presetWeights(preset, template.baseWeights));
            // Só mexe no "Não se aplica" de quem ainda não tem nota.
            const answered = new Set(Object.keys(values.scores));
            set(
              "notApplicable",
              presetNotApplicable(preset).filter((id) => !answered.has(id)),
            );
          }}
          onCompletion={(id) => set("completionId", id)}
          onStart={() => {
            set("quick", false);
            goTo(1);
          }}
          onQuick={() => {
            set("quick", true);
            goTo(ENJOYMENT_STEP);
          }}
        />
      )}

      {criterion && (
        <CriterionStep
          key={criterion.id}
          criterion={criterion}
          template={template}
          draft={values}
          onScore={(score) => {
            set("scores", { ...values.scores, [criterion.id]: score });
            set(
              "notApplicable",
              values.notApplicable.filter((id) => id !== criterion.id),
            );
          }}
          onNotApplicable={() => {
            const { [criterion.id]: _, ...rest } = values.scores;
            set("scores", rest);
            if (!values.notApplicable.includes(criterion.id))
              set("notApplicable", [...values.notApplicable, criterion.id]);
          }}
          onNote={(text) =>
            set("criterionNotes", { ...values.criterionNotes, [criterion.id]: text })
          }
          onBack={back}
          onNext={next}
        />
      )}

      {step === ENJOYMENT_STEP && (
        <EnjoymentStep
          value={values.enjoyment}
          onChange={(v) => set("enjoyment", v)}
          quick={values.quick}
          saving={saving}
          onBack={back}
          onNext={next}
        />
      )}

      {step === SUMMARY_STEP && (
        <SummaryStep
          template={template}
          draft={values}
          saving={saving}
          onMode={(mode) => set("mode", mode)}
          onWeights={(weights) => {
            set("weights", weights);
            set("preset", "custom");
          }}
          onResetWeights={() => {
            const preset = values.preset === "custom" ? template.suggestedPreset : values.preset;
            set("preset", preset);
            set("weights", presetWeights(preset, template.baseWeights));
          }}
          onReview={(text) => set("review", text)}
          onReviewCriteria={() => goTo(1)}
          onBack={back}
        />
      )}
    </form>
  );
}

function stepTitle(step: number, t: RatingT) {
  if (step === INTRO_STEP) return t("rt.stepStart");
  if (step === ENJOYMENT_STEP) return t("rt.stepHeart");
  return t("rt.stepSummary");
}

// ---------------------------------------------------------------------------
// Introdução

function IntroStep({
  item,
  template,
  completions,
  draft,
  onPreset,
  onCompletion,
  onStart,
  onQuick,
}: {
  item: LibraryItem;
  template: RatingTemplate;
  completions: CompletionItem[];
  draft: RatingDraft;
  onPreset: (preset: RatingPreset) => void;
  onCompletion: (id: number | null) => void;
  onStart: () => void;
  onQuick: () => void;
}) {
  const { t } = useTranslation("library");
  const { t: ti } = useTranslation("info");
  const presetId = useId();
  const completionId = useId();
  const firstTime =
    template.latest === null && Object.values(template.calibration).every((c) => c.length === 0);
  const choosable = ratingPresets.filter((p) => p !== "custom");

  return (
    <Card className="space-y-5">
      <div className="space-y-2">
        <h1 className="display-md">{t("rt.title", { name: item.name })}</h1>
        {firstTime ? (
          <p className="text-sm text-muted-foreground">
            <Trans t={t} i18nKey="rt.introFirst" components={{ em: <em /> }} />{" "}
            <Link to="/how-we-rate" className="text-info underline">
              {t("rt.howWeRate")}
            </Link>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("rt.introCount", { n: ratingCriteria.length })}{" "}
            <Link to="/how-we-rate" className="text-info underline">
              {t("rt.howWeRate")}
            </Link>
          </p>
        )}
      </div>

      <div className={cn("grid gap-4", completions.length > 0 && "sm:grid-cols-2")}>
        <div className="space-y-2">
          <Label htmlFor={presetId}>{t("rt.presetLabel")}</Label>
          <NativeSelect
            id={presetId}
            value={draft.preset === "custom" ? template.suggestedPreset : draft.preset}
            onChange={(e) => onPreset(e.target.value as RatingPreset)}
          >
            {choosable.map((p) => (
              <option key={p} value={p}>
                {ti(`preset.${p}.label`)}
                {p === template.suggestedPreset ? t("rt.suggested") : ""}
              </option>
            ))}
          </NativeSelect>
          <p className="text-xs text-muted-foreground">
            {ti(
              `preset.${draft.preset === "custom" ? template.suggestedPreset : draft.preset}.description` as "preset.default.description",
            )}
          </p>
        </div>

        {completions.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor={completionId}>{t("rt.playthrough")}</Label>
            <NativeSelect
              id={completionId}
              value={draft.completionId?.toString() ?? ""}
              onChange={(e) => onCompletion(e.target.value ? Number(e.target.value) : null)}
            >
              {completions.map((c) => (
                <option key={c.id} value={c.id}>
                  {formatCompletion(t(`rt.done.${c.type}`), c.completedOn)}
                </option>
              ))}
              <option value="">{t("rt.noneSpecial")}</option>
            </NativeSelect>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center">
        <Button type="button" onClick={onStart}>
          {t("rt.start")} <ArrowRightIcon />
        </Button>
        <Button type="button" variant="link" onClick={onQuick}>
          {t("rt.quick")}
        </Button>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Um critério

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

function CriterionStep({
  criterion,
  template,
  draft,
  onScore,
  onNotApplicable,
  onNote,
  onBack,
  onNext,
}: {
  criterion: Criterion;
  template: RatingTemplate;
  draft: RatingDraft;
  onScore: (score: number) => void;
  onNotApplicable: () => void;
  onNote: (text: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation("library");
  const { t: ti } = useTranslation("info");
  const score = draft.scores[criterion.id] ?? null;
  const notApplicable = draft.notApplicable.includes(criterion.id);
  const answered = score !== null || notApplicable;
  const note = draft.criterionNotes[criterion.id] ?? "";
  const [showNote, setShowNote] = useState(note !== "");
  const noteId = useId();
  const calibration = template.calibration[criterion.id];
  const previous = template.latest?.scores[criterion.id];

  // Atalhos: 1–7 dão a nota, N marca "Não se aplica", Enter avança.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (/^[1-7]$/.test(e.key)) onScore(Number(e.key));
      else if (e.key.toLowerCase() === "n") onNotApplicable();
      else if (e.key === "Enter" && answered) {
        e.preventDefault();
        onNext();
      } else return;
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onScore, onNotApplicable, onNext, answered]);

  return (
    <Card className="space-y-5">
      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground">{ti(`groups.${criterion.group}`)}</p>
        <h1 className="display-md">{ti(`criteria.${criterion.id}.label`)}</h1>
        <p className="text-lg">{ti(`criteria.${criterion.id}.question`)}</p>
      </div>

      <ScoreScale
        label={ti(`criteria.${criterion.id}.question`)}
        value={score}
        notApplicable={notApplicable}
        onChange={onScore}
        onNotApplicable={onNotApplicable}
        low={ti(`criteria.${criterion.id}.low`)}
        high={ti(`criteria.${criterion.id}.high`)}
      />

      {(calibration.length > 0 || typeof previous === "number") && (
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">{t("rt.calibrate")}</p>
          <ul className="flex flex-wrap gap-1.5">
            {typeof previous === "number" && (
              <li className="bg-muted px-2 py-1 text-xs">{t("rt.prevRating", { n: previous })}</li>
            )}
            {calibration.map((entry) => (
              <li key={entry.gameId} className="bg-muted px-2 py-1 text-xs">
                {t("rt.entry", { name: entry.name, n: entry.score })}
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="group text-sm">
        <summary className="cursor-pointer text-info">{t("rt.why")}</summary>
        <div className="mt-2 space-y-2 text-muted-foreground">
          <p>{ti(`criteria.${criterion.id}.why`)}</p>
          <p>
            <span className="text-foreground">{t("rt.example")}</span>{" "}
            {ti(`criteria.${criterion.id}.example`)}
          </p>
        </div>
      </details>

      {showNote ? (
        <div className="space-y-2">
          <Label htmlFor={noteId}>{t("rt.comment")}</Label>
          <Textarea
            id={noteId}
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => onNote(e.target.value)}
          />
        </div>
      ) : (
        <Button
          type="button"
          variant="link"
          className="self-start"
          onClick={() => setShowNote(true)}
        >
          {t("rt.addComment")}
        </Button>
      )}

      <StepNav onBack={onBack}>
        <Button type="button" onClick={onNext} disabled={!answered}>
          {t("rt.next")} <ArrowRightIcon />
        </Button>
      </StepNav>
    </Card>
  );
}

function StepNav({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  const { t } = useTranslation("library");
  return (
    <div className="flex flex-wrap items-center justify-between">
      <Button type="button" variant="outline" onClick={onBack}>
        <ArrowLeftIcon /> {t("rt.back")}
      </Button>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Nota de coração

function EnjoymentStep({
  value,
  onChange,
  quick,
  saving,
  onBack,
  onNext,
}: {
  value: number;
  onChange: (value: number) => void;
  quick: boolean;
  saving: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation("library");
  return (
    <Card className="space-y-6">
      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground">{t("rt.heartLabel")}</p>
        <h1 className="display-md">{t("rt.heartQ")}</h1>
        <p className="text-sm text-muted-foreground">{t("rt.heartHelp")}</p>
      </div>
      <p className="text-center display-xl tabular-nums" aria-live="polite">
        {numberText(value)}
      </p>
      <Slider
        thumbLabel={t("rt.heartLabel")}
        min={0}
        max={10}
        step={0.5}
        value={[value]}
        onValueChange={([v = value]) => onChange(v)}
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>0</span>
        <span>10</span>
      </div>
      <StepNav onBack={onBack}>
        {quick ? (
          <Button type="submit" disabled={saving}>
            <CheckIcon /> {saving ? t("rt.saving") : t("rt.saveScore")}
          </Button>
        ) : (
          <Button type="button" onClick={onNext}>
            {t("rt.seeSummary")} <ArrowRightIcon />
          </Button>
        )}
      </StepNav>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Resumo

function SummaryStep({
  template,
  draft,
  saving,
  onMode,
  onWeights,
  onResetWeights,
  onReview,
  onReviewCriteria,
  onBack,
}: {
  template: RatingTemplate;
  draft: RatingDraft;
  saving: boolean;
  onMode: (mode: RatingMode) => void;
  onWeights: (weights: CriterionWeights) => void;
  onResetWeights: () => void;
  onReview: (text: string) => void;
  onReviewCriteria: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation("library");
  const reviewId = useId();
  const modeOptions = ratingModes.map((mode) => ({ value: mode, label: t(`rt.mode.${mode}`) }));
  const scores = draftScores(draft);
  const result = computeRating({
    scores,
    weights: draft.weights,
    enjoyment: draft.enjoyment,
    mode: draft.mode,
    blendWeight: template.blendWeight,
  });

  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <h1 className="display-md">{t("rt.summary")}</h1>
        <RatingRadar scores={scores} caption={t("rt.radarCaption")} />

        <dl className="grid grid-cols-3 gap-2 text-center">
          <ScoreTile
            label={t("rt.calc")}
            value={result.weighted === null ? "—" : formatScore(result.weighted, currentLocale())}
          />
          <ScoreTile label={t("rt.heart")} value={formatScore(result.gut, currentLocale())} />
          <ScoreTile
            label={t("rt.final")}
            value={formatScore(result.final, currentLocale())}
            highlight
          />
        </dl>

        {result.weighted === null && (
          <p className="text-sm text-muted-foreground">
            {t("rt.noCalc", { min: MIN_APPLICABLE_CRITERIA })}
          </p>
        )}

        {result.divergent && (
          <output className="block space-y-2 bg-muted p-3 text-sm">
            <p>{t("rt.divergence")}</p>
            <div className="flex flex-wrap">
              <Button type="button" size="sm" variant="outline" onClick={onReviewCriteria}>
                {t("rt.reviewCriteria")}
              </Button>
              {draft.mode !== "gut" && (
                <Button type="button" size="sm" variant="outline" onClick={() => onMode("gut")}>
                  {t("rt.useHeart")}
                </Button>
              )}
            </div>
          </output>
        )}

        {result.weighted !== null && (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{t("rt.finalScore")}</p>
            <SegmentedToggle
              legend={t("rt.finalHow")}
              options={modeOptions}
              value={draft.mode}
              onChange={onMode}
            />
            {draft.mode === "blend" && (
              <p className="text-xs text-muted-foreground">
                {t("rt.blendNote", {
                  calc: Math.round(template.blendWeight * 100),
                  gut: Math.round((1 - template.blendWeight) * 100),
                })}
              </p>
            )}
          </div>
        )}
      </Card>

      {result.weighted !== null && (
        <WeightsEditor
          draft={draft}
          template={template}
          onWeights={onWeights}
          onReset={onResetWeights}
        />
      )}

      <Card className="space-y-2">
        <Label htmlFor={reviewId}>{t("rt.review")}</Label>
        <Textarea
          id={reviewId}
          rows={4}
          maxLength={5000}
          placeholder={t("rt.reviewPlaceholder")}
          value={draft.review}
          onChange={(e) => onReview(e.target.value)}
        />
      </Card>

      <StepNav onBack={onBack}>
        <Button type="submit" disabled={saving}>
          <StarIcon /> {saving ? t("rt.saving") : t("rt.saveRating")}
        </Button>
      </StepNav>
    </div>
  );
}

function ScoreTile({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "m-0.5 space-y-1 px-2 py-3 pixel-frame-thin",
        highlight ? "bg-primary text-primary-foreground" : "bg-card",
      )}
    >
      <dt className={cn("text-xs", highlight ? "" : "text-muted-foreground")}>{label}</dt>
      <dd className="display-lg tabular-nums">{value}</dd>
    </div>
  );
}

function WeightsEditor({
  draft,
  template,
  onWeights,
  onReset,
}: {
  draft: RatingDraft;
  template: RatingTemplate;
  onWeights: (weights: CriterionWeights) => void;
  onReset: () => void;
}) {
  const { t } = useTranslation("library");
  const { t: ti } = useTranslation("info");
  const updateSettings = useUpdateSettings();
  const applicable = ratingCriteria.filter(
    (c) => !draft.notApplicable.includes(c.id) && draft.scores[c.id] !== undefined,
  );
  const total = applicable.reduce((sum, c) => sum + draft.weights[c.id], 0);
  const setWeight = (id: CriterionId, value: number) =>
    onWeights({ ...draft.weights, [id]: value });

  return (
    <Card>
      <details>
        <summary className="cursor-pointer display-xs">
          {t("rt.weightsTitle", { preset: ti(`preset.${draft.preset}.label`) })}
        </summary>
        <div className="mt-4 space-y-4">
          <p className="text-sm text-muted-foreground">{t("rt.weightsHelp")}</p>
          <ul className="space-y-3">
            {applicable.map((c) => (
              <li key={c.id} className="space-y-1.5">
                <div className="flex justify-between gap-2 text-sm">
                  <span>{ti(`criteria.${c.id}.label`)}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {numberText(draft.weights[c.id])}
                    {total > 0 && ` · ${Math.round((draft.weights[c.id] / total) * 100)}%`}
                  </span>
                </div>
                <Slider
                  thumbLabel={t("rt.weightOf", { name: ti(`criteria.${c.id}.label`) })}
                  min={0}
                  max={WEIGHT_SLIDER_MAX}
                  step={1}
                  value={[draft.weights[c.id]]}
                  onValueChange={([v = 0]) => setWeight(c.id, v)}
                />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap">
            <Button type="button" size="sm" variant="outline" onClick={onReset}>
              {t("rt.backPreset")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={updateSettings.isPending}
              onClick={() => updateSettings.mutate({ ratingCustomWeights: draft.weights })}
            >
              {t("rt.useAsDefault")}
            </Button>
            {template.customWeights && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={updateSettings.isPending}
                onClick={() => updateSettings.mutate({ ratingCustomWeights: null })}
              >
                {t("rt.backMethod")}
              </Button>
            )}
          </div>
        </div>
      </details>
    </Card>
  );
}
