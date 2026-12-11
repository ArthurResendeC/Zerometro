import { useQuery } from "@tanstack/react-query";
import { STREAK_MIN_MINUTES } from "@shared/instance-settings";
import { LONG_SESSION_MINUTES, type Settings } from "@shared/settings";
import { adminSettingsQuery, useUpdateAdminSettings } from "@/features/profile/queries";
import { useUpdateSettings } from "@/features/settings/queries";
import { DurationSettingCard } from "./duration-setting-card";

// A key reinicia o formulário quando o valor salvo muda (em outro aparelho, por exemplo).

/** Só o admin: quanto jogar num dia para ele contar na ofensiva, igual para todo mundo. */
export function StreakMinimumCard() {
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
      title="🔥 Mínimo por dia para a ofensiva"
      description="Vale para todos os perfis da instância: um dia só conta na ofensiva de alguém se a pessoa jogar pelo menos isso (somando todos os jogos)."
    />
  );
}

/** A partir de quanto tempo o timer pergunta se a sessão foi mesmo tão longa. */
export function LongSessionCard({ settings }: { settings: Settings }) {
  const update = useUpdateSettings();
  return (
    <DurationSettingCard
      key={`long-${settings.longSessionMinutes}`}
      value={settings.longSessionMinutes}
      onSave={(longSessionMinutes) => update.mutateAsync({ longSessionMinutes })}
      bounds={LONG_SESSION_MINUTES}
      presets={[180, 360, 480, 720]}
      title="⏱️ Aviso de sessão longa"
      description='Ao parar um timer ligado há mais que isso, o Zerômetro pergunta "jogou tudo isso mesmo?" e deixa corrigir o horário em que você parou.'
    />
  );
}
