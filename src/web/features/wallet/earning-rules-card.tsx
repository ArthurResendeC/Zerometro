import { useTranslation } from "react-i18next";
import {
  achievementTiers,
  COINS_PER_HOUR,
  DAILY_PLAYTIME_CAP_MINUTES,
  playtimeCoins,
} from "@shared/economy";
import { CoinIcon } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { formatMinutes } from "@/lib/format";

/** As regras da economia: quanto rende cada hora e cada conquista. */
/** O rótulo de cada faixa de raridade, pela raridade máxima (o shared só guarda os números). */
const TIER_KEYS = {
  5: "wl.tier.5",
  10: "wl.tier.10",
  25: "wl.tier.25",
  50: "wl.tier.50",
  100: "wl.tier.100",
} as const;

export function EarningRulesCard() {
  const { t } = useTranslation("library");
  return (
    <Card>
      <h2 className="display-xs">{t("wl.howTitle")}</h2>
      <p>
        <strong>{t("wl.hours")}</strong>{" "}
        {t("wl.hoursRule", {
          rate: COINS_PER_HOUR,
          cap: formatMinutes(DAILY_PLAYTIME_CAP_MINUTES),
          max: playtimeCoins(DAILY_PLAYTIME_CAP_MINUTES),
        })}
      </p>
      <div className="space-y-2">
        <p>{t("wl.achRule")}</p>
        <ul className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
          {achievementTiers.map((tier) => (
            <li key={tier.maxRarity} className="contents">
              <span className="text-muted-foreground">{t(TIER_KEYS[tier.maxRarity])}</span>
              <span className="flex items-center justify-end gap-1 tabular-nums">
                {tier.coins} <CoinIcon className="text-coin" />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-muted-foreground">{t("wl.rulesNote")}</p>
    </Card>
  );
}
