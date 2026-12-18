// Безопасный мост между страницей и Electron.
const { contextBridge, ipcRenderer } = require('electron');

// акрил доступен с Windows 11 22H2 (сборка 22621)
const supportsMaterial = (() => {
  try {
    const rel = process.getSystemVersion().split('.');
    return process.platform === 'win32' && Number(rel[2] || 0) >= 22621;
  } catch {
    return false;
  }
})();

contextBridge.exposeInMainWorld('native', {
  isElectron: true,
  platform: process.platform,
  supportsMaterial,
  setAppearance: (o) => ipcRenderer.send('appearance', o),
  setProgress: (p) => ipcRenderer.send('progress', p),
  setAutostart: (on) => ipcRenderer.send('autostart', on),
  setCloseToTray: (on) => ipcRenderer.send('closeToTray', on),
  focus: () => ipcRenderer.send('focus'),
  flash: () => ipcRenderer.send('flash'),
  onCommand: (fn) => ipcRenderer.on('command', (e, cmd) => fn(cmd)),
});
