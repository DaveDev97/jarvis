// Preload minimale (context isolation attiva). Espone info di ambiente.
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("jarvis", {
  platform: process.platform,
  version: "0.1.0",
});
