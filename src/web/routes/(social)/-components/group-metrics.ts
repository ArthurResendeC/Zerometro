import type { TFunction } from "i18next";
import type { GroupMemberStats, GroupMetric } from "@shared/group";
import { formatMinutes } from "@/lib/format";

/** As métricas do ranking, na ordem dos seletores (chaves fixas, para o tipo de `t`). */
export const metricKeys = [
  "minutes",
  "finished",
  "achievements",
  "streak",
] as const satisfies readonly GroupMetric[];

/** No celular, os quatro só cabem lado a lado abreviados. */
export const metricShortKeys: Partial<
  Record<GroupMetric, "gp.short.achievements" | "gp.short.streak">
> = {
  achievements: "gp.short.achievements",
  streak: "gp.short.streak",
};

type GroupT = TFunction<"library">;

export function metricValue(member: GroupMemberStats, metric: GroupMetric, t: GroupT): string {
  switch (metric) {
    case "minutes":
      return formatMinutes(member.minutes);
    case "finished":
      return t("gp.val.finished", { count: member.finished, n: member.finished });
    case "achievements":
      return t("gp.val.achievements", { count: member.achievements, n: member.achievements });
    case "streak":
      return t("gp.val.streak", { count: member.streak, n: member.streak });
  }
}
