import { availableTabs, pickTab } from "./$handle";
import { createLazyFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { groupTabLabels } from "@shared/group-sections";
import { ArrowLeftIcon, PlayIcon } from "@/components/icons";
import { QueryTabs } from "@/components/query-tabs";
import { Card } from "@/components/ui/card";
import { memberProfileQuery } from "@/features/group/queries";
import { FriendTheme } from "@/features/group/friend-theme";
import { ProfileAvatar } from "@/features/profile/avatars";
import { GamerProfileTab } from "./-components/gamer-profile-tab";
import { StatsTab } from "./-components/stats-tab";
import { SummaryTab } from "./-components/summary-tab";

export const Route = createLazyFileRoute("/(social)/friend/$handle")({ component: FriendPage });

function FriendPage() {
  const { handle } = Route.useParams();
  const search = Route.useSearch();
  const { data: profile } = useSuspenseQuery(memberProfileQuery(handle.toLowerCase()));
  const { member } = profile;
  const tabs = availableTabs(profile.sections);
  const tab = pickTab(profile.sections, search.tab);

  return (
    <div className="space-y-6">
      <Link
        to="/group"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon /> Grupo
      </Link>
      <div className="flex items-center gap-4">
        <ProfileAvatar avatar={member.avatar} className="size-16" />
        <div className="min-w-0">
          <h1 className="display-lg truncate">{member.name}</h1>
          <p className="text-muted-foreground">
            @{member.handle}
            {member.isMe && " (você)"}
          </p>
        </div>
      </div>
      <FriendTheme profile={profile} />

      {member.isMe && (
        <p className="text-sm text-muted-foreground">
          É assim que os amigos veem o seu perfil. Escolha o que aparece em{" "}
          <Link to="/settings" search={{ section: "social" }} className="text-info underline">
            Ajustes
          </Link>
          .
        </p>
      )}

      {profile.playingNow && (
        <Card className="flex-row items-center gap-3">
          <PlayIcon className="text-primary" />
          <span>
            Jogando agora:{" "}
            <Link
              to="/game/$igdbId"
              params={{ igdbId: profile.playingNow.igdbId }}
              className="underline"
            >
              {profile.playingNow.name}
            </Link>
          </span>
        </Card>
      )}

      {tab === null ? (
        <p className="text-muted-foreground">
          {member.name} não compartilha nada além do ranking do grupo.
        </p>
      ) : (
        <>
          {tabs.length > 1 && (
            <QueryTabs
              label="Seção do perfil"
              value={tab}
              tabs={tabs.map((value) => ({
                value,
                search: { tab: value === tabs[0] ? undefined : value },
                label: groupTabLabels[value],
                short: value === "profile" ? "Perfil" : undefined,
              }))}
            />
          )}
          {tab === "summary" && <SummaryTab profile={profile} />}
          {tab === "stats" && <StatsTab handle={member.handle} person={member.name} />}
          {tab === "profile" && <GamerProfileTab handle={member.handle} person={member.name} />}
        </>
      )}
    </div>
  );
}
