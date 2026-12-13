import { i18n } from "@/lib/i18n";
import { useForm } from "@tanstack/react-form";
import { z } from "zod";
import { formatMinutes } from "@/lib/format";

export interface DurationBounds {
  min: number;
  max: number;
}

function durationSchema(bounds: DurationBounds) {
  return z
    .object({ hours: z.number().int().min(0), minutes: z.number().int().min(0).max(59) })
    .refine((v) => v.hours * 60 + v.minutes >= bounds.min, {
      message: i18n.t("duration.min", { value: formatMinutes(bounds.min) }),
      path: ["minutes"],
    })
    .refine((v) => v.hours * 60 + v.minutes <= bounds.max, {
      message: i18n.t("duration.max", { value: formatMinutes(bounds.max) }),
      path: ["hours"],
    });
}

/** Formulário de horas + minutos que salva um ajuste em minutos (com `onSave`), dentro dos limites. */
export function useDurationSettingForm(
  value: number,
  bounds: DurationBounds,
  onSave: (minutes: number) => Promise<unknown>,
) {
  const form = useForm({
    defaultValues: { hours: Math.floor(value / 60), minutes: value % 60 },
    validators: { onSubmit: durationSchema(bounds) },
    onSubmit: async ({ value: v }) => {
      await onSave(v.hours * 60 + v.minutes);
    },
  });

  function setTotal(total: number) {
    form.setFieldValue("hours", Math.floor(total / 60));
    form.setFieldValue("minutes", total % 60);
  }

  return { form, setTotal };
}
