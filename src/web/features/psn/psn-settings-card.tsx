import { localizeMessage } from "@shared/i18n";
import { currentLocale } from "@/lib/i18n";
import { type FormEvent, useState } from "react";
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
  new Date(iso).toLocaleString("pt-BR", {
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
  const { data } = usePsnStatus();
  if (!data?.enabled) return null;
  return (
    <Card className="gap-4">
      <div className="space-y-1">
        <Label>🎮 PlayStation</Label>
        <p className="text-sm text-muted-foreground">
          Traga os troféus que você já ganhou e as horas de cada jogo do PS4 e do PS5. Nada é
          marcado como não feito, e o tempo da PlayStation só vale no jogo em que você escolher
          usá-lo: nele, o que você jogar no console daqui em diante vira sessão e conta na ofensiva.
        </p>
      </div>
      {data.profile ? <LinkedProfile status={data} /> : <LinkForm status={data} />}
    </Card>
  );
}

function PrivacyHelp({ serverOnlineId }: { serverOnlineId: string | null }) {
  return (
    <p className="text-xs text-muted-foreground">
      Sem senha: o Zerômetro lê o seu perfil com uma conta da PSN dele. No console ou no app da
      PlayStation, em Configurações → Usuários e contas → Privacidade, deixe "Jogos" e "Troféus"
      como "Qualquer um".{" "}
      {serverOnlineId ? (
        <>
          Prefere "Somente amigos"? Mande um pedido de amizade para{" "}
          <strong className="text-foreground">{serverOnlineId}</strong> (a conta do Zerômetro) e
          avise o admin para aceitar.
        </>
      ) : (
        'Prefere "Somente amigos"? Peça ao admin o PSN ID da conta do Zerômetro e adicione como amigo.'
      )}
    </p>
  );
}

function LinkForm({ status }: { status: PsnStatus }) {
  const link = useLinkPsn();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = linkPsnSchema.safeParse({ onlineId: value });
    if (!parsed.success) {
      setError(
        localizeMessage(currentLocale(), parsed.error.issues[0]?.message ?? "PSN ID inválido"),
      );
      return;
    }
    setError(null);
    link.mutate(parsed.data);
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      <Label htmlFor="psn-online-id">PSN ID</Label>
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
          {link.isPending ? "Procurando…" : "Conectar"}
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
            conectado em {formatDate(profile.linkedAt.slice(0, 10))}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => sync.mutate()} disabled={sync.isPending || run !== null}>
          <DownloadIcon />{" "}
          {run
            ? run.total
              ? `Sincronizando… ${run.done}/${run.total}`
              : "Sincronizando…"
            : "Sincronizar"}
        </Button>
        <Button variant="secondary" onClick={() => setImporting(true)}>
          <PlusIcon /> Importar jogos
        </Button>
        <Button variant="ghost" onClick={() => unlink.mutate()} disabled={unlink.isPending}>
          Desconectar
        </Button>
      </div>
      <SyncStatus status={status} />
      <p className="text-xs text-muted-foreground">
        O Zerômetro sincroniza sozinho de meia em meia hora. A primeira vez lê todas as listas de
        troféus e pode levar alguns minutos; roda no servidor, então dá para fechar a página.
        "Importar jogos" mostra os da sua conta que ainda não estão aqui, para você escolher quais
        entram.
      </p>
      <PsnImportDialog open={importing} onOpenChange={setImporting} />
    </div>
  );
}

/** Quando sincronizou por último e, se falhou, por quê. */
function SyncStatus({ status }: { status: PsnStatus }) {
  const { state } = status;
  if (!state) return null;
  if (state.lastError) {
    // A mensagem já diz o que fazer (privacidade, amizade com a conta do Zerômetro).
    return (
      <p className="text-sm text-destructive" role="alert">
        A última sincronização ({dayAndTime(state.lastError.at)}) falhou: {state.lastError.message}
      </p>
    );
  }
  return (
    <p className="text-sm text-muted-foreground">
      Última sincronização: {dayAndTime(state.lastRunAt)}
    </p>
  );
}
