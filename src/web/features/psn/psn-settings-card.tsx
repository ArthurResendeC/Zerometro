import { localizeMessage } from "@shared/i18n";
import { currentLocale } from "@/lib/i18n";
import { type FormEvent, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { linkPsnSchema, type PsnStatus } from "@shared/psn";
import { DownloadIcon, PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/format";
import { PsnImportDialog } from "./psn-import-dialog";
import { useLinkPsn, usePsnStatus, useSyncPsn, useUnlinkPsn } from "./queries";

const dayAndTime = (iso: string) =>
  new Date(iso).toLocaleString(currentLocale() === "en" ? "en-US" : "pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * PlayStation nos Ajustes: ligar o PSN ID, sincronizar (em segundo plano), importar os jogos da
 * conta e desconectar. Some enquanto o admin não liga a PlayStation no servidor.
 */
export function PsnSettingsCard() {
  const { t } = useTranslation("library");
  const { data } = usePsnStatus();
  if (!data?.enabled) return null;
  return (
    <Card className="gap-4">
      <div className="space-y-1">
        <Label>{t("ajs.psn.title")}</Label>
        <p className="text-sm text-muted-foreground">{t("ajs.psn.help")}</p>
      </div>
      {data.profile ? <LinkedProfile status={data} /> : <LinkForm status={data} />}
    </Card>
  );
}

function PrivacyHelp({ serverOnlineId }: { serverOnlineId: string | null }) {
  const { t } = useTranslation("library");
  return (
    <p className="text-xs text-muted-foreground">
      {t("ajs.psn.privacy")}{" "}
      {serverOnlineId ? (
        <Trans
          t={t}
          i18nKey="ajs.psn.friendsId"
          values={{ id: serverOnlineId }}
          components={{ strong: <strong className="text-foreground" /> }}
        />
      ) : (
        t("ajs.psn.friendsNoId")
      )}
    </p>
  );
}

function LinkForm({ status }: { status: PsnStatus }) {
  const { t } = useTranslation("library");
  const link = useLinkPsn();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = linkPsnSchema.safeParse({ onlineId: value });
    if (!parsed.success) {
      setError(
        localizeMessage(
          currentLocale(),
          parsed.error.issues[0]?.message ?? t("ajs.invalidProfile"),
        ),
      );
      return;
    }
    setError(null);
    link.mutate(parsed.data);
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      <Label htmlFor="psn-online-id">{t("ajs.psn.id")}</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="psn-online-id"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="seu_psn_id"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1"
          aria-invalid={error !== null}
          aria-describedby="psn-online-id-help"
        />
        <Button type="submit" disabled={link.isPending}>
          {link.isPending ? t("ajs.psn.searching") : t("ajs.connect")}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div id="psn-online-id-help">
        <PrivacyHelp serverOnlineId={status.serverOnlineId} />
      </div>
    </form>
  );
}

function LinkedProfile({ status }: { status: PsnStatus }) {
  const { t } = useTranslation("library");
  const profile = status.profile!;
  const sync = useSyncPsn();
  const unlink = useUnlinkPsn();
  const [importing, setImporting] = useState(false);
  const run = status.run?.status === "running" ? status.run : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {profile.avatarUrl && (
          <img
            src={profile.avatarUrl}
            alt=""
            width={48}
            height={48}
            className="size-12 border-(length:--rule) border-border"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg leading-6">{profile.onlineId}</p>
          <p className="text-sm text-muted-foreground">
            {t("ajs.connectedOn", { date: formatDate(profile.linkedAt.slice(0, 10)) })}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => sync.mutate()} disabled={sync.isPending || run !== null}>
          <DownloadIcon />{" "}
          {run
            ? run.total
              ? t("ajs.syncingProgress", { done: run.done, total: run.total })
              : t("ajs.syncing")
            : t("ajs.psn.sync")}
        </Button>
        <Button variant="secondary" onClick={() => setImporting(true)}>
          <PlusIcon /> {t("ajs.importGames")}
        </Button>
        <Button variant="ghost" onClick={() => unlink.mutate()} disabled={unlink.isPending}>
          {t("ajs.disconnect")}
        </Button>
      </div>
      <SyncStatus status={status} />
      <p className="text-xs text-muted-foreground">{t("ajs.psn.syncHelp")}</p>
      <PsnImportDialog open={importing} onOpenChange={setImporting} />
    </div>
  );
}

/** Quando sincronizou por último e, se falhou, por quê. */
function SyncStatus({ status }: { status: PsnStatus }) {
  const { t } = useTranslation("library");
  const { state } = status;
  if (!state) return null;
  if (state.lastError) {
    // A mensagem já diz o que fazer (privacidade, amizade com a conta do Zerômetro).
    return (
      <p className="text-sm text-destructive" role="alert">
        {t("ajs.psn.syncFailed", {
          time: dayAndTime(state.lastError.at),
          message: state.lastError.message,
        })}
      </p>
    );
  }
  return (
    <p className="text-sm text-muted-foreground">
      {t("ajs.psn.syncLast", { time: dayAndTime(state.lastRunAt) })}
    </p>
  );
}
