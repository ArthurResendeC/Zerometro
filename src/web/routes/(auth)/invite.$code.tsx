import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { invitePreviewQuery } from "@/features/profile/queries";
import { ApiError } from "@/lib/api";
import { ResetForm } from "./-components/reset-form";
import { SignupForm } from "./-components/signup-form";

// Link que o admin manda: criar o perfil (convite) ou definir uma senha nova (redefinição).
// Público: abre sem login, e quem já estava logado neste aparelho passa para o perfil novo.

export const Route = createFileRoute("/(auth)/invite/$code")({
  component: InvitePage,
});

function InvitePage() {
  const { t } = useTranslation("auth");
  const { code } = Route.useParams();
  const preview = useQuery(invitePreviewQuery(code));

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md gap-6 p-8 pixel-drop">
        <h1 className="display-lg text-center">
          Zer<span className="text-primary">ô</span>metro
        </h1>
        {preview.isPending ? (
          <p className="text-center text-muted-foreground">{t("invite.opening")}</p>
        ) : preview.isError ? (
          <InvalidInvite error={preview.error} t={t} />
        ) : preview.data.kind === "signup" ? (
          <SignupForm code={code} preview={preview.data} />
        ) : (
          <ResetForm code={code} preview={preview.data} />
        )}
      </Card>
    </main>
  );
}

function InvalidInvite({ error, t }: { error: Error; t: TFunction<"auth"> }) {
  const gone = error instanceof ApiError && error.status === 410;
  return (
    <div className="space-y-4 text-center">
      <p role="alert">{gone ? error.message : t("invite.failed")}</p>
      <Link to="/login" className="text-sm underline underline-offset-4">
        {t("invite.haveProfile")}
      </Link>
    </div>
  );
}
