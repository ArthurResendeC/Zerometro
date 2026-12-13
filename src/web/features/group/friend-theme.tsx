import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { GroupMemberProfile } from "@shared/group";
import { Button } from "@/components/ui/button";
import { settingsQuery, useUpdateSettings } from "@/features/settings/queries";
import { toThemeRef, useTheme } from "@/lib/theme";

// O /friend de alguém aparece no tema que a pessoa usa (cores, forma e fontes; os sons continuam
// os de quem visita), com um selo dizendo qual é. Dá para desligar nos Ajustes ou no próprio selo.

/**
 * Mostra o tema da pessoa enquanto a página dela está aberta (se quem visita não desligou).
 * Devolve o selo, ou null quando não há o que mostrar.
 */
export function FriendTheme({ profile }: { profile: GroupMemberProfile }) {
  const { t } = useTranslation("library");
  const { data: settings } = useQuery(settingsQuery());
  const update = useUpdateSettings();
  const startVisit = useTheme((s) => s.startVisit);
  const endVisit = useTheme((s) => s.endVisit);
  const { member, theme: friend } = profile;
  const differs = friend !== null && !member.isMe && friend.theme.id !== settings?.themeId;
  const on = differs && (settings?.showFriendThemes ?? true);

  useEffect(() => {
    if (on && friend) startVisit(toThemeRef(friend.theme));
    else endVisit();
  }, [on, friend, startVisit, endVisit]);
  useEffect(() => () => endVisit(), [endVisit]);

  if (!differs || !friend) return null;
  const { theme, inShop } = friend;
  const who =
    theme.kind === "official"
      ? t("fr.theme.official")
      : theme.creator
        ? t("fr.theme.byHandle", { handle: theme.creator.handle })
        : t("fr.theme.house");

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
      <span>
        {on ? t("fr.theme.on") : t("fr.theme.uses")}{" "}
        <strong className="text-foreground">{theme.name}</strong> ({who})
      </span>
      {inShop && !theme.owned && (
        <Link to="/shop" className="text-info underline">
          {t("fr.theme.seeShop")}
        </Link>
      )}
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={update.isPending}
        onClick={() => update.mutate({ showFriendThemes: !on })}
      >
        {on ? t("fr.theme.mine") : t("fr.theme.ofHandle", { handle: member.handle })}
      </Button>
    </div>
  );
}
