import { useTranslation } from "react-i18next";
import type { ProfileRow, ProfileSection, ProfileSort } from "@shared/profile";
import { FavoriteCard } from "./favorite-card";
import { favoriteSections } from "./favorite-sections";
import { ProfileSortToggle } from "./profile-sort-toggle";

interface FavoritesSectionProps {
  /** As linhas de cada categoria (null: a pessoa não compartilha). */
  rows: Partial<Record<ProfileSection, readonly ProfileRow[] | null>>;
  /** A ordem, que vem de ?by= (o seletor troca o parâmetro). */
  sort: ProfileSort;
  withRating?: boolean;
  person?: string;
}

/** Os favoritos de cada categoria, pela ordem escolhida (horas, zerados ou nota). */
export function FavoritesSection({ rows, sort, withRating, person }: FavoritesSectionProps) {
  const { t } = useTranslation("library");
  const shown = favoriteSections.flatMap((info) => {
    const list = rows[info.section];
    return list ? [{ info, list }] : [];
  });
  if (shown.length === 0) return null;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="mr-auto display-sm">{t("pf.fav.title")}</h2>
        <ProfileSortToggle value={sort} withRating={withRating} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map(({ info, list }) => (
          <FavoriteCard key={info.section} info={info} rows={list} sort={sort} person={person} />
        ))}
      </div>
    </section>
  );
}
