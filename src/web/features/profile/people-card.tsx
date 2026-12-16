import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { CreatedInvite, InviteSummary, UserSummary } from "@shared/auth";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/format";
import { ProfileAvatar } from "./avatars";
import {
  adminInvitesQuery,
  adminUsersQuery,
  useCreateInvite,
  useCreateResetLink,
  useRevokeInvite,
  useSetUserDisabled,
} from "./queries";

/** Só o admin: quem está na instância, convidar amigos e gerar links de senha nova. */
export function PeopleCard() {
  const { t } = useTranslation("account");
  const [link, setLink] = useState<{ title: string; invite: CreatedInvite } | null>(null);

  return (
    <Card className="gap-5">
      <div className="space-y-1">
        <Label>{t("people.label")}</Label>
        <p className="text-sm text-muted-foreground">{t("people.description")}</p>
      </div>
      <InviteForm onCreated={(invite) => setLink({ title: t("people.inviteCreated"), invite })} />
      {link && <LinkBox {...link} onClose={() => setLink(null)} />}
      <UsersList
        onResetLink={(user, invite) =>
          setLink({ title: t("people.resetTitle", { name: user.name }), invite })
        }
      />
      <PendingInvites />
    </Card>
  );
}

function InviteForm({ onCreated }: { onCreated: (invite: CreatedInvite) => void }) {
  const { t } = useTranslation("account");
  const create = useCreateInvite();
  const [note, setNote] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    create.mutate(
      { note: note.trim() || undefined },
      {
        onSuccess: (invite) => {
          setNote("");
          onCreated(invite);
        },
      },
    );
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      <Label htmlFor="invite-note">{t("people.inviteFor")}</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="invite-note"
          value={note}
          maxLength={60}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t("people.inviteExample")}
          className="min-w-0 flex-1"
        />
        <Button type="submit" disabled={create.isPending}>
          <PlusIcon /> {create.isPending ? t("people.creating") : t("people.create")}
        </Button>
      </div>
    </form>
  );
}

/** O link recém-criado: o código só aparece agora, então dá para copiar ou compartilhar. */
function LinkBox({
  title,
  invite,
  onClose,
}: {
  title: string;
  invite: CreatedInvite;
  onClose: () => void;
}) {
  const { t } = useTranslation("account");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invite.url);
      toast.success(t("link.copied"));
    } catch {
      toast.error(t("link.copyFailed"));
    }
  };
  const share = async () => {
    try {
      await navigator.share({
        title: "Zerômetro",
        text: t("link.shareText"),
        url: invite.url,
      });
    } catch {
      // cancelado
    }
  };
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <div className="space-y-2 bg-muted p-3" aria-live="polite">
      <p className="text-sm font-semibold">{title}</p>
      <Input readOnly value={invite.url} onFocus={(e) => e.currentTarget.select()} />
      <p className="text-xs text-muted-foreground">
        {t("link.expires", { date: formatDate(invite.expiresAt.slice(0, 10)) })}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={copy}>
          {t("link.copy")}
        </Button>
        {canShare && (
          <Button size="sm" variant="secondary" onClick={share}>
            {t("link.share")}
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onClose}>
          {t("link.close")}
        </Button>
      </div>
    </div>
  );
}

function UsersList({
  onResetLink,
}: {
  onResetLink: (user: UserSummary, invite: CreatedInvite) => void;
}) {
  const { t } = useTranslation("account");
  const { data: users } = useQuery(adminUsersQuery());
  const setDisabled = useSetUserDisabled();
  const resetLink = useCreateResetLink();

  if (!users) return null;
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{t("users.title", { count: users.length })}</p>
      <ul className="divide-y-(length:--rule) divide-border">
        {users.map((user) => (
          <li key={user.userId} className="flex flex-wrap items-center gap-3 py-2">
            <ProfileAvatar avatar={user.avatar} />
            <div className="min-w-0 flex-1">
              <p className="truncate">
                {user.name}{" "}
                <span className="text-sm text-muted-foreground">
                  @{user.handle ?? t("users.noHandle")}
                </span>
                {user.role === "admin" && (
                  <span className="ml-2 text-xs text-primary">{t("users.admin")}</span>
                )}
                {user.disabled && (
                  <span className="ml-2 text-xs text-destructive">{t("users.suspended")}</span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {user.lastPlayedOn
                  ? t("users.lastPlayed", { date: formatDate(user.lastPlayedOn) })
                  : t("users.noSessions")}
              </p>
            </div>
            <div className="flex gap-1">
              {/* O admin também: quem entrou só com o token define ou recupera a senha por aqui. */}
              {!user.disabled && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={resetLink.isPending}
                  onClick={() =>
                    resetLink.mutate(user.userId, {
                      onSuccess: (invite) => onResetLink(user, invite),
                    })
                  }
                >
                  {t("users.reset")}
                </Button>
              )}
              {user.role !== "admin" && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={setDisabled.isPending}
                  onClick={() =>
                    setDisabled.mutate({ userId: user.userId, disabled: !user.disabled })
                  }
                >
                  {user.disabled ? t("users.reactivate") : t("users.suspend")}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PendingInvites() {
  const { t } = useTranslation("account");
  const { data: invites } = useQuery(adminInvitesQuery());
  const describe = (invite: InviteSummary) =>
    invite.kind === "reset"
      ? t("pending.resetFor", { name: invite.user?.name ?? t("pending.someone") })
      : invite.note || t("pending.noNote");
  const revoke = useRevokeInvite();
  const pending = invites?.filter((invite) => invite.status === "pending") ?? [];

  if (pending.length === 0) return null;
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{t("pending.title")}</p>
      <ul className="divide-y-(length:--rule) divide-border">
        {pending.map((invite) => (
          <li key={invite.id} className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate">{describe(invite)}</p>
              <p className="text-xs text-muted-foreground">
                {t("pending.expires", { date: formatDate(invite.expiresAt.slice(0, 10)) })}
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              disabled={revoke.isPending}
              onClick={() => revoke.mutate(invite.id)}
            >
              {t("pending.revoke")}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
