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


const { promisify } = require("node:util");
const execFileAsync = promisify(execFile);
const MAX_FILE_BYTES = 1024 * 1024;
const ignoredDirectories = new Set([".git", "node_modules", ".build", "DerivedData", "dist", "release"]);

function projectRoot(value) {
  if (!value || typeof value !== "string") throw new Error("No project is open.");
  return path.resolve(value);
}
function inside(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}
async function safeProjectPath(rootValue, relativeValue) {
  const root = await fs.realpath(projectRoot(rootValue));
  const candidate = path.resolve(root, String(relativeValue || ""));
  if (!inside(root, candidate)) throw new Error("Path is outside the project.");
  const parent = await fs.realpath(path.dirname(candidate)).catch(() => null);
  if (parent && !inside(root, parent)) throw new Error("Path is outside the project.");
  return { root, candidate };
}
async function git(project, args, options = {}) {
  try {
    const result = await execFileAsync("git", args, {
      cwd: projectRoot(project), windowsHide: true, timeout: options.timeout || 120000,
      maxBuffer: 4 * 1024 * 1024, encoding: "utf8"
    });
    return { stdout: result.stdout || "", stderr: result.stderr || "" };
  } catch (error) {
    if (error.code === "ENOENT") throw new Error("Git was not found. Install Git for Windows and restart Kcode Studio.");
    throw new Error((error.stderr || error.message || "Git command failed").trim());
  }
}
async function addRecentProject(projectPath) {
  const file = path.join(app.getPath("userData"), "recent-projects.json");
  let recent = [];
  try { recent = JSON.parse(await fs.readFile(file, "utf8")); } catch {}
  recent = [projectPath, ...recent.filter(item => item !== projectPath)].slice(0, 12);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(recent, null, 2), "utf8");
}
async function getRecentProjects() {
  const file = path.join(app.getPath("userData"), "recent-projects.json");
  try {
    const items = JSON.parse(await fs.readFile(file, "utf8"));
    const valid = [];
    for (const item of items) {
      try { const stat = await fs.stat(item); if (stat.isDirectory()) valid.push(item); } catch {}
    }
    return valid;
  } catch { return []; }
}
ipcMain.handle("kcode:open-project", async (event) => {
  const choice = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: "Open Existing Project", properties: ["openDirectory"]
  });
  if (choice.canceled || !choice.filePaths[0]) return { canceled: true };
  const selected = await fs.realpath(choice.filePaths[0]);
  await addRecentProject(selected);
  return { path: selected };
});
ipcMain.handle("kcode:get-recent-projects", async () => getRecentProjects());
ipcMain.handle("kcode:clone-repository", async (event, input) => {
  const url = String(input && input.url || "").trim();
  if (!/^https:\/\/(github\.com|www\.github\.com)\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?$/.test(url) &&
      !/^git@github\.com:[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?$/.test(url)) {
    return { error: "Enter a valid GitHub HTTPS or SSH repository URL." };
  }
  const choice = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: "Choose a destination for the repository", properties: ["openDirectory", "createDirectory"]
  });
  if (choice.canceled || !choice.filePaths[0]) return { canceled: true };
  const repoName = url.split(/[/:]/).pop().replace(/\.git$/, "");
  const destination = path.join(choice.filePaths[0], repoName);
  try {
    await execFileAsync("git", ["clone", "--", url, destination], {
      windowsHide: true, timeout: 600000, maxBuffer: 8 * 1024 * 1024, encoding: "utf8"
    });
    await addRecentProject(destination);
    return { path: destination };
  } catch (error) {
    if (error.code === "ENOENT") return { error: "Git was not found. Install Git for Windows and restart Kcode Studio." };
    return { error: (error.stderr || error.message || "Clone failed").trim() };
  }
});
ipcMain.handle("kcode:list-files", async (_event, input) => {
  const root = await fs.realpath(projectRoot(input && input.projectPath));
  const output = [];
  async function walk(folder, prefix = "") {
    const entries = await fs.readdir(folder, { withFileTypes: true });
    entries.sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
      const relative = prefix ? path.posix.join(prefix, entry.name) : entry.name;
      output.push({ name: entry.name, path: relative, directory: entry.isDirectory() });
      if (entry.isDirectory() && output.length < 1500) await walk(path.join(folder, entry.name), relative);
      if (output.length >= 1500) return;
    }
  }
  await walk(root);
  return output;
});
ipcMain.handle("kcode:read-file", async (_event, input) => {
  const { candidate } = await safeProjectPath(input && input.projectPath, input && input.filePath);
  const stat = await fs.stat(candidate);
  if (!stat.isFile()) throw new Error("The selected path is not a file.");
  if (stat.size > MAX_FILE_BYTES) throw new Error("This file is larger than the 1 MB editor limit.");
  return { content: await fs.readFile(candidate, "utf8") };
});
ipcMain.handle("kcode:write-file", async (_event, input) => {
  const { candidate } = await safeProjectPath(input && input.projectPath, input && input.filePath);
  if (Buffer.byteLength(String(input && input.content || ""), "utf8") > MAX_FILE_BYTES) throw new Error("This file exceeds the 1 MB editor limit.");
  const stat = await fs.stat(candidate);
  if (!stat.isFile()) throw new Error("The selected path is not a file.");
  await fs.writeFile(candidate, String(input.content || ""), "utf8");
  return { saved: true };
});
ipcMain.handle("kcode:git", async (_event, input) => {
  const project = projectRoot(input && input.projectPath);
  const action = String(input && input.action || "status");
  if (action === "status") {
    const result = await git(project, ["status", "--short", "--branch"]);
    const branch = (await git(project, ["branch", "--show-current"])).stdout.trim() || "HEAD";
    return { branch, status: result.stdout };
  }
  if (action === "fetch") { await git(project, ["fetch", "--all", "--prune"], { timeout: 600000 }); return { message: "Fetch completed." }; }
  if (action === "pull") { await git(project, ["pull", "--ff-only"], { timeout: 600000 }); return { message: "Pull completed." }; }
  if (action === "push") { await git(project, ["push"], { timeout: 600000 }); return { message: "Push completed." }; }
  if (action === "commit") {
    const message = String(input && input.message || "").trim();
    if (!message) throw new Error("Enter a commit message.");
    await git(project, ["add", "-A"]);
    await git(project, ["commit", "-m", message]);
    return { message: "Commit created." };
  }
  throw new Error("Unsupported Git action.");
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
