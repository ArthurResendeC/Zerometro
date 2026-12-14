import { useState } from "react";
import { useTranslation } from "react-i18next";
import { noteSchema } from "@shared/sessions";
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
import { useNoteLastSession, useUpdateSession } from "@/features/sessions/queries";
import {
  type SessionNoteTarget,
  useSessionNoteDialog,
} from "@/features/sessions/session-note-dialog-store";

/** Tamanho máximo da nota (o mesmo do servidor). */
const MAX_NOTE = noteSchema.maxLength ?? 500;

/** "Onde parou?": grava a nota de uma sessão (aberto pelo toast do "Parei" e pela página do jogo). */
export function SessionNoteDialog() {
  const { t } = useTranslation("sessions");
  const { target, close } = useSessionNoteDialog();
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("note.title")}</DialogTitle>
          <DialogDescription>
            {target ? t("note.descriptionGame", { game: target.gameName }) : t("note.description")}
          </DialogDescription>
        </DialogHeader>
        {/* Desmonta ao fechar: o campo sempre abre com a nota da sessão escolhida. */}
        {target && (
          <NoteForm
            key={`${target.sessionId ?? ""}:${target.gameId ?? ""}`}
            target={target}
            onDone={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function NoteForm({ target, onDone }: { target: SessionNoteTarget; onDone: () => void }) {
  const { t } = useTranslation("sessions");
  const [note, setNote] = useState(target.note);
  const update = useUpdateSession({ successMessage: t("note.saved") });
  const noteLast = useNoteLastSession({ successMessage: t("note.saved") });
  const isPending = update.isPending || noteLast.isPending;
  const changed = note.trim() !== target.note.trim();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!changed) return onDone();
        const text = note.trim();
        if (target.sessionId !== undefined) {
          update.mutate(
            { id: target.sessionId, patch: { note: text || null } },
            { onSuccess: onDone },
          );
        } else if (target.gameId !== undefined) {
          noteLast.mutate({ gameId: target.gameId, note: text }, { onSuccess: onDone });
        }
      }}
    >
      <Input
        aria-label={t("note.label")}
        placeholder={t("note.placeholder")}
        value={note}
        maxLength={MAX_NOTE}
        onChange={(e) => setNote(e.target.value)}
      />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {target.note ? t("note.cancel") : t("note.skip")}
        </Button>
        <Button type="submit" disabled={isPending}>
          {t("note.save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
