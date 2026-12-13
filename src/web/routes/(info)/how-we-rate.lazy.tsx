import { createLazyFileRoute, Link } from "@tanstack/react-router";
import { useTranslation, Trans } from "react-i18next";
import { criterionGroups, ratingCriteria, ratingPresets } from "@shared/rating-criteria";
import { BLEND_WEIGHT, MIN_APPLICABLE_CRITERIA } from "@shared/ratings";
import { Card } from "@/components/ui/card";

export const Route = createLazyFileRoute("/(info)/how-we-rate")({ component: HowWeRatePage });

const blendPercent = Math.round(BLEND_WEIGHT.default * 100);

function HowWeRatePage() {
  const { t } = useTranslation("info");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="display-lg">{t("how.title")}</h1>
        <p className="text-muted-foreground">
          <Trans
            t={t}
            i18nKey="how.intro"
            components={{ strong: <strong className="text-foreground" /> }}
          />
        </p>
      </header>

      <Card className="space-y-3">
        <h2 className="display-sm">{t("how.base")}</h2>
        <ul className="space-y-3 text-sm">
          <li>
            <Trans t={t} i18nKey="how.pxi" components={{ strong: <strong />, em: <em /> }} />
          </li>
          <li>
            <Trans t={t} i18nKey="how.gameflow" components={{ strong: <strong /> }} />
          </li>
          <li>
            <Trans t={t} i18nKey="how.pens" components={{ strong: <strong /> }} />
          </li>
          <li>
            <Trans t={t} i18nKey="how.extras" components={{ strong: <strong /> }} />
          </li>
        </ul>
      </Card>

      <Card className="space-y-3">
        <h2 className="display-sm">{t("how.math")}</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>{t("how.scale")}</li>
          <li>{t("how.calc")}</li>
          <li>{t("how.minCriteria", { min: MIN_APPLICABLE_CRITERIA })}</li>
          <li>
            <Trans
              t={t}
              i18nKey="how.blend"
              values={{ blend: blendPercent, rest: 100 - blendPercent }}
              components={{
                link: (
                  <Link
                    to="/settings"
                    search={{ section: "game" }}
                    className="text-info underline"
                  />
                ),
              }}
            />
          </li>
          <li>{t("how.review")}</li>
          <li>{t("how.weights")}</li>
        </ul>
      </Card>

      <Card className="space-y-3">
        <h2 className="display-sm">{t("how.types")}</h2>
        <p className="text-sm text-muted-foreground">{t("how.typesIntro")}</p>
        <dl className="space-y-2 text-sm">
          {ratingPresets
            .filter((p) => p !== "custom")
            .map((p) => (
              <div key={p}>
                <dt className="text-foreground">{t(`preset.${p}.label`)}</dt>
                <dd className="text-muted-foreground">{t(`preset.${p}.description`)}</dd>
              </div>
            ))}
        </dl>
      </Card>

      {criterionGroups.map((group) => (
        <section key={group} className="space-y-3">
          <h2 className="display-md">{t(`groups.${group}`)}</h2>
          {ratingCriteria
            .filter((c) => c.group === group)
            .map((c) => (
              <Card key={c.id} className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="display-xs">
                    {t(`criteria.${c.id}.label`)}
                    {c.optional && (
                      <span className="text-muted-foreground"> {t("how.optional")}</span>
                    )}
                  </h3>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {t("how.weight", { weight: c.weight })}
                  </span>
                </div>
                <p>{t(`criteria.${c.id}.question`)}</p>
                <p className="text-sm text-muted-foreground">
                  {t("how.scalePair", {
                    low: t(`criteria.${c.id}.low`),
                    high: t(`criteria.${c.id}.high`),
                  })}
                </p>
                <p className="text-sm">{t(`criteria.${c.id}.why`)}</p>
                <p className="text-sm text-muted-foreground">
                  <span className="text-foreground">{t("how.example")}</span>{" "}
                  {t(`criteria.${c.id}.example`)}
                </p>
              </Card>
            ))}
        </section>
      ))}
    </div>
  );
}
