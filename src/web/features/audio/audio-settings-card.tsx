import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { PlayIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useAudioSettings } from "./audio-settings-store";
import {
  CUSTOM_SOUND_MAX_MB,
  CUSTOM_SOUND_MAX_SECONDS,
  type CustomSoundError,
  importCustomSound,
  removeCustomSound,
  useCustomSounds,
} from "./custom-sounds";
import { type SoundName, soundNames } from "./sounds";
import { useSound } from "./use-sound";

const limits = { mb: CUSTOM_SOUND_MAX_MB, seconds: CUSTOM_SOUND_MAX_SECONDS };

/** Seção "Áudio" dos ajustes: liga/desliga, volume e prévia de cada som (salvos neste aparelho). */
export function AudioSettingsCard() {
  const { t } = useTranslation("settings");
  const { enabled, volume, setEnabled, setVolume } = useAudioSettings();
  const { play } = useSound();
  const switchId = useId();
  const percent = Math.round(volume * 100);

  return (
    <Card>
      <div className="space-y-1">
        <h2 className="display-xs">{t("audio.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("audio.description")}</p>
      </div>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={switchId}>{t("audio.enabled")}</Label>
        <Switch
          id={switchId}
          checked={enabled}
          onCheckedChange={(checked) => {
            setEnabled(checked);
            if (checked) play("session-start");
          }}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <span className={`display-xs ${enabled ? "" : "text-muted-foreground"}`} aria-hidden>
            {t("audio.volume")}
          </span>
          <span className="display-xs tabular-nums text-muted-foreground" aria-hidden>
            {percent}%
          </span>
        </div>
        <Slider
          thumbLabel={t("audio.volume")}
          min={0}
          max={100}
          step={5}
          value={[percent]}
          disabled={!enabled}
          onValueChange={([value = percent]) => setVolume(value / 100)}
          onValueCommit={() => play("session-start")}
        />
      </div>

      <ul className="space-y-1" aria-label={t("audio.list")}>
        {soundNames.map((name) => (
          <SoundRow key={name} name={name} enabled={enabled} onPlay={() => play(name)} />
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">{t("audio.importHint", limits)}</p>
    </Card>
  );
}

/** Um som: ouvir, e trocar por um arquivo da pessoa (ou voltar ao do tema). */
function SoundRow({
  name,
  enabled,
  onPlay,
}: {
  name: SoundName;
  enabled: boolean;
  onPlay: () => void;
}) {
  const { t } = useTranslation("settings");
  const file = useCustomSounds((state) => state.files[name]);
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<CustomSoundError | null>(null);
  const label = t(`audio.sound.${name}`);

  const onFile = async (chosen: File) => {
    const problem = await importCustomSound(name, chosen);
    setError(problem);
    if (!problem && enabled) onPlay();
  };

  return (
    <li className="flex flex-wrap items-center gap-x-2">
      <div className="mr-auto min-w-0">
        <span className={enabled ? undefined : "text-muted-foreground"}>{label}</span>
        {file && <p className="truncate text-sm text-muted-foreground">{file}</p>}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {t(`audio.importError.${error}`, limits)}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center">
        <input
          ref={input}
          type="file"
          accept="audio/*"
          className="hidden"
          aria-label={t("audio.importName", { name: label })}
          data-sound={name}
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            e.target.value = ""; // escolher o mesmo arquivo de novo também conta
            if (chosen) void onFile(chosen);
          }}
        />
        {file ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t("audio.removeName", { name: label })}
            onClick={async () => {
              setError((await removeCustomSound(name)) ? null : "storage");
            }}
          >
            {t("audio.remove")}
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t("audio.importName", { name: label })}
            onClick={() => input.current?.click()}
          >
            {t("audio.import")}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!enabled}
          aria-label={t("audio.listenName", { name: label })}
          onClick={onPlay}
        >
          <PlayIcon /> {t("audio.listen")}
        </Button>
      </div>
    </li>
  );
}
