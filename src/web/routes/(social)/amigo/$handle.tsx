import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { type GroupSection, type GroupTab, groupTabs, tabOfSection } from "@shared/group-sections";
import {
  memberGamerProfileQuery,
  memberProfileQuery,
  memberStatsQuery,
} from "@/features/group/queries";

/** As abas no endereço, em português (?aba=estatisticas). */
const tabParams = { resumo: "summary", estatisticas: "stats", perfil: "profile" } as const;
export type TabParam = keyof typeof tabParams;
export const tabParamOf = Object.fromEntries(
  Object.entries(tabParams).map(([param, tab]) => [tab, param]),
) as Record<GroupTab, TabParam>;

const searchSchema = z.object({
  aba: z.enum(["resumo", "estatisticas", "perfil"]).optional().catch(undefined),
  /** Ano das estatísticas; sem ano, os últimos 12 meses. */
  ano: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  por: z.enum(["horas", "zerados", "nota"]).optional().catch(undefined),
});

/** As abas com alguma seção compartilhada, na ordem da tela. */
export function availableTabs(sections: GroupSection[]): GroupTab[] {
  const used = new Set(sections.map((section) => tabOfSection[section]));
  return groupTabs.filter((tab) => used.has(tab));
}

/** A aba pedida, se a pessoa compartilha algo nela; senão, a primeira que tiver. */
export function pickTab(sections: GroupSection[], asked: TabParam | undefined): GroupTab | null {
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
  errorComponent: () => (
    <div className="space-y-4">
      <p>Essa pessoa não está no grupo (ou saiu do ranking).</p>
      <Link to="/grupo" className="text-info underline">
        Voltar para o grupo
      </Link>
    </div>
  ),
});
