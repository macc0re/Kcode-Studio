const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("kcode", {
  createProject: (input) => ipcRenderer.invoke("kcode:create-project", input),
  openProject: () => ipcRenderer.invoke("kcode:open-project"),
  cloneRepository: (input) => ipcRenderer.invoke("kcode:clone-repository", input),
  getRecentProjects: () => ipcRenderer.invoke("kcode:get-recent-projects"),
  listFiles: (input) => ipcRenderer.invoke("kcode:list-files", input),
  readFile: (input) => ipcRenderer.invoke("kcode:read-file", input),
  writeFile: (input) => ipcRenderer.invoke("kcode:write-file", input),
  git: (input) => ipcRenderer.invoke("kcode:git", input)
});
