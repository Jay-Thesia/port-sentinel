# PortSentinel (Port Kill)

A small **Electron** desktop app that shows **listening network ports** as a retro “aliens in the sky” game. Each port is a **monster** whose size maps to resource use. You can **bomb a monster to kill the process** (or use the right-click menu for safer actions like copying a `kill` command).

---

## What this project is

- **Renderer:** React 18 + Vite  
- **Main process:** Node + Electron, scans ports and manages OS processes (macOS, Windows, and Linux paths exist in the scanner/killer)  
- **Data:** local JSON in the app’s user data folder (tags, bookmarks, kill log, settings)

---

## Development

**Requirements:** Node.js 18+ and npm.

```bash
cd "Port Kill"
npm install
npm run dev
```

This starts the Vite dev server and opens Electron. **Use `npm run dev`**; opening the Vite URL in a normal browser is not supported (the app expects the `window.portsentinel` API from the preload script).

**`.env` file:** You do not need one. The dev URL is set in `package.json` via `VITE_DEV_SERVER_URL` (using `cross-env` when you run `npm run dev`). Production loads `dist/index.html` and does not rely on that variable. There are no API keys or secrets in this app.

### Production renderer build (sanity check)

```bash
npm run build:renderer
```

### Full distributable (installer)

```bash
npm run build
```

(Uses `electron-builder` per `electron-builder.config.js`.)

---

## Using the app (quick)

| Action | How |
|--------|-----|
| **Filter monsters** | Use the **search field** in the header (port number, PID, or process name substring). Shown count updates as `visible/total`. |
| **See process details** | **Hover** a monster for port, name, pid, memory, and CPU. |
| **Actions (kill, copy, tag, …)** | **Right-click** a monster. |
| **Aim and bomb** | Click in the sky; the plane drops a bomb. |
| **Scan / settings / kill log** | Header buttons. |
| **Tray** | Menu bar (macOS) / tray icon: open app, scan, jump to threats, quit. |

---

## What changed recently (this branch / session)

1. **Port / process search** in the HUD so only matching monsters are drawn, with a small **N/M** count when a filter is active.  
2. **Hover tooltips** on each monster (no need to right-click just to read port and process).  
3. **Legend line** clarifying hover vs right-click.  
4. **Robustness:** `usePorts` tolerates a missing `window.portsentinel` (e.g. mis-opened page) by falling back to default settings instead of throwing on `getSettings()`.

---

## License / warnings

- **Killing processes and freeing ports can disrupt services and lose data.** Only use on machines you own and understand.  
- System ports (22, 80, 443) can be hidden in settings; treat production servers with care.

For architecture, file layout, and known limitations, see **`project_info.md`**.
