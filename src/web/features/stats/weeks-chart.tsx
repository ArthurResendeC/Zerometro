import { useTranslation } from "react-i18next";
import type { WeekStats } from "@shared/stats";
import { Card } from "@/components/ui/card";
import { currentLocale } from "@/lib/i18n";
import { ColumnChart } from "./column-chart";

/** Dia e mês da semana, no idioma do site (criado a cada uso: o idioma pode mudar). */
const weekLabel = (weekStart: string) =>
  new Intl.DateTimeFormat(currentLocale() === "en" ? "en-US" : "pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  }).format(new Date(`${weekStart}T00:00:00Z`));

/** Horas por semana nas últimas 8 semanas; a semana atual em destaque (laranja). */
export function WeeksChart({ weeks }: { weeks: WeekStats[] }) {
  const { t } = useTranslation("library");
  return (
    <Card className="gap-3">
      <p className="display-xs text-muted-foreground">{t("st.weeks.title")}</p>
      <ColumnChart
        caption={t("st.weeks.caption")}
        data={weeks.map((week, i) => {
          const label = weekLabel(week.weekStart);
          const current = i === weeks.length - 1;
          return {
            key: week.weekStart,
            label,
            value: week.minutes,
            title: current ? t("st.weeks.current") : t("st.weeks.of", { date: label }),
            highlight: current,
          };
        })}
      />
    </Card>
  );
}
