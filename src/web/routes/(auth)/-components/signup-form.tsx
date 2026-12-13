import { localizeMessage } from "@shared/i18n";
import { currentLocale } from "@/lib/i18n";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
  type AcceptSignupInput,
  acceptSignupSchema,
  type Avatar,
  DEFAULT_AVATAR,
  type InvitePreview,
} from "@shared/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AvatarPicker, ProfileAvatar } from "@/features/profile/avatars";
import { api, unwrap } from "@/lib/api";
import { PasswordFields } from "./password-fields";
import { useEnter } from "./use-enter";

/** Convite: cria o perfil novo. */
export function SignupForm({
  code,
  preview,
}: {
  code: string;
  preview: Extract<InvitePreview, { kind: "signup" }>;
}) {
  const enter = useEnter();
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [avatar, setAvatar] = useState<Avatar>(DEFAULT_AVATAR);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const accept = useMutation({
    mutationFn: (json: AcceptSignupInput) =>
      unwrap(api.auth.invites[":code"].signup.$post({ param: { code }, json })),
    onSuccess: enter,
    onError: (error) => setProblem(error.message),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (password !== confirm) {
      setProblem("As duas senhas não são iguais");
      return;
    }
    const parsed = acceptSignupSchema.safeParse({
      name,
      handle: handle.replace(/^@/, ""),
      avatar,
      password,
    });
    if (!parsed.success) {
      setProblem(
        localizeMessage(currentLocale(), parsed.error.issues[0]?.message ?? "Confira os campos"),
      );
      return;
    }
    setProblem(null);
    accept.mutate(parsed.data);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="space-y-1 text-center">
        <p className="text-lg">
          <strong>{preview.invitedBy}</strong> te convidou!
        </p>
        <p className="text-sm text-muted-foreground">
          Crie o seu perfil para registrar o que você joga e comparar com o grupo.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <ProfileAvatar avatar={avatar} className="size-16" />
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="name">Nome</Label>
          <Input
            id="name"
            autoComplete="nickname"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Avatar</Label>
        <AvatarPicker value={avatar} onChange={setAvatar} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="handle">@apelido</Label>
        <Input
          id="handle"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          aria-describedby="handle-help"
        />
        <p id="handle-help" className="text-xs text-muted-foreground">
          É com ele que você entra e que os amigos te acham. De 3 a 20 letras sem acento, números ou
          _.
        </p>
      </div>
      <PasswordFields
        password={password}
        confirm={confirm}
        onPassword={setPassword}
        onConfirm={setConfirm}
      />
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          <span aria-hidden>✕ </span>
          {problem}
        </p>
      )}
      <Button type="submit" size="lg" disabled={accept.isPending}>
        {accept.isPending ? "Criando…" : "Criar perfil"}
      </Button>
    </form>
  );
}
