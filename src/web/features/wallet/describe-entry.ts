import type { CoinEntry } from "@shared/economy";
import { formatDate, formatMinutes } from "@/lib/format";

/** "1h 30min de jogo em 27/11/2026", "Conquista "Final verdadeiro" · Persona 5 Royal (8%)". */
export function describeEntry({ reason, details }: CoinEntry): string {
  switch (reason) {
    case "playtime": {
      const day = details.day ? formatDate(details.day) : "";
      if (!details.adjustment) return `${formatMinutes(details.minutes ?? 0)} de jogo em ${day}`;
      return details.minutes
        ? `Ajuste: sessões de ${day} editadas (agora ${formatMinutes(details.minutes)})`
        : `Ajuste: sessões de ${day} apagadas`;
    }
    case "achievement": {
      if (!details.title) return "Ajuste: conquista removida";
      const game = details.game ? ` · ${details.game}` : "";
      const rarity = details.rarity == null ? "" : ` (${details.rarity}%)`;
      return `${details.adjustment ? "Ajuste: conquista" : "Conquista"} "${details.title}"${game}${rarity}`;
    }
    case "purchase":
      return details.title ? `Compra: ${details.title}` : "Compra na loja";
    case "grant":
      return "Moedas concedidas";
    case "theme_create":
      return details.title ? `Criação do tema ${details.title}` : "Criação de tema";
    case "theme_sale": {
      const buyer = details.buyer ? ` para ${details.buyer}` : "";
      return `Venda do tema ${details.title ?? ""}${buyer}`;
    }
  }
}
