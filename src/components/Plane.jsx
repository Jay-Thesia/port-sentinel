/** Side-view-ish fighter jet, nose up; rotated toward aim via `angle` (radians). */
export default function Plane({ x, y, angle, reload }) {
  return (
    <div
      className="plane-layer plane-fighter"
      style={{
        left: 0,
        top: 0,
        transform: `translate(calc(${x}px - 32px), calc(${y}px - 36px)) rotate(${angle}rad)`,
      }}
    >
      <svg width="64" height="72" viewBox="0 0 64 72" className="plane-svg fighter-jet-svg">
        <defs>
          <linearGradient id="jetBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="55%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="jetCanopy" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
        </defs>
        {/* Nose / cone (top = forward in flight direction = up on screen) */}
        <polygon points="32,4 22,22 42,22" fill="url(#jetBody)" stroke="#cbd5e1" strokeWidth="1.5" />
        <polygon points="32,10 26,18 38,18" fill="#64748b" />
        {/* Fuselage */}
        <rect x="24" y="20" width="16" height="28" rx="3" fill="url(#jetBody)" stroke="#94a3b8" strokeWidth="1.5" />
        {/* Canopy */}
        <ellipse cx="32" cy="28" rx="7" ry="9" fill="url(#jetCanopy)" stroke="#0c4a6e" strokeWidth="1" opacity="0.95" />
        {/* Wings */}
        <polygon points="8,34 24,30 24,42 12,44" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
        <polygon points="56,34 40,30 40,42 52,44" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
        {/* Tail */}
        <polygon points="32,48 26,62 38,62" fill="#475569" stroke="#64748b" strokeWidth="1" />
        {/* Engine glow */}
        <ellipse cx="32" cy="66" rx="5" ry="3" fill="#f97316" opacity="0.85" />
        <ellipse cx="32" cy="67" rx="3" ry="2" fill="#fbbf24" opacity="0.9" />
      </svg>
      <div className="reload-bar-wrap no-drag">
        <div className="reload-bar" style={{ transform: `scaleX(${reload})` }} />
      </div>
    </div>
  );
}
