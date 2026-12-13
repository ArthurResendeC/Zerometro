import type { ComponentType } from "react";
import {
  GamepadIcon,
  PencilIcon,
  RefreshIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from "@/components/icons";

// As categorias dos Ajustes, na ordem do menu. A chave vai no endereço (?section=social).

export const settingsCategories = [
  "account",
  "social",
  "appearance",
  "game",
  "sync",
  "admin",
] as const;
export type SettingsCategory = (typeof settingsCategories)[number];

// O nome e a explicação de cada uma estão no catálogo `settings` (`category.<chave>`).
export interface SettingsCategoryInfo {
  Icon: ComponentType<{ className?: string }>;
  /** Só aparece para o admin da instância. */
  adminOnly?: boolean;
}

export const settingsCategoryInfo: Record<SettingsCategory, SettingsCategoryInfo> = {
  account: {
    Icon: UserIcon,
  },
  social: {
    Icon: UsersIcon,
  },
  appearance: {
    Icon: PencilIcon,
  },
  game: {
    Icon: GamepadIcon,
  },
  sync: {
    Icon: RefreshIcon,
  },
  admin: {
    Icon: SettingsIcon,
    adminOnly: true,
  },
};

export const DEFAULT_SETTINGS_CATEGORY: SettingsCategory = "account";
