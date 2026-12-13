import { GamepadIcon, ListIcon, TrophyIcon } from "@/components/icons";
import { type QueryTab, QueryTabs } from "@/components/query-tabs";

export const gameTabs = ["about", "my-game", "achievements"] as const;
export type GameTab = (typeof gameTabs)[number];

// Trocar de aba limpa a subtela de "Meu jogo" (?section=).
const searchOf = (tab: GameTab) => ({ tab, section: undefined });

const tabs: QueryTab<GameTab>[] = [
  {
    value: "about",
    search: searchOf("about"),
    label: "Sobre o jogo",
    short: "Sobre",
    Icon: ListIcon,
  },
  { value: "my-game", search: searchOf("my-game"), label: "Meu jogo", Icon: GamepadIcon },
  {
    value: "achievements",
    search: searchOf("achievements"),
    label: "Conquistas",
    Icon: TrophyIcon,
  },
];

/** Subtelas de "Meu jogo": o dia a dia primeiro; os detalhes, que mudam pouco, à parte. */
export const sessionSections = ["progress", "sessions", "details"] as const;
export type SessionSection = (typeof sessionSections)[number];

/** Alternância das abas da página do jogo. */
export function TabToggle({ tab }: { tab: GameTab }) {
  return <QueryTabs label="Ver" tabs={tabs} value={tab} />;
}
