import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import {
  type GroupSection,
  type GroupTab,
  groupTabLabels,
  groupTabs,
  tabOfSection,
} from "@shared/group-sections";
import { ArrowLeftIcon, PlayIcon } from "@/components/icons";
import { QueryTabs } from "@/components/query-tabs";
import { Card } from "@/components/ui/card";
import {
  memberGamerProfileQuery,
  memberProfileQuery,
  memberStatsQuery,
} from "@/features/group/queries";
import { FriendTheme } from "@/features/group/friend-theme";
import { ProfileAvatar } from "@/features/profile/avatars";
import { GamerProfileTab } from "./-components/gamer-profile-tab";
import { StatsTab } from "./-components/stats-tab";
import { SummaryTab } from "./-components/summary-tab";

// O perfil público de alguém do grupo, em abas: o resumo (o que está jogando, o que zerou, as
// notas), as estatísticas e o perfil de gamer. Cada um escolhe nos Ajustes o que aparece aqui;
// o servidor nem manda o resto.

/** As abas no endereço, em português (?aba=estatisticas). */
const tabParams = { resumo: "summary", estatisticas: "stats", perfil: "profile" } as const;
type TabParam = keyof typeof tabParams;
const tabParamOf = Object.fromEntries(
  Object.entries(tabParams).map(([param, tab]) => [tab, param]),
) as Record<GroupTab, TabParam>;

const searchSchema = z.object({
  aba: z.enum(["resumo", "estatisticas", "perfil"]).optional().catch(undefined),
  /** Ano das estatísticas; sem ano, os últimos 12 meses. */
  ano: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  por: z.enum(["horas", "zerados", "nota"]).optional().catch(undefined),
});

/** As abas com alguma seção compartilhada, na ordem da tela. */
function availableTabs(sections: GroupSection[]): GroupTab[] {
  const used = new Set(sections.map((section) => tabOfSection[section]));
  return groupTabs.filter((tab) => used.has(tab));
}

/** A aba pedida, se a pessoa compartilha algo nela; senão, a primeira que tiver. */
function pickTab(sections: GroupSection[], asked: TabParam | undefined): GroupTab | null {
  const tabs = availableTabs(sections);
  const wanted = asked && tabParams[asked];
  return wanted && tabs.includes(wanted) ? wanted : (tabs[0] ?? null);
}

export const Route = createFileRoute("/(social)/amigo/$handle")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ aba: search.aba, year: search.ano }),
  loader: async ({ context, params, deps }) => {
    const handle = params.handle.toLowerCase();
    const profile = await context.queryClient.ensureQueryData(memberProfileQuery(handle));
    const tab = pickTab(profile.sections, deps.aba);
    if (tab === "stats")
      await context.queryClient.ensureQueryData(memberStatsQuery(handle, deps.year));
    if (tab === "profile")
      await context.queryClient.ensureQueryData(memberGamerProfileQuery(handle));
  },
  component: FriendPage,
  errorComponent: () => (
    <div className="space-y-4">
      <p>Essa pessoa não está no grupo (ou saiu do ranking).</p>
      <Link to="/grupo" className="text-info underline">
        Voltar para o grupo
      </Link>
    </div>
  ),
});

function FriendPage() {
  const { handle } = Route.useParams();
  const { aba } = Route.useSearch();
  const { data: profile } = useSuspenseQuery(memberProfileQuery(handle.toLowerCase()));
  const { member } = profile;
  const tabs = availableTabs(profile.sections);
  const tab = pickTab(profile.sections, aba);

  return (
    <div className="space-y-6">
      <Link
        to="/grupo"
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
          <Link to="/ajustes" search={{ secao: "social" }} className="text-info underline">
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
              to="/jogo/$igdbId"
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
                search: { aba: value === tabs[0] ? undefined : tabParamOf[value] },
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
