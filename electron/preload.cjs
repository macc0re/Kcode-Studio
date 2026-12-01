const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("kcode", {
  createProject: (input) => ipcRenderer.invoke("kcode:create-project", input)
});
