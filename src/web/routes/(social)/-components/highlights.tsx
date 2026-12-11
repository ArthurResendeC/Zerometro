import type { GroupMemberStats, GroupMetric } from "@shared/group";
import { PixelFlame, PlayIcon, TrophyIcon } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { ProfileAvatar } from "@/features/profile/avatars";
import { metricValue } from "./group-metrics";

/** Os líderes de cada métrica no período, em cartões pequenos. */
export function Highlights({ members }: { members: GroupMemberStats[] }) {
  const leader = (metric: GroupMetric) => {
    const best = members.toSorted((a, b) => b[metric] - a[metric])[0];
    return best && best[metric] > 0 ? best : undefined;
  };
  const tiles: { metric: GroupMetric; title: string; icon: React.ReactNode }[] = [
    { metric: "minutes", title: "Mais jogou", icon: <PlayIcon /> },
    { metric: "finished", title: "Mais zerou", icon: <TrophyIcon /> },
    { metric: "achievements", title: "Mais conquistas", icon: <TrophyIcon /> },
    { metric: "streak", title: "Maior ofensiva", icon: <PixelFlame className="h-4 w-auto" /> },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {tiles.map(({ metric, title, icon }) => {
        const who = leader(metric);
        return (
          <Card key={metric} className="gap-2">
            <p className="flex items-center gap-2 display-xs text-muted-foreground">
              {icon}
              {title}
            </p>
            {who ? (
              <div className="flex items-center gap-2">
                <ProfileAvatar avatar={who.avatar} />
                <div className="min-w-0">
                  <p className="truncate">{who.name}</p>
                  <p className="text-xs text-muted-foreground">{metricValue(who, metric)}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Ninguém ainda</p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
