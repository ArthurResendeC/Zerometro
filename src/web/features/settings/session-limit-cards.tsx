import { LONG_SESSION_MINUTES, type Settings, STREAK_MIN_MINUTES } from "@shared/settings";
import { DurationSettingCard } from "./duration-setting-card";

// A key reinicia o formulário quando o valor salvo muda (em outro aparelho, por exemplo).

/** Quanto jogar num dia para ele contar na ofensiva. */
export function StreakMinimumCard({ settings }: { settings: Settings }) {
  return (
    <DurationSettingCard
      key={`streak-${settings.streakMinMinutes}`}
      field="streakMinMinutes"
      value={settings.streakMinMinutes}
      bounds={STREAK_MIN_MINUTES}
      presets={[15, 30, 60, 120]}
      title="🔥 Mínimo por dia para a ofensiva"
      description="Um dia só conta na ofensiva se você jogar pelo menos isso (somando todos os jogos)."
    />
  );
}

/** A partir de quanto tempo o timer pergunta se a sessão foi mesmo tão longa. */
export function LongSessionCard({ settings }: { settings: Settings }) {
  return (
    <DurationSettingCard
      key={`long-${settings.longSessionMinutes}`}
      field="longSessionMinutes"
      value={settings.longSessionMinutes}
      bounds={LONG_SESSION_MINUTES}
      presets={[180, 360, 480, 720]}
      title="⏱️ Aviso de sessão longa"
      description='Ao parar um timer ligado há mais que isso, o Zerômetro pergunta "jogou tudo isso mesmo?" e deixa corrigir o horário em que você parou.'
    />
  );
}
