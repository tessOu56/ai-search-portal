import { contextBridge } from "electron";

contextBridge.exposeInMainWorld("portalDesktop", {
  version: "1.0.0",
});