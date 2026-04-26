import { useMemo } from 'react';

export default function StatsPanel({ open, onClose, history }) {
  const stats = useMemo(() => {
    const h = history || [];
    const totalMb = h.reduce((a, x) => a + (x.freedMB || 0), 0);
    const byProc = {};
    h.forEach((x) => {
      const k = x.proc || '?';
      byProc[k] = (byProc[k] || 0) + 1;
    });
    let top = '—';
    let topN = 0;
    Object.entries(byProc).forEach(([k, v]) => {
      if (v > topN) {
        topN = v;
        top = k;
      }
    });
    return { kills: h.length, totalMb, top };
  }, [history]);

  if (!open) return null;

  return (
    <div className="stats-overlay no-drag" onClick={onClose}>
      <div className="stats-panel pixel-border" onClick={(e) => e.stopPropagation()}>
        <div className="stats-head">
          <h2>MISSION STATS</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="stats-grid">
          <div className="stat-box">
            <div className="stat-label">Ports eliminated</div>
            <div className="stat-val">{stats.kills}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Memory freed</div>
            <div className="stat-val">{stats.totalMb.toFixed(1)} MB</div>
          </div>
          <div className="stat-box wide">
            <div className="stat-label">Most killed process</div>
            <div className="stat-val sm">{stats.top}</div>
          </div>
        </div>
        <div className="leader">
          <h3>Leaderboard</h3>
          <ol>
            {(history || []).slice(0, 20).map((h) => (
              <li key={`${h.killedAt}-${h.pid}`}>
                <span className="mono">{h.proc}</span>
                <span>:{h.port}</span>
                <span className="muted"> +{h.freedMB} MB</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
