import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { vmsg } from "@shared/i18n/validation";
import { DEFAULT_TIME_ZONE, addDays, localTimeSchema, todayIn, zonedParts } from "@shared/dates";
import { accountSourceLabels, gameStatuses, isAccountSession } from "@shared/domain";
import type { LibraryItem } from "@shared/library";
import { MAX_MINUTES_PER_DAY, type PlaySessionItem } from "@shared/sessions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DateInput, dateField } from "@/components/date-input";
import { DurationInput } from "@/components/duration-input";
import { FieldErrors } from "@/components/field-errors";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { formatMinutes } from "@/lib/format";
import { libraryListQuery } from "@/features/library/queries";
import { useLogSession, useUpdateSession } from "@/features/sessions/queries";
import { useLogSessionDialog } from "@/features/sessions/log-session-dialog-store";

/** Modal global de "Registrar sessão" (e edição de sessão). Montado uma vez no layout. */
export function LogSessionDialog() {
  const { t } = useTranslation("sessions");
  const { open, close, editing, gameId } = useLogSessionDialog();

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? t("log.editTitle") : t("log.title")}</DialogTitle>
          <DialogDescription>{editing ? editing.gameName : t("log.description")}</DialogDescription>
        </DialogHeader>
        {/* O conteúdo desmonta ao fechar, então o formulário sempre abre limpo. */}
        <SessionForm editing={editing} initialGameId={gameId} onDone={close} />
      </DialogContent>
    </Dialog>
  );
}

const formSchema = z
  .object({
    gameId: z.string().min(1, vmsg("session.gameRequired")),
    hours: z.number().int().min(0).max(24),
    minutes: z.number().int().min(0).max(59),
    playedOn: dateField(),
    note: z.string().max(500),
    /** "" = padrão (nova) ou não informada (edição). */
    platform: z.string(),
    // Só usados no modo timer.
    startTime: z.string(),
    endTime: z.string(),
  })
  .refine((v) => v.hours * 60 + v.minutes >= 1, {
    message: vmsg("session.durationRequired"),
    path: ["minutes"],
  })
  .refine((v) => v.hours * 60 + v.minutes <= MAX_MINUTES_PER_DAY, {
    message: vmsg("session.max24h"),
    path: ["hours"],
  });

/** Sessão do timer: edita horários de início e fim (fim antes do início = dia seguinte). */
const timerFormSchema = z.object({
  gameId: z.string(),
  hours: z.number(),
  minutes: z.number(),
  playedOn: dateField(),
  note: z.string().max(500),
  platform: z.string(),
  startTime: localTimeSchema,
  endTime: localTimeSchema,
});

type FormValues = z.infer<typeof timerFormSchema>;

const localTime = (iso: string | null | undefined) =>
  iso ? zonedParts(new Date(iso), DEFAULT_TIME_ZONE).time : "";

const QUICK_ADD = [
  { label: "+15min", minutes: 15 },
  { label: "+30min", minutes: 30 },
  { label: "+1h", minutes: 60 },
];

interface SessionFormProps {
  editing: PlaySessionItem | null;
  initialGameId: number | null;
  onDone: () => void;
}

function SessionForm({ editing, initialGameId, onDone }: SessionFormProps) {
  const { t } = useTranslation("sessions");
  const library = useQuery(libraryListQuery());
  const logSession = useLogSession();
  const updateSession = useUpdateSession();
  const [today] = useState(() => todayIn());
  const items = library.data?.items ?? [];
  const timerMode = Boolean(editing?.startedAt);

  // Padrão: jogo pedido > jogo da sessão editada > último "Jogando" jogado.
  const defaultGameId =
    initialGameId ?? editing?.gameId ?? items.find((i) => i.status === "playing")?.gameId;

  const form = useForm({
    defaultValues: {
      gameId: defaultGameId?.toString() ?? "",
      hours: editing ? Math.floor(editing.minutes / 60) : 0,
      minutes: editing ? editing.minutes % 60 : 0,
      playedOn: editing?.playedOn ?? today,
      note: editing?.note ?? "",
      platform: editing?.platform ?? "",
      startTime: localTime(editing?.startedAt),
      endTime: localTime(editing?.endedAt),
    } satisfies FormValues,
    validators: { onSubmit: timerMode ? timerFormSchema : formSchema },
    onSubmit: async ({ value }) => {
      const minutes = value.hours * 60 + value.minutes;
      const note = value.note.trim();
      // Edição: só manda se mudou ("" apaga). Nova: "" deixa o servidor escolher.
      const platform =
        editing && value.platform !== (editing.platform ?? "")
          ? { platform: value.platform || null }
          : {};
      if (editing && timerMode) {
        await updateSession.mutateAsync({
          id: editing.id,
          patch: {
            playedOn: value.playedOn,
            startTime: value.startTime,
            endTime: value.endTime,
            note: note || null,
            ...platform,
          },
        });
      } else if (editing) {
        await updateSession.mutateAsync({
          id: editing.id,
          patch: { minutes, playedOn: value.playedOn, note: note || null, ...platform },
        });
      } else {
        await logSession.mutateAsync({
          gameId: Number(value.gameId),
          minutes,
          playedOn: value.playedOn,
          ...(note && { note }),
          ...(value.platform && { platform: value.platform }),
        });
      }
      onDone();
    },
  });

  function addMinutes(extra: number) {
    const total = form.getFieldValue("hours") * 60 + form.getFieldValue("minutes") + extra;
    form.setFieldValue("hours", Math.min(24, Math.floor(total / 60)));
    form.setFieldValue("minutes", total % 60);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
      className="space-y-4"
    >
      <form.Field name="gameId">
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor={field.name}>{t("log.game")}</Label>
            <NativeSelect
              id={field.name}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              disabled={Boolean(editing)}
              aria-invalid={field.state.meta.errors.length > 0}
            >
              <option value="" disabled>
                {library.isPending ? t("log.loading") : t("log.chooseGame")}
              </option>
              <GameOptions items={items} />
            </NativeSelect>
            <FieldErrors errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      {timerMode ? (
        <div className="space-y-2">
          <Label>{t("log.time")}</Label>
          <div className="flex items-center gap-2">
            <form.Field name="startTime">
              {(field) => (
                <Input
                  type="time"
                  aria-label={t("log.start")}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={field.state.meta.errors.length > 0}
                  className="flex-1 sm:w-32 sm:flex-none"
                />
              )}
            </form.Field>
            <span className="text-muted-foreground">{t("log.until")}</span>
            <form.Field name="endTime">
              {(field) => (
                <Input
                  type="time"
                  aria-label={t("log.end")}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={field.state.meta.errors.length > 0}
                  className="flex-1 sm:w-32 sm:flex-none"
                />
              )}
            </form.Field>
          </div>
          <p className="text-xs text-muted-foreground">
            {editing &&
              isAccountSession(editing.source) &&
              `${t("log.estimated", { source: accountSourceLabels[editing.source] })} `}
            {t("log.timerHint")}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <Label>{t("log.duration")}</Label>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <form.Field name="hours">
              {(field) => (
                <DurationInput
                  label={t("log.hours")}
                  max={24}
                  value={field.state.value}
                  onChange={field.handleChange}
                  invalid={field.state.meta.errors.length > 0}
                />
              )}
            </form.Field>
            <form.Field name="minutes">
              {(field) => (
                <DurationInput
                  label={t("log.minutes")}
                  max={59}
                  value={field.state.value}
                  onChange={field.handleChange}
                  invalid={field.state.meta.errors.length > 0}
                />
              )}
            </form.Field>
            <div className="flex flex-wrap sm:ml-auto">
              {QUICK_ADD.map((q) => (
                <Button
                  key={q.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => addMinutes(q.minutes)}
                >
                  {q.label}
                </Button>
              ))}
            </div>
          </div>
          <form.Subscribe
            selector={(s) => [
              ...(s.fieldMeta.hours?.errors ?? []),
              ...(s.fieldMeta.minutes?.errors ?? []),
            ]}
          >
            {(errors) => <FieldErrors errors={errors} />}
          </form.Subscribe>
        </div>
      )}

      <form.Field name="playedOn">
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor={field.name}>{t("log.day")}</Label>
            <div className="flex flex-wrap items-center">
              <DateInput
                id={field.name}
                max={today}
                value={field.state.value}
                onChange={field.handleChange}
                aria-invalid={field.state.meta.errors.length > 0}
                className="w-full sm:w-48"
              />
              <Button type="button" variant="outline" onClick={() => field.handleChange(today)}>
                {t("log.today")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => field.handleChange(addDays(today, -1))}
              >
                {t("log.yesterday")}
              </Button>
            </div>
            <FieldErrors errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      <form.Subscribe selector={(s) => s.values.gameId}>
        {(gameId) => {
          const item = items.find((i) => String(i.gameId) === gameId);
          const options = platformOptions(item, editing);
          // Uma plataforma só: não há o que escolher (o servidor usa a do jogo).
          if (options.length < 2) return null;
          return (
            <form.Field name="platform">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>{t("log.platform")}</Label>
                  <NativeSelect
                    id={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  >
                    <option value="">
                      {editing ? t("log.platformNone") : t("log.platformLast")}
                    </option>
                    {options.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}
            </form.Field>
          );
        }}
      </form.Subscribe>

      <form.Field name="note">
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor={field.name}>{t("log.note")}</Label>
            <Textarea
              id={field.name}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder={t("log.notePlaceholder")}
              maxLength={500}
              className="min-h-16"
            />
          </div>
        )}
      </form.Field>

      <DialogFooter>
        <form.Subscribe
          selector={(s) => [s.isSubmitting, s.values.hours, s.values.minutes] as const}
        >
          {([isSubmitting, hours, minutes]) => (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t("log.saving")
                : editing
                  ? t("log.save")
                  : hours * 60 + minutes > 0
                    ? t("log.submitWith", { time: formatMinutes(hours * 60 + minutes) })
                    : t("log.submit")}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}

/** Onde dá para ter jogado: as plataformas do jogo, a escolhida para ele e a da sessão editada. */
function platformOptions(item: LibraryItem | undefined, editing: PlaySessionItem | null) {
  return [
    ...new Set([
      ...(item?.platforms ?? []),
      ...(item?.platformPlayed ? [item.platformPlayed] : []),
      ...(editing?.platform ? [editing.platform] : []),
    ]),
  ];
}

/** Opções agrupadas por status, na ordem dos status (Jogando primeiro). */
function GameOptions({ items }: { items: LibraryItem[] }) {
  const { t } = useTranslation("common");
  return gameStatuses.map((status) => {
    const group = items
      .filter((i) => i.status === status)
      .toSorted((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    if (group.length === 0) return null;
    return (
      <optgroup key={status} label={t(`status.${status}`)}>
        {group.map((item) => (
          <option key={item.gameId} value={item.gameId}>
            {item.name}
          </option>
        ))}
      </optgroup>
    );
  });
}
