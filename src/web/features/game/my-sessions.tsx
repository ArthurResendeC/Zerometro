import { useForm } from "@tanstack/react-form";
import { type ReactNode, useId, useState } from "react";
import { todayIn } from "@shared/dates";
import { progressTargetLabels } from "@shared/completions";
import {
  type CompletionType,
  completionTypeLabels,
  type GameStatus,
  gameStatuses,
  gameStatusLabels,
} from "@shared/domain";
import {
  type LibraryItem,
  emulationTargets,
  MAX_PRIOR_MINUTES,
  priorMinutesSchema,
  storeSuggestions,
  subscriptionSuggestions,
  type UpdateLibraryEntryInput,
} from "@shared/library";
import { parseBrl } from "@shared/money";
import { DateInput, dateField } from "@/components/date-input";
import { DurationInput } from "@/components/duration-input";
import { FieldErrors } from "@/components/field-errors";
import { TimerIcon, TrashIcon } from "@/components/icons";
import { TabsCarousel } from "@/components/tabs-carousel";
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
import { useRemoveFromLibrary, useUpdateLibraryEntry } from "@/lib/queries";
import { SessionsTimeline } from "./sessions-timeline";
import { useLogSessionDialog } from "@/stores/log-session-dialog";
import { CompleteDialog, CompletionsSection } from "./completions-section";
import { ObjectivesSection } from "./objectives-section";
import { ProgressGoalControl } from "./progress-goal";
import { RatingSection } from "./rating-section";
import { useRatePrompt } from "@/features/rating/use-rate-prompt";
import { cn } from "@/lib/utils";
import { type SessionSection, sessionSections } from "./tab-toggle";

// Aba "Meu jogo" da página do jogo, em subtelas: progresso (tempo, conclusões, avaliação e
// objetivos), sessões e detalhes da entrada (que mudam pouco e não precisam ficar à vista).

const sectionLabels: Record<SessionSection, string> = {
  progresso: "Progresso",
  sessoes: "Sessões",
  detalhes: "Detalhes",
};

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
  const openLogSession = useLogSessionDialog((state) => state.openNew);
  /** Diálogo "Marcar como zerado": fechado (null) ou aberto com o tipo já escolhido. */
  const [completeWith, setCompleteWith] = useState<CompletionType | null>(null);
  /** "Todos os objetivos concluídos. Marcar como 100%?" */
  const [suggestFull, setSuggestFull] = useState(false);

  return (
    <div className="space-y-6">
      <SectionNav section={section} onChange={onSectionChange} />

      {section === "progresso" && (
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
            <AlertDialogTitle>Todos os objetivos concluídos!</AlertDialogTitle>
            <AlertDialogDescription>Marcar {item.name} como 100%?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Agora não</AlertDialogCancel>
            <AlertDialogAction onClick={() => setCompleteWith("full")}>
              Marcar 100%
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {section === "sessoes" && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <h2 className="display-md">Sessões</h2>
              {/* Faltou sessão que veio da Steam? Sincroniza daqui mesmo. */}
              <SteamSyncIconButton item={item} />
            </div>
            <div className="flex flex-wrap justify-end">
              <Button size="sm" variant="outline" onClick={() => openLogSession(item.gameId)}>
                <TimerIcon /> Registrar sessão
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
        visible={section === "detalhes"}
        onShow={() => onSectionChange("detalhes")}
      >
        <RemoveButton item={item} />
      </EntryForm>
    </div>
  );
}

/** As subtelas, no mesmo estilo das abas de status da biblioteca. */
function SectionNav({
  section,
  onChange,
}: {
  section: SessionSection;
  onChange: (section: SessionSection) => void;
}) {
  return (
    <TabsCarousel label="Seções" activeIndex={sessionSections.indexOf(section)}>
      {sessionSections.map((option) => {
        const active = option === section;
        return (
          <button
            key={option}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => onChange(option)}
            className={cn(
              "relative flex shrink-0 cursor-pointer items-center px-4 pt-3.5 pb-3 display-xs",
              active
                ? "mx-1 bg-card text-foreground tab-frame after:absolute after:inset-x-0 after:top-0 after:h-1 after:bg-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {sectionLabels[option]}
          </button>
        );
      })}
    </TabsCarousel>
  );
}

function PlayedSummary({ item }: { item: LibraryItem }) {
  const ttb = item.timeToBeat;
  const stats = [
    { label: "Jogado", value: formatMinutes(item.minutesPlayed) },
    { label: "História", value: ttb?.mainSec ? formatHoursFromSeconds(ttb.mainSec) : "—" },
    { label: "+ Extras", value: ttb?.extraSec ? formatHoursFromSeconds(ttb.extraSec) : "—" },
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
              label={`Progresso ${progressTargetLabels[item.progressGoal]}`}
            />
            <span className="display-xs tabular-nums">{formatPercent(item.progress)}</span>
          </div>
          <p className="text-xs text-muted-foreground">{progressText(item, item.progress)}</p>
        </div>
      )}
      <ProgressGoalControl key={item.updatedAt} item={item} />
      {item.playtimeSource === "sessions" && item.priorMinutes > 0 && (
        <p className="text-xs text-muted-foreground">
          {formatMinutes(item.priorMinutes)} antes do Zerômetro
          {item.sessionMinutes > 0 && ` + ${formatMinutes(item.sessionMinutes)} em sessões`}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {item.sessionsCount === 0
          ? "Nenhuma sessão registrada."
          : `${item.sessionsCount} ${item.sessionsCount === 1 ? "sessão" : "sessões"}` +
            (item.lastPlayedOn ? ` · última em ${formatDate(item.lastPlayedOn)}` : "")}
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
        <h2 className="display-md">Detalhes</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="status">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Status</Label>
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
                        {gameStatusLabels[s]}
                      </option>
                    ))}
                </NativeSelect>
              </div>
            )}
          </form.Field>

          <form.Field name="platformPlayed">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Plataforma</Label>
                <NativeSelect
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                >
                  <option value="">Não informada</option>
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
                <Label htmlFor={field.name}>Começou em</Label>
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
                <Label htmlFor={field.name}>Emulado em</Label>
                <NativeSelect
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                >
                  <option value="">Não emulado</option>
                  {emulationTargets.map((target) => (
                    <option key={target} value={target}>
                      {target}
                    </option>
                  ))}
                  <option value={OTHER_EMULATION}>Outro…</option>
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
                      <Label htmlFor={field.name}>Onde emula</Label>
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

        {/* Com o tempo vindo da Steam, não conta: fica guardado e volta com as sessões. */}
        {item.playtimeSource === "sessions" && (
          <form.Field name="priorMinutes" validators={{ onSubmit: priorMinutesSchema }}>
            {(field) => (
              <div className="space-y-2">
                <Label>Antes do Zerômetro</Label>
                <p className="text-sm text-muted-foreground">
                  Tempo que você já tinha jogado antes de registrar aqui. Conta no total e no
                  progresso do jogo, mas não na ofensiva nem nas médias.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <DurationInput
                    label="horas"
                    max={MAX_PRIOR_MINUTES / 60}
                    value={Math.floor(field.state.value / 60)}
                    onChange={(h) => field.handleChange(h * 60 + (field.state.value % 60))}
                    invalid={field.state.meta.errors.length > 0}
                  />
                  <DurationInput
                    label="min"
                    max={59}
                    value={field.state.value % 60}
                    onChange={(m) =>
                      field.handleChange(Math.floor(field.state.value / 60) * 60 + Math.min(m, 59))
                    }
                    invalid={field.state.meta.errors.length > 0}
                  />
                </div>
                <FieldErrors errors={field.state.meta.errors} />
              </div>
            )}
          </form.Field>
        )}

        <fieldset className="space-y-3">
          <legend className="display-xs text-muted-foreground">Compra</legend>
          <p className="text-sm text-muted-foreground">
            Para o comprei × zerei e o custo por hora nas Estatísticas. Fica só com você: o preço
            não entra no recap.
          </p>
          <form.Field name="viaSubscription">
            {(field) => (
              <div className="flex items-center gap-3">
                <Switch
                  id={field.name}
                  checked={field.state.value}
                  onCheckedChange={field.handleChange}
                />
                <Label htmlFor={field.name}>Veio de assinatura (Game Pass, PS Plus…)</Label>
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
                        {viaSubscription ? "Resgatou em" : "Comprou em"}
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
                          : "Preço inválido: use 59,90 (até R$ 99.999,99)",
                    }}
                  >
                    {(field) => (
                      <div className="space-y-2">
                        <Label htmlFor={field.name}>Preço pago (R$)</Label>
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
                      <Label htmlFor={field.name}>{viaSubscription ? "Assinatura" : "Loja"}</Label>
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
                        {(viaSubscription ? subscriptionSuggestions : storeSuggestions).map((s) => (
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
              <Label htmlFor={field.name}>Anotações</Label>
              <Textarea
                id={field.name}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="Impressões, onde parei, conquistas…"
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
                aria-label="Alterações não salvas"
                className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
              >
                <div className="flex w-full max-w-xl flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-card px-4 py-3 pixel-frame pixel-drop">
                  <p className="text-sm">
                    {visible ? "Alterações não salvas" : "Alterações não salvas nos detalhes"}
                  </p>
                  <div className="flex flex-wrap">
                    <Button type="button" variant="ghost" size="sm" onClick={() => form.reset()}>
                      Descartar
                    </Button>
                    <Button type="submit" size="sm" disabled={isSubmitting}>
                      {isSubmitting ? "Salvando…" : "Salvar"}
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
          <TrashIcon /> Remover da biblioteca
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover {item.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {removalText(item)}
            Não dá para desfazer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => remove.mutate(item.gameId)}>Remover</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** O que a barra mede, rumo à meta do jogo. */
function progressText(item: LibraryItem, progress: number): string {
  const { progressGoal: goal, progressDone: done, minutesPlayed: played } = item;
  const target = item.progressTargetMinutes;
  if (goal === "none") return "";
  if (goal === "achievements") {
    const a = item.achievements;
    if (!a) return "";
    return done
      ? `Todas as ${a.total} conquistas desbloqueadas`
      : `${a.unlocked} de ${a.total} conquistas`;
  }
  if (goal === "hours") {
    if (target === null) return "";
    return done
      ? `Meta de ${formatMinutes(target)} alcançada`
      : `${formatMinutes(played)} de ${formatMinutes(target)}`;
  }
  if (done) {
    const faster = target !== null && played < target;
    return `Meta cumprida: ${completionTypeLabels[goal]}${faster ? ` em ${formatMinutes(played)} (o IGDB estima ${formatMinutes(target)})` : ""}`;
  }
  if (target !== null && played >= target) {
    return `Passou dos ${formatMinutes(target)} estimados pelo IGDB: marque a conclusão quando chegar lá`;
  }
  return `${formatPercent(progress)} ${progressTargetLabels[goal]} (estimativa pelo tempo do IGDB)`;
}

/** "Também apaga 8 sessões (13h 55min), 2 conclusões e 3 objetivos." */
function removalText(item: LibraryItem): string {
  const parts = [
    item.sessionsCount > 0 &&
      `${plural(item.sessionsCount, "sessão", "sessões")} (${formatMinutes(item.minutesPlayed)})`,
    item.completion && plural(item.completion.count, "conclusão", "conclusões"),
    item.objectives && plural(item.objectives.total, "objetivo", "objetivos"),
    item.rating !== null && "as avaliações",
  ].filter(Boolean);
  if (parts.length === 0) return "";
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} e ${parts.at(-1)}`;
  return `Também apaga ${list}. `;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** O diálogo abre no próximo nível: história, depois + extras, depois 100%. */
function nextLevel(item: LibraryItem): CompletionType {
  const best = item.completion?.best;
  return best === "main" ? "extras" : best ? "full" : "main";
}
