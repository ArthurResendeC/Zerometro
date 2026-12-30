import { useForm } from "@tanstack/react-form";
import { type ReactNode, useId, useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { todayIn } from "@shared/dates";
import { type CompletionType, type GameStatus, gameStatuses } from "@shared/domain";
import {
  type LibraryItem,
  emulationTargets,
  MAX_PRIOR_MINUTES,
  priorMinutesSchema,
  storeSuggestionsIn,
  subscriptionSuggestions,
  type UpdateLibraryEntryInput,
} from "@shared/library";
import { parseBrl } from "@shared/money";
import { vmsg } from "@shared/i18n/validation";
import { DateInput, dateField } from "@/components/date-input";
import { DurationInput } from "@/components/duration-input";
import { FieldErrors } from "@/components/field-errors";
import { TimerIcon, TrashIcon } from "@/components/icons";
import { QueryTabs } from "@/components/query-tabs";
import { TimerButton } from "@/components/timer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { NativeSelect } from "@/components/ui/native-select";
import { XpBar } from "@/components/ui/progress";
import { PlaytimeSourceControl } from "@/features/steam/playtime-source";
import { SteamSyncIconButton } from "@/features/steam/sync-game-button";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatHoursFromSeconds, formatMinutes, formatPercent } from "@/lib/format";
import { currentLocale } from "@/lib/i18n";
import { useRemoveFromLibrary, useUpdateLibraryEntry } from "@/features/library/queries";
import { SessionsTimeline } from "./sessions-timeline";
import { useLogSessionDialog } from "@/features/sessions/log-session-dialog-store";
import { CompleteDialog, CompletionsSection } from "./completions-section";
import { ObjectivesSection } from "./objectives-section";
import { ProgressGoalControl } from "./progress-goal";
import { RatingSection } from "./rating-section";
import { useRatePrompt } from "@/features/rating/use-rate-prompt";
import { type SessionSection, sessionSections } from "./tab-toggle";

// Aba "Meu jogo" da página do jogo, em subtelas: progresso (tempo, conclusões, avaliação e
// objetivos), sessões e detalhes da entrada (que mudam pouco e não precisam ficar à vista).

/** Só para jogos da biblioteca. Ao remover, a página continua aberta, já sem esta aba. */
export function MySessions({
  item,
  section,
  onSectionChange,
}: {
  item: LibraryItem;
  section: SessionSection;
  onSectionChange: (section: SessionSection) => void;
}) {
  const { t } = useTranslation("game");
  const openLogSession = useLogSessionDialog((state) => state.openNew);
  /** Diálogo "Marcar como zerado": fechado (null) ou aberto com o tipo já escolhido. */
  const [completeWith, setCompleteWith] = useState<CompletionType | null>(null);
  /** "Todos os objetivos concluídos. Marcar como 100%?" */
  const [suggestFull, setSuggestFull] = useState(false);

  return (
    <div className="space-y-6">
      <SectionNav section={section} />

      {section === "progress" && (
        <>
          <PlayedSummary item={item} />
          <CompletionsSection
            item={item}
            onMarkCompleted={() => setCompleteWith(nextLevel(item))}
          />
          <RatingSection item={item} />
          <ObjectivesSection item={item} onAllDone={() => setSuggestFull(true)} />
        </>
      )}
      <CompleteDialog item={item} openWith={completeWith} onClose={() => setCompleteWith(null)} />
      <AlertDialog open={suggestFull} onOpenChange={setSuggestFull}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("meu.allDone")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("meu.markFull", { game: item.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("meu.notNow")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => setCompleteWith("full")}>
              {t("meu.markFullButton")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {section === "sessions" && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <h2 className="display-md">{t("meu.sessions")}</h2>
              {/* Faltou sessão que veio da Steam? Sincroniza daqui mesmo. */}
              <SteamSyncIconButton item={item} />
            </div>
            <div className="flex flex-wrap justify-end">
              <Button size="sm" variant="outline" onClick={() => openLogSession(item.gameId)}>
                <TimerIcon /> {t("meu.logSession")}
              </Button>
              <TimerButton gameId={item.gameId} size="sm" />
            </div>
          </div>
          <SessionsTimeline gameId={item.gameId} />
        </section>
      )}

      {/* Sempre montado: o que foi alterado sobrevive à troca de subtela, e a barra de salvar
          continua à mão. */}
      <EntryForm
        key={item.updatedAt}
        item={item}
        visible={section === "details"}
        onShow={() => onSectionChange("details")}
      >
        <RemoveButton item={item} />
      </EntryForm>
    </div>
  );
}

/** As subtelas, no mesmo estilo das abas de status da biblioteca. */
function SectionNav({ section }: { section: SessionSection }) {
  const { t } = useTranslation("game");
  return (
    <QueryTabs
      label={t("meu.sections")}
      variant="tabs"
      value={section}
      tabs={sessionSections.map((option) => ({
        value: option,
        search: { tab: "my-game", section: option },
        label: t(`section.${option}`),
      }))}
    />
  );
}

function PlayedSummary({ item }: { item: LibraryItem }) {
  const { t } = useTranslation("game");
  const ttb = item.timeToBeat;
  const stats = [
    { label: t("meu.played"), value: formatMinutes(item.minutesPlayed) },
    { label: t("about.ttb.main"), value: ttb?.mainSec ? formatHoursFromSeconds(ttb.mainSec) : "—" },
    {
      label: t("about.ttb.extras"),
      value: ttb?.extraSec ? formatHoursFromSeconds(ttb.extraSec) : "—",
    },
    { label: "100%", value: ttb?.completeSec ? formatHoursFromSeconds(ttb.completeSec) : "—" },
  ];

  return (
    <Card className="gap-3">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="display-xs text-muted-foreground">{s.label}</dt>
            <dd className="mt-2 display-sm tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>
      {item.progress !== null && (
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <XpBar
              value={item.progress * 100}
              cells={20}
              tone={item.progressDone ? "finished" : "primary"}
              label={t("meu.progressLabel", {
                target: t(`goal.${item.progressGoal}`),
              })}
            />
            <span className="display-xs tabular-nums">{formatPercent(item.progress)}</span>
          </div>
          <p className="text-xs text-muted-foreground">{progressText(item, item.progress, t)}</p>
        </div>
      )}
      <ProgressGoalControl key={item.updatedAt} item={item} />
      {item.playtimeSource === "sessions" && item.priorMinutes > 0 && (
        <p className="text-xs text-muted-foreground">
          {t("meu.priorBefore", { time: formatMinutes(item.priorMinutes) })}
          {item.sessionMinutes > 0 &&
            t("meu.priorAnd", { time: formatMinutes(item.sessionMinutes) })}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {item.sessionsCount === 0
          ? t("meu.noSessions")
          : t("meu.sessionsCount", { n: item.sessionsCount, count: item.sessionsCount }) +
            (item.lastPlayedOn ? t("meu.lastOn", { date: formatDate(item.lastPlayedOn) }) : "")}
      </p>
      <PlaytimeSourceControl item={item} />
    </Card>
  );
}

interface EntryFormValues {
  status: GameStatus;
  platformPlayed: string;
  /** "" = nativo, um de `emulationTargets` ou "outro" (com o texto em `emulatedOther`). */
  emulatedOn: string;
  emulatedOther: string;
  startedAt: string;
  notes: string;
  priorMinutes: number;
  outsideMinutes: number;
  acquiredOn: string;
  /** Como digitado ("59,90"); vira centavos no envio. */
  price: string;
  store: string;
  viaSubscription: boolean;
}

/** 5990 → "59,90" (o campo não leva o "R$"). */
const priceText = (cents: number | null) =>
  cents === null ? "" : (cents / 100).toFixed(2).replace(".", ",");

const OTHER_EMULATION = "outro";

function toFormValues(item: LibraryItem): EntryFormValues {
  const known = (emulationTargets as readonly string[]).includes(item.emulatedOn ?? "");
  return {
    status: item.status,
    platformPlayed: item.platformPlayed ?? "",
    emulatedOn: item.emulatedOn === null ? "" : known ? item.emulatedOn : OTHER_EMULATION,
    emulatedOther: item.emulatedOn !== null && !known ? item.emulatedOn : "",
    startedAt: item.startedAt ?? "",
    notes: item.notes ?? "",
    priorMinutes: item.priorMinutes,
    outsideMinutes: item.outsideMinutes,
    acquiredOn: item.purchase?.acquiredOn ?? "",
    price: priceText(item.purchase?.pricePaidCents ?? null),
    store: item.purchase?.store ?? "",
    viaSubscription: item.purchase?.viaSubscription ?? false,
  };
}

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

/** O que vai para `emulatedOn`: a opção escolhida ou o texto de "Outro" (vazio = nativo). */
const emulatedValue = (v: EntryFormValues) =>
  v.emulatedOn === OTHER_EMULATION ? orNull(v.emulatedOther) : orNull(v.emulatedOn);

/** Só envia o que mudou; campos vazios viram null. */
function toPatch(values: EntryFormValues, initial: EntryFormValues): UpdateLibraryEntryInput {
  const patch: UpdateLibraryEntryInput = {};
  if (values.status !== initial.status) patch.status = values.status;
  if (values.platformPlayed !== initial.platformPlayed)
    patch.platformPlayed = orNull(values.platformPlayed);
  if (emulatedValue(values) !== emulatedValue(initial)) patch.emulatedOn = emulatedValue(values);
  if (values.startedAt !== initial.startedAt) patch.startedAt = orNull(values.startedAt);
  if (values.notes !== initial.notes) patch.notes = orNull(values.notes);
  if (values.priorMinutes !== initial.priorMinutes) patch.priorMinutes = values.priorMinutes;
  if (values.outsideMinutes !== initial.outsideMinutes)
    patch.outsideMinutes = values.outsideMinutes;
  if (values.acquiredOn !== initial.acquiredOn) patch.acquiredOn = orNull(values.acquiredOn);
  if (values.store !== initial.store) patch.store = orNull(values.store);
  if (values.viaSubscription !== initial.viaSubscription) {
    patch.viaSubscription = values.viaSubscription;
  }
  // Por assinatura não há preço: o servidor apaga o que houver.
  if (!values.viaSubscription && values.price !== initial.price) {
    patch.pricePaidCents = values.price.trim() === "" ? null : parseBrl(values.price);
  }
  return patch;
}

/** Horas e minutos de um tempo sem data (antes do Zerômetro ou em outra plataforma). */
function UndatedTimeField({
  title,
  help,
  value,
  onChange,
  errors,
}: {
  title: string;
  help: string;
  value: number;
  onChange: (minutes: number) => void;
  errors: unknown[];
}) {
  const { t } = useTranslation("game");
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  return (
    <fieldset className="space-y-2">
      <legend className="display-xs text-muted-foreground">{title}</legend>
      <p className="text-sm text-muted-foreground">{help}</p>
      <div className="flex flex-wrap items-center gap-2">
        <DurationInput
          label={t("form.hours")}
          max={MAX_PRIOR_MINUTES / 60}
          value={hours}
          onChange={(h) => onChange(h * 60 + minutes)}
          invalid={errors.length > 0}
        />
        <DurationInput
          label={t("form.minutes")}
          max={59}
          value={minutes}
          onChange={(m) => onChange(hours * 60 + Math.min(m, 59))}
          invalid={errors.length > 0}
        />
      </div>
      <FieldErrors errors={errors} />
    </fieldset>
  );
}

/**
 * Detalhes da entrada. Escondido fora da subtela "Detalhes", mas montado: alterado, mostra uma
 * barra fixa no rodapé para salvar de qualquer ponto da página (ou de outra subtela).
 */
function EntryForm({
  item,
  visible,
  onShow,
  children,
}: {
  item: LibraryItem;
  visible: boolean;
  /** Volta para a subtela dos detalhes (para mostrar um erro de validação). */
  onShow: () => void;
  /** No fim da subtela, antes da barra de salvar (botões aqui precisam de `type="button"`). */
  children?: ReactNode;
}) {
  const { t } = useTranslation("game");
  const { t: tc } = useTranslation("common");
  const update = useUpdateLibraryEntry(item.gameId);
  const initial = toFormValues(item);
  // Limite dos campos de data; calculado uma vez por montagem do formulário.
  const [today] = useState(() => todayIn());
  // Plataforma registrada pode não estar na lista do IGDB (ex.: digitada pelo MCP).
  const platforms = [
    ...new Set([...item.platforms, ...(item.platformPlayed ? [item.platformPlayed] : [])]),
  ];

  const storeListId = useId();

  const { prompt: promptRating } = useRatePrompt(item);
  const form = useForm({
    defaultValues: initial,
    onSubmit: async ({ value }) => {
      const patch = toPatch(value, initial);
      if (Object.keys(patch).length === 0) return;
      await update.mutateAsync(patch);
      // Abandonou: hora de avaliar (zerar passa pelo "Marcar como zerado", que já pergunta).
      if (patch.status === "dropped") promptRating();
    },
    onSubmitInvalid: onShow,
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <section className="space-y-4" hidden={!visible}>
        <h2 className="display-md">{t("section.details")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="status">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>{t("form.status")}</Label>
                <NativeSelect
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value as GameStatus)}
                >
                  {/* Zerar é pelo "Marcar como zerado" (tipo, data ou "não me lembro"); o
                      Zerado só aparece aqui para o jogo que já está nele. */}
                  {gameStatuses
                    .filter((s) => s !== "finished" || initial.status === "finished")
                    .map((s) => (
                      <option key={s} value={s}>
                        {tc(`status.${s}`)}
                      </option>
                    ))}
                </NativeSelect>
              </div>
            )}
          </form.Field>

          <form.Field name="platformPlayed">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>{t("form.platform")}</Label>
                <NativeSelect
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                >
                  <option value="">{t("form.notSet")}</option>
                  {platforms.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </form.Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <form.Field
            name="startedAt"
            validators={{ onSubmit: dateField({ max: today, optional: true }) }}
          >
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>{t("form.startedAt")}</Label>
                <DateInput
                  id={field.name}
                  max={today}
                  value={field.state.value}
                  onChange={field.handleChange}
                  aria-invalid={field.state.meta.errors.length > 0}
                />
                <FieldErrors errors={field.state.meta.errors} />
              </div>
            )}
          </form.Field>

          <form.Field name="emulatedOn">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>{t("form.emulatedOn")}</Label>
                <NativeSelect
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                >
                  <option value="">{t("form.notEmulated")}</option>
                  {emulationTargets.map((target) => (
                    <option key={target} value={target}>
                      {target}
                    </option>
                  ))}
                  <option value={OTHER_EMULATION}>{t("form.other")}</option>
                </NativeSelect>
              </div>
            )}
          </form.Field>

          <form.Subscribe selector={(state) => state.values.emulatedOn === OTHER_EMULATION}>
            {(other) =>
              other && (
                <form.Field name="emulatedOther">
                  {(field) => (
                    <div className="space-y-2">
                      <Label htmlFor={field.name}>{t("form.emulatedOther")}</Label>
                      <Input
                        id={field.name}
                        maxLength={50}
                        autoComplete="off"
                        placeholder="Retroid Pocket, iPhone…"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </div>
                  )}
                </form.Field>
              )
            }
          </form.Subscribe>
        </div>

        {/* Cada modo tem o seu tempo sem data; o do outro fica guardado e não conta. */}
        {item.playtimeSource === "sessions" ? (
          <form.Field name="priorMinutes" validators={{ onSubmit: priorMinutesSchema }}>
            {(field) => (
              <UndatedTimeField
                title={t("form.priorTitle")}
                help={t("form.priorHelp")}
                value={field.state.value}
                onChange={field.handleChange}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
        ) : (
          <form.Field name="outsideMinutes" validators={{ onSubmit: priorMinutesSchema }}>
            {(field) => (
              <UndatedTimeField
                title={t("form.outsideTitle")}
                help={t("form.outsideHelp")}
                value={field.state.value}
                onChange={field.handleChange}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
        )}

        <fieldset className="space-y-3">
          <legend className="display-xs text-muted-foreground">{t("form.purchase")}</legend>
          <p className="text-sm text-muted-foreground">{t("form.purchaseHelp")}</p>
          <form.Field name="viaSubscription">
            {(field) => (
              <div className="flex items-center gap-3">
                <Switch
                  id={field.name}
                  checked={field.state.value}
                  onCheckedChange={field.handleChange}
                />
                <Label htmlFor={field.name}>{t("form.subscription")}</Label>
              </div>
            )}
          </form.Field>
          <form.Subscribe selector={(state) => state.values.viaSubscription}>
            {(viaSubscription) => (
              <div className="grid gap-4 sm:grid-cols-3">
                <form.Field
                  name="acquiredOn"
                  validators={{ onSubmit: dateField({ max: today, optional: true }) }}
                >
                  {(field) => (
                    <div className="space-y-2">
                      <Label htmlFor={field.name}>
                        {viaSubscription ? t("form.redeemedOn") : t("form.boughtOn")}
                      </Label>
                      <DateInput
                        id={field.name}
                        max={today}
                        value={field.state.value}
                        onChange={field.handleChange}
                        aria-invalid={field.state.meta.errors.length > 0}
                      />
                      <FieldErrors errors={field.state.meta.errors} />
                    </div>
                  )}
                </form.Field>

                {!viaSubscription && (
                  <form.Field
                    name="price"
                    validators={{
                      onSubmit: ({ value }) =>
                        value.trim() === "" || parseBrl(value) !== null
                          ? undefined
                          : vmsg("price.invalid"),
                    }}
                  >
                    {(field) => (
                      <div className="space-y-2">
                        <Label htmlFor={field.name}>{t("form.price")}</Label>
                        <Input
                          id={field.name}
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="0,00"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          aria-invalid={field.state.meta.errors.length > 0}
                        />
                        <FieldErrors errors={field.state.meta.errors} />
                      </div>
                    )}
                  </form.Field>
                )}

                <form.Field name="store">
                  {(field) => (
                    <div className="space-y-2">
                      <Label htmlFor={field.name}>
                        {viaSubscription ? t("form.subscriptionName") : t("form.store")}
                      </Label>
                      <Input
                        id={field.name}
                        list={storeListId}
                        maxLength={50}
                        autoComplete="off"
                        placeholder={viaSubscription ? "Game Pass" : "Steam"}
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                      <datalist id={storeListId}>
                        {(viaSubscription
                          ? subscriptionSuggestions
                          : storeSuggestionsIn(currentLocale())
                        ).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </datalist>
                    </div>
                  )}
                </form.Field>
              </div>
            )}
          </form.Subscribe>
        </fieldset>

        <form.Field name="notes">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>{t("form.notes")}</Label>
              <Textarea
                id={field.name}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder={t("form.notesPlaceholder")}
                maxLength={2000}
              />
            </div>
          )}
        </form.Field>
        {children}
      </section>

      <form.Subscribe selector={(s) => [s.isDirty, s.isSubmitting] as const}>
        {([isDirty, isSubmitting]) =>
          isDirty && (
            <>
              {/* Espaço para a barra não cobrir o fim da página. */}
              <div aria-hidden className="h-20" />
              <section
                aria-label={t("form.unsaved")}
                className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
              >
                <div className="flex w-full max-w-xl flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-card px-4 py-3 pixel-frame pixel-drop">
                  <p className="text-sm">
                    {visible ? t("form.unsaved") : t("form.unsavedDetails")}
                  </p>
                  <div className="flex flex-wrap">
                    <Button type="button" variant="ghost" size="sm" onClick={() => form.reset()}>
                      {t("form.discard")}
                    </Button>
                    <Button type="submit" size="sm" disabled={isSubmitting}>
                      {isSubmitting ? tc("saving") : tc("save")}
                    </Button>
                  </div>
                </div>
              </section>
            </>
          )
        }
      </form.Subscribe>
    </form>
  );
}

function RemoveButton({ item }: { item: LibraryItem }) {
  const { t } = useTranslation("game");
  const remove = useRemoveFromLibrary();

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
        >
          <TrashIcon /> {t("meu.removeButton")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("meu.removeTitle", { game: item.name })}</AlertDialogTitle>
          <AlertDialogDescription>
            {removalText(item, t)}
            {t("meu.cantUndo")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("meu.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => remove.mutate(item.gameId)}>
            {t("meu.remove")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** O que a barra mede, rumo à meta do jogo. */
type GameT = TFunction<"game">;

function progressText(item: LibraryItem, progress: number, t: GameT): string {
  const { progressGoal: goal, progressDone: done, minutesPlayed: played } = item;
  const target = item.progressTargetMinutes;
  if (goal === "none") return "";
  if (goal === "achievements") {
    const a = item.achievements;
    if (!a) return "";
    return done
      ? t("progress.allAchievements", { total: a.total })
      : t("progress.achievements", { unlocked: a.unlocked, total: a.total });
  }
  if (goal === "hours") {
    if (target === null) return "";
    return done
      ? t("progress.hoursDone", { time: formatMinutes(target) })
      : t("progress.hoursOf", { played: formatMinutes(played), time: formatMinutes(target) });
  }
  const goalName = t(`goal.${goal}`);
  if (done) {
    const faster = target !== null && played < target;
    return faster
      ? t("progress.doneFaster", {
          goal: t(`done.${goal}`),
          played: formatMinutes(played),
          target: formatMinutes(target),
        })
      : t("progress.done", { goal: t(`done.${goal}`) });
  }
  if (target !== null && played >= target) {
    return t("progress.overTarget", { target: formatMinutes(target) });
  }
  return t("progress.estimate", { percent: formatPercent(progress), goal: goalName });
}

function removalText(item: LibraryItem, t: GameT): string {
  const parts = [
    item.sessionsCount > 0 &&
      t("meu.removalSessions", {
        n: item.sessionsCount,
        count: item.sessionsCount,
        time: formatMinutes(item.minutesPlayed),
      }),
    item.completion &&
      t("meu.removalCompletions", { n: item.completion.count, count: item.completion.count }),
    item.objectives &&
      t("meu.removalObjectives", { n: item.objectives.total, count: item.objectives.total }),
    item.rating !== null && t("meu.removalRatings"),
  ].filter(Boolean);
  if (parts.length === 0) return "";
  const list =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")}${t("list.and")}${parts.at(-1)}`;
  return t("meu.removalPrefix", { list });
}

function nextLevel(item: LibraryItem): CompletionType {
  const best = item.completion?.best;
  return best === "main" ? "extras" : best ? "full" : "main";
}
