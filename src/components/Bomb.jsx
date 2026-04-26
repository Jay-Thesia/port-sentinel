/** Short missile / fireball traveling toward click. */
export default function Bomb({ x, y }) {
  return (
    <div className="bomb-fall bomb-missile" style={{ left: x, top: y }}>
      <svg width="22" height="22" viewBox="0 0 22 22">
        <defs>
          <radialGradient id="bombCore" cx="40%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#fff7ed" />
            <stop offset="45%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#ea580c" />
          </radialGradient>
        </defs>
        <circle cx="11" cy="11" r="8" fill="url(#bombCore)" stroke="#c2410c" strokeWidth="1.5" />
        <circle cx="9" cy="9" r="3" fill="#fff" opacity="0.7" />
      </svg>
    </div>
  );
}
