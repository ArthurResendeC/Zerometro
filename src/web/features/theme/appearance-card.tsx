import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { isSoundPackId } from "@shared/items";
import type { Settings } from "@shared/settings";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { itemsQuery, useUpdateSettings } from "@/features/settings/queries";
import { themesQuery } from "@/features/theme/queries";
import { THEME_EFFECT_BASES } from "@/features/theme-effects/bases";
import { FLUID_THEME_BASES } from "@/lib/motion";
import { ThemeOption } from "./theme-option";
import { soundPackName } from "@/lib/labels";

/**
 * Aparência: o tema e o pacote de sons da conta, entre os que o perfil tem (mais na loja), e, num
 * tema clássico, as animações fluidas; num tema com efeitos (a neve do Noite Feliz), o ajuste deles.
 */
export function AppearanceCard({ settings }: { settings: Settings }) {
  const { t } = useTranslation("settings");
  const { data: items = [] } = useQuery(itemsQuery());
  const { data: catalog = [] } = useQuery(themesQuery());
  const update = useUpdateSettings();
  const soundId = useId();
  const motionId = useId();
  const effectsId = useId();

  const owned = new Set(catalog.filter((theme) => theme.owned).map((theme) => theme.id));
  // Um derivado só vale com a base.
  const ownedThemes = catalog.filter((theme) => theme.owned && owned.has(theme.baseId));
  const ownedPacks = items.flatMap((i) =>
    i.kind === "sound_pack" && isSoundPackId(i.itemId) ? [i.itemId] : [],
  );

  const current = catalog.find((theme) => theme.id === settings.themeId);
  const themePack = current?.soundPack ?? null;

  let themeSoundsLabel: string = t("appearance.themeSounds");
  if (current?.customSounds) themeSoundsLabel = t("appearance.themeOwnSounds");
  else if (themePack)
    themeSoundsLabel = t("appearance.themePackSounds", { pack: soundPackName(themePack) });

  return (
    <Card>
      <div className="space-y-1">
        <h2 className="display-xs">{t("appearance.title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("appearance.description")}{" "}
          <Link to="/shop" className="text-primary underline-offset-4 hover:underline">
            {t("appearance.moreThemes")}
          </Link>
          .
        </p>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
        {ownedThemes.map((theme) => (
          <li key={theme.id}>
            <ThemeOption
              theme={theme}
              active={settings.themeId === theme.id}
              disabled={update.isPending}
              onSelect={() => update.mutate({ themeId: theme.id })}
            />
          </li>
        ))}
      </ul>
      {ownedPacks.length > 1 && (
        <div className="space-y-2">
          <Label htmlFor={soundId}>{t("appearance.sounds")}</Label>
          <NativeSelect
            id={soundId}
            value={settings.soundPackId ?? ""}
            disabled={update.isPending}
            onChange={(event) => {
              const value = event.target.value;
              update.mutate({ soundPackId: isSoundPackId(value) ? value : null });
            }}
          >
            <option value="">{themeSoundsLabel}</option>
            {ownedPacks.map((id) => (
              <option key={id} value={id}>
                {soundPackName(id)}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      {/* Só nos clássicos: os temas fluidos já animam, e o ajuste não mudaria nada neles. */}
      {!(current && FLUID_THEME_BASES.has(current.baseId)) && (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor={motionId} className="font-normal">
              {t("appearance.fluidMotion")}
            </Label>
            <Switch
              id={motionId}
              checked={settings.fluidMotion}
              disabled={update.isPending}
              onCheckedChange={(checked) => update.mutate({ fluidMotion: checked })}
            />
          </div>
          <p className="text-sm text-muted-foreground">{t("appearance.fluidMotionHint")}</p>
        </div>
      )}
      {current && THEME_EFFECT_BASES.has(current.baseId) && (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor={effectsId} className="font-normal">
              {t("appearance.themeEffects")}
            </Label>
            <Switch
              id={effectsId}
              checked={settings.themeEffects}
              disabled={update.isPending}
              onCheckedChange={(checked) => update.mutate({ themeEffects: checked })}
            />
          </div>
          <p className="text-sm text-muted-foreground">{t("appearance.themeEffectsHint")}</p>
        </div>
      )}
    </Card>
  );
}
