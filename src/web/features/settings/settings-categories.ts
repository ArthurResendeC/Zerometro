import type { ComponentType } from "react";
import {
  GamepadIcon,
  PencilIcon,
  RefreshIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from "@/components/icons";

// As categorias dos Ajustes, na ordem do menu. A chave vai no endereço (?secao=social).

export const settingsCategories = [
  "conta",
  "social",
  "personalizacao",
  "jogo",
  "sincronizacao",
  "admin",
] as const;
export type SettingsCategory = (typeof settingsCategories)[number];

export interface SettingsCategoryInfo {
  label: string;
  description: string;
  Icon: ComponentType<{ className?: string }>;
  /** Só aparece para o admin da instância. */
  adminOnly?: boolean;
}

export const settingsCategoryInfo: Record<SettingsCategory, SettingsCategoryInfo> = {
  conta: {
    label: "Conta",
    description: "Nome, avatar, senha e os aparelhos conectados.",
    Icon: UserIcon,
  },
  social: {
    label: "Social",
    description: "Aparecer no grupo e o que os amigos veem do seu perfil.",
    Icon: UsersIcon,
  },
  personalizacao: {
    label: "Personalização",
    description: "O tema da interface e os sons.",
    Icon: PencilIcon,
  },
  jogo: {
    label: "Jogo",
    description:
      "Aviso de sessão longa, como a biblioteca aparece e como sai a nota das avaliações.",
    Icon: GamepadIcon,
  },
  sincronizacao: {
    label: "Sincronização",
    description:
      "As contas da Steam e da PlayStation: horas, conquistas, troféus e importação de jogos.",
    Icon: RefreshIcon,
  },
  admin: {
    label: "Administração",
    description:
      "Convites, perfis, o mínimo da ofensiva, a PlayStation do servidor e os temas oficiais.",
    Icon: SettingsIcon,
    adminOnly: true,
  },
};

export const DEFAULT_SETTINGS_CATEGORY: SettingsCategory = "conta";
