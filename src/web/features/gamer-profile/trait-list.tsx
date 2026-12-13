import type { PersonalityTrait } from "@shared/personality";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";

/** Os traços além da personalidade principal, cada um com o seu porquê. */
export function TraitList({ traits }: { traits: PersonalityTrait[] }) {
  const { t } = useTranslation("library");
  return (
    <Card className="gap-3">
      <h2 className="display-xs text-muted-foreground">{t("pf.traits.title")}</h2>
      <ul className="flex flex-col gap-3">
        {traits.map((trait) => (
          <li key={trait.id} className="flex gap-3">
            <span aria-hidden className="text-2xl leading-none">
              {trait.emoji}
            </span>
            <div className="min-w-0">
              <p className="display-xs">{trait.title}</p>
              <p className="text-sm text-muted-foreground">{trait.fact}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
