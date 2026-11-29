import type { PersonalityTrait } from "@shared/personality";
import { Card } from "@/components/ui/card";

/** A personalidade em destaque: o arquétipo, o que ele quer dizer e o porquê. */
export function PersonalityCard({
  main,
  person,
}: {
  main: PersonalityTrait | null;
  person?: string;
}) {
  const label = person ? `${person} é` : "Você é";
  if (!main) {
    return (
      <Card className="justify-center gap-2">
        <h2 className="display-xs text-muted-foreground">Personalidade</h2>
        <p className="display-md">Ainda em formação</p>
        <p className="text-sm text-muted-foreground">
          {person
            ? `Quando ${person} jogar mais, aparece aqui que tipo de jogador é.`
            : "Jogue, zere e avalie mais alguns jogos: a personalidade aparece quando os números disserem algo."}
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
          <span className="text-foreground">Por quê:</span> {main.fact}
        </p>
      </div>
    </Card>
  );
}
