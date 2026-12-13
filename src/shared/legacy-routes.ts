// Endereços antigos do site, de quando as rotas eram em português (/jogo/123?aba=sobre). Eles
// continuam valendo: o servidor responde 301 para o endereço novo e o app, ao abrir (inclusive
// offline, pelo service worker), troca o endereço antes de montar o roteador. Favoritos, links de
// convite já enviados, atalhos da PWA e a extensão do Raycast instalada pelo código não quebram.

/** Primeiro segmento antigo → novo. `/recap` não mudou de nome, só os parâmetros. */
const SEGMENTS: Record<string, string> = {
  entrar: "login",
  convite: "invite",
  biblioteca: "library",
  adicionar: "add",
  previsao: "forecast",
  "como-avaliamos": "how-we-rate",
  loja: "shop",
  temas: "themes",
  carteira: "wallet",
  estatisticas: "stats",
  perfil: "profile",
  grupo: "group",
  amigo: "friend",
  ajustes: "settings",
  jogo: "game",
  jogos: "games",
};

/** Os primeiros segmentos antigos, para o servidor registrar o 301 de cada um. */
export const legacySegments = Object.keys(SEGMENTS);

interface ParamRule {
  key: string;
  values?: Record<string, string>;
}

const PROFILE_SORT = { horas: "hours", zerados: "finished", nota: "rating" };

/** Parâmetros antigos de cada página (pelo endereço novo, sem o id). */
const PARAMS: Record<string, Record<string, ParamRule>> = {
  "/settings": {
    secao: {
      key: "section",
      values: {
        conta: "account",
        personalizacao: "appearance",
        jogo: "game",
        sincronizacao: "sync",
      },
    },
  },
  "/game/:id": {
    aba: {
      key: "tab",
      values: {
        sobre: "about",
        "meu-jogo": "my-game",
        sessoes: "my-game",
        conquistas: "achievements",
      },
    },
    secao: {
      key: "section",
      values: { progresso: "progress", sessoes: "sessions", detalhes: "details" },
    },
  },
  "/game/:id/rate": { rapida: { key: "quick" } },
  "/group": {
    periodo: {
      key: "period",
      values: { semana: "week", mes: "month", ano: "year", sempre: "all" },
    },
    por: {
      key: "by",
      values: {
        horas: "hours",
        zerados: "finished",
        conquistas: "achievements",
        ofensiva: "streak",
      },
    },
  },
  "/friend/:id": {
    aba: { key: "tab", values: { resumo: "summary", estatisticas: "stats", perfil: "profile" } },
    ano: { key: "year" },
    por: { key: "by", values: PROFILE_SORT },
  },
  "/profile": { por: { key: "by", values: PROFILE_SORT } },
  "/themes/new": { casa: { key: "house" } },
  "/library": {
    estado: { key: "state", values: { posjogo: "postgame" } },
    ordem: { key: "sort", values: { ultima: "last-session", inicio: "started", nota: "rating" } },
  },
  "/forecast": {
    incluir: { key: "include" },
    meta: { key: "goal" },
    prazo: { key: "deadline" },
    peso: { key: "weight" },
  },
  "/stats": { ano: { key: "year" } },
  "/recap": {
    periodo: { key: "period", values: { semana: "week", mes: "month" } },
    data: { key: "date" },
  },
};

/** Busca só nas chaves do próprio objeto (`?constructor=` não pode achar o do protótipo). */
function own<T>(record: Record<string, T> | undefined, key: string): T | undefined {
  return record && Object.hasOwn(record, key) ? record[key] : undefined;
}

function translatePath(pathname: string): string {
  const segments = pathname.split("/");
  const first = segments[1] ?? "";
  const segment = own(SEGMENTS, first);
  if (!segment) return pathname;
  segments[1] = segment;
  if (first === "jogo" && segments[3] === "avaliar") segments[3] = "rate";
  if (first === "temas" && segments[2] === "novo") segments[2] = "new";
  return segments.join("/");
}

/** A página do endereço novo, no formato das chaves de `PARAMS` (`/game/123/rate` → `/game/:id/rate`). */
function pageOf(pathname: string): string {
  const segments = pathname.replace(/\/+$/, "").split("/");
  if (segments[1] === "game" || segments[1] === "friend") {
    if (segments[2]) segments[2] = ":id";
  }
  return segments.join("/") || "/";
}

/** Os parâmetros traduzidos, ou `null` se nenhum era antigo. */
function translateSearch(page: string, search: URLSearchParams): URLSearchParams | null {
  const rules = own(PARAMS, page);
  const next = new URLSearchParams();
  let changed = false;
  for (const [key, value] of search) {
    const rule = own(rules, key);
    const redirect = key === "redirect" && page === "/login" ? legacyRedirect(value) : null;
    if (redirect) {
      changed = true;
      next.append(key, redirect);
    } else if (rule) {
      changed = true;
      // O roteador guarda texto entre aspas quando ele parece JSON ("2025"); o valor é comparado sem elas.
      const bare = value.replace(/^"(.*)"$/, "$1");
      const translated = own(rule.values, bare);
      next.append(rule.key, translated === undefined ? value : value.replace(bare, translated));
    } else {
      next.append(key, value);
    }
  }
  return changed ? next : null;
}

/**
 * O endereço novo (caminho + busca) para um endereço antigo, ou `null` se ele já é o atual.
 * Ex.: `/jogo/1942?aba=meu-jogo` → `/game/1942?tab=my-game`.
 */
export function legacyRedirect(pathAndSearch: string): string | null {
  const url = new URL(pathAndSearch, "http://legacy.invalid");
  const pathname = translatePath(url.pathname);
  const params = translateSearch(pageOf(pathname), url.searchParams);
  if (pathname === url.pathname && !params) return null;
  const search = params ? (params.size > 0 ? `?${params}` : "") : url.search;
  return pathname + search;
}
