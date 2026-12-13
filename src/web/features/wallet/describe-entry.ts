import type { TFunction } from "i18next";
import type { CoinEntry } from "@shared/economy";
import { formatDate, formatMinutes } from "@/lib/format";

type WalletT = TFunction<"library">;

/** "1h 30min de jogo em 27/11/2026", "Conquista "Final verdadeiro" · Persona 5 Royal (8%)". */
export function describeEntry({ reason, details }: CoinEntry, t: WalletT): string {
  switch (reason) {
    case "playtime": {
      const day = details.day ? formatDate(details.day) : "";
      if (!details.adjustment)
        return t("wl.e.playtime", { time: formatMinutes(details.minutes ?? 0), day });
      return details.minutes
        ? t("wl.e.adjustEdited", { day, time: formatMinutes(details.minutes) })
        : t("wl.e.adjustDeleted", { day });
    }
    case "achievement": {
      if (!details.title) return t("wl.e.achRemoved");
      const game = details.game ? t("wl.e.game", { game: details.game }) : "";
      const rarity = details.rarity == null ? "" : t("wl.e.rarity", { rarity: details.rarity });
      return t(details.adjustment ? "wl.e.achAdjust" : "wl.e.ach", {
        title: details.title,
        game,
        rarity,
      });
    }
    case "purchase":
      return details.title
        ? t("wl.e.purchase", { title: details.title })
        : t("wl.e.purchaseNoTitle");
    case "grant":
      return t("wl.e.grant");
    case "theme_create":
      return details.title
        ? t("wl.e.themeCreate", { title: details.title })
        : t("wl.e.themeCreateNoTitle");
    case "theme_sale": {
      const buyer = details.buyer ? t("wl.e.buyer", { buyer: details.buyer }) : "";
      return t("wl.e.themeSale", { title: details.title ?? "", buyer });
    }
  }
}
