import { useTranslation } from "react-i18next";
import { type LibrarySort, librarySorts, type SortDirection } from "@shared/library";
import { ArrowDownIcon, ArrowUpIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";

/** O critério de ordenação da biblioteca e o botão que inverte a direção. */
export function SortControl({
  sort,
  direction,
  onSort,
  onFlip,
}: {
  sort: LibrarySort;
  direction: SortDirection;
  onSort: (sort: LibrarySort) => void;
  onFlip: () => void;
}) {
  const { t } = useTranslation("library");
  return (
    <div className="flex flex-1 items-center gap-1 sm:flex-none">
      <NativeSelect
        aria-label={t("sort.label")}
        value={sort}
        onChange={(e) => onSort(e.target.value as LibrarySort)}
        className="min-w-0 flex-1 sm:w-48 sm:flex-none"
      >
        {librarySorts.map((option) => (
          <option key={option} value={option}>
            {t(`sort.${option}`)}
          </option>
        ))}
      </NativeSelect>
      <Button
        variant="outline"
        size="icon"
        aria-label={direction === "desc" ? t("sort.flipDesc") : t("sort.flipAsc")}
        title={direction === "desc" ? t("sort.titleDesc") : t("sort.titleAsc")}
        onClick={onFlip}
        className="mb-2 mr-1"
      >
        {direction === "desc" ? <ArrowDownIcon /> : <ArrowUpIcon />}
      </Button>
    </div>
  );
}
