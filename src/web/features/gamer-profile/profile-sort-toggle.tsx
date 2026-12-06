import { type ProfileSort, profileSortLabels } from "@shared/profile";
import { QueryTabs } from "@/components/query-tabs";
import { sortParamFor } from "./profile-sort";

/** Horas, zerados ou nota média (sem as notas, a ordem por nota some). Fica em ?por=. */
export function ProfileSortToggle({
  value,
  withRating = true,
}: {
  value: ProfileSort;
  withRating?: boolean;
}) {
  return (
    <QueryTabs
      label="Ordenar por"
      value={value}
      tabs={(Object.keys(profileSortLabels) as ProfileSort[])
        .filter((sort) => withRating || sort !== "rating")
        .map((sort) => ({
          value: sort,
          search: { por: sortParamFor(sort) },
          label: profileSortLabels[sort],
        }))}
    />
  );
}
