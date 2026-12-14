// Os rótulos de status e de conclusão do site, no idioma atual. Ficam no catálogo `common` (o
// shared só tem o português, que o servidor e o MCP usam).

import type { CompletionType, GameStatus } from "@shared/domain";
import { i18n } from "@/lib/i18n";

const common = { ns: "common" } as const;

export const statusName = (status: GameStatus) => i18n.t(`status.${status}`, common);

export const completionTypeName = (type: CompletionType) =>
  i18n.t(`completionType.${type}`, common);

export const completionBadgeName = (type: CompletionType) =>
  i18n.t(`completionBadge.${type}`, common);
