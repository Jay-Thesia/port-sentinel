import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Arena from './components/Arena.jsx';
import ContextMenu from './components/ContextMenu.jsx';
import HUD from './components/HUD.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import { usePorts } from './hooks/usePorts.js';
import './App.css';

export default function App() {
  const { ports, threats, scan, applySettings } = usePorts();
  const [portFilter, setPortFilter] = useState('');
  const [kills, setKills] = useState(0);
  const [freedMb, setFreedMb] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [ctx, setCtx] = useState({ open: false, x: 0, y: 0, port: null });
  const [tree, setTree] = useState(null);
  const arenaRef = useRef(null);

  const visiblePorts = useMemo(() => {
    const q = (portFilter || '').trim().toLowerCase();
    if (!q) return ports;
    return ports.filter((p) => {
      const proc = (p.proc || '').toLowerCase();
      if (proc.includes(q)) return true;
      if (String(p.port).includes(q)) return true;
      if (String(p.pid).includes(q)) return true;
      return false;
    });
  }, [ports, portFilter]);

  const refreshHistory = useCallback(async () => {
    const h = await window.portsentinel.getKillHistory();
    setHistory(h || []);
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  useEffect(() => {
    const fn = (e) => {
      const { x, y, port } = e.detail;
      setCtx({ open: true, x, y, port });
    };
    window.addEventListener('portsentinel:context', fn);
    return () => window.removeEventListener('portsentinel:context', fn);
  }, []);

  useEffect(() => {
    const u = window.portsentinel?.onTrayThreats?.(() => setStatsOpen(true));
    return () => u?.();
  }, []);

  const performKill = useCallback(
    async (port, useFx = true) => {
      if (useFx) arenaRef.current?.playKillFx?.(port);
      try {
        await window.portsentinel.killProcess(port.pid);
        await window.portsentinel.logKill({
          port: port.port,
          proc: port.proc,
          pid: port.pid,
          mem: port.mem,
          killedAt: Date.now(),
          freedMB: port.mem,
        });
        setKills((k) => k + 1);
        setFreedMb((f) => f + (port.mem || 0));
        await refreshHistory();
        await new Promise((r) => setTimeout(r, useFx ? 520 : 480));
        await scan();
      } catch (e) {
        console.error(e);
      }
    },
    [refreshHistory, scan],
  );

  const onMonsterHit = useCallback(
    async (port) => {
      await performKill(port, false);
    },
    [performKill],
  );

  const onFreePort = useCallback(
    async (port) => {
      try {
        await window.portsentinel.freePort(port.pid);
        await scan();
      } catch (e) {
        console.error(e);
      }
    },
    [scan],
  );

  const copyKill = (port) => {
    window.portsentinel.writeClipboard(`kill -9 ${port.pid}`);
  };

  const copyPid = (port) => {
    window.portsentinel.writeClipboard(String(port.pid));
  };

  const saveTag = async (port, label) => {
    await window.portsentinel.setTag(port.proc, port.port, label);
    await scan();
  };

  const toggleBm = async (port) => {
    await window.portsentinel.toggleBookmark(port.proc, port.port);
    await scan();
  };

  const openTree = async (port) => {
    const chain = await window.portsentinel.getProcessTree(port.pid);
    setTree(chain);
  };

  return (
    <div className="app">
      <HUD
        kills={kills}
        freedMb={freedMb.toFixed(0)}
        threats={threats}
        onScan={scan}
        onSettings={() => setSettingsOpen(true)}
        onStats={() => setStatsOpen(true)}
        portFilter={portFilter}
        onPortFilterChange={setPortFilter}
        visibleCount={visiblePorts.length}
        totalCount={ports.length}
      />
      <Arena ref={arenaRef} ports={visiblePorts} onMonsterHit={onMonsterHit} />
      <ContextMenu
        open={ctx.open}
        x={ctx.x}
        y={ctx.y}
        port={ctx.port}
        onClose={() => setCtx((c) => ({ ...c, open: false }))}
        onCopyKill={() => copyKill(ctx.port)}
        onCopyPid={() => copyPid(ctx.port)}
        onTagSave={(label) => saveTag(ctx.port, label)}
        onBookmark={() => toggleBm(ctx.port)}
        onTree={() => openTree(ctx.port)}
        onKill={() => performKill(ctx.port, true)}
        onFreePort={() => onFreePort(ctx.port)}
      />
      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        history={history}
        onApply={async (partial) => {
          if (partial) await applySettings(partial);
          else await scan();
          await refreshHistory();
        }}
      />
      <StatsPanel open={statsOpen} onClose={() => setStatsOpen(false)} history={history} />
      {tree ? (
        <div className="tree-overlay no-drag" onClick={() => setTree(null)}>
          <div className="tree-modal pixel-border" onClick={(e) => e.stopPropagation()}>
            <h3>Process tree</h3>
            <ol className="tree-list">
              {tree.map((n, i) => (
                <li key={`${n.pid}-${i}`}>
                  {i > 0 ? '↳ ' : ''}
                  {n.name} <span className="muted">pid {n.pid}</span>
                </li>
              ))}
            </ol>
            <button type="button" className="btn" onClick={() => setTree(null)}>
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
