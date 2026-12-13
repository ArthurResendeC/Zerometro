import { describe, expect, test } from "bun:test";
import { legacyRedirect, legacySegments } from "@shared/legacy-routes";

describe("legacyRedirect", () => {
  test.each([
    ["/entrar", "/login"],
    ["/convite/abc123", "/invite/abc123"],
    ["/biblioteca", "/library"],
    ["/adicionar?q=zelda", "/add?q=zelda"],
    ["/previsao", "/forecast"],
    ["/como-avaliamos", "/how-we-rate"],
    ["/loja", "/shop"],
    ["/temas/novo", "/themes/new"],
    ["/temas/neon", "/themes/neon"],
    ["/carteira", "/wallet"],
    ["/estatisticas", "/stats"],
    ["/perfil", "/profile"],
    ["/grupo", "/group"],
    ["/amigo/bia", "/friend/bia"],
    ["/ajustes", "/settings"],
    ["/jogo/1942", "/game/1942"],
    ["/jogo/1942/avaliar", "/game/1942/rate"],
    ["/jogos/7", "/games/7"],
  ])("%s → %s", (from, to) => {
    expect(legacyRedirect(from)).toBe(to);
  });

  test("traduz os parâmetros e os valores de cada página", () => {
    expect(legacyRedirect("/jogo/1942?aba=meu-jogo&secao=sessoes")).toBe(
      "/game/1942?tab=my-game&section=sessions",
    );
    expect(legacyRedirect("/jogo/1942?aba=sessoes")).toBe("/game/1942?tab=my-game");
    expect(legacyRedirect("/ajustes?secao=sincronizacao")).toBe("/settings?section=sync");
    expect(legacyRedirect("/grupo?periodo=ano&por=ofensiva")).toBe("/group?period=year&by=streak");
    expect(legacyRedirect("/amigo/bia?aba=estatisticas&ano=2025&por=nota")).toBe(
      "/friend/bia?tab=stats&year=2025&by=rating",
    );
    expect(legacyRedirect("/biblioteca?status=playing&estado=posjogo&ordem=inicio&dir=asc")).toBe(
      "/library?status=playing&state=postgame&sort=started&dir=asc",
    );
    expect(legacyRedirect("/previsao?meta=main&prazo=2027-01-31&peso=2")).toBe(
      "/forecast?goal=main&deadline=2027-01-31&weight=2",
    );
    expect(legacyRedirect("/temas/novo?base=cartucho&casa=true")).toBe(
      "/themes/new?base=cartucho&house=true",
    );
    expect(legacyRedirect("/jogo/1942/avaliar?rapida=true")).toBe("/game/1942/rate?quick=true");
  });

  test("valores entre aspas (como o roteador grava) também são traduzidos", () => {
    expect(legacyRedirect("/grupo?periodo=%22semana%22")).toBe("/group?period=%22week%22");
  });

  test("/recap mudou só os parâmetros", () => {
    expect(legacyRedirect("/recap?periodo=mes&data=2026-11-03")).toBe(
      "/recap?period=month&date=2026-11-03",
    );
    expect(legacyRedirect("/recap")).toBeNull();
  });

  test("o destino do login também vira o endereço novo", () => {
    const target = encodeURIComponent("/jogo/1942?aba=conquistas");
    expect(legacyRedirect(`/entrar?redirect=${target}`)).toBe(
      `/login?redirect=${encodeURIComponent("/game/1942?tab=achievements")}`,
    );
  });

  test("endereços atuais ficam como estão (sem laço de redirecionamento)", () => {
    for (const path of [
      "/",
      "/library?status=playing",
      "/game/1942?tab=about",
      "/login?redirect=%2Fgame%2F1",
      "/settings?section=account",
      "/recap?period=week",
    ]) {
      expect(legacyRedirect(path)).toBeNull();
    }
  });

  test("parâmetros desconhecidos e nomes do protótipo passam sem mudar", () => {
    expect(legacyRedirect("/jogo/1?constructor=x&aba=toString")).toBe(
      "/game/1?constructor=x&tab=toString",
    );
    expect(legacyRedirect("/constructor")).toBeNull();
  });

  test("todo segmento antigo leva a um endereço novo, que já é o final", () => {
    for (const segment of legacySegments) {
      const target = legacyRedirect(`/${segment}`);
      expect(target).not.toBeNull();
      expect(legacyRedirect(target!)).toBeNull();
    }
  });
});
