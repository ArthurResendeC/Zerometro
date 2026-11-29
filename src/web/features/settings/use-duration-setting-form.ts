import { useForm } from "@tanstack/react-form";
import { z } from "zod";
import type { Settings } from "@shared/settings";
import { formatMinutes } from "@/lib/format";
import { useUpdateSettings } from "@/lib/queries";

export interface DurationBounds {
  min: number;
  max: number;
}

function durationSchema(bounds: DurationBounds) {
  return z
    .object({ hours: z.number().int().min(0), minutes: z.number().int().min(0).max(59) })
    .refine((v) => v.hours * 60 + v.minutes >= bounds.min, {
      message: `Mínimo de ${formatMinutes(bounds.min)}`,
      path: ["minutes"],
    })
    .refine((v) => v.hours * 60 + v.minutes <= bounds.max, {
      message: `Máximo de ${formatMinutes(bounds.max)}`,
      path: ["hours"],
    });
}

/** Formulário de horas + minutos que salva um ajuste em minutos, dentro dos limites. */
export function useDurationSettingForm(
  field: keyof Settings,
  value: number,
  bounds: DurationBounds,
) {
  const update = useUpdateSettings();
  const form = useForm({
    defaultValues: { hours: Math.floor(value / 60), minutes: value % 60 },
    validators: { onSubmit: durationSchema(bounds) },
    onSubmit: async ({ value: v }) => {
      await update.mutateAsync({ [field]: v.hours * 60 + v.minutes });
    },
  });

  function setTotal(total: number) {
    form.setFieldValue("hours", Math.floor(total / 60));
    form.setFieldValue("minutes", total % 60);
  }

  return { form, setTotal };
}
