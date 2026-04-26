const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('portsentinel', {
  scanPorts: () => ipcRenderer.invoke('ports:scan'),
  killProcess: (pid) => ipcRenderer.invoke('process:kill', pid),
  freePort: (pid) => ipcRenderer.invoke('process:freePort', pid),
  getProcessTree: (pid) => ipcRenderer.invoke('process:tree', pid),
  writeClipboard: (text) => ipcRenderer.invoke('clipboard:write', text),
  setTag: (proc, port, label) => ipcRenderer.invoke('tags:set', { proc, port, label }),
  resetTags: () => ipcRenderer.invoke('tags:reset'),
  toggleBookmark: (proc, port) => ipcRenderer.invoke('bookmarks:toggle', { proc, port }),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (partial) => ipcRenderer.invoke('settings:save', partial),
  getKillHistory: () => ipcRenderer.invoke('history:get'),
  logKill: (entry) => ipcRenderer.invoke('kill:log', entry),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  onTrayScan: (fn) => {
    const sub = () => fn();
    ipcRenderer.on('tray:scan', sub);
    return () => ipcRenderer.removeListener('tray:scan', sub);
  },
  onTrayThreats: (fn) => {
    const sub = () => fn();
    ipcRenderer.on('tray:threats', sub);
    return () => ipcRenderer.removeListener('tray:threats', sub);
  },
});
