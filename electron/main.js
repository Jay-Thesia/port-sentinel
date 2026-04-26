import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, clipboard, shell } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { scanPorts } from './portScanner.js';
import { killProcess, freePort, getProcessTree } from './portKiller.js';
import * as store from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = !!process.env.VITE_DEV_SERVER_URL;

let mainWindow = null;
let tray = null;

function procPortKey(proc, port) {
  return `${String(proc || 'unknown').toLowerCase()}:${port}`;
}

function portKey(pid, port) {
  return `${pid}:${port}`;
}

function monsterScore(mem, cpu) {
  return mem + (cpu || 0) * 20;
}

function threatCount(ports) {
  return ports.filter((p) => {
    const s = monsterScore(p.mem, p.cpu);
    return s >= 700 || (p.cpu || 0) > 50;
  }).length;
}

function createTrayIcon() {
  const png =
    'iVBORw0KGgoAAAANSUhEUgAAAA4AAAAOCAYAAAAfSC3RAAAAHElEQVQoz2NkYGD4z0ABYBw1YqEYGhpgYGBgAABzAwD0YQcJAAAAAElFTkSuQmCC';
  return nativeImage.createFromBuffer(Buffer.from(png, 'base64'));
}

function updateTrayMenu(threats) {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    { label: 'Open PortSentinel', click: () => showMain() },
    { label: 'Scan now', click: () => mainWindow?.webContents.send('tray:scan') },
    {
      label: `Show threats (${threats})`,
      click: () => {
        showMain();
        mainWindow?.webContents.send('tray:threats');
      },
    },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
  tray.setToolTip(`PortSentinel — threats: ${threats}`);
}

function setTrayBadge(threats) {
  if (!tray) return;
  tray.setImage(createTrayIcon());
  const title = threats > 0 ? String(threats) : '';
  if (process.platform === 'darwin' && tray.setTitle) tray.setTitle(title);
}

function showMain() {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 800,
    minHeight: 560,
    frame: false,
    backgroundColor: '#0a0e1a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function mergePortData(rawPorts) {
  const tags = store.getTags();
  const bookmarks = new Set(store.getBookmarks());
  const firstSeenMap = store.getFirstSeenMap();
  return rawPorts.map((p) => {
    const pk = portKey(p.pid, p.port);
    const ppk = procPortKey(p.proc, p.port);
    const fs = firstSeenMap[pk] ?? store.ensureFirstSeen(pk);
    return {
      ...p,
      tag: tags[ppk] || '',
      bookmarked: bookmarks.has(ppk),
      firstSeen: fs,
    };
  });
}

async function handleScan() {
  const settings = store.getSettings();
  const raw = await scanPorts({ showSystemPorts: settings.showSystemPorts });
  const ports = mergePortData(raw);
  const threats = threatCount(ports);
  updateTrayMenu(threats);
  setTrayBadge(threats);
  return { ports, threats };
}

function setupIpc() {
  ipcMain.handle('ports:scan', async () => handleScan());

  ipcMain.handle('process:kill', async (_e, pid) => {
    await killProcess(pid);
    return { ok: true };
  });

  ipcMain.handle('process:freePort', async (_e, pid) => {
    await freePort(pid);
    return { ok: true };
  });

  ipcMain.handle('process:tree', async (_e, pid) => {
    return getProcessTree(pid);
  });

  ipcMain.handle('clipboard:write', async (_e, text) => {
    clipboard.writeText(String(text));
    return true;
  });

  ipcMain.handle('tags:set', async (_e, { proc, port, label }) => {
    const k = procPortKey(proc, port);
    store.setTag(k, label);
    return store.getTags();
  });

  ipcMain.handle('tags:reset', async () => {
    store.resetTags();
    return store.getTags();
  });

  ipcMain.handle('bookmarks:toggle', async (_e, { proc, port }) => {
    const k = procPortKey(proc, port);
    return store.toggleBookmark(k);
  });

  ipcMain.handle('settings:get', async () => store.getSettings());

  ipcMain.handle('settings:save', async (_e, partial) => {
    return store.saveSettings(partial);
  });

  ipcMain.handle('history:get', async () => store.getKillHistory());

  ipcMain.handle('kill:log', async (_e, entry) => {
    store.pushKill(entry);
    return store.getKillHistory();
  });

  ipcMain.handle('window:minimize', async () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('window:close', async () => {
    mainWindow?.close();
  });

  ipcMain.on('shell:openExternal', (_e, url) => {
    if (typeof url === 'string' && url.startsWith('http')) shell.openExternal(url);
  });
}

function createTray() {
  tray = new Tray(createTrayIcon());
  updateTrayMenu(0);
  tray.on('click', () => showMain());
}

app.whenReady().then(() => {
  setupIpc();
  createWindow();
  createTray();
  const s = store.getSettings();
  if (s.autoScan) {
    handleScan().catch(() => {});
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
