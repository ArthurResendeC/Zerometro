import { useId } from "react";
import { useTranslation } from "react-i18next";
import type { Settings } from "@shared/settings";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useUpdateSettings } from "@/features/settings/queries";

/** Como a biblioteca aparece: os arquivados em "Todos" e o selo da conta ou da plataforma. */
export function LibrarySettingsCard({ settings }: { settings: Settings }) {
  const { t } = useTranslation("settings");
  const update = useUpdateSettings();
  const archivedId = useId();
  const badgesId = useId();
  return (
    <Card className="gap-4">
      <Label>{t("library.title")}</Label>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor={archivedId} className="font-normal">
            {t("library.hideArchived")}
          </Label>
          <Switch
            id={archivedId}
            checked={settings.libraryHideArchived}
            disabled={update.isPending}
            onCheckedChange={(checked) => update.mutate({ libraryHideArchived: checked })}
          />
        </div>
        <p className="text-sm text-muted-foreground">{t("library.hideArchivedHint")}</p>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor={badgesId} className="font-normal">
            {t("library.badges")}
          </Label>
          <Switch
            id={badgesId}
            checked={settings.libraryPlatformBadges}
            disabled={update.isPending}
            onCheckedChange={(checked) => update.mutate({ libraryPlatformBadges: checked })}
          />
        </div>
        <p className="text-sm text-muted-foreground">{t("library.badgesHint")}</p>
      </div>
    </Card>
  );
}
