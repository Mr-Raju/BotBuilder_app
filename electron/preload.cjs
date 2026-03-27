const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("botBuilderDesktop", {
  saveJson: (payload) => ipcRenderer.invoke("dialog:save-json", payload),
  openJson: () => ipcRenderer.invoke("dialog:open-json"),
});
