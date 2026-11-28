import { eq } from "drizzle-orm";
import { officialColors } from "../../shared/theme-colors";
import type { OfficialThemeSeed } from "../../shared/theme-data";
import { officialThemeIds, officialThemes } from "../../shared/themes";
import type { Db } from "./client";
import { themes } from "./schema";

// Temas oficiais: o repo é a fonte do seed. A cada boot (depois das migrations), o seed de cada
// oficial é gravado no banco, e só ele: as edições do admin (`data`) nunca são tocadas. Um deploy
// com um tema novo ou alterado chega à instância sem apagar o que o admin mudou.

export function officialSeed(id: (typeof officialThemeIds)[number]): OfficialThemeSeed {
  return { def: officialThemes[id], colors: officialColors[id] };
}

export function syncOfficialThemes(db: Db): void {
  db.transaction((tx) => {
    const current = new Map(
      tx
        .select({ id: themes.id, seed: themes.seed })
        .from(themes)
        .where(eq(themes.kind, "official"))
        .all()
        .map((row) => [row.id, JSON.stringify(row.seed)]),
    );
    for (const id of officialThemeIds) {
      const seed = officialSeed(id);
      if (!current.has(id)) {
        tx.insert(themes)
          .values({ id, kind: "official", baseThemeId: id, status: "published", seed })
          .run();
      } else if (current.get(id) !== JSON.stringify(seed)) {
        tx.update(themes).set({ seed }).where(eq(themes.id, id)).run();
      }
    }
  });
}
