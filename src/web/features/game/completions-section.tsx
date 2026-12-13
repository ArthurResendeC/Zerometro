import { localizeMessage } from "@shared/i18n";
import { currentLocale } from "@/lib/i18n";
import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { todayIn } from "@shared/dates";
import { type CompletionType, completionTypes } from "@shared/domain";
import type { LibraryItem } from "@shared/library";
import { DateInput, dateField } from "@/components/date-input";
import { FieldErrors } from "@/components/field-errors";
import { CheckIcon, StarIcon, TrashIcon } from "@/components/icons";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatCompletion, formatDate } from "@/lib/format";
import {
  completionsQuery,
  useMarkCompleted,
  useRemoveCompletion,
} from "@/features/completions/queries";
import { cn } from "@/lib/utils";
import { useRatePrompt } from "@/features/rating/use-rate-prompt";

// Conclusões do jogo (história, + extras, 100%) na aba "Meu jogo": histórico e o diálogo
// de "Marcar como zerado".

export function CompletionsSection({
  item,
  onMarkCompleted,
}: {
  item: LibraryItem;
  onMarkCompleted: () => void;
}) {
  const { t } = useTranslation("game");
  const { data: completions } = useQuery(completionsQuery(item.gameId));

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="display-md">{t("completion.title")}</h2>
        <Button size="sm" onClick={onMarkCompleted}>
          <CheckIcon />
          <span className="sm:hidden">{t("completion.markShort")}</span>
          <span className="max-sm:hidden">{t("completion.mark")}</span>
        </Button>
      </div>
      <Card className="gap-2">
        {!completions ? (
          <Skeleton className="h-6 w-2/3" />
        ) : completions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("completion.empty")}</p>
        ) : (
          <ol className="divide-y-(length:--rule) divide-border">
            {completions.map((completion) => (
              <li key={completion.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                <Badge variant={completion.type === "full" ? "full" : "finished"}>
                  {completion.type === "full" ? <StarIcon /> : <CheckIcon />}
                  {t(`completion.badge.${completion.type}`)}
                </Badge>
                <div className="min-w-0 flex-1">
                  <p>
                    {t(`done.${completion.type}`)}
                    <span className="text-muted-foreground">
                      {" "}
                      ·{" "}
                      {completion.completedOn
                        ? formatDate(completion.completedOn)
                        : t("completion.noDate")}
                    </span>
                  </p>
                  {completion.note && (
                    <p className="text-sm text-muted-foreground">{completion.note}</p>
                  )}
                </div>
                <RemoveCompletionButton
                  gameId={item.gameId}
                  id={completion.id}
                  label={formatCompletion(t(`done.${completion.type}`), completion.completedOn)}
                />
              </li>
            ))}
          </ol>
        )}
      </Card>
    </section>
  );
}

function RemoveCompletionButton({
  gameId,
  id,
  label,
}: {
  gameId: number;
  id: number;
  label: string;
}) {
  const { t } = useTranslation("game");
  const remove = useRemoveCompletion(gameId);
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("completion.remove", { label })}>
          <TrashIcon />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("completion.removeTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{t("completion.removeBody", { label })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("meu.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => remove.mutate(id)}>
            {t("completion.deleteButton")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ---------------------------------------------------------------------------
// Diálogo "Marcar como zerado"

interface CompleteDialogProps {
  item: LibraryItem;
  /** Tipo já escolhido ao abrir (ex.: 100% depois de concluir todos os objetivos); null = fechado. */
  openWith: CompletionType | null;
  onClose: () => void;
}

export function CompleteDialog({ item, openWith, onClose }: CompleteDialogProps) {
  const { t } = useTranslation("game");
  return (
    <Dialog open={openWith !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("completion.mark")}</DialogTitle>
          <DialogDescription>{item.name}</DialogDescription>
        </DialogHeader>
        {/* O conteúdo desmonta ao fechar: o formulário sempre abre limpo. */}
        {openWith && <CompleteForm item={item} initialType={openWith} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

/** Qual botão enviou o formulário. */
interface SubmitMeta {
  moveToFinished: boolean;
}

function CompleteForm({
  item,
  initialType,
  onDone,
}: {
  item: LibraryItem;
  initialType: CompletionType;
  onDone: () => void;
}) {
  const { t } = useTranslation("game");
  const { t: tc } = useTranslation("common");
  const { action: rateAction } = useRatePrompt(item);
  const mark = useMarkCompleted(item.gameId, { rateAction });
  const [today] = useState(() => todayIn());

  const form = useForm({
    defaultValues: { type: initialType, date: today, unknownDate: false, note: "" },
    onSubmitMeta: { moveToFinished: false },
    onSubmit: async ({ value, meta }) => {
      await mark.mutateAsync({
        type: value.type,
        // Sem data: zerou em algum momento, sem inventar um dia (fica fora das estatísticas).
        date: value.unknownDate ? null : value.date,
        note: value.note.trim() || null,
        moveToFinished: meta.moveToFinished,
      });
      onDone();
    },
  });
  const submit = (meta: SubmitMeta) => void form.handleSubmit(meta);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit({ moveToFinished: item.status !== "playing" && item.status !== "finished" });
      }}
      className="space-y-4"
    >
      <form.Field name="type">
        {(field) => (
          <fieldset className="space-y-2">
            <legend className="mb-2 display-xs">{t("completion.untilWhere")}</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {completionTypes.map((type) => {
                const checked = field.state.value === type;
                return (
                  <label
                    key={type}
                    className={cn(
                      "m-0.5 flex cursor-pointer flex-col items-start gap-1 p-3 pixel-frame-thin has-focus-visible:outline-[3px] has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-focus-visible:outline-solid",
                      checked
                        ? "bg-primary text-primary-foreground [--px-frame-color:var(--primary)]"
                        : "hover:bg-accent",
                    )}
                  >
                    <input
                      type="radio"
                      name="completion-type"
                      value={type}
                      checked={checked}
                      onChange={() => field.handleChange(type)}
                      aria-label={t(`done.${type}`)}
                      className="sr-only"
                    />
                    <span className="display-xs">{t(`done.${type}`)}</span>
                    <span
                      className={cn(
                        "text-xs",
                        checked ? "text-primary-foreground" : "text-muted-foreground",
                      )}
                    >
                      {t(`completion.hint.${type}`)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
      </form.Field>

      <form.Subscribe selector={(s) => s.values.unknownDate}>
        {(unknownDate) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="completion-date">{t("completion.when")}</Label>
              <form.Field name="unknownDate">
                {(field) => (
                  <div className="flex items-center gap-2">
                    <Label htmlFor="completion-unknown-date" className="font-normal">
                      {t("completion.dontRemember")}
                    </Label>
                    <Switch
                      id="completion-unknown-date"
                      checked={field.state.value}
                      onCheckedChange={field.handleChange}
                    />
                  </div>
                )}
              </form.Field>
            </div>
            <form.Field
              name="date"
              validators={{
                onSubmit: ({ value, fieldApi }) =>
                  fieldApi.form.getFieldValue("unknownDate")
                    ? undefined
                    : localizeMessage(
                        currentLocale(),
                        dateField({ max: today }).safeParse(value).error?.issues[0]?.message ?? "",
                      ) || undefined,
              }}
            >
              {(field) =>
                unknownDate ? (
                  <p className="text-sm text-muted-foreground">{t("completion.noDateHelp")}</p>
                ) : (
                  <>
                    <DateInput
                      id="completion-date"
                      max={today}
                      value={field.state.value}
                      onChange={field.handleChange}
                      aria-invalid={field.state.meta.errors.length > 0}
                    />
                    <FieldErrors errors={field.state.meta.errors} />
                  </>
                )
              }
            </form.Field>
          </div>
        )}
      </form.Subscribe>

      <form.Field name="note" validators={{ onSubmit: z.string().max(500) }}>
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor="completion-note">{t("completion.note")}</Label>
            <Textarea
              id="completion-note"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder={t("completion.notePlaceholder")}
              maxLength={500}
              rows={2}
            />
          </div>
        )}
      </form.Field>

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <DialogFooter>
            {item.status === "finished" ? (
              <Button type="submit" disabled={isSubmitting}>
                {tc("save")}
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => submit({ moveToFinished: false })}
                >
                  {item.status === "playing"
                    ? t("completion.continuePostgame")
                    : t("completion.keepIn", { status: tc(`status.${item.status}`) })}
                </Button>
                <Button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => submit({ moveToFinished: true })}
                >
                  {t("completion.moveToFinished")}
                </Button>
              </>
            )}
          </DialogFooter>
        )}
      </form.Subscribe>
    </form>
  );
}
