import { MIN_PASSWORD_LENGTH } from "@shared/auth";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordFields({
  password,
  confirm,
  onPassword,
  onConfirm,
}: {
  password: string;
  confirm: string;
  onPassword: (value: string) => void;
  onConfirm: (value: string) => void;
}) {
  const { t } = useTranslation("auth");
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="new-password">{t("password.label")}</Label>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => onPassword(e.target.value)}
          aria-describedby="password-help"
        />
        <p id="password-help" className="text-xs text-muted-foreground">
          {t("password.help", { min: MIN_PASSWORD_LENGTH })}
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm-password">{t("password.repeat")}</Label>
        <Input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => onConfirm(e.target.value)}
        />
      </div>
    </>
  );
}
