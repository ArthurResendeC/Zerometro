import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { STREAK_MIN_MINUTES } from "@shared/instance-settings";
import { LONG_SESSION_MINUTES, type Settings } from "@shared/settings";
import { adminSettingsQuery, useUpdateAdminSettings } from "@/features/profile/queries";
import { useUpdateSettings } from "@/features/settings/queries";
import { DurationSettingCard } from "./duration-setting-card";

// A key reinicia o formulário quando o valor salvo muda (em outro aparelho, por exemplo).

/** Só o admin: quanto jogar num dia para ele contar na ofensiva, igual para todo mundo. */
export function StreakMinimumCard() {
  const { t } = useTranslation("settings");
  const settings = useQuery(adminSettingsQuery()).data;
  const update = useUpdateAdminSettings();
  if (!settings) return null;
  return (
    <DurationSettingCard
      key={`streak-${settings.streakMinMinutes}`}
      value={settings.streakMinMinutes}
      onSave={(streakMinMinutes) => update.mutateAsync({ streakMinMinutes })}
      bounds={STREAK_MIN_MINUTES}
      presets={[15, 30, 60, 120]}
      title={t("streak.title")}
      description={t("streak.description")}
    />
  );
}

/** A partir de quanto tempo o timer pergunta se a sessão foi mesmo tão longa. */
export function LongSessionCard({ settings }: { settings: Settings }) {
  const { t } = useTranslation("settings");
  const update = useUpdateSettings();
  return (
    <DurationSettingCard
      key={`long-${settings.longSessionMinutes}`}
      value={settings.longSessionMinutes}
      onSave={(longSessionMinutes) => update.mutateAsync({ longSessionMinutes })}
      bounds={LONG_SESSION_MINUTES}
      presets={[180, 360, 480, 720]}
      title={t("longSession.title")}
      description={t("longSession.description")}
    />
  );
}
