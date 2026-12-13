import { localizeMessage } from "@shared/i18n";
import { currentLocale } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  linkSteamProfileSchema,
  type SteamAutoSyncState,
  type SteamLibrarySyncRun,
  type SteamProfile,
} from "@shared/steam";
import { ExternalLink } from "@/components/external-link";
import { DownloadIcon, PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/format";
import {
  steamProfileQuery,
  useLinkSteamProfile,
  useSyncSteamLibrary,
  useUnlinkSteamProfile,
} from "@/features/steam/queries";
import { SteamImportDialog } from "./steam-import-dialog";

/**
 * Perfil da Steam nos Ajustes: conectar (URL ou SteamID64), sincronizar a biblioteca inteira,
 * importar os jogos da conta que ainda não estão aqui e desconectar. Some se a instância não tem a chave da Steam.
 */
export function SteamSettingsCard() {
  const { t } = useTranslation("library");
  const { data } = useQuery(steamProfileQuery());
  if (!data?.enabled) return null;

  return (
    <Card className="gap-4">
      <div className="space-y-1">
        <Label>{t("ajs.steam.title")}</Label>
        <p className="text-sm text-muted-foreground">{t("ajs.steam.help")}</p>
      </div>
      {data.profile ? <LinkedProfile profile={data.profile} auto={data.auto} /> : <LinkForm />}
    </Card>
  );
}

function LinkForm() {
  const { t } = useTranslation("library");
  const link = useLinkSteamProfile();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = linkSteamProfileSchema.safeParse({ profile: value });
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
      <Label htmlFor="steam-profile">{t("ajs.steam.profile")}</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="steam-profile"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="steamcommunity.com/id/seu-nome"
          className="min-w-0 flex-1"
          aria-invalid={error !== null}
          aria-describedby="steam-profile-help"
        />
        <Button type="submit" disabled={link.isPending}>
          {t("ajs.connect")}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <p id="steam-profile-help" className="text-xs text-muted-foreground">
        {t("ajs.steam.privacy")}
      </p>
    </form>
  );
}

function LinkedProfile({
  profile,
  auto,
}: {
  profile: SteamProfile;
  auto: SteamAutoSyncState | null;
}) {
  const { t } = useTranslation("library");
  const sync = useSyncSteamLibrary();
  const [progress, setProgress] = useState<SteamLibrarySyncRun | null>(null);
  const unlink = useUnlinkSteamProfile();
  const [importing, setImporting] = useState(false);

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
          <p className="truncate text-lg leading-6">{profile.name}</p>
          <p className="text-sm text-muted-foreground">
            <ExternalLink href={profile.profileUrl}>{t("ajs.steam.seeProfile")}</ExternalLink> ·{" "}
            {t("ajs.connectedOn", { date: formatDate(profile.linkedAt.slice(0, 10)) })}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => sync.mutate({ onProgress: setProgress })} disabled={sync.isPending}>
          <DownloadIcon />{" "}
          {!sync.isPending
            ? t("ajs.steam.syncAll")
            : progress?.total
              ? t("ajs.syncingProgress", { done: progress.done, total: progress.total })
              : t("ajs.syncing")}
        </Button>
        <Button variant="secondary" onClick={() => setImporting(true)}>
          <PlusIcon /> {t("ajs.importGames")}
        </Button>
        <Button variant="ghost" onClick={() => unlink.mutate()} disabled={unlink.isPending}>
          {t("ajs.disconnect")}
        </Button>
      </div>
      <AutoSyncStatus auto={auto} />
      <p className="text-xs text-muted-foreground">{t("ajs.steam.syncHelp")}</p>
      <SteamImportDialog open={importing} onOpenChange={setImporting} />
    </div>
  );
}

const dayAndTime = (iso: string) =>
  new Date(iso).toLocaleString(currentLocale() === "en" ? "en-US" : "pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Quando a sincronização automática rodou por último e, se falhou, por quê. */
function AutoSyncStatus({ auto }: { auto: SteamAutoSyncState | null }) {
  const { t } = useTranslation("library");
  return (
    <div className="space-y-1 text-sm" aria-live="polite">
      <p className="text-muted-foreground">
        {t("ajs.steam.auto")}
        {auto && !auto.lastError && t("ajs.steam.autoLast", { time: dayAndTime(auto.lastRunAt) })}
      </p>
      {auto?.lastError && (
        <p className="text-destructive">
          {t("ajs.steam.autoFailed", {
            time: dayAndTime(auto.lastError.at),
            message: auto.lastError.message,
          })}
        </p>
      )}
    </div>
  );
}
