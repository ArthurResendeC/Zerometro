// Localiza o executável do Chrome/Chromium já instalado na máquina (sem baixar nenhum navegador).
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const APP_PATHS = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
];
const COMMANDS = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];

// Os Chromium que o Playwright baixou (`bunx playwright-core install chromium`), do mais novo.
const PLAYWRIGHT_CACHES = [
  join(homedir(), "Library", "Caches", "ms-playwright"),
  join(homedir(), ".cache", "ms-playwright"),
];
const PLAYWRIGHT_BINARIES = [
  join(
    "chrome-mac-arm64",
    "Google Chrome for Testing.app",
    "Contents",
    "MacOS",
    "Google Chrome for Testing",
  ),
  join("chrome-mac", "Chromium.app", "Contents", "MacOS", "Chromium"),
  join("chrome-linux64", "chrome"),
  join("chrome-linux", "chrome"),
];

function playwrightChromes(caches = PLAYWRIGHT_CACHES): string[] {
  return caches.flatMap((cache) => {
    let dirs: string[];
    try {
      dirs = readdirSync(cache).filter((name) => name.startsWith("chromium-"));
    } catch {
      return [];
    }
    return dirs
      .toSorted((a, b) => Number(b.slice("chromium-".length)) - Number(a.slice("chromium-".length)))
      .flatMap((dir) => PLAYWRIGHT_BINARIES.map((bin) => join(cache, dir, bin)));
  });
}

/** O executável do Chrome, ou CHROME, ou null quando nenhum está instalado. */
export function findChrome(env: Record<string, string | undefined> = process.env): string | null {
  return (
    [
      env["CHROME"],
      ...APP_PATHS,
      ...COMMANDS.map((name) => Bun.which(name)),
      ...playwrightChromes(),
    ]
      .filter((path): path is string => Boolean(path))
      .find((path) => existsSync(path)) ?? null
  );
}
