import { PeopleCard } from "@/features/profile/people-card";
import { AdminThemesCard } from "@/features/theme-editor/admin-themes-card";

/** Administração (só o admin): perfis e convites ao lado dos temas oficiais no PC. */
export function AdminSection() {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <PeopleCard />
      <AdminThemesCard />
    </div>
  );
}
