# PortSentinel — project info (for GitHub and collaborators)

This file summarizes **what the app does**, **how the repo is laid out**, **platform notes**, and **known issues / limits** so others can clone the repo and contribute or ship builds with confidence.

---

## Purpose

**PortSentinel** gamifies local port inspection:

- The main process **enumerates listening ports** and enriches them with process name, **PID**, **memory (MB)**, and **CPU** where the OS allows it.
- The renderer shows each port as a **monster**; size and color reflect a **tier** derived from memory + CPU.
- The user can **drop bombs** to trigger **process kill** (or use the context menu: copy `kill` command, free port only, tag, bookmark, process tree, etc.).

**Audience:** developers who want a quick, visual (and a bit fun) way to see “what is listening” and clear stuck dev servers. **Not** a full security or enterprise monitoring tool.

---

## Repository layout (high level)

| Path | Role |
|------|------|
| `src/` | React app: `App.jsx`, `components/` (arena, plane, monster, HUD, modals, context menu), `hooks/`, `utils/`, styles. |
| `electron/main.js` | Window, tray, IPC handlers, merges scan data with local store. |
| `electron/preload.cjs` | Exposes `window.portsentinel` (contextBridge) to the renderer. |
| `electron/portScanner.js` | Port listing + metrics (OS-specific branches, e.g. `lsof` / `ps` on Unix, Windows equivalents). |
| `electron/portKiller.js` | Kill / free port / process tree (platform branches). |
| `electron/store.js` | JSON file under Electron `userData`: tags, bookmarks, first-seen, settings, kill history. |
| `electron-builder.config.js` | Packaged app / installer configuration. |
| `vite.config.mjs` | Vite + React. |

**IPC surface (renderer):** `scanPorts`, `killProcess`, `freePort`, `getProcessTree`, clipboard, tags, bookmarks, settings, kill history, window minimize/close, tray event subscriptions. See `electron/preload.cjs`.

---

## How to run and build

- **Local development:** `npm install` then `npm run dev` (Vite + Electron).  
- **Do not rely on** opening `http://localhost:5173` in Chrome alone: the UI expects the **preload** bridge; without it, many calls will fail or no-op.  
- **CI / smoke test:** `npm run build:renderer` ensures the front end compiles.  
- **Shippable binary:** `npm run build` (renderer + `electron-builder`).

---

## Feature summary (end user)

- **Frameless** window, **dark** theme, **tray** integration.  
- **Auto or manual** port scans; configurable **interval** and optional **system ports** (22, 80, 443).  
- **Filter** in the HUD: match **port string**, **PID**, or **process name**; arena only renders matching monsters.  
- **Hover** for quick facts; **right-click** for the full action menu.  
- **Stats / kill log** and **settings** panels; **bookmarks** and **custom tags** persisted locally.

---

## Security and safety

- The app can **kill processes** and **manipulate networking** in ways that affect the machine. It should be run with the same care as a terminal.  
- **Data stays local** (the JSON store under Electron user data), unless the user copies text to the clipboard or you extend the app to send data elsewhere.  
- Review **OS permissions** and corporate policies before distributing a built binary.

---

## Platform support (practical)

- The codebase includes **macOS, Windows, and Linux** code paths in the scanner and killer modules.  
- **Tray badge title** uses macOS-specific API where applicable; other platforms get tray without that detail.  
- **Always** verify `kill` / `lsof` / `netstat` style behavior on your **target** OS before release; CI may not run Electron integration tests in this repo.

---

## Known limitations / “bugs to watch” (not blockers, but good to know)

1. **Renderer without Electron:** If `window.portsentinel` is missing, the app is not fully functional; `usePorts` now defaults settings instead of throwing on `getSettings()`, but other features (e.g. history) still need the bridge.  
2. **Monster positions** are **deterministic** from port/PID/arena size for layout; filtering changes **who** is shown, not where the sky positions come from.  
3. **Arena** uses `overflow: hidden`; very tall hover cards could clip if placed upward (current UI places the tooltip **below** the monster).  
4. **Error surfaces:** some IPC or scan failures are only logged to the console; a future pass could add user-visible toasts.  
5. **Threat count** in the header reflects the **full** scan, not the **filtered** subset (by design, so the HUD “threats” number stays a global signal).

If you add automated tests, focus on **pure helpers** in `src/utils` and small **Node** unit tests for store merge logic; E2E with Electron is heavier to set up.

---

## Suggested first PR checklist

- [ ] `npm run build:renderer` passes.  
- [ ] `npm run dev` opens and a manual smoke test: scan, filter, hover, right-click, one non-destructive action (e.g. copy PID).  
- [ ] New UI strings are clear and the README / this file is updated if behavior changes.

---

## Changelog (recent documentation-related)

- Added **`README.md`** (install, run, build, user-facing feature list, recent changes).  
- Added **`project_info.md`** (this file).  
- Added **`.gitignore`** for `node_modules`, `dist`, and common junk files.  
- Hardened **`usePorts`** default settings when the preload API is absent.

---

*Last updated to match the state of the repository when this documentation was added.*
