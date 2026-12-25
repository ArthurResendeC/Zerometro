import type { QueryClient } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  createRootRouteWithContext,
  redirect,
  useLocation,
} from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { HeaderNav } from "@/components/header-nav";
import { TimerIcon } from "@/components/icons";
import { LogSessionDialog } from "@/components/log-session-dialog";
import { SessionNoteDialog } from "@/components/session-note-dialog";
import { StartSessionButton } from "@/components/start-session-dialog";
import { TimerBar } from "@/components/timer";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { SoundToggle } from "@/features/audio/sound-toggle";
import { OfflineBanner } from "@/features/offline/offline-banner";
import { PendingIndicator } from "@/features/offline/pending-indicator";
import { InstallAppToast } from "@/features/pwa/install-toast";
import { AppUpdateToast } from "@/features/pwa/update-toast";
import { useSteamAutoSync } from "@/features/steam/use-steam-auto-sync";
import { ProfileAvatar } from "@/features/profile/avatars";
import type { AuthSession } from "@/lib/auth";
import { ThemeSync } from "@/features/theme/theme-sync";
import { ThemeEffects } from "@/features/theme-effects/theme-effects";
import { LocaleSync } from "@/features/settings/locale-sync";
import { CoinBalance } from "@/features/wallet/coin-balance";
import { PreviewBar } from "@/features/shop/preview-bar";
import { SaleToasts } from "@/features/theme-editor/sale-toasts";
import { sessionQuery } from "@/lib/auth";
import { useLogSessionDialog } from "@/features/sessions/log-session-dialog-store";

const LOGIN_PATH = "/login";
/** Abrem sem login: a tela de entrar e os links de convite (ou de senha nova). */
const isPublicPath = (pathname: string) =>
  pathname === LOGIN_PATH || pathname.startsWith("/invite/");

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Tudo exige login, menos a tela de login e os convites.
  beforeLoad: async ({ context, location }) => {
    // Sem rede e sem sessão guardada no aparelho, não há como saber: vai para o login.
    const session = await context.queryClient.ensureQueryData(sessionQuery()).catch(() => null);
    const onLogin = location.pathname === LOGIN_PATH;
    if (!session && !isPublicPath(location.pathname)) {
      throw redirect({ to: LOGIN_PATH, search: { redirect: location.href } });
    }
    // Já entrou: a tela de login leva ao início.
    if (session && onLogin) throw redirect({ to: "/" });
    return { session };
  },
  component: RootLayout,
  notFoundComponent: NotFound,
});

function NotFound() {
  const { t } = useTranslation("shell");
  return <p className="text-muted-foreground">{t("notFound")}</p>;
}

function RootLayout() {
  const { session } = Route.useRouteContext();
  const pathname = useLocation({ select: (l) => l.pathname });

  if (isPublicPath(pathname) || !session) {
    return (
      <>
        <Outlet />
        <Toaster position="bottom-center" />
      </>
    );
  }

  return <SignedInLayout session={session} />;
}

/** O app depois de entrar: menu, timer, diálogos e a sincronização automática com a Steam. */
function SignedInLayout({ session: initial }: { session: AuthSession }) {
  // Do cache: mudar o nome ou o avatar nos ajustes já aparece aqui.
  const session = useQuery({ ...sessionQuery(), initialData: initial }).data ?? initial;
  const userId = session.userId;
  const openLogSession = useLogSessionDialog((state) => state.openNew);
  const { t } = useTranslation("shell");
  useSteamAutoSync();

  return (
    <div className="min-h-dvh">
      <ThemeSync />
      <LocaleSync />
      <SaleToasts />
      <header className="sticky top-0 z-40 border-b-(length:--rule-thick) border-border bg-background">
        <nav className="mx-auto flex max-w-6xl items-center px-4 py-2 max-sm:px-3 sm:gap-2">
          <Link
            to="/"
            className="mr-0.5 font-pixel text-(length:--display-sm) whitespace-nowrap max-xs:text-(length:--display-xs) sm:mr-4 sm:text-(length:--display-md)"
          >
            Zer<span className="text-primary">ô</span>metro
          </Link>
          <HeaderNav />
          <div className="ml-auto flex items-center">
            <PendingIndicator
              userId={userId}
              className="max-sm:h-8 max-sm:gap-0.5 max-sm:px-0.5 sm:mr-1"
            />
            <SoundToggle className="max-sm:size-8 sm:mr-2" />
            <CoinBalance className="max-sm:hidden sm:mr-1" />
            <Link
              to="/settings"
              aria-label={t("header.settings", { name: session.name })}
              title={session.name}
              className="group mr-1 flex size-9 items-center justify-center max-sm:mr-0.5 max-sm:size-8 sm:mr-3"
            >
              <ProfileAvatar
                avatar={session.avatar}
                className="size-8 group-hover:frame-ring group-hover:frame-ring-foreground group-aria-[current=page]:frame-ring group-aria-[current=page]:frame-ring-primary"
              />
            </Link>
            {/* No celular, botões mais estreitos e a sombra do último no respiro do menu: senão
                o menu passa da tela abaixo de ~400px. */}
            <StartSessionButton className="max-xl:px-2.5 max-sm:mr-1.5 max-sm:px-2" />
            <Button
              size="sm"
              onClick={() => openLogSession()}
              aria-label={t("header.logSession")}
              className="max-xl:px-2.5 max-sm:mr-0 max-sm:px-2"
            >
              <TimerIcon />
              <span className="hidden xl:inline">{t("header.logSession")}</span>
            </Button>
          </div>
        </nav>
        <TimerBar />
        <OfflineBanner />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <Outlet />
      </main>
      <PreviewBar />
      <ThemeEffects />
      <LogSessionDialog />
      <SessionNoteDialog />
      <Toaster position="bottom-right" />
      <InstallAppToast />
      <AppUpdateToast />
    </div>
  );
}
