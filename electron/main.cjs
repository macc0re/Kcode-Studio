const { app, BrowserWindow } = require("electron");
const path = require("node:path");

function createWindow() {
  const window = new BrowserWindow({
    width: 1080,
    height: 650,
    minWidth: 760,
    minHeight: 520,
    backgroundColor: "#171719",
    ...(process.platform === "darwin" ? { vibrancy: "under-window", visualEffectState: "active", backgroundColor: "#00000000" } : {}),
    ...(process.platform === "win32" ? { backgroundMaterial: "acrylic", backgroundColor: "#00000000" } : {}),
    title: "Kcode Studio",
    ...(process.platform === "win32" ? { icon: path.join(__dirname, "..", "build", "icon.ico") } : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (!app.isPackaged) {
    window.loadURL("http://localhost:5173");
  } else {
    window.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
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
