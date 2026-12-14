import type { Messages } from "@shared/i18n/types";
import type { pwa as ptBR } from "../pt-BR/pwa";

export const pwa = {
  "install.dismiss": "Close install suggestion",
  "install.button": "Install",
  "install.later": "Not now",

  "update.title": "New version of Zerômetro",
  "update.description": "Refresh to see the latest changes.",
  "update.button": "Refresh",
  "update.later": "Later",

  "guide.iosTitle": "Zerômetro on the Home Screen",
  "guide.iosDescription": "Open it as an app, full screen, straight from the flame icon.",
  "guide.iosSafariSteps": "Tap Share and choose Add to Home Screen.",
  "guide.iosSteps":
    "Tap Share and look for Add to Home Screen. If the option doesn't show up, open this page in Safari.",
  "guide.installTitle": "Install Zerômetro",
  "guide.androidDescription": "Open it as an app, straight from your home screen.",
  "guide.androidFirefoxSteps": "In the Firefox menu, tap Install or Add to home screen.",
  "guide.androidSteps": "Tap Install or, in the browser menu, choose Install app.",
  "guide.safariTitle": "Zerômetro in the Dock",
  "guide.safariDescription": "Use it as a separate app on your Mac, in its own window.",
  "guide.safariSteps": "In Safari, go to File > Add to Dock (or Share > Add to Dock).",
  "guide.firefoxDescription": "Use it as a separate app, in its own window.",
  "guide.firefoxSteps":
    "Firefox on the computer doesn't always offer installing. If it doesn't show up in the menu, open this page in Chrome, Edge or Safari.",
  "guide.chromeDescription": "Use it as a separate app, in its own window with a taskbar shortcut.",
  "guide.chromeSteps": "Click Install or the install icon in the address bar.",
  "guide.otherDescription": "Use it as a separate app, straight from your system.",
  "guide.otherSteps": "Look for Install app or Add to home screen in the browser menu.",
} as const satisfies Messages<typeof ptBR>;
