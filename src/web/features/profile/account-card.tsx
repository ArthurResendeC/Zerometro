import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { type AuthSession, type Avatar, MIN_PASSWORD_LENGTH } from "@shared/auth";
import { LogOutIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetDeviceCache, signOut as endSession } from "@/lib/auth";
import { AvatarPicker, ProfileAvatar } from "./avatars";
import { useChangePassword, useSignOutEverywhere, useUpdateMe } from "./queries";

/** A conta nos Ajustes: nome, avatar, senha e sair (deste aparelho ou de todos). */
export function AccountCard({ session }: { session: AuthSession }) {
  const { t } = useTranslation("account");
  return (
    <Card className="gap-5">
      <div className="space-y-1">
        <Label>{t("card.label")}</Label>
        <p className="text-sm text-muted-foreground">
          {t("card.description")}{" "}
          {session.handle && (
            <Trans
              t={t}
              i18nKey="card.loginAs"
              values={{ handle: session.handle }}
              components={{ strong: <strong className="text-foreground" /> }}
            />
          )}
        </p>
      </div>
      <ProfileForm key={`${session.name}-${session.avatar}`} session={session} />
      <PasswordForm hasPassword={session.hasPassword} />
      <SignOutButtons />
    </Card>
  );
}

function ProfileForm({ session }: { session: AuthSession }) {
  const { t } = useTranslation("account");
  const update = useUpdateMe();
  const [name, setName] = useState(session.name);
  const [avatar, setAvatar] = useState<Avatar>(session.avatar);
  const changed = name.trim() !== session.name || avatar !== session.avatar;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    update.mutate({
      ...(name.trim() !== session.name && { name: name.trim() }),
      ...(avatar !== session.avatar && { avatar }),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex items-end gap-3">
        <ProfileAvatar avatar={avatar} className="size-12" />
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="profile-name">{t("profile.name")}</Label>
          <Input
            id="profile-name"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      </div>
      <AvatarPicker value={avatar} onChange={setAvatar} />
      <Button type="submit" disabled={!changed || !name.trim() || update.isPending}>
        {update.isPending ? t("profile.saving") : t("profile.save")}
      </Button>
    </form>
  );
}

function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const { t } = useTranslation("account");
  const change = useChangePassword();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      setProblem(t("password.tooShort", { min: MIN_PASSWORD_LENGTH }));
      return;
    }
    if (password !== confirm) {
      setProblem(t("password.mismatch"));
      return;
    }
    setProblem(null);
    change.mutate(
      { ...(hasPassword && { current }), password },
      {
        onSuccess: () => {
          setCurrent("");
          setPassword("");
          setConfirm("");
        },
        onError: (error) => setProblem(error.message),
      },
    );
  };

  return (
    <form onSubmit={submit} className="space-y-3 border-t-(length:--rule) border-border pt-4">
      <div className="space-y-1">
        <Label>{hasPassword ? t("password.change") : t("password.set")}</Label>
        {!hasPassword && <p className="text-sm text-muted-foreground">{t("password.setHelp")}</p>}
      </div>
      {hasPassword && (
        <div className="space-y-2">
          <Label htmlFor="current-password">{t("password.current")}</Label>
          <Input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="account-new-password">{t("password.new")}</Label>
          <Input
            id="account-new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="account-confirm-password">{t("password.repeat")}</Label>
          <Input
            id="account-confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
      </div>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      <Button
        type="submit"
        variant="secondary"
        disabled={change.isPending || !password || (hasPassword && !current)}
      >
        {change.isPending ? t("password.saving") : t("password.save")}
      </Button>
    </form>
  );
}

function SignOutButtons() {
  const { t } = useTranslation("account");
  const router = useRouter();
  const queryClient = useQueryClient();
  const everywhere = useSignOutEverywhere();
  const [pending, setPending] = useState(false);

  const signOut = async () => {
    setPending(true);
    await endSession().catch(() => {});
    await resetDeviceCache(queryClient);
    await router.navigate({ to: "/login" });
  };

  return (
    <div className="space-y-2 border-t-(length:--rule) border-border pt-4">
      <p className="text-sm text-muted-foreground">{t("signout.help")}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={signOut} disabled={pending}>
          <LogOutIcon /> {t("signout.this")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => everywhere.mutate()}
          disabled={everywhere.isPending}
        >
          {t("signout.others")}
        </Button>
      </div>
    </div>
  );
}
