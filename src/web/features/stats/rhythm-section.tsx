import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { type Rhythm, sessionLengthBuckets } from "@shared/stats";
import { Card } from "@/components/ui/card";
import { formatMinutes } from "@/lib/format";
import { ColumnChart } from "./column-chart";

// Ritmo: em que dia da semana e em que horário eu jogo, e quanto duram as sessões.

/** As chaves dos dias (segunda primeiro), fixas para o tipo de `t`. */
const SHORT_KEYS = [
  "st.rh.short.0",
  "st.rh.short.1",
  "st.rh.short.2",
  "st.rh.short.3",
  "st.rh.short.4",
  "st.rh.short.5",
  "st.rh.short.6",
] as const;
const FULL_KEYS = [
  "st.rh.full.0",
  "st.rh.full.1",
  "st.rh.full.2",
  "st.rh.full.3",
  "st.rh.full.4",
  "st.rh.full.5",
  "st.rh.full.6",
] as const;

type LibT = TFunction<"library">;

function bucketLabel({ min, max }: (typeof sessionLengthBuckets)[number]): string {
  if (min === 0) return `< ${formatMinutes(max ?? 0)}`;
  if (max === null) return `${formatMinutes(min)}+`;
  return `${formatMinutes(min)}–${formatMinutes(max)}`;
}

/** `person`: o nome de quem está sendo visto (sem ele, o texto fala com "você"). */
export function RhythmSection({ rhythm, person }: { rhythm: Rhythm; person?: string }) {
  const { t } = useTranslation("library");
  const busiest = rhythm.weekdays.reduce((a, b) => (b.avgMinutes > a.avgMinutes ? b : a));
  const who = person ?? t("st.tl.whoDefault");
  const short = (w: number) => t(SHORT_KEYS[w]!);
  const full = (w: number) => t(FULL_KEYS[w]!);

  return (
    <section className="space-y-4" aria-labelledby="ritmo">
      <h2 id="ritmo" className="display-md">
        {t("st.rh.title")}
      </h2>
      <div className="grid grid-cols-1 gap-x-4 gap-y-6 lg:grid-cols-2">
        <Card className="gap-3">
          <div>
            <h3 className="display-xs text-muted-foreground">{t("st.rh.avgTitle")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {busiest.avgMinutes > 0
                ? t("st.rh.busiest", { day: full(busiest.weekday), who })
                : t("st.rh.countingOff")}
            </p>
          </div>
          <ColumnChart
            caption={t("st.rh.avgCaption")}
            data={rhythm.weekdays.map((w) => ({
              key: String(w.weekday),
              label: short(w.weekday),
              value: w.avgMinutes,
              title: t("st.rh.avgItem", { day: full(w.weekday) }),
            }))}
          />
        </Card>

        <Card className="gap-3">
          <div>
            <h3 className="display-xs text-muted-foreground">{t("st.rh.sessionsTitle")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {rhythm.medianSessionMinutes === null
                ? t("st.noPeriod")
                : t("st.rh.median", { time: formatMinutes(rhythm.medianSessionMinutes) })}
            </p>
          </div>
          <ColumnChart
            unit="sessions"
            caption={t("st.rh.sessionsCaption")}
            data={sessionLengthBuckets.map((bucket, i) => ({
              key: String(bucket.min),
              label: bucketLabel(bucket),
              value: rhythm.sessionLengths[i] ?? 0,
              title: t("st.rh.bucket", { range: bucketLabel(bucket) }),
            }))}
          />
        </Card>

        <Card className="gap-3 lg:col-span-2">
          <div>
            <h3 className="display-xs text-muted-foreground">{t("st.rh.hourTitle")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {rhythm.timerSessions > 0
                ? t("st.rh.timerOnly", { n: rhythm.timerSessions })
                : person
                  ? t("st.rh.noTimer", { who: person })
                  : t("st.rh.useTimer")}
            </p>
          </div>
          {rhythm.timerSessions > 0 && <HourChart hours={rhythm.hours} t={t} />}
        </Card>
      </div>
    </section>
  );
}

function HourChart({ hours, t }: { hours: Rhythm["hours"]; t: LibT }) {
  return (
    <ColumnChart
      caption={t("st.rh.hourCaption")}
      data={hours.map((h) => ({
        key: String(h.hour),
        label: `${h.hour}h`,
        value: h.minutes,
        title: t("st.rh.hourRange", { from: h.hour, to: (h.hour + 1) % 24 }),
      }))}
    />
  );
}
