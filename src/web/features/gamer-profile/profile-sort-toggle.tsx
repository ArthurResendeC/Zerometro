import { useTranslation } from "react-i18next";
import type { ProfileSort } from "@shared/profile";
import { QueryTabs } from "@/components/query-tabs";
import { sortParamFor } from "./profile-sort";

/** Horas, zerados ou nota média (sem as notas, a ordem por nota some). Fica em ?by=. */
export function ProfileSortToggle({
  value,
  withRating = true,
}: {
  value: ProfileSort;
  withRating?: boolean;
}) {
  const { t } = useTranslation("library");
  const sorts: ProfileSort[] = ["minutes", "finished", "rating"];
  return (
    <QueryTabs
      label={t("pf.sortAria")}
      value={value}
      tabs={sorts
        .filter((sort) => withRating || sort !== "rating")
        .map((sort) => ({
          value: sort,
          search: { by: sortParamFor(sort) },
          label: t(`pf.sort.${sort}`),
        }))}
    />
  );
}
