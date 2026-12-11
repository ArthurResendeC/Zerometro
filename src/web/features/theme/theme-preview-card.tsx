import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { themesQuery } from "@/features/theme/queries";
import { toThemeRef, useTheme } from "@/lib/theme";
import { ThemeOption } from "./theme-option";

/**
 * Prévia de todos os temas, só em desenvolvimento: mostra sem salvar na conta (a loja vai usar a
 * mesma prévia). Some do build de produção (NODE_ENV fica fixo no bundle).
 */
export function ThemePreviewCard() {
  const { activeId, preview, startPreview, endPreview } = useTheme();
  const { data: catalog = [] } = useQuery(themesQuery());

  return (
    <Card>
      <div className="space-y-1">
        <h2 className="display-xs">🧪 Prévia de temas (desenvolvimento)</h2>
        <p className="text-sm text-muted-foreground">
          Só aparece fora de produção. Mostra o tema sem salvar na conta, até você voltar.
        </p>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
        {catalog.map((theme) => (
          <li key={theme.id}>
            <ThemeOption
              theme={theme}
              active={activeId === theme.id}
              onSelect={() => startPreview(toThemeRef(theme))}
            />
          </li>
        ))}
      </ul>
      {preview && (
        <div>
          <Button variant="outline" size="sm" onClick={endPreview}>
            Voltar ao tema da conta
          </Button>
        </div>
      )}
    </Card>
  );
}
