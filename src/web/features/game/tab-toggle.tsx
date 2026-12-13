import { useTranslation } from "react-i18next";
import { GamepadIcon, ListIcon, TrophyIcon } from "@/components/icons";
import { type QueryTab, QueryTabs } from "@/components/query-tabs";

export const gameTabs = ["about", "my-game", "achievements"] as const;
export type GameTab = (typeof gameTabs)[number];

// Trocar de aba limpa a subtela de "Meu jogo" (?section=).
const searchOf = (tab: GameTab) => ({ tab, section: undefined });

/** Subtelas de "Meu jogo": o dia a dia primeiro; os detalhes, que mudam pouco, à parte. */
export const sessionSections = ["progress", "sessions", "details"] as const;
export type SessionSection = (typeof sessionSections)[number];

/** Alternância das abas da página do jogo. */
export function TabToggle({ tab }: { tab: GameTab }) {
  const { t } = useTranslation("game");
  const tabs: QueryTab<GameTab>[] = [
    {
      value: "about",
      search: searchOf("about"),
      label: t("tab.about"),
      short: t("tab.aboutShort"),
      Icon: ListIcon,
    },
    { value: "my-game", search: searchOf("my-game"), label: t("tab.myGame"), Icon: GamepadIcon },
    {
      value: "achievements",
      search: searchOf("achievements"),
      label: t("tab.achievements"),
      Icon: TrophyIcon,
    },
  ];
  return <QueryTabs label={t("tab.label")} tabs={tabs} value={tab} />;
}
