import type { PersonalityTrait } from "@shared/personality";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";

/** A personalidade em destaque: o arquétipo, o que ele quer dizer e o porquê. */
export function PersonalityCard({
  main,
  person,
}: {
  main: PersonalityTrait | null;
  person?: string;
}) {
  const { t } = useTranslation("library");
  const label = person ? t("pf.pers.personAre", { person }) : t("pf.pers.youAre");
  if (!main) {
    return (
      <Card className="justify-center gap-2">
        <h2 className="display-xs text-muted-foreground">{t("pf.pers.title")}</h2>
        <p className="display-md">{t("pf.pers.forming")}</p>
        <p className="text-sm text-muted-foreground">
          {person ? t("pf.pers.formingPerson", { person }) : t("pf.pers.formingYou")}
        </p>
      </Card>
    );
  }
  return (
    // No celular o emoji vai em cima: ao lado, o título grande não cabe.
    <Card className="gap-4 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
      <span aria-hidden className="text-5xl leading-none sm:text-6xl">
        {main.emoji}
      </span>
      <div className="min-w-0 space-y-2">
        <p className="display-xs text-muted-foreground">{label}</p>
        <h2 className="display-md break-words text-primary sm:display-lg">{main.title}</h2>
        <p>{main.description}</p>
        <p className="text-sm text-muted-foreground">
          <span className="text-foreground">{t("pf.pers.why")}</span> {main.fact}
        </p>
      </div>
    </Card>
  );
}
