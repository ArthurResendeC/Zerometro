import { useState } from "react";
import { type TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { DEFAULT_TIME_ZONE, zonedParts } from "@shared/dates";
import { GameCover } from "@/components/game-cover";
import { TrashIcon, UploadIcon } from "@/components/icons";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDate, formatMinutes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useOutbox, useUserOutbox } from "./outbox";
import { DEPENDS_FAILED_MESSAGE, type OutboxItem } from "./outbox-core";
import { syncOutbox, useSyncing } from "./sync";
import { useOnline } from "./use-online";

/**
 * "↑ N" no cabeçalho enquanto houver ações feitas offline ainda não aceitas pelo servidor.
 * Abre a lista: o que é cada uma, se está esperando ou foi recusada (e por quê), "Enviar agora"
 * e "Descartar".
 */
export function PendingIndicator({ userId, className }: { userId: string; className?: string }) {
  const { t } = useTranslation("offline");
  const items = useUserOutbox(userId);
  const online = useOnline();
  const syncing = useSyncing();
  const [open, setOpen] = useState(false);
  if (items.length === 0 && !open) return null;

  const failed = items.filter((item) => item.status === "failed").length;
  const pending = items.length - failed;
  const label = [
    pending > 0 && t("pending.count", { count: pending }),
    failed > 0 && t("pending.failed", { count: failed }),
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={label}
          title={label}
          className={cn(
            "gap-1 px-2 tabular-nums",
            failed > 0 ? "text-destructive" : "text-muted-foreground",
            className,
          )}
        >
          <UploadIcon className={cn(syncing && "animate-pulse")} />
          <span className="display-xs">{items.length}</span>
          {failed > 0 && <span aria-hidden>!</span>}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("pending.title")}</DialogTitle>
          <DialogDescription>
            {pending === 0
              ? t("pending.descFailed")
              : online
                ? t("pending.descOnline")
                : t("pending.descOffline")}
          </DialogDescription>
        </DialogHeader>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("pending.empty")}</p>
        ) : (
          <ul className="grid gap-3">
            {items.map((item) => (
              <PendingRow key={item.id} item={item} online={online} />
            ))}
          </ul>
        )}
        {pending > 0 && (
          <DialogFooter>
            <Button type="button" disabled={!online || syncing} onClick={() => void syncOutbox()}>
              <UploadIcon />
              {syncing ? t("pending.sending") : t("pending.sendNow")}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PendingRow({ item, online }: { item: OutboxItem; online: boolean }) {
  const { t } = useTranslation("offline");
  const discard = useOutbox((state) => state.discard);
  const { game } = item.op;
  const dependents = useOutbox(
    (state) => state.items.filter((i) => i.dependsOn === item.id).length,
  );
  const action = describe(item, t);
  // O motivo de uma ação que dependia de um início recusado tem texto próprio (catálogo).
  const reason =
    item.error === DEPENDS_FAILED_MESSAGE
      ? t("pending.dependsFailed")
      : (item.error ?? t("pending.unknownError"));

  return (
    <li className="flex items-start gap-3">
      <GameCover name={game.name} imageId={game.coverImageId} size="thumb" className="w-8" />
      <div className="min-w-0 flex-1">
        <p className="truncate">{game.name}</p>
        <p className="text-sm text-muted-foreground">{action}</p>
        <p
          className={cn(
            "text-sm",
            item.status === "failed" ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {item.status === "failed"
            ? t("pending.failedReason", { reason })
            : online
              ? t("pending.waiting")
              : t("pending.waitingConnection")}
        </p>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 shrink-0"
            aria-label={t("pending.discardLabel", { game: game.name, action })}
          >
            <TrashIcon />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("pending.discardTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("pending.discardText", { game: game.name, action: action.toLowerCase() })}
              {dependents > 0 && t("pending.discardDependents")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("pending.keep")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => discard(item.id)}>
              {t("pending.discard")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

const time = (iso: string) => zonedParts(new Date(iso), DEFAULT_TIME_ZONE).time;
const day = (iso: string) => formatDate(zonedParts(new Date(iso), DEFAULT_TIME_ZONE).date);

/** "Sessão de 30min em 20/11/2026", "Começou às 14:05", "Parou às 15:00 (55min)"… */
function describe({ op }: OutboxItem, t: TFunction<"offline">): string {
  switch (op.kind) {
    case "log":
      return t("action.log", {
        time: formatMinutes(op.input.minutes),
        date: formatDate(op.input.playedOn),
      });
    case "timer.start":
      return t("action.timerStart", {
        hour: time(op.input.startedAt),
        date: day(op.input.startedAt),
      });
    case "timer.stop": {
      const minutes = Math.round(
        (Date.parse(op.input.endedAt) - Date.parse(op.startedAt)) / 60_000,
      );
      return t("action.timerStop", {
        hour: time(op.input.endedAt),
        time: formatMinutes(minutes),
      });
    }
    case "timer.cancel":
      return t("action.timerCancel");
  }
}
