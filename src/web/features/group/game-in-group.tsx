import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { GroupGameEntry } from "@shared/group";
import { formatScore } from "@shared/ratings";
import { Card } from "@/components/ui/card";
import { ProfileAvatar } from "@/features/profile/avatars";
import { currentLocale, i18n } from "@/lib/i18n";
import { formatMinutes } from "@/lib/format";
import { gameInGroupQuery } from "./queries";

/** Quem do grupo tem este jogo e como está com ele. Some se só você tem. */
export function GameInGroup({ igdbId }: { igdbId: number }) {
  const { t } = useTranslation("game");
  const { data } = useQuery(gameInGroupQuery(igdbId));
  if (!data || !data.some((entry) => !entry.member.isMe)) return null;

  // Numa seção: o `m-1` do Card não pode anular o espaçamento da página.
  return (
    <section>
      <Card className="gap-3">
        <h2 className="display-xs text-muted-foreground">{t("inGroup.title")}</h2>
        {/* minmax(0, 1fr) e min-w-0: sem isso a coluna cresce até o resumo mais longo e a
            página ganha rolagem lateral no celular. */}
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((entry) => (
            <li key={entry.member.userId} className="min-w-0">
              <Link
                to="/friend/$handle"
                params={{ handle: entry.member.handle }}
                className="flex items-center gap-3 p-1 hover:bg-accent"
              >
                <ProfileAvatar avatar={entry.member.avatar} />
                <div className="min-w-0">
                  <p className="truncate">
                    {entry.member.name}
                    {entry.member.isMe && (
                      <span className="text-muted-foreground"> {t("inGroup.you")}</span>
                    )}
                  </p>
                  <p className="text-xs text-pretty text-muted-foreground">{summary(entry)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

/** "Jogando · 62h 25min · 🏆 49/53 · ★ 8": quebra de linha só entre os itens (\u00a0 dentro deles). */
function summary(entry: GroupGameEntry): string {
  return [
    entry.completion
      ? i18n.t(`completionType.${entry.completion.best}`, { ns: "common" })
      : i18n.t(`status.${entry.status}`, { ns: "common" }),
    entry.minutesPlayed > 0 && formatMinutes(entry.minutesPlayed).replace(" ", "\u00a0"),
    entry.achievements &&
      entry.achievements.total > 0 &&
      `🏆\u00a0${entry.achievements.unlocked}/${entry.achievements.total}`,
    entry.rating !== null && `★\u00a0${formatScore(entry.rating, currentLocale())}`,
    entry.gameOfYear.length > 0 &&
      i18n.t("gp.electedGameOfYear", { ns: "library", years: entry.gameOfYear.join(", ") }),
  ]
    .filter(Boolean)
    .join(" · ");
}
