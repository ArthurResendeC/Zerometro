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
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="new-password">Senha</Label>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => onPassword(e.target.value)}
          aria-describedby="password-help"
        />
        <p id="password-help" className="text-xs text-muted-foreground">
          Pelo menos 8 caracteres.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm-password">Repita a senha</Label>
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
