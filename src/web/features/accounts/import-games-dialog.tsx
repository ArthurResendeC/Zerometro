import { type ReactNode, useState } from "react";
import { type GameStatus, gameStatuses, gameStatusLabels } from "@shared/domain";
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
import { cn, normalizeForSearch } from "@/lib/utils";

// "Importar jogos" de uma conta (Steam, PlayStation): os jogos da conta que ainda não estão na
// biblioteca. Vêm marcados os que têm horas (e não foram ignorados antes); o que ficar desmarcado
// vira ignorado. Cada fonte traduz a prévia dela para o formato daqui.

/** Um jogo da conta, já no formato comum. */
export interface ImportCandidateView {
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

export interface ImportSelection {
  games: { id: number; status: GameStatus }[];
  ignore: number[];
}

export interface ImportPreviewState {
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
          <DialogTitle>Importar da {source}</DialogTitle>
          {/* No celular a lista precisa do espaço; a descrição fica só para leitores de tela. */}
          <DialogDescription className="max-sm:sr-only">{props.description}</DialogDescription>
        </DialogHeader>
        {busy ? <ImportProgress progress={props.progress} /> : <PreviewBody {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function ImportProgress({ progress }: { progress: ImportGamesDialogProps["progress"] }) {
  const text = progress?.text ?? "Adicionando os jogos…";
  const value = progress?.value ?? 0;
  return (
    <div className="space-y-2 py-4">
      <output className="block text-sm" aria-live="polite">
        {text}
      </output>
      <Progress value={value} aria-label="Progresso da importação" />
      <p className="text-xs text-muted-foreground">
        Pode levar alguns minutos com muitos jogos. Deixe esta tela aberta até terminar.
      </p>
    </div>
  );
}

function PreviewBody(props: ImportGamesDialogProps) {
  const { data, error, isPending, refetch } = props.preview;

  if (isPending) {
    return (
      <div className="space-y-2" aria-label={`Carregando os jogos da ${props.source}`}>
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
          Tentar de novo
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

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function ImportForm({
  view: preview,
  onSubmit,
  source,
  hidesPlaytimeHint,
  unmatchedHint,
}: ImportGamesDialogProps & { view: ImportPreviewView }) {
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
          ? "Todos os jogos da sua conta que o IGDB conhece já estão na biblioteca."
          : plural(candidates.length, "jogo fora da biblioteca", "jogos fora da biblioteca")}
        {ignoredCount > 0 && ` (${plural(ignoredCount, "ignorado", "ignorados")})`}
        {inLibrary > 0 && ` · ${inLibrary} já ${inLibrary === 1 ? "está" : "estão"} aqui`}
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
                placeholder="Filtrar pelo nome"
                aria-label="Filtrar pelo nome"
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {!hidesPlaytime && (
                <Button size="sm" variant="ghost" onClick={() => selectWhere((c) => c.minutes > 0)}>
                  Com horas
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => selectWhere(() => true)}>
                Todos
              </Button>
              <Button size="sm" variant="ghost" onClick={() => selectWhere(() => false)}>
                Nenhum
              </Button>
            </div>
          </div>

          <ul
            className="max-h-[min(20rem,40dvh)] min-h-20 min-w-0 flex-1 divide-y-(length:--rule) divide-border overflow-y-auto pr-1"
            aria-label={`Jogos da ${source}`}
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
                {term
                  ? "Nenhum jogo com esse nome."
                  : "Os que faltam estão nos ignorados. Mostre-os abaixo para escolher algum."}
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
              {showIgnored
                ? "Esconder os ignorados"
                : `Mostrar os ${ignoredCount} ignorado${ignoredCount === 1 ? "" : "s"}`}
            </Button>
          )}
        </>
      )}

      {unmatched.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            {unmatched.length} {unmatched.length === 1 ? "item" : "itens"} da conta que o IGDB não
            conhece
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
            Os desmarcados ficam ignorados e não vêm marcados da próxima vez.
            {[...selection.values()].includes("finished") &&
              " Os zerados entram sem data de conclusão: não contam como zerados neste mês."}
          </p>
          <Button onClick={submit} disabled={selection.size === 0}>
            {selection.size === 0
              ? "Marque algum jogo"
              : `Importar ${selection.size} ${selection.size === 1 ? "jogo" : "jogos"}`}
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
  const checked = status !== null;
  const meta = [...c.details, c.releaseYear, c.ignored && "ignorado"].filter(Boolean);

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
          aria-label={`Status de ${c.name}`}
          value={status}
          onChange={(e) => onStatus(e.target.value as GameStatus)}
          className="h-9 w-full sm:w-40"
        >
          {gameStatuses.map((s) => (
            <option key={s} value={s}>
              {gameStatusLabels[s]}
            </option>
          ))}
        </NativeSelect>
      )}
    </li>
  );
}
