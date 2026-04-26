import { useEffect, useState } from 'react';

const INTERVALS = [
  { label: '2s', ms: 2000 },
  { label: '5s', ms: 5000 },
  { label: '10s', ms: 10000 },
  { label: 'Manual only', ms: 0 },
];

export default function SettingsPanel({ open, onClose, onApply, history }) {
  const [s, setS] = useState(null);

  useEffect(() => {
    if (open) {
      window.portsentinel.getSettings().then(setS);
    }
  }, [open]);

  if (!open || !s) return null;

  return (
    <div className="panel-overlay no-drag" onClick={onClose}>
      <aside className="panel settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <h2>Settings</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <label className="field">
          <span>Scan interval</span>
          <select
            value={String(s.scanIntervalMs)}
            onChange={(e) => setS({ ...s, scanIntervalMs: Number(e.target.value) })}
          >
            {INTERVALS.map((i) => (
              <option key={i.ms} value={i.ms}>
                {i.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field row">
          <input
            type="checkbox"
            checked={!!s.autoScan}
            onChange={(e) => setS({ ...s, autoScan: e.target.checked })}
          />
          <span>Auto-scan on launch</span>
        </label>
        <label className="field row">
          <input
            type="checkbox"
            checked={!!s.showSystemPorts}
            onChange={(e) => setS({ ...s, showSystemPorts: e.target.checked })}
          />
          <span>Show system ports (22, 80, 443)</span>
        </label>
        <p className="muted">Theme: dark only — this app lives in the dark.</p>
        <div className="panel-actions">
          <button
            type="button"
            className="btn danger"
            onClick={async () => {
              await window.portsentinel.resetTags();
              await onApply?.();
            }}
          >
            Reset all tags
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={async () => {
              await onApply?.(s);
              onClose?.();
            }}
          >
            Save
          </button>
        </div>
        <div className="history-block">
          <h3>Last kills (50)</h3>
          <ul className="history-mini">
            {(history || []).slice(0, 50).map((h) => (
              <li key={`${h.killedAt}-${h.pid}-${h.port}`}>
                {new Date(h.killedAt).toLocaleString()} — {h.proc} :{h.port} · {h.freedMB} MB
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
