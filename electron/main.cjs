const { app, BrowserWindow } = require("electron");
const path = require("node:path");
const { execFile } = require("node:child_process");

// Ensure the shell, Dock, taskbar and native app menus identify the app by its product name.
app.setName("Kcode Studio");
app.setAppUserModelId("com.mac.core.kcodestudio");

function applyWindowsRoundedCorners(window) {
  if (process.platform !== "win32" || window.isDestroyed()) return Promise.resolve(false);

  const handle = window.getNativeWindowHandle();
  const hwnd = handle.length >= 8 ? handle.readBigUInt64LE(0).toString() : handle.readUInt32LE(0).toString();
  const command = [
    "Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public static class KcodeDwm { [DllImport(\"dwmapi.dll\")] public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size); }'",
    "$hwnd = [IntPtr]::new([Int64]${HWND})",
    "$preference = 2",
    "$result = [KcodeDwm]::DwmSetWindowAttribute($hwnd, 33, [ref]$preference, 4)",
    "if ($result -ne 0) { exit 1 }"
  ].join("; ");

  return new Promise((resolve) => {
    execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", command.replace("${HWND}", hwnd)], { windowsHide: true, timeout: 5000 }, (error) => {
      if (error) {
        console.warn("[Kcode] Windows rounded-corner request failed:", error.message);
        resolve(false);
        return;
      }
      resolve(true);
    });
  });
}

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
      backgroundMaterial: "acrylic"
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
  window.once("ready-to-show", async () => {
    if (isWindows && !window.isDestroyed()) {
      if (typeof window.setBackgroundMaterial === "function") window.setBackgroundMaterial("acrylic");
      await applyWindowsRoundedCorners(window);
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
