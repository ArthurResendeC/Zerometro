import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { GameGrid } from "@/components/game-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function EmptyState({ filtered }: { filtered: boolean }) {
  const { t } = useTranslation("library");
  return (
    <Card className="items-start gap-3 p-6">
      <p className="text-muted-foreground">{filtered ? t("empty.filtered") : t("empty.library")}</p>
      <Button asChild>
        <Link to="/add">{t("addGame")}</Link>
      </Button>
    </Card>
  );
}

export function GridSkeleton() {
  return (
    <GameGrid>
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="aspect-3/4 w-full" />
          <Skeleton className="h-5 w-3/4" />
        </div>
      ))}
    </GameGrid>
  );
}
