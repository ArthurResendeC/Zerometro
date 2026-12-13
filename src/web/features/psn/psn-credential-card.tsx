import { localizeMessage } from "@shared/i18n";
import { currentLocale } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { psnNpssoSchema, type PsnCredentialStatus } from "@shared/psn";
import { ExternalLink } from "@/components/external-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { psnCredentialQuery, useDeletePsnCredential, useSetPsnCredential } from "./queries";

const SSO_COOKIE_URL = "https://ca.account.sony.com/api/v1/ssocookie";

const dayAndTime = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * Só o admin: a conta da PSN que o servidor usa para ler os perfis (troféus e horas). O NPSSO
 * entra aqui e nunca volta para a tela; o cartão mostra só se está funcionando.
 */
export function PsnCredentialCard() {
  const { data: status } = useQuery(psnCredentialQuery());
  if (!status) return null;
  return (
    <Card className="gap-4">
      <div className="space-y-1">
        <Label>🎮 PlayStation do servidor</Label>
        <p className="text-sm text-muted-foreground">
          A Sony não tem uma API aberta como a Steam: o Zerômetro lê os troféus e as horas de quem
          ligar o PSN ID por meio de uma conta da PSN do próprio servidor.
        </p>
      </div>
      {status.configured && <CredentialStatus status={status} />}
      <NpssoForm configured={status.configured} />
      <Instructions onlineId={status.onlineId} />
    </Card>
  );
}

function CredentialStatus({ status }: { status: PsnCredentialStatus }) {
  const remove = useDeletePsnCredential();
  return (
    <div className="space-y-2">
      {status.problem ? (
        <p className="text-sm text-destructive" role="alert">
          ⚠️ {status.problem}
        </p>
      ) : (
        <p className="text-sm">
          ✅ Ligada
          {status.onlineId && (
            <>
              {" "}
              como <strong>{status.onlineId}</strong>
            </>
          )}
          {status.lastOkAt && <> · a Sony aceitou em {dayAndTime(status.lastOkAt)}</>}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        O NPSSO costuma valer uns 2 meses; até lá, o servidor renova o acesso sozinho
        {status.refreshExpiresAt && <> (o atual vale até {dayAndTime(status.refreshExpiresAt)})</>}.
        Quando vencer, este cartão avisa e é só colar um novo.
      </p>
      <Button variant="ghost" onClick={() => remove.mutate()} disabled={remove.isPending}>
        Desligar
      </Button>
    </div>
  );
}

function NpssoForm({ configured }: { configured: boolean }) {
  const save = useSetPsnCredential();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = psnNpssoSchema.safeParse(value);
    if (!parsed.success) {
      setError(
        localizeMessage(currentLocale(), parsed.error.issues[0]?.message ?? "NPSSO inválido"),
      );
      return;
    }
    setError(null);
    save.mutate({ npsso: parsed.data }, { onSuccess: () => setValue("") });
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      <Label htmlFor="psn-npsso">{configured ? "Trocar o NPSSO" : "NPSSO da conta"}</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="psn-npsso"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder='{"npsso":"…"}'
          className="min-w-0 flex-1"
          aria-invalid={error !== null}
        />
        <Button type="submit" disabled={save.isPending || !value.trim()}>
          {save.isPending ? "Conferindo…" : "Salvar"}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}

function Instructions({ onlineId }: { onlineId: string | null }) {
  const account = onlineId ? <strong>{onlineId}</strong> : "a conta do servidor";
  return (
    <details className="text-sm text-muted-foreground">
      <summary className="cursor-pointer text-foreground">Como ligar</summary>
      <ol className="mt-2 list-decimal space-y-2 pl-5">
        <li>
          Crie uma conta da PSN só para o Zerômetro. Não use a sua: o servidor guarda o acesso a ela
          e é com ela que lê o perfil de todo mundo.
        </li>
        <li>
          Entre no playstation.com com essa conta e, no mesmo navegador, abra{" "}
          <ExternalLink href={SSO_COOKIE_URL}>{SSO_COOKIE_URL}</ExternalLink>. Copie o que aparecer
          (o <code>{'{"npsso":"…"}'}</code> inteiro serve) e cole acima.
        </li>
        <li>
          O NPSSO vale como a senha da conta: ele fica cifrado no banco e nunca volta para a tela.
          Sair da conta no playstation.com invalida o NPSSO; feche a aba sem sair.
        </li>
        <li>
          Privacidade de quem liga o PSN ID: com "Jogos" e "Troféus" em "Qualquer um", funciona
          direto. Quem preferir "Somente amigos" pode mandar um pedido de amizade para {account} na
          PSN; aceite com essa conta (no app da PlayStation) e o perfil dessa pessoa passa a ser
          lido também.
        </li>
      </ol>
    </details>
  );
}
