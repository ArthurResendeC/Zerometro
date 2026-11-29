import { GroupSettingsCard } from "@/features/group/group-settings-card";
import { AccountCard } from "@/features/profile/account-card";
import { PeopleCard } from "@/features/profile/people-card";
import { useCurrentSession } from "@/features/profile/queries";
import { SteamSettingsCard } from "@/features/steam/steam-settings-card";
import { AdminThemesCard } from "@/features/theme-editor/admin-themes-card";
import { CoinBalance } from "@/features/wallet/coin-balance";
import { useSettings } from "./use-settings";

/** Coluna da conta: perfil, administração, grupo e Steam. */
export function AccountSettings() {
  const settings = useSettings();
  const session = useCurrentSession();
  const isAdmin = session?.role === "admin";

  return (
    <div className="flex flex-col gap-6">
      {/* No celular o saldo não cabe no menu: a carteira fica aqui (o avatar do menu traz para cá). */}
      <CoinBalance className="-my-2 w-fit sm:hidden" />
      {session && <AccountCard session={session} />}
      {isAdmin && <PeopleCard />}
      {isAdmin && <AdminThemesCard />}
      <GroupSettingsCard settings={settings} />
      <SteamSettingsCard />
    </div>
  );
}
