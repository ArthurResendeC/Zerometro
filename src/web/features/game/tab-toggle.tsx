import { GamepadIcon, ListIcon, TrophyIcon } from "@/components/icons";
import { type QueryTab, QueryTabs } from "@/components/query-tabs";

export const gameTabs = ["sobre", "meu-jogo", "conquistas"] as const;
export type GameTab = (typeof gameTabs)[number];

// Trocar de aba limpa a subtela de "Meu jogo" (?secao=).
const searchOf = (aba: GameTab) => ({ aba, secao: undefined });

const tabs: QueryTab<GameTab>[] = [
  {
    value: "sobre",
    search: searchOf("sobre"),
    label: "Sobre o jogo",
    short: "Sobre",
    Icon: ListIcon,
  },
  { value: "meu-jogo", search: searchOf("meu-jogo"), label: "Meu jogo", Icon: GamepadIcon },
  { value: "conquistas", search: searchOf("conquistas"), label: "Conquistas", Icon: TrophyIcon },
];

/** Subtelas de "Meu jogo": o dia a dia primeiro; os detalhes, que mudam pouco, à parte. */
export const sessionSections = ["progresso", "sessoes", "detalhes"] as const;
export type SessionSection = (typeof sessionSections)[number];

/** Alternância das abas da página do jogo. */
export function TabToggle({ tab }: { tab: GameTab }) {
  return <QueryTabs label="Ver" tabs={tabs} value={tab} />;
}
