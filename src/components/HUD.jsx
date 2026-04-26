export default function HUD({
  kills,
  freedMb,
  threats,
  onScan,
  onSettings,
  onStats,
  portFilter,
  onPortFilterChange,
  visibleCount,
  totalCount,
}) {
  const filterActive = (portFilter || '').trim().length > 0;
  return (
    <header className="hud drag">
      <div className="hud-left">
        <span className="hud-title">PORT SENTINEL</span>
        <label className="hud-search no-drag">
          <span className="visually-hidden">Filter monsters by port, PID, or process name</span>
          <input
            type="search"
            className="hud-port-filter"
            placeholder="Port, PID, or name…"
            value={portFilter ?? ''}
            onChange={(e) => onPortFilterChange?.(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        {filterActive ? (
          <span className="hud-filter-meta no-drag" title="Monsters shown / total listening">
            {visibleCount}/{totalCount}
          </span>
        ) : null}
        <span className="pill pill-green">kills: {kills}</span>
        <span className="pill pill-blue">freed: {freedMb} MB</span>
        <span className="pill pill-red">threats: {threats}</span>
      </div>
      <div className="hud-right no-drag">
        <button type="button" className="icon-btn" onClick={onScan} title="Scan now">
          ⟳
        </button>
        <button type="button" className="icon-btn" onClick={onStats} title="Kill log">
          ★
        </button>
        <button type="button" className="icon-btn" onClick={onSettings} title="Settings">
          ⚙
        </button>
        <button type="button" className="icon-btn" onClick={() => window.portsentinel.minimizeWindow()}>
          ─
        </button>
        <button type="button" className="icon-btn danger" onClick={() => window.portsentinel.closeWindow()}>
          ✕
        </button>
      </div>
      <div className="hud-legend no-drag">
        <span className="hud-legend-hint">Hover a monster for details · right-click for actions</span>
        <span>
          <i className="dot g" /> tiny
        </span>
        <span>
          <i className="dot y" /> medium
        </span>
        <span>
          <i className="dot o" /> large
        </span>
        <span>
          <i className="dot r" /> giant
        </span>
        <span>
          <i className="dot b" /> boss
        </span>
      </div>
    </header>
  );
}
