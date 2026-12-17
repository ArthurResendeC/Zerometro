import { useTranslation } from "react-i18next";
import {
  type YearRecap,
  type YearRecapImageSlideId,
  yearRecapImageFileName,
  yearRecapImageSlideIds,
} from "@shared/year-recap";
import type { YearSlide } from "@shared/year-recap-text";
import { ShareImageDialog } from "@/features/recap/share-recap-dialog";
import { api } from "@/lib/api";

// A imagem da retrospectiva: sem slide (ou com o resumo), a geral, com escolha de formato; com um
// slide, só ele, em stories. Compras não viram imagem (dinheiro não sai da tela).

const isImageSlide = (id: YearSlide): id is YearRecapImageSlideId =>
  (yearRecapImageSlideIds as readonly string[]).includes(id);

export function ShareYearRecapDialog({
  recap,
  slide,
  open,
  onOpenChange,
}: {
  recap: YearRecap;
  slide?: YearSlide;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation("yearRecap");
  const one = slide && slide !== "summary" && isImageSlide(slide) ? slide : undefined;
  const slideTitle = one && t(`slide.${one}`);
  return (
    <ShareImageDialog
      open={open}
      onOpenChange={onOpenChange}
      title={slideTitle ? t("share.slideTitle", { title: slideTitle }) : t("share.title")}
      description={one ? t("share.slideDescription") : t("share.description")}
      previewAlt={slideTitle ? t("share.previewSlide", { title: slideTitle }) : t("share.preview")}
      chooseFormat={!one}
      image={(format, theme) => ({
        // O voto entra na chave: votar de novo gera outra imagem.
        key: ["year-recap-image", recap.year, one ?? format, recap.award?.gameId ?? null],
        href: api.stats["year-recap"].image.$path({
          query: {
            year: String(recap.year),
            theme: theme.id,
            ...(one ? { slide: one } : { format }),
          },
        }),
        fileName: yearRecapImageFileName(recap.year, one ?? format),
      })}
    />
  );
}
