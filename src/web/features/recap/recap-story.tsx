import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Recap } from "@shared/recap";
import { type RecapSlideId, recapSlides } from "@shared/recap-slides";
import { RecapSlide, slideThemes } from "./recap-slides";
import { ShareRecapDialog } from "./share-recap-dialog";
import { StoryFrame } from "./story-frame";

// O recap da semana ou do mês na moldura dos stories. O botão de imagem embaixo gera a imagem só
// do slide atual (o do topo da página é o recap geral).

export function RecapStory({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const slides = useMemo(() => recapSlides(recap), [recap]);
  const [index, setIndex] = useState(0);
  /** Slide aberto no diálogo de imagem; enquanto ele está aberto, o story fica parado. */
  const [sharing, setSharing] = useState<RecapSlideId | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const current = slides[Math.min(index, slides.length - 1)]!;

  return (
    <>
      <StoryFrame
        slides={slides}
        index={index}
        onIndexChange={setIndex}
        theme={(id) => slideThemes[id]}
        title={(id) => t(`slide.${id}`)}
        held={shareOpen}
        label={t("story.label")}
        onImage={(id) => {
          setSharing(id);
          setShareOpen(true);
        }}
      >
        <RecapSlide id={current} recap={recap} />
      </StoryFrame>

      {/* O slide fica guardado ao fechar, para a animação de saída não trocar a prévia. */}
      {sharing && (
        <ShareRecapDialog
          recap={recap}
          slide={sharing}
          open={shareOpen}
          onOpenChange={setShareOpen}
        />
      )}
    </>
  );
}
