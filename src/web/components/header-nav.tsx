import { Link } from "@tanstack/react-router";
import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { ChartIcon, HourglassIcon, ListIcon, UserIcon, UsersIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * Como os links do menu aparecem:
 * - `compact`: só o ícone, em qualquer tela (o nome fica no title e no aria-label);
 * - `labeled`: ícone nas janelas estreitas e o nome por extenso a partir de lg.
 */
export type HeaderNavVariant = "compact" | "labeled";

/** A escolha do app inteiro: troque aqui para voltar aos nomes por extenso no PC. */
const HEADER_NAV_VARIANT: HeaderNavVariant = "compact";

type NavPath = "/library" | "/forecast" | "/stats" | "/profile" | "/group";
type NavKey =
  | "nav.library"
  | "nav.forecast"
  | "nav.forecastTitle"
  | "nav.stats"
  | "nav.profile"
  | "nav.profileTitle"
  | "nav.group";

const links: {
  to: NavPath;
  label: NavKey;
  title?: NavKey;
  Icon: ComponentType<{ className?: string }>;
  /** Classes a mais no link (ex.: esconder em telas muito estreitas). */
  className?: string;
}[] = [
  { to: "/library", label: "nav.library", Icon: ListIcon },
  // Abaixo de 400px o menu não cabe com ela: lá, o card da previsão no Início leva até a página.
  {
    to: "/forecast",
    label: "nav.forecast",
    title: "nav.forecastTitle",
    Icon: HourglassIcon,
    className: "max-xs:hidden",
  },
  { to: "/stats", label: "nav.stats", Icon: ChartIcon },
  { to: "/profile", label: "nav.profile", title: "nav.profileTitle", Icon: UserIcon },
  { to: "/group", label: "nav.group", Icon: UsersIcon },
];

// menu-cursor: o ▶ piscando aparece no hover e no link da página atual (aria-current); com só o
// ícone ele some. A fonte pixel é larga: por extenso, o menu só cabe a partir de lg. Abaixo disso
// vira ícone, senão o cabeçalho estoura a janela e cria scroll lateral.
const baseClass =
  "menu-cursor py-2 display-xs text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:text-foreground";
const variantClass: Record<HeaderNavVariant, { link: string; icon?: string }> = {
  compact: { link: "px-2 before:hidden max-sm:px-0.5 max-xs:px-0" },
  labeled: {
    link: "pr-2 max-lg:px-1 max-sm:px-0.5 max-xs:px-0 max-lg:before:hidden",
    icon: "lg:hidden",
  },
};

/** Os links das seções no cabeçalho (o logo já leva ao início). */
export function HeaderNav({ variant = HEADER_NAV_VARIANT }: { variant?: HeaderNavVariant }) {
  const { t } = useTranslation("shell");
  const style = variantClass[variant];
  return (
    <>
      {/* Por extenso e com espaço sobrando (2xl), o Início também aparece. */}
      {variant === "labeled" && (
        <Link
          to="/"
          className={cn(baseClass, style.link, "hidden 2xl:inline")}
          activeProps={{ className: "text-foreground" }}
          activeOptions={{ exact: true }}
        >
          {t("nav.home")}
        </Link>
      )}
      {links.map(({ to, label, title = label, Icon, className }) => (
        <Link
          key={to}
          to={to}
          className={cn(baseClass, style.link, className)}
          activeProps={{ className: "text-foreground" }}
          aria-label={t(title)}
          title={variant === "compact" ? t(title) : undefined}
        >
          <Icon className={style.icon} />
          {variant === "labeled" && <span className="max-lg:hidden">{t(label)}</span>}
        </Link>
      ))}
    </>
  );
}
