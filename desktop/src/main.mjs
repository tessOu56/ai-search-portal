import path from "node:path";
import { fileURLToPath } from "node:url";

import { app, BrowserWindow, shell } from "electron";

import {
  buildDesktopAllowedOrigins,
  isDesktopNavigationAllowed,
} from "../../config/desktop-allowlist.mjs";
import { PORTAL_APP_URL } from "../../config/deployment-urls.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const allowedOrigins = buildDesktopAllowedOrigins(
  process.env.PORTAL_APP_URL?.trim() || PORTAL_APP_URL
);
const startUrl = process.env.PORTAL_APP_URL?.trim() || PORTAL_APP_URL;

function offlinePath() {
  return path.join(__dirname, "offline.html");
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isDesktopNavigationAllowed(url, allowedOrigins)) {
      return { action: "allow" };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (!isDesktopNavigationAllowed(url, allowedOrigins)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  win.loadURL(startUrl).catch(() => {
    win.loadFile(offlinePath());
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});