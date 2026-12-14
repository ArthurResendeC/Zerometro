// Qual passo a passo de instalação mostrar para cada navegador/plataforma. Função pura (recebe o
// que precisa do `navigator`) para dar para testar com user agents reais. Devolve só a chave do
// caso: o texto de cada uma fica no catálogo `pwa` (ver `install-toast.tsx`).

export type InstallGuideKind =
  | "ios-safari"
  | "ios"
  | "android-firefox"
  | "android"
  | "safari"
  | "firefox"
  | "chrome"
  | "other";

export interface BrowserInfo {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
}

export function getInstallGuide({ userAgent, platform, maxTouchPoints }: BrowserInfo): {
  kind: InstallGuideKind;
} {
  // iPad com iPadOS 13+ se apresenta como Mac; o que entrega é ter tela de toque.
  const isIos =
    /iPad|iPhone|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
  const isAndroid = /Android/i.test(userAgent);
  const isFirefox = /Firefox|FxiOS/i.test(userAgent);
  const isEdge = /Edg(e|A|iOS)?\//i.test(userAgent);
  const isChrome = /Chrome|CriOS/i.test(userAgent) && !isEdge && !isFirefox;
  const isSafari = /Safari/i.test(userAgent) && !/Chrome|CriOS|FxiOS|Edg/i.test(userAgent);

  if (isIos) return { kind: isSafari ? "ios-safari" : "ios" };
  if (isAndroid) return { kind: isFirefox ? "android-firefox" : "android" };
  if (isSafari) return { kind: "safari" };
  if (isFirefox) return { kind: "firefox" };
  if (isChrome || isEdge) return { kind: "chrome" };
  return { kind: "other" };
}

/** Já está aberto como app instalado (janela própria ou tela cheia do iOS). */
export function isRunningAsApp() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
