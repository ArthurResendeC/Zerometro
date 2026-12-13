import { useId } from "react";
import { useTranslation } from "react-i18next";
import { type Locale, localeNames, locales } from "@shared/i18n";
import type { Settings } from "@shared/settings";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useUpdateSettings } from "@/features/settings/queries";
import { browserLocale } from "@/lib/i18n";

const AUTO = "auto";

/** O idioma do site: o do navegador (padrão) ou um escolhido, que vale em todos os aparelhos. */
export function LanguageCard({ settings }: { settings: Settings }) {
  const { t } = useTranslation("settings");
  const update = useUpdateSettings();
  const id = useId();
  return (
    <Card className="gap-4">
      <div className="space-y-1">
        <Label htmlFor={id}>{t("language.title")}</Label>
        <p className="text-sm text-muted-foreground">{t("language.description")}</p>
      </div>
      <NativeSelect
        id={id}
        className="w-auto"
        value={settings.locale ?? AUTO}
        disabled={update.isPending}
        onChange={(e) => {
          const value = e.target.value;
          update.mutate({ locale: value === AUTO ? null : (value as Locale) });
        }}
      >
        <option value={AUTO}>{t("language.auto", { name: localeNames[browserLocale()] })}</option>
        {locales.map((locale) => (
          <option key={locale} value={locale}>
            {localeNames[locale]}
          </option>
        ))}
      </NativeSelect>
      <p className="text-sm text-muted-foreground">{t("language.beta")}</p>
    </Card>
  );
}
