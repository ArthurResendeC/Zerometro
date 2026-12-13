import { Link } from "@tanstack/react-router";
import type { GroupMemberStats, GroupMetric } from "@shared/group";
import { GameCover } from "@/components/game-cover";
import { PlayIcon, TrophyIcon } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { ProfileAvatar } from "@/features/profile/avatars";
import { formatMinutes } from "@/lib/format";
import { metricValue, plural } from "./group-metrics";

/** Uma linha do ranking do grupo. */
export function MemberRow({
  member,
  position,
  metric,
  ratio,
  medal,
}: {
  member: GroupMemberStats;
  position: number;
  metric: GroupMetric;
  ratio: number;
  medal?: string;
}) {
  const details = [
    member.playedDays > 0 && plural(member.playedDays, "dia jogado", "dias jogados"),
    metric !== "finished" && member.finished > 0 && plural(member.finished, "zerado", "zerados"),
    member.fullCompletions > 0 && `${member.fullCompletions}× 100%`,
    metric !== "achievements" &&
      member.achievements > 0 &&
      plural(member.achievements, "conquista", "conquistas"),
    metric !== "streak" && member.streak > 0 && `🔥 ${member.streak}`,
  ].filter(Boolean);

  return (
    <Card className={member.isMe ? "[--px-frame-color:var(--primary)]" : undefined}>
      <div className="flex items-center gap-3">
        <span className="w-8 shrink-0 text-center font-pixel text-sm" aria-label={`${position}º`}>
          {medal ?? `${position}º`}
        </span>
        <ProfileAvatar avatar={member.avatar} className="size-10" />
        <div className="min-w-0 flex-1">
          <Link
            to="/friend/$handle"
            params={{ handle: member.handle }}
            className="block truncate hover:underline"
          >
            {member.name}{" "}
            <span className="text-sm text-muted-foreground">
              @{member.handle}
              {member.isMe && " (você)"}
            </span>
          </Link>
          {details.length > 0 && (
            <p className="truncate text-xs text-muted-foreground">{details.join(" · ")}</p>
          )}
        </div>
        <p className="shrink-0 text-right display-xs">{metricValue(member, metric)}</p>
      </div>
      <div className="h-2 bg-muted" aria-hidden>
        <div className="h-full bg-primary" style={{ width: `${Math.round(ratio * 100)}%` }} />
      </div>
      {(member.playingNow || member.topGame || member.rarestAchievement) && (
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          {member.playingNow ? (
            <GameChip
              game={member.playingNow}
              prefix="Jogando agora"
              icon={<PlayIcon className="text-primary" />}
            />
          ) : (
            member.topGame && (
              <GameChip
                game={member.topGame}
                prefix={`Mais jogado (${formatMinutes(member.topGame.minutes)})`}
              />
            )
          )}
          {member.rarestAchievement && (
            <span className="flex items-center gap-1">
              <TrophyIcon className="text-primary" />
              {member.rarestAchievement.title} (
              {member.rarestAchievement.rarity.toLocaleString("pt-BR")}%)
            </span>
          )}
        </div>
      )}
    </Card>
  );
}

function GameChip({
  game,
  prefix,
  icon,
}: {
  game: { igdbId: number; name: string; coverImageId: string | null };
  prefix: string;
  icon?: React.ReactNode;
}) {
  return (
    <Link
      to="/game/$igdbId"
      params={{ igdbId: game.igdbId }}
      className="flex min-w-0 items-center gap-2 hover:text-foreground"
    >
      <span className="w-5 shrink-0">
        <GameCover name={game.name} imageId={game.coverImageId} size="cover_small" />
      </span>
      {icon}
      <span className="truncate">
        {prefix}: <span className="text-foreground">{game.name}</span>
      </span>
    </Link>
  );
}
