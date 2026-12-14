import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { type GameStatus, gameStatuses } from "@shared/domain";
import { GameCover } from "@/components/game-cover";
import { CheckIcon, SearchIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMinutes } from "@/lib/format";
import { statusName } from "@/lib/labels";
import { cn, normalizeForSearch } from "@/lib/utils";

// "Importar jogos" de uma conta (Steam, PlayStation): os jogos da conta que ainda não estão na
// biblioteca. Vêm marcados os que têm horas (e não foram ignorados antes); o que ficar desmarcado
// vira ignorado. Cada fonte traduz a prévia dela para o formato daqui.

/** Um jogo da conta, já no formato comum. */
interface ImportCandidateView {
  /** appId na Steam, concept na PSN. */
  id: number;
  name: string;
  /** "Na Steam: …" quando o nome na conta é outro. */
  altName: string | null;
  coverImageId: string | null;
  releaseYear: number | null;
  minutes: number;
  /** A linha de detalhes (horas, quando jogou, troféus…), sem o ano e o "ignorado". */
  details: (string | false | null | undefined)[];
  suggestedStatus: GameStatus;
  ignored: boolean;
}

export interface ImportPreviewView {
  candidates: ImportCandidateView[];
  /** Na conta, mas o IGDB não conhece. */
  unmatched: { id: number; name: string; minutes: number }[];
  inLibrary: number;
  /** A conta esconde o tempo de jogo: nada vem marcado. */
  hidesPlaytime?: boolean;
}

interface ImportSelection {
  games: { id: number; status: GameStatus }[];
  ignore: number[];
}

interface ImportPreviewState {
  data: ImportPreviewView | undefined;
  error: Error | null;
  isPending: boolean;
  refetch: () => unknown;
}

export interface ImportGamesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "Steam", "PlayStation". */
  source: string;
  description: ReactNode;
  /** Enquanto a prévia carrega (ex.: "Lendo a sua conta Steam e buscando no IGDB…"). */
  loadingText: string;
  /** O que fazer quando a conta esconde o tempo. */
  hidesPlaytimeHint?: ReactNode;
  /** Sobre os itens que o IGDB não conhece. */
  unmatchedHint: string;
  /** A prévia (quem chama busca só com o diálogo aberto). */
  preview: ImportPreviewState;
  /** Importando: o progresso no lugar da lista (e o diálogo não fecha). */
  busy: boolean;
  progress: { text: string; value: number } | null;
  onSubmit: (selection: ImportSelection) => void;
}

export function ImportGamesDialog(props: ImportGamesDialogProps) {
  const { t } = useTranslation("importGames");
  const { open, onOpenChange, busy, source } = props;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // No meio da importação não fecha: o que vem depois (conquistas, horas) ainda está indo.
        if (!busy) onOpenChange(next);
      }}
    >
      {/* Coluna flex: cabeçalho, filtros e rodapé fixos; só a lista rola. Numa tela baixa a lista
          encolhe para o diálogo caber. */}
      <DialogContent className="flex flex-col sm:max-w-[720px]" showClose={!busy}>
        <DialogHeader>
          <DialogTitle>{t("title", { source })}</DialogTitle>
          {/* No celular a lista precisa do espaço; a descrição fica só para leitores de tela. */}
          <DialogDescription className="max-sm:sr-only">{props.description}</DialogDescription>
        </DialogHeader>
        {busy ? <ImportProgress progress={props.progress} /> : <PreviewBody {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function ImportProgress({ progress }: { progress: ImportGamesDialogProps["progress"] }) {
  const { t } = useTranslation("importGames");
  const text = progress?.text ?? t("progress.adding");
  const value = progress?.value ?? 0;
  return (
    <div className="space-y-2 py-4">
      <output className="block text-sm" aria-live="polite">
        {text}
      </output>
      <Progress value={value} aria-label={t("progress.label")} />
      <p className="text-xs text-muted-foreground">{t("progress.wait")}</p>
    </div>
  );
}

function PreviewBody(props: ImportGamesDialogProps) {
  const { t } = useTranslation("importGames");
  const { data, error, isPending, refetch } = props.preview;

  if (isPending) {
    return (
      <div className="space-y-2" aria-label={t("loading.label", { source: props.source })}>
        <p className="text-sm text-muted-foreground">{props.loadingText}</p>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{error.message}</p>
        <Button variant="secondary" onClick={() => void refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }
  if (!data) return null;
  return <ImportForm {...props} view={data} />;
}

/** Marcados no começo: os que têm horas e não foram ignorados, com o status sugerido. */
function initialSelection(preview: ImportPreviewView): Map<number, GameStatus> {
  return new Map(
    preview.candidates
      .filter((c) => !c.ignored && c.minutes > 0)
      .map((c) => [c.id, c.suggestedStatus]),
  );
}

function ImportForm({
  view: preview,
  onSubmit,
  source,
  hidesPlaytimeHint,
  unmatchedHint,
}: ImportGamesDialogProps & { view: ImportPreviewView }) {
  const { t } = useTranslation("importGames");
  const [selection, setSelection] = useState(() => initialSelection(preview));
  const [showIgnored, setShowIgnored] = useState(false);
  const [query, setQuery] = useState("");

  const { candidates, unmatched, inLibrary, hidesPlaytime = false } = preview;
  const ignoredCount = candidates.filter((c) => c.ignored).length;
  const term = normalizeForSearch(query.trim());
  const visible = candidates.filter(
    (c) =>
      (showIgnored || !c.ignored || selection.has(c.id)) &&
      (!term || normalizeForSearch(`${c.name} ${c.altName ?? ""}`).includes(term)),
  );

  const update = (change: (next: Map<number, GameStatus>) => void) =>
    setSelection((current) => {
      const next = new Map(current);
      change(next);
      return next;
    });
  const toggle = (c: ImportCandidateView, on: boolean) =>
    update((next) => (on ? next.set(c.id, c.suggestedStatus) : next.delete(c.id)));
  const selectWhere = (keep: (c: ImportCandidateView) => boolean) =>
    update((next) => {
      for (const c of visible) {
        if (keep(c)) next.set(c.id, next.get(c.id) ?? c.suggestedStatus);
        else next.delete(c.id);
      }
    });

  const submit = () =>
    onSubmit({
      games: candidates.flatMap((c) => {
        const status = selection.get(c.id);
        return status ? [{ id: c.id, status }] : [];
      }),
      ignore: candidates.filter((c) => !selection.has(c.id)).map((c) => c.id),
    });

  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-4">
      <p className="text-sm">
        {candidates.length === 0
          ? t("summary.none")
          : t("summary.count", { count: candidates.length })}
        {ignoredCount > 0 && t("summary.ignored", { count: ignoredCount })}
        {inLibrary > 0 && t("summary.inLibrary", { count: inLibrary })}
      </p>
      {hidesPlaytime && candidates.length > 0 && (
        <p className="text-sm text-muted-foreground">{hidesPlaytimeHint}</p>
      )}

      {candidates.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-48 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("filter.placeholder")}
                aria-label={t("filter.label")}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {!hidesPlaytime && (
                <Button size="sm" variant="ghost" onClick={() => selectWhere((c) => c.minutes > 0)}>
                  {t("filter.withHours")}
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => selectWhere(() => true)}>
                {t("filter.all")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => selectWhere(() => false)}>
                {t("filter.none")}
              </Button>
            </div>
          </div>

          <ul
            className="max-h-[min(20rem,40dvh)] min-h-20 min-w-0 flex-1 divide-y-(length:--rule) divide-border overflow-y-auto pr-1"
            aria-label={t("list.label", { source })}
          >
            {visible.map((c) => (
              <CandidateRow
                key={c.id}
                candidate={c}
                status={selection.get(c.id) ?? null}
                onToggle={(on) => toggle(c, on)}
                onStatus={(status) => update((next) => next.set(c.id, status))}
              />
            ))}
            {visible.length === 0 && (
              <li className="py-4 text-sm text-muted-foreground">
                {term ? t("list.noMatch") : t("list.onlyIgnored")}
              </li>
            )}
          </ul>

          {ignoredCount > 0 && (
            <Button
              size="sm"
              variant="ghost"
              className="self-start"
              onClick={() => setShowIgnored((v) => !v)}
            >
              {showIgnored ? t("ignored.hide") : t("ignored.show", { count: ignoredCount })}
            </Button>
          )}
        </>
      )}

      {unmatched.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            {t("unmatched.summary", { count: unmatched.length })}
          </summary>
          <p className="mt-2 text-xs text-muted-foreground">{unmatchedHint}</p>
          <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto pr-1">
            {unmatched.map((u) => (
              <li key={u.id} className="flex justify-between gap-2">
                <span className="truncate">{u.name}</span>
                {u.minutes > 0 && (
                  <span className="shrink-0 text-muted-foreground">{formatMinutes(u.minutes)}</span>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      {candidates.length > 0 && (
        <DialogFooter className="items-center gap-y-2">
          <p className="text-xs text-muted-foreground sm:mr-auto">
            {t("footer.ignoredNote")}
            {[...selection.values()].includes("finished") && t("footer.finishedNote")}
          </p>
          <Button onClick={submit} disabled={selection.size === 0}>
            {selection.size === 0
              ? t("footer.pick")
              : t("footer.import", { count: selection.size })}
          </Button>
        </DialogFooter>
      )}
    </div>
  );
}

function CandidateRow({
  candidate: c,
  status,
  onToggle,
  onStatus,
}: {
  candidate: ImportCandidateView;
  status: GameStatus | null;
  onToggle: (on: boolean) => void;
  onStatus: (status: GameStatus) => void;
}) {
  const { t } = useTranslation("importGames");
  const checked = status !== null;
  const meta = [...c.details, c.releaseYear, c.ignored && t("row.ignored")].filter(Boolean);

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
      {/* relative: o checkbox sr-only é absolute; sem isso ele se posiciona no diálogo e estica a
          rolagem dele com espaço vazio. */}
      <label className="relative flex min-w-0 flex-1 basis-60 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onToggle(e.target.checked)}
          aria-label={c.name}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={cn(
            "m-0.5 grid size-6 shrink-0 place-items-center pixel-frame-thin peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-focus-visible:outline-solid [&_svg]:size-3",
            checked
              ? "bg-status-finished text-status-finished-foreground [--px-frame-color:var(--status-finished)]"
              : "bg-background",
          )}
        >
          {checked && <CheckIcon />}
        </span>
        <GameCover name={c.name} imageId={c.coverImageId} size="thumb" className="w-10 shrink-0" />
        <span className="min-w-0">
          <span className="block truncate">{c.name}</span>
          {c.altName && (
            <span className="block truncate text-xs text-muted-foreground">{c.altName}</span>
          )}
          <span className="block truncate text-xs text-muted-foreground">{meta.join(" · ")}</span>
        </span>
      </label>
      {checked && (
        <NativeSelect
          aria-label={t("row.statusOf", { name: c.name })}
          value={status}
          onChange={(e) => onStatus(e.target.value as GameStatus)}
          className="h-9 w-full sm:w-40"
        >
          {gameStatuses.map((s) => (
            <option key={s} value={s}>
              {statusName(s)}
            </option>
          ))}
        </NativeSelect>
      )}
    </li>
  );
}
