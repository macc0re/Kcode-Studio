const { app, BrowserWindow } = require("electron");
const path = require("node:path");

function createWindow() {
  const isMac = process.platform === "darwin";
  const isWindows = process.platform === "win32";

  const window = new BrowserWindow({
    width: 1080,
    height: 650,
    minWidth: 760,
    minHeight: 520,
    show: false,
    title: "Kcode Studio",
    backgroundColor: (isMac || isWindows) ? "#00000000" : "#29292D",
    ...(isWindows ? {
      icon: path.join(__dirname, "..", "build", "icon.ico"),
      backgroundMaterial: "acrylic",
      roundedCorners: true
    } : {}),
    ...(isMac ? {
      transparent: true,
      vibrancy: "under-window",
      visualEffectState: "active",
      roundedCorners: true
    } : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Apply Windows 11 Acrylic before the first renderer frame.
  // The Welcome CSS reveals this native material only in the Recent Projects pane.
  if (isWindows && typeof window.setBackgroundMaterial === "function") {
    window.setBackgroundMaterial("acrylic");
  }

  // Wait for the renderer's first completed frame before exposing the window.
  // This avoids showing the uncomposited fallback background on first launch.
  window.once("ready-to-show", () => {
    if (isWindows && !window.isDestroyed() && typeof window.setBackgroundMaterial === "function") {
      window.setBackgroundMaterial("acrylic");
    }
    if (isMac && !window.isDestroyed()) {
      window.setBackgroundColor("#00000000");
      window.setVibrancy("under-window");
      window.setVisualEffectState("active");
    }
    if (!window.isDestroyed()) window.show();
  });

  if (!app.isPackaged) {
    window.loadURL("http://localhost:5173");
  } else {
    window.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  return window;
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
