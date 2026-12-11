import type { GroupMemberStats, GroupMetric } from "@shared/group";
import { formatMinutes } from "@/lib/format";

export const metricLabels: Record<GroupMetric, string> = {
  minutes: "Horas",
  finished: "Zerados",
  achievements: "Conquistas",
  streak: "Ofensiva",
};
/** No celular, os quatro só cabem lado a lado abreviados. */
export const metricShort: Partial<Record<GroupMetric, string>> = {
  achievements: "Conq.",
  streak: "Ofens.",
};

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function metricValue(member: GroupMemberStats, metric: GroupMetric): string {
  switch (metric) {
    case "minutes":
      return formatMinutes(member.minutes);
    case "finished":
      return plural(member.finished, "zerado", "zerados");
    case "achievements":
      return plural(member.achievements, "conquista", "conquistas");
    case "streak":
      return plural(member.streak, "dia", "dias");
  }
}
