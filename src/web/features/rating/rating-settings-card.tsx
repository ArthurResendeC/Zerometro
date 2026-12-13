import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BLEND_WEIGHT, ratingModes } from "@shared/ratings";
import type { Settings } from "@shared/settings";
import { SegmentedToggle } from "@/components/segmented-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { useUpdateSettings } from "@/features/settings/queries";

// Seção "Avaliação" dos ajustes: como sai a nota final, o peso da mistura e os pesos padrão.
// Vale para as avaliações novas: as antigas guardam os pesos e a nota com que foram feitas.

export function RatingSettingsCard({ settings }: { settings: Settings }) {
  const { t } = useTranslation("library");
  const update = useUpdateSettings();
  const modeOptions = ratingModes.map((mode) => ({ value: mode, label: t(`ajs.mode.${mode}`) }));
  const [blend, setBlend] = useState(Math.round(settings.ratingBlendWeight * 100));

  return (
    <Card>
      <div className="space-y-1">
        <h2 className="display-xs">{t("ajs.rating.title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("ajs.rating.help")}{" "}
          <Link to="/how-we-rate" className="text-info underline">
            {t("ajs.rating.howWe")}
          </Link>
        </p>
      </div>

      <SegmentedToggle
        legend={t("ajs.rating.finalLegend")}
        options={modeOptions}
        value={settings.ratingMode}
        onChange={(ratingMode) => update.mutate({ ratingMode })}
      />

      {settings.ratingMode === "blend" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span>{t("ajs.rating.blendWeight")}</span>
            <span className="text-muted-foreground tabular-nums">
              {t("ajs.rating.blendValue", { calc: blend, gut: 100 - blend })}
            </span>
          </div>
          <Slider
            thumbLabel={t("ajs.rating.blendSlider")}
            min={BLEND_WEIGHT.min * 100}
            max={BLEND_WEIGHT.max * 100}
            step={BLEND_WEIGHT.step * 100}
            value={[blend]}
            onValueChange={([v = blend]) => setBlend(v)}
            onValueCommit={([v = blend]) => update.mutate({ ratingBlendWeight: v / 100 })}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted-foreground">
          {settings.ratingCustomWeights ? t("ajs.rating.customOn") : t("ajs.rating.customOff")}
        </p>
        {settings.ratingCustomWeights && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={update.isPending}
            onClick={() => update.mutate({ ratingCustomWeights: null })}
          >
            {t("ajs.rating.backWeights")}
          </Button>
        )}
      </div>
    </Card>
  );
}
