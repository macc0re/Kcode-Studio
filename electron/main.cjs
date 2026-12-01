const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const fs = require("node:fs/promises");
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


ipcMain.handle("kcode:create-project", async (event, input) => {
  const name = String(input && input.name || "").trim();
  const bundleId = String(input && input.bundleId || "").trim();
  const platform = ["iOS", "iPadOS", "macOS"].includes(input && input.platform) ? input.platform : "iOS";
  const interfaceType = ["SwiftUI", "UIKit"].includes(input && input.interface) ? input.interface : "SwiftUI";
  if (!/^[A-Za-z0-9][A-Za-z0-9 _-]{0,59}$/.test(name)) return { error: "Invalid project name." };
  if (!/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(bundleId)) return { error: "Invalid organization identifier." };
  const choice = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: "Choose where to save your project",
    properties: ["openDirectory", "createDirectory"]
  });
  if (choice.canceled || !choice.filePaths[0]) return { canceled: true };
  const projectPath = path.join(choice.filePaths[0], name);
  try {
    await fs.mkdir(projectPath);
    await fs.mkdir(path.join(projectPath, "Sources"));
    const appType = name.replace(/[^A-Za-z0-9]/g, "") || "MyApp";
    const appSource = "import SwiftUI\n\n@main\nstruct " + appType + "App: App {\n    var body: some Scene {\n        WindowGroup { ContentView() }\n    }\n}\n";
    const viewSource = "import SwiftUI\n\nstruct ContentView: View {\n    var body: some View {\n        VStack {\n            Image(systemName: \"swift\").font(.largeTitle)\n            Text(\"Hello, " + name + "!\").font(.title)\n        }.padding()\n    }\n}\n";
    await Promise.all([
      fs.writeFile(path.join(projectPath, "Sources", "App.swift"), appSource, "utf8"),
      fs.writeFile(path.join(projectPath, "Sources", "ContentView.swift"), viewSource, "utf8"),
      fs.writeFile(path.join(projectPath, "KcodeProject.json"), JSON.stringify({ name: name, bundleIdentifier: bundleId, platform: platform, interface: interfaceType, version: "1.0.0" }, null, 2), "utf8"),
      fs.writeFile(path.join(projectPath, "README.md"), "# " + name + "\n\nCreated with Kcode Studio.\n", "utf8"),
      fs.writeFile(path.join(projectPath, ".gitignore"), ".DS_Store\nbuild/\nderivedData/\n", "utf8")
    ]);
    return { path: projectPath };
  } catch (error) {
    await fs.rm(projectPath, { recursive: true, force: true }).catch(() => {});
    return { error: error.code === "EEXIST" ? "A folder with that project name already exists." : "Could not create project: " + error.message };
  }
});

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
      preload: path.join(__dirname, "preload.cjs"),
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
