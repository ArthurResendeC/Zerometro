import { PeopleCard } from "@/features/profile/people-card";
import { PsnCredentialCard } from "@/features/psn/psn-credential-card";
import { AdminThemesCard } from "@/features/theme-editor/admin-themes-card";
import { StreakMinimumCard } from "./session-limit-cards";

/** Administração (só o admin): perfis, convites, o mínimo da ofensiva e a PlayStation do servidor ao lado dos temas oficiais no PC. */
export function AdminSection() {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <div className="grid gap-6">
        <PeopleCard />
        <StreakMinimumCard />
        <PsnCredentialCard />
      </div>
      <AdminThemesCard />
    </div>
  );
}
