import { localizeMessage } from "@shared/i18n";
import { currentLocale } from "@/lib/i18n";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { acceptResetSchema, type InvitePreview } from "@shared/auth";
import { Button } from "@/components/ui/button";
import { api, unwrap } from "@/lib/api";
import { PasswordFields } from "./password-fields";
import { useEnter } from "./use-enter";

/** Redefinição: senha nova para um perfil que já existe. */
export function ResetForm({
  code,
  preview,
}: {
  code: string;
  preview: Extract<InvitePreview, { kind: "reset" }>;
}) {
  const enter = useEnter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const accept = useMutation({
    mutationFn: (json: { password: string }) =>
      unwrap(api.auth.invites[":code"].reset.$post({ param: { code }, json })),
    onSuccess: enter,
    onError: (error) => setProblem(error.message),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (password !== confirm) {
      setProblem("As duas senhas não são iguais");
      return;
    }
    const parsed = acceptResetSchema.safeParse({ password });
    if (!parsed.success) {
      setProblem(
        localizeMessage(currentLocale(), parsed.error.issues[0]?.message ?? "Senha inválida"),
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
          Senha nova para <strong>{preview.name}</strong> (@{preview.handle})
        </p>
        <p className="text-sm text-muted-foreground">
          Os aparelhos e conectores que estavam conectados vão pedir para entrar de novo.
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
        {accept.isPending ? "Salvando…" : "Salvar senha e entrar"}
      </Button>
    </form>
  );
}
