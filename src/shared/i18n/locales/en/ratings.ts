import type { Messages } from "../../types";
import type { ratings as ptBR } from "../pt-BR/ratings";

export const ratings = {
  "mode.weighted": "Calculated only",
  "mode.gut": "Heart only",
  "mode.blend": "Mix of both",
  divergence:
    "Your heart score is quite different from the calculated one. Want to review a criterion or use the heart score?",
} as const satisfies Messages<typeof ptBR>;
