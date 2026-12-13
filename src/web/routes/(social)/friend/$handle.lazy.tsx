import { availableTabs, pickTab } from "./$handle";
import { createLazyFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation("library");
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
        <ArrowLeftIcon /> {t("gp.title")}
      </Link>
      <div className="flex items-center gap-4">
        <ProfileAvatar avatar={member.avatar} className="size-16" />
        <div className="min-w-0">
          <h1 className="display-lg truncate">{member.name}</h1>
          <p className="text-muted-foreground">
            @{member.handle}
            {member.isMe && t("gp.you")}
          </p>
        </div>
      </div>
      <FriendTheme profile={profile} />

      {member.isMe && (
        <p className="text-sm text-muted-foreground">
          {t("fr.youShare")}{" "}
          <Link to="/settings" search={{ section: "social" }} className="text-info underline">
            {t("fr.settings")}
          </Link>
          {t("fr.youShareEnd")}
        </p>
      )}

      {profile.playingNow && (
        <Card className="flex-row items-center gap-3">
          <PlayIcon className="text-primary" />
          <span>
            {t("fr.playingNow")}{" "}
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
        <p className="text-muted-foreground">{t("fr.noShare", { name: member.name })}</p>
      ) : (
        <>
          {tabs.length > 1 && (
            <QueryTabs
              label={t("fr.sectionLabel")}
              value={tab}
              tabs={tabs.map((value) => ({
                value,
                search: { tab: value === tabs[0] ? undefined : value },
                label: t(`fr.tab.${value}`),
                short: value === "profile" ? t("fr.short.profile") : undefined,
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
