import { jsfxr, type SfxrPreset, sfxr } from "jsfxr";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SoundPackId } from "@shared/items";
import {
  normalizeSound,
  SOUND_VOLUME_MAX,
  type SfxrSound,
  type SoundName,
  type SoundPack,
  soundNames,
} from "@shared/sounds";
import { PlayIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useAudioSettings } from "@/features/audio/audio-settings-store";
import { editorPack, loadEditorPack, playDefinition } from "@/features/audio/sounds";
import { soundPackName } from "@/lib/labels";

// Os sons de um tema: os do pacote da base, ou sons próprios feitos com o jsfxr (sortear um som de
// um tipo, mutar o atual e ajustar alguns controles). Cada mudança toca o som na hora.

/** Os tipos de som para sortear, com a chave do nome de cada um. */
const presets = [
  { value: "pickupCoin", key: "se.preset.coin" },
  { value: "powerUp", key: "se.preset.powerUp" },
  { value: "blipSelect", key: "se.preset.blip" },
  { value: "jump", key: "se.preset.jump" },
  { value: "laserShoot", key: "se.preset.laser" },
  { value: "hitHurt", key: "se.preset.hurt" },
  { value: "explosion", key: "se.preset.explosion" },
  { value: "synth", key: "se.preset.synth" },
  { value: "tone", key: "se.preset.tone" },
  { value: "click", key: "se.preset.click" },
  { value: "random", key: "se.preset.random" },
] as const satisfies readonly { value: SfxrPreset; key: string }[];

const waveKeys = ["se.wave.square", "se.wave.saw", "se.wave.sine", "se.wave.noise"] as const;

type Control =
  | "p_base_freq"
  | "p_freq_ramp"
  | "p_env_sustain"
  | "p_env_decay"
  | "p_env_punch"
  | "p_vib_strength"
  | "sound_vol";

const controls = [
  { key: "p_base_freq", labelKey: "se.ctl.pitch", min: 0, max: 1 },
  { key: "p_freq_ramp", labelKey: "se.ctl.slide", min: -1, max: 1 },
  { key: "p_env_sustain", labelKey: "se.ctl.duration", min: 0, max: 1 },
  { key: "p_env_decay", labelKey: "se.ctl.decay", min: 0, max: 1 },
  { key: "p_env_punch", labelKey: "se.ctl.punch", min: 0, max: 1 },
  { key: "p_vib_strength", labelKey: "se.ctl.vibrato", min: 0, max: 1 },
  { key: "sound_vol", labelKey: "se.ctl.volume", min: 0, max: SOUND_VOLUME_MAX },
] as const satisfies readonly { key: Control; labelKey: string; min: number; max: number }[];

/** "Ouvir" é pedido explícito: toca mesmo com os efeitos desligados, num volume audível. */
function hear(sound: SfxrSound) {
  void playDefinition(sound, Math.max(useAudioSettings.getState().volume, 0.4));
}

export function SoundsEditor({
  sounds,
  basePack,
  editable,
  onChange,
}: {
  sounds: SoundPack | null;
  basePack: SoundPackId;
  editable: boolean;
  onChange: (sounds: SoundPack | null) => void;
}) {
  const { t } = useTranslation("library");
  const [open, setOpen] = useState<SoundName | null>(null);
  const [loading, setLoading] = useState(false);
  const baseName = soundPackName(basePack);

  const setCustom = async (on: boolean) => {
    if (!on) {
      onChange(null);
      return;
    }
    setLoading(true);
    try {
      onChange(await baseSounds(basePack));
    } finally {
      setLoading(false);
    }
  };
  const setSound = (name: SoundName, sound: SfxrSound, play = true) => {
    if (!sounds) return;
    onChange({ ...sounds, [name]: sound });
    if (play) hear(sound);
  };

  return (
    <div className="flex flex-col gap-3">
      {editable ? (
        <div className="flex items-center gap-2 text-sm">
          <Switch
            id="theme-custom-sounds"
            checked={sounds !== null}
            disabled={loading}
            onCheckedChange={(on) => void setCustom(on)}
          />
          <label htmlFor="theme-custom-sounds">{t("se.own")}</label>
        </div>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {sounds === null
          ? t("se.usesBase", { base: baseName })
          : editable
            ? t("se.startHint")
            : t("se.ownDesc")}
      </p>
      {editable && editorPack(basePack) !== basePack && (
        <p className="text-sm text-muted-foreground">
          {t("se.chordBase", { base: baseName, pack: soundPackName(editorPack(basePack)) })}
        </p>
      )}
      {sounds && (
        <ul className="flex flex-col divide-y divide-border">
          {soundNames.map((name) => (
            <SoundRow
              key={name}
              name={name}
              sound={sounds[name]}
              editable={editable}
              open={open === name}
              onToggle={() => setOpen(open === name ? null : name)}
              onChange={(sound, play) => setSound(name, sound, play)}
              onReset={async () => setSound(name, (await baseSounds(basePack))[name])}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

async function baseSounds(pack: SoundPackId): Promise<SoundPack> {
  const loaded = await loadEditorPack(pack);
  return Object.fromEntries(
    soundNames.map((name) => [name, normalizeSound(loaded[name])]),
  ) as SoundPack;
}

function SoundRow({
  name,
  sound,
  editable,
  open,
  onToggle,
  onChange,
  onReset,
}: {
  name: SoundName;
  sound: SfxrSound;
  editable: boolean;
  open: boolean;
  onToggle: () => void;
  onChange: (sound: SfxrSound, play?: boolean) => void;
  onReset: () => void;
}) {
  const { t } = useTranslation("library");
  const label = t(`se.name.${name}`);
  return (
    <li className="flex flex-col gap-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-sm">{label}</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label={t("se.listenAria", { name: label })}
          onClick={() => hear(sound)}
        >
          <PlayIcon /> {t("se.listen")}
        </Button>
        {editable && (
          <>
            <NativeSelect
              aria-label={t("se.randomAria", { name: label })}
              value=""
              onChange={(e) => {
                const preset = e.target.value as SfxrPreset;
                if (preset) onChange(normalizeSound(sfxr.generate(preset, { sound_vol: 0.25 })));
              }}
              className="h-9 w-40 text-sm"
            >
              <option value="">{t("se.random")}</option>
              {presets.map((p) => (
                <option key={p.value} value={p.value}>
                  {t(p.key)}
                </option>
              ))}
            </NativeSelect>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onChange(normalizeSound(new jsfxr.Params().fromJSON(sound).mutate()))}
            >
              {t("se.mute")}
            </Button>
            <Button type="button" size="sm" variant="ghost" aria-expanded={open} onClick={onToggle}>
              {open ? t("se.close") : t("se.adjust")}
            </Button>
          </>
        )}
      </div>
      {editable && open && (
        <div className="grid gap-3 pl-1 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            {t("se.wave")}
            <NativeSelect
              value={sound.wave_type}
              onChange={(e) => onChange({ ...sound, wave_type: Number(e.target.value) })}
              className="h-9 text-sm text-foreground"
            >
              {waveKeys.map((key, i) => (
                <option key={key} value={i}>
                  {t(key)}
                </option>
              ))}
            </NativeSelect>
          </label>
          {controls.map((control) => (
            <div key={control.key} className="flex flex-col gap-2 text-xs text-muted-foreground">
              <span>{t(control.labelKey)}</span>
              <Slider
                thumbLabel={t("se.controlAria", { control: t(control.labelKey), name: label })}
                min={control.min}
                max={control.max}
                step={0.01}
                value={[sound[control.key]]}
                onValueChange={([value = sound[control.key]]) =>
                  onChange(normalizeSound({ ...sound, [control.key]: value }), false)
                }
                onValueCommit={() => hear(sound)}
              />
            </div>
          ))}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="justify-self-start"
            onClick={onReset}
          >
            {t("se.resetBase")}
          </Button>
        </div>
      )}
    </li>
  );
}
