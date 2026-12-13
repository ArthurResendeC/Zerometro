import { useTranslation } from "react-i18next";
import { DurationInput } from "@/components/duration-input";
import { FieldErrors } from "@/components/field-errors";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { formatMinutes } from "@/lib/format";
import { type DurationBounds, useDurationSettingForm } from "./use-duration-setting-form";

interface DurationSettingCardProps {
  value: number;
  /** Salva o total em minutos. */
  onSave: (minutes: number) => Promise<unknown>;
  bounds: DurationBounds;
  presets: number[];
  title: string;
  description: string;
}

/** Um ajuste em minutos: horas e minutos à mão ou um dos atalhos. */
export function DurationSettingCard({
  value,
  onSave,
  bounds,
  presets,
  title,
  description,
}: DurationSettingCardProps) {
  const { t } = useTranslation();
  const { form, setTotal } = useDurationSettingForm(value, bounds, onSave);

  return (
    <Card>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
        className="space-y-4"
      >
        <div className="space-y-1">
          <Label>{title}</Label>
          <p className="text-sm text-muted-foreground">
            {t("duration.range", {
              description,
              min: formatMinutes(bounds.min),
              max: formatMinutes(bounds.max),
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form.Field name="hours">
            {(f) => (
              <DurationInput
                label={t("duration.hours")}
                max={Math.floor(bounds.max / 60)}
                value={f.state.value}
                onChange={f.handleChange}
                invalid={f.state.meta.errors.length > 0}
              />
            )}
          </form.Field>
          <form.Field name="minutes">
            {(f) => (
              <DurationInput
                label={t("duration.minutes")}
                max={59}
                value={f.state.value}
                onChange={f.handleChange}
                invalid={f.state.meta.errors.length > 0}
              />
            )}
          </form.Field>
          <div className="flex flex-wrap sm:ml-auto">
            {presets.map((minutes) => (
              <Button
                key={minutes}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTotal(minutes)}
              >
                {formatMinutes(minutes)}
              </Button>
            ))}
          </div>
        </div>
        <form.Subscribe
          selector={(s) => [
            ...(s.fieldMeta.hours?.errors ?? []),
            ...(s.fieldMeta.minutes?.errors ?? []),
          ]}
        >
          {(errors) => <FieldErrors errors={errors} />}
        </form.Subscribe>

        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t("saving") : t("save")}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </Card>
  );
}
