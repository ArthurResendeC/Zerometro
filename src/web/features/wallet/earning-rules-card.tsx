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
export function EarningRulesCard() {
  return (
    <Card>
      <h2 className="display-xs">Como ganhar</h2>
      <p>
        <strong>Horas jogadas:</strong> {COINS_PER_HOUR} moedas por hora, até{" "}
        {formatMinutes(DAILY_PLAYTIME_CAP_MINUTES)} por dia (
        {playtimeCoins(DAILY_PLAYTIME_CAP_MINUTES)} moedas). Vale timer, sessão registrada e o tempo
        que vem da Steam.
      </p>
      <div className="space-y-2">
        <p>
          <strong>Conquistas da Steam</strong> sincronizadas, pela raridade:
        </p>
        <ul className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
          {achievementTiers.map((tier) => (
            <li key={tier.maxRarity} className="contents">
              <span className="text-muted-foreground">{tier.label}</span>
              <span className="flex items-center justify-end gap-1 tabular-nums">
                {tier.coins} <CoinIcon className="text-coin" />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-muted-foreground">
        Só rende o que aconteceu depois do cadastro: o tempo &quot;antes do Zerômetro&quot; e as
        conquistas marcadas à mão ficam de fora. Editar ou apagar uma sessão ajusta o saldo.
      </p>
    </Card>
  );
}
