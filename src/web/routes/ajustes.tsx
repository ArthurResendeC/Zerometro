import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SettingsCategoryContent } from "@/features/settings/settings-category-content";
import { settingsCategories } from "@/features/settings/settings-categories";
import { SettingsNav } from "@/features/settings/settings-nav";
import { useSettingsCategories } from "@/features/settings/use-settings-categories";
import { CoinBalance } from "@/features/wallet/coin-balance";
import { settingsQuery } from "@/lib/queries";

const searchSchema = z.object({
  secao: z.enum(settingsCategories).optional().catch(undefined),
});

export const Route = createFileRoute("/ajustes")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery()),
  component: SettingsPage,
});

function SettingsPage() {
  const { secao } = Route.useSearch();
  const { categories, current } = useSettingsCategories(secao);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-lg">Ajustes</h1>
        <p className="mt-2 text-muted-foreground">A sua conta e as preferências do Zerômetro.</p>
      </div>
      {/* No celular o saldo não cabe no menu: a carteira fica aqui (o avatar do menu traz para cá). */}
      <CoinBalance className="-my-2 w-fit sm:hidden" />
      {/* No PC, as categorias numa coluna à esquerda e só a aberta ao lado. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
        <SettingsNav categories={categories} current={current} className="lg:sticky lg:top-24" />
        <SettingsCategoryContent category={current} />
      </div>
    </div>
  );
}
