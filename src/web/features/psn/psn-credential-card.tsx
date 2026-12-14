import { localizeMessage } from "@shared/i18n";
import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { psnNpssoSchema, type PsnCredentialStatus } from "@shared/psn";
import { ExternalLink } from "@/components/external-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { currentLocale, intlLocale } from "@/lib/i18n";
import { psnCredentialQuery, useDeletePsnCredential, useSetPsnCredential } from "./queries";

const SSO_COOKIE_URL = "https://ca.account.sony.com/api/v1/ssocookie";

const dayAndTime = (iso: string) =>
  new Date(iso).toLocaleString(intlLocale(), {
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
  const { t } = useTranslation("psn");
  const { data: status } = useQuery(psnCredentialQuery());
  if (!status) return null;
  return (
    <Card className="gap-4">
      <div className="space-y-1">
        <Label>{t("cred.label")}</Label>
        <p className="text-sm text-muted-foreground">{t("cred.help")}</p>
      </div>
      {status.configured && <CredentialStatus status={status} />}
      <NpssoForm configured={status.configured} />
      <Instructions onlineId={status.onlineId} />
    </Card>
  );
}

function CredentialStatus({ status }: { status: PsnCredentialStatus }) {
  const { t } = useTranslation("psn");
  const remove = useDeletePsnCredential();
  return (
    <div className="space-y-2">
      {status.problem ? (
        <p className="text-sm text-destructive" role="alert">
          ⚠️ {status.problem}
        </p>
      ) : (
        <p className="text-sm">
          {t("cred.linked")}
          {status.onlineId && (
            <>
              {" "}
              <Trans
                t={t}
                i18nKey="cred.asUser"
                values={{ id: status.onlineId }}
                components={{ strong: <strong /> }}
              />
            </>
          )}
          {status.lastOkAt && t("cred.acceptedAt", { when: dayAndTime(status.lastOkAt) })}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {t("cred.renew", {
          until: status.refreshExpiresAt
            ? t("cred.renewUntil", { when: dayAndTime(status.refreshExpiresAt) })
            : "",
        })}
      </p>
      <Button variant="ghost" onClick={() => remove.mutate()} disabled={remove.isPending}>
        {t("cred.disconnect")}
      </Button>
    </div>
  );
}

function NpssoForm({ configured }: { configured: boolean }) {
  const { t } = useTranslation("psn");
  const save = useSetPsnCredential();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = psnNpssoSchema.safeParse(value);
    if (!parsed.success) {
      setError(
        localizeMessage(currentLocale(), parsed.error.issues[0]?.message ?? t("npsso.invalid")),
      );
      return;
    }
    setError(null);
    save.mutate({ npsso: parsed.data }, { onSuccess: () => setValue("") });
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      <Label htmlFor="psn-npsso">{configured ? t("npsso.replace") : t("npsso.label")}</Label>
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
          {save.isPending ? t("npsso.checking") : t("npsso.save")}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}

function Instructions({ onlineId }: { onlineId: string | null }) {
  const { t } = useTranslation("psn");
  return (
    <details className="text-sm text-muted-foreground">
      <summary className="cursor-pointer text-foreground">{t("how.title")}</summary>
      <ol className="mt-2 list-decimal space-y-2 pl-5">
        <li>{t("how.step1")}</li>
        <li>
          <Trans
            t={t}
            i18nKey="how.step2"
            values={{ url: SSO_COOKIE_URL }}
            components={{
              link: <ExternalLink href={SSO_COOKIE_URL}>{SSO_COOKIE_URL}</ExternalLink>,
              code: <code />,
            }}
          />
        </li>
        <li>{t("how.step3")}</li>
        <li>
          <Trans
            t={t}
            i18nKey="how.step4"
            values={{ account: onlineId ?? t("how.account") }}
            components={{ strong: <strong /> }}
          />
        </li>
      </ol>
    </details>
  );
}
