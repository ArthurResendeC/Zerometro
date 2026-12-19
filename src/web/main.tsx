import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PERSIST_MAX_AGE_MS, restorePersistedQueries } from "@/features/offline/query-persistence";
import { initOutboxSync } from "@/features/offline/sync";
import { listenForInstallPrompt } from "@/features/pwa/install-prompt";
import { registerServiceWorker } from "@/features/pwa/service-worker";
import { ApiError } from "@/lib/api";
import { authKeys } from "@/lib/auth";
import { fluidNavigation } from "@/lib/motion";
import { releaseCoverUnlessOpening } from "@/features/game/cover-transition";
import { legacyRedirect } from "@shared/legacy-routes";
import { routeTree } from "./routeTree.gen";

/** Sessão expirou ou foi revogada (ex.: saiu da lista de convidados): volta para o login. */
function onUnauthorized(error: Error) {
  if (!(error instanceof ApiError) || error.status !== 401) return;
  queryClient.setQueryData(authKeys.session, null);
  if (router.state.location.pathname !== "/login") {
    void router.navigate({ to: "/login", search: { redirect: router.state.location.href } });
  }
}

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: onUnauthorized }),
  mutationCache: new MutationCache({ onError: onUnauthorized }),
  defaultOptions: {
    queries: {
      // 401 não melhora tentando de novo.
      retry: (count, error) => !(error instanceof ApiError && error.status === 401) && count < 3,
      // O cache vai para o IndexedDB (app offline): precisa durar tanto quanto o guardado.
      gcTime: PERSIST_MAX_AGE_MS,
    },
  },
});

// Endereço antigo, em português (/jogo/123?aba=sobre): o servidor já responde 301, mas o app
// guardado pelo service worker abre sem passar por ele (offline) e /recap só mudou os parâmetros.
const legacy = legacyRedirect(location.pathname + location.search);
if (legacy) history.replaceState(history.state, "", legacy + location.hash);

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  // O Query já cuida do cache; o loader do Router só dispara o fetch.
  defaultPreloadStaleTime: 0,
  // Voltar (o botão do app ou o do navegador) devolve a página à rolagem em que estava; abrir uma
  // tela nova começa do topo. A restauração acontece dentro da troca de tela, antes do snapshot
  // da tela nova, então o fade da volta já mostra a página onde ela estava.
  scrollRestoration: true,
});

// Troca de tela com View Transitions só quando o tema (ou o ajuste) pede e o caminho muda: trocar
// de aba ou de filtro (só a busca) não anima. A primeira carga também não. O router lê a opção
// na hora de trocar, e este evento vem antes.
// A capa do jogo só voa na ida (card → página do jogo); qualquer outra troca é só o fade.
router.subscribe("onBeforeNavigate", ({ fromLocation, pathChanged }) => {
  router.options.defaultViewTransition = !!fromLocation && pathChanged && fluidNavigation();
  releaseCoverUnlessOpening();
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Antes do render: o login e os dados da última visita vêm do cache guardado quando não há rede.
await restorePersistedQueries(queryClient);

/**
 * Trocar de idioma remonta as telas: assim até o que só formata (datas, números) fora de um
 * `useTranslation` sai no idioma novo. É raro (a pessoa escolhe nos Ajustes), e o cache do Query fica.
 */
function LocalizedApp() {
  const { i18n } = useTranslation();
  return <RouterProvider key={i18n.language} router={router} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <LocalizedApp />
    </QueryClientProvider>
  </StrictMode>,
);

initOutboxSync(queryClient);
listenForInstallPrompt();
registerServiceWorker();
