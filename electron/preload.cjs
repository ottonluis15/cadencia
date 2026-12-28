const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('cadenciaDesktop', {
  isElectron: true,
  platform: process.platform,
});
