import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { type GroupSection, type GroupTab, groupTabs, tabOfSection } from "@shared/group-sections";
import { sortParamSchema } from "@/features/gamer-profile/profile-sort";
import {
  memberGamerProfileQuery,
  memberProfileQuery,
  memberStatsQuery,
} from "@/features/group/queries";
import { tNs } from "@/lib/i18n";

const searchSchema = z.object({
  tab: z.enum(groupTabs).optional().catch(undefined),
  /** Ano das estatísticas; sem ano, os últimos 12 meses. */
  year: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  by: sortParamSchema.optional().catch(undefined),
});

/** As abas com alguma seção compartilhada, na ordem da tela. */
export function availableTabs(sections: GroupSection[]): GroupTab[] {
  const used = new Set(sections.map((section) => tabOfSection[section]));
  return groupTabs.filter((tab) => used.has(tab));
}

/** A aba pedida, se a pessoa compartilha algo nela; senão, a primeira que tiver. */
export function pickTab(sections: GroupSection[], asked: GroupTab | undefined): GroupTab | null {
  const tabs = availableTabs(sections);
  return asked && tabs.includes(asked) ? asked : (tabs[0] ?? null);
}

export const Route = createFileRoute("/(social)/friend/$handle")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ tab: search.tab, year: search.year }),
  loader: async ({ context, params, deps }) => {
    const handle = params.handle.toLowerCase();
    const profile = await context.queryClient.ensureQueryData(memberProfileQuery(handle));
    const tab = pickTab(profile.sections, deps.tab);
    if (tab === "stats")
      await context.queryClient.ensureQueryData(memberStatsQuery(handle, deps.year));
    if (tab === "profile")
      await context.queryClient.ensureQueryData(memberGamerProfileQuery(handle));
  },
  errorComponent: () => (
    <div className="space-y-4">
      <p>{tNs("misc", "friend.notInGroup")}</p>
      <Link to="/group" className="text-info underline">
        Voltar para o grupo
      </Link>
    </div>
  ),
});
