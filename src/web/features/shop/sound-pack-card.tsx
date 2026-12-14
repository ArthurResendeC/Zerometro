import { tNs } from "@/lib/i18n";
import { useTranslation } from "react-i18next";
import { isSoundPackId, type ShopItem } from "@shared/items";
import { PlayIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAudioSettings } from "@/features/audio/audio-settings-store";
import { packSource, previewSound } from "@/features/audio/sounds";
import { PurchaseButton } from "./purchase-button";
import { soundPackName } from "@/lib/labels";

/** Um pacote de sons avulso: ouvir e comprar. */
export function SoundPackCard({ item, balance }: { item: ShopItem; balance: number }) {
  const { t } = useTranslation("library");
  const volume = useAudioSettings((state) => state.volume);
  if (!isSoundPackId(item.id)) return null;
  const pack = item.id;

  return (
    <Card className="h-full p-3">
      <div className="space-y-1">
        <h3 className="display-xs">{soundPackName(pack)}</h3>
        <p className="text-sm text-muted-foreground">{tNs("misc", `pack.${pack}.description`)}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center">
        <Button
          size="sm"
          variant="outline"
          aria-label={t("sp.listenAria", { name: item.name })}
          // Ouvir é pedido explícito: toca mesmo com os efeitos desligados (num volume audível).
          onClick={() =>
            void previewSound(packSource(pack), "game-finished", Math.max(volume, 0.4))
          }
        >
          <PlayIcon /> {t("sp.listen")}
        </Button>
        {item.owned ? (
          <span className="display-xs px-1 py-2 text-muted-foreground">{t("sp.yours")}</span>
        ) : (
          item.price !== null && (
            <PurchaseButton item={{ ...item, price: item.price }} balance={balance} />
          )
        )}
      </div>
    </Card>
  );
}
