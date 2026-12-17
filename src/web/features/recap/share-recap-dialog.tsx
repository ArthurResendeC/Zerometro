import { useState } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { type Recap, type RecapImageFormat, recapImageFileName } from "@shared/recap";
import type { RecapSlideId } from "@shared/recap-slides";
import { DownloadIcon, UploadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { type ThemeRef, useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { currentLocale } from "@/lib/i18n";

// Imagem do recap (e da retrospectiva do ano) para compartilhar: o servidor gera o PNG (o geral em
// stories ou paisagem, ou um slide só, em stories) no tema que está na tela, a prévia mostra exatamente o arquivo que
// vai sair, e o botão usa a
// folha de compartilhar do celular (Web Share com arquivo) ou baixa o arquivo quando ela não
// existe (desktop).

const formats: { value: RecapImageFormat; label: "share.stories" | "share.wide"; hint: string }[] =
  [
    { value: "story", label: "share.stories", hint: "9:16" },
    { value: "wide", label: "share.wide", hint: "16:9" },
  ];

/**
 * O PNG para compartilhar. Fora da chave "stats" de propósito: tudo sob ela vai para o cache
 * offline (IndexedDB), e um File não é JSON. A URL de objeto vive enquanto a página estiver aberta.
 */
function imageQuery(key: readonly unknown[], href: string, fileName: string, theme: ThemeRef) {
  return queryOptions({
    // Com a versão do tema: cores editadas geram outra imagem.
    queryKey: [...key, theme.id, theme.version],
    queryFn: async ({ signal }) => {
      const res = await fetch(href, {
        signal,
        headers: { "Accept-Language": currentLocale() },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const file = new File([await res.blob()], fileName, { type: "image/png" });
      return { file, url: URL.createObjectURL(file) };
    },
    staleTime: 60_000,
    retry: 1,
  });
}

async function share(file: File) {
  try {
    await navigator.share({ files: [file] });
  } catch {
    // Cancelado na folha de compartilhar: nada a fazer.
  }
}

function canShareFile(file: File): boolean {
  try {
    return typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/** Sem `slide`, o recap geral (com escolha de formato); com ele, só aquele slide, em stories. */
export function ShareRecapDialog({
  recap,
  slide,
  open,
  onOpenChange,
}: {
  recap: Recap;
  slide?: RecapSlideId;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation("recap");
  const slideTitle = slide && t(`slide.${slide}`);
  return (
    <ShareImageDialog
      open={open}
      onOpenChange={onOpenChange}
      title={slideTitle ? t("share.slideTitle", { title: slideTitle }) : t("share.title")}
      description={slide ? t("share.slideDescription") : t("share.description")}
      previewAlt={slideTitle ? t("share.previewSlide", { title: slideTitle }) : t("share.preview")}
      chooseFormat={!slide}
      image={(format, theme) => ({
        key: ["recap-image", recap.period, recap.from, slide ?? format],
        href: api.stats.recap.image.$path({
          query: {
            period: recap.period,
            date: recap.from,
            theme: theme.id,
            ...(slide ? { slide } : { format }),
          },
        }),
        fileName: recapImageFileName(recap, slide ?? format, currentLocale()),
      })}
    />
  );
}

/**
 * O diálogo de uma imagem gerada no servidor (recap, retrospectiva): a prévia, a escolha de formato
 * (se houver) e os botões de baixar e compartilhar.
 */
export function ShareImageDialog({
  open,
  onOpenChange,
  title,
  description,
  previewAlt,
  chooseFormat,
  image: describe,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  previewAlt: string;
  /** Com escolha de formato (stories ou paisagem); sem ela, stories. */
  chooseFormat: boolean;
  image: (
    format: RecapImageFormat,
    theme: ThemeRef,
  ) => { key: readonly unknown[]; href: string; fileName: string };
}) {
  const { t } = useTranslation("recap");
  const [chosenFormat, setFormat] = useState<RecapImageFormat>("story");
  const format = chooseFormat ? chosenFormat : "story";
  // O tema na tela (uma prévia da loja também vale, se o perfil tiver o tema; senão o servidor usa
  // o dos ajustes).
  const theme = useTheme((s) => s.preview ?? s.visit ?? s.account);
  const { key, href, fileName } = describe(format, theme);
  const image = useQuery({ ...imageQuery(key, href, fileName, theme), enabled: open });
  const shareable = image.data !== undefined && canShareFile(image.data.file);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {chooseFormat && (
          <fieldset className="flex flex-wrap gap-3">
            <legend className="sr-only">{t("share.format")}</legend>
            {formats.map((f) => (
              <Button
                key={f.value}
                size="sm"
                variant={f.value === format ? "default" : "outline"}
                aria-pressed={f.value === format}
                onClick={() => setFormat(f.value)}
              >
                {t(f.label)} <span className="opacity-70 max-sm:hidden">{f.hint}</span>
              </Button>
            ))}
          </fieldset>
        )}

        <div
          className={cn(
            "mx-auto flex items-center justify-center bg-muted",
            format === "story"
              ? "aspect-9/16 h-[min(52dvh,480px)]"
              : "aspect-video w-full max-w-[520px]",
          )}
        >
          {image.data && (
            <img
              src={image.data.url}
              alt={previewAlt}
              className="size-full object-contain frame-ring"
            />
          )}
          {image.isPending && (
            <p className="animate-blink font-pixel text-(length:--display-xs) text-muted-foreground">
              {t("share.generating")}
            </p>
          )}
          {image.isError && !image.data && (
            <p className="p-4 text-center text-muted-foreground">{t("share.error")}</p>
          )}
        </div>

        <DialogFooter>
          {image.data && (
            <Button asChild variant={shareable ? "outline" : "default"}>
              <a href={image.data.url} download={image.data.file.name}>
                <DownloadIcon />
                {t("share.download")}
              </a>
            </Button>
          )}
          {shareable && image.data && (
            <Button onClick={() => void share(image.data.file)}>
              <UploadIcon />
              {t("share.shareButton")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
