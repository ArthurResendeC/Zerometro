import { jsfxr, type SfxrPreset, sfxr } from "jsfxr";
import { useState } from "react";
import type { SoundPackId } from "@shared/items";
import { soundPacks } from "@shared/items";
import {
  normalizeSound,
  SOUND_VOLUME_MAX,
  type SfxrSound,
  type SoundName,
  type SoundPack,
  soundLabels,
  soundNames,
} from "@shared/sounds";
import { PlayIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useAudioSettings } from "@/features/audio/audio-settings-store";
import { loadSoundPack, playDefinition } from "@/features/audio/sounds";

// Os sons de um tema: os do pacote da base, ou sons próprios feitos com o jsfxr (sortear um som de
// um tipo, mutar o atual e ajustar alguns controles). Cada mudança toca o som na hora.

const presets: { value: SfxrPreset; label: string }[] = [
  { value: "pickupCoin", label: "Moeda" },
  { value: "powerUp", label: "Power-up" },
  { value: "blipSelect", label: "Blip" },
  { value: "jump", label: "Pulo" },
  { value: "laserShoot", label: "Tiro" },
  { value: "hitHurt", label: "Dano" },
  { value: "explosion", label: "Explosão" },
  { value: "synth", label: "Sintetizador" },
  { value: "tone", label: "Tom" },
  { value: "click", label: "Clique" },
  { value: "random", label: "Qualquer coisa" },
];

const waves = ["Quadrada", "Dente de serra", "Senoide", "Ruído"];

type Control =
  | "p_base_freq"
  | "p_freq_ramp"
  | "p_env_sustain"
  | "p_env_decay"
  | "p_env_punch"
  | "p_vib_strength"
  | "sound_vol";

const controls: { key: Control; label: string; min: number; max: number }[] = [
  { key: "p_base_freq", label: "Altura", min: 0, max: 1 },
  { key: "p_freq_ramp", label: "Deslize (desce ↔ sobe)", min: -1, max: 1 },
  { key: "p_env_sustain", label: "Duração", min: 0, max: 1 },
  { key: "p_env_decay", label: "Queda", min: 0, max: 1 },
  { key: "p_env_punch", label: "Impacto", min: 0, max: 1 },
  { key: "p_vib_strength", label: "Vibrato", min: 0, max: 1 },
  { key: "sound_vol", label: "Volume", min: 0, max: SOUND_VOLUME_MAX },
];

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
  const [open, setOpen] = useState<SoundName | null>(null);
  const [loading, setLoading] = useState(false);
  const baseName = soundPacks[basePack].name;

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
          <label htmlFor="theme-custom-sounds">Sons próprios</label>
        </div>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {sounds === null
          ? `Usa os sons da base (${baseName}).`
          : editable
            ? "Comece de um tipo de som e vá mutando até gostar; os controles afinam. Quem comprar o tema leva os sons junto."
            : "Sons próprios deste tema."}
      </p>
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
  const loaded = await loadSoundPack(pack);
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
  const label = soundLabels[name];
  return (
    <li className="flex flex-col gap-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-sm">{label}</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label={`Ouvir: ${label}`}
          onClick={() => hear(sound)}
        >
          <PlayIcon /> Ouvir
        </Button>
        {editable && (
          <>
            <NativeSelect
              aria-label={`Sortear um som para: ${label}`}
              value=""
              onChange={(e) => {
                const preset = e.target.value as SfxrPreset;
                if (preset) onChange(normalizeSound(sfxr.generate(preset, { sound_vol: 0.25 })));
              }}
              className="h-9 w-40 text-sm"
            >
              <option value="">Sortear…</option>
              {presets.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </NativeSelect>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onChange(normalizeSound(new jsfxr.Params().fromJSON(sound).mutate()))}
            >
              Mutar
            </Button>
            <Button type="button" size="sm" variant="ghost" aria-expanded={open} onClick={onToggle}>
              {open ? "Fechar" : "Ajustar"}
            </Button>
          </>
        )}
      </div>
      {editable && open && (
        <div className="grid gap-3 pl-1 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Onda
            <NativeSelect
              value={sound.wave_type}
              onChange={(e) => onChange({ ...sound, wave_type: Number(e.target.value) })}
              className="h-9 text-sm text-foreground"
            >
              {waves.map((wave, i) => (
                <option key={wave} value={i}>
                  {wave}
                </option>
              ))}
            </NativeSelect>
          </label>
          {controls.map((control) => (
            <div key={control.key} className="flex flex-col gap-2 text-xs text-muted-foreground">
              <span>{control.label}</span>
              <Slider
                thumbLabel={`${control.label}: ${label}`}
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
            Voltar ao som da base
          </Button>
        </div>
      )}
    </li>
  );
}
