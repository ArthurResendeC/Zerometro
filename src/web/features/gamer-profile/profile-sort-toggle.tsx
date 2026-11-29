import { type ProfileSort, profileSortLabels } from "@shared/profile";
import { SegmentedToggle } from "@/components/segmented-toggle";

/** Horas, zerados ou nota média (sem as notas, a ordem por nota some). */
export function ProfileSortToggle({
  value,
  onChange,
  withRating = true,
}: {
  value: ProfileSort;
  onChange: (sort: ProfileSort) => void;
  withRating?: boolean;
}) {
  return (
    <SegmentedToggle
      legend="Ordenar por"
      options={(Object.keys(profileSortLabels) as ProfileSort[])
        .filter((sort) => withRating || sort !== "rating")
        .map((sort) => ({ value: sort, label: profileSortLabels[sort] }))}
      value={value}
      onChange={onChange}
    />
  );
}
