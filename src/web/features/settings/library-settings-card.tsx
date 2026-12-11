import { useId } from "react";
import type { Settings } from "@shared/settings";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useUpdateSettings } from "@/features/settings/queries";

/** Como a biblioteca aparece: os arquivados em "Todos" e o selo da conta ou da plataforma. */
export function LibrarySettingsCard({ settings }: { settings: Settings }) {
  const update = useUpdateSettings();
  const archivedId = useId();
  const badgesId = useId();
  return (
    <Card className="gap-4">
      <Label>📚 Biblioteca</Label>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor={archivedId} className="font-normal">
            Esconder os arquivados em "Todos"
          </Label>
          <Switch
            id={archivedId}
            checked={settings.libraryHideArchived}
            disabled={update.isPending}
            onCheckedChange={(checked) => update.mutate({ libraryHideArchived: checked })}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          "Arquivado" é para o que ficou parado há anos (nem pausa, nem desistência), como os jogos
          de uma conta antiga. Eles continuam na aba deles e aparecem quando você procura pelo nome.
          Jogar um arquivado de novo o traz de volta para "Jogando".
        </p>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor={badgesId} className="font-normal">
            Mostrar de onde vem cada jogo
          </Label>
          <Switch
            id={badgesId}
            checked={settings.libraryPlatformBadges}
            disabled={update.isPending}
            onCheckedChange={(checked) => update.mutate({ libraryPlatformBadges: checked })}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Um selo no canto da capa com a conta ligada (Steam, PSN) ou, sem conta, a plataforma em
          que você joga (Switch, PC…).
        </p>
      </div>
    </Card>
  );
}
