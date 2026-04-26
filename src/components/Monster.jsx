import { monsterScore, tierFromScore, tierSize } from '../utils/monster.js';

const PALETTE = {
  tiny: { body: '#14532d', stroke: '#4ade80' },
  medium: { body: '#713f12', stroke: '#facc15' },
  large: { body: '#431407', stroke: '#f97316' },
  giant: { body: '#7f1d1d', stroke: '#ef4444' },
  boss: { body: '#450a0a', stroke: '#f87171' },
};

function Spikes({ count, w, tier }) {
  const step = w / (count + 1);
  const pts = [];
  for (let i = 0; i < count; i++) {
    const x = step * (i + 1);
    pts.push(
      <polygon
        key={i}
        points={`${x - 6},0 ${x},-10 ${x + 6},0`}
        fill={PALETTE[tier].stroke}
      />,
    );
  }
  return <g>{pts}</g>;
}

function Eyes({ count, tier, w, h, boss }) {
  const cy = h * 0.38;
  const spread = w * 0.22;
  const start = w / 2 - ((count - 1) * spread) / 2;
  const els = [];
  for (let i = 0; i < count; i++) {
    const cx = start + i * spread;
    els.push(
      <g key={i}>
        <circle cx={cx} cy={cy} r={boss ? 9 : 7} fill="#0f172a" stroke={PALETTE[tier].stroke} strokeWidth="2" />
        <circle cx={cx + 2} cy={cy - 1} r={3} fill="#fff" opacity={boss ? 0.95 : 0.85} />
      </g>,
    );
  }
  return <g className={boss ? 'boss-eyes' : undefined}>{els}</g>;
}

function Mouth({ w, h, tier }) {
  const y = h * 0.62;
  return (
    <path
      d={`M ${w * 0.22} ${y} Q ${w / 2} ${y + 10} ${w * 0.78} ${y}`}
      fill="none"
      stroke={PALETTE[tier].stroke}
      strokeWidth="3"
      strokeLinecap="round"
    />
  );
}

export default function Monster({
  port,
  style,
  onContextMenu,
  onRef,
  dying,
  spawning,
}) {
  const score = monsterScore(port.mem, port.cpu);
  const tier = tierFromScore(score);
  const { w, h } = tierSize(tier);
  const pal = PALETTE[tier];
  const spikes = tier === 'tiny' ? 2 : tier === 'medium' ? 3 : tier === 'large' ? 4 : tier === 'giant' ? 5 : 6;
  const eyes = tier === 'tiny' || tier === 'medium' ? 2 : 3;
  const boss = tier === 'boss';

  const memStr =
    port.mem != null && Number.isFinite(port.mem) ? `${port.mem % 1 ? port.mem.toFixed(1) : port.mem} MB` : '—';
  const cpuStr =
    port.cpu != null && Number.isFinite(port.cpu) ? `${port.cpu % 1 ? port.cpu.toFixed(1) : port.cpu}% CPU` : null;

  return (
    <div
      ref={(el) => onRef?.(el)}
      className={`monster-wrap tier-${tier} ${port.bookmarked ? 'bookmarked' : ''} ${boss ? 'boss-wobble' : ''}`}
      style={{
        ...style,
        width: w,
        height: h,
        transform: spawning ? 'scale(0)' : dying ? 'scale(0) rotate(25deg)' : undefined,
        transition: dying
          ? 'transform 0.55s ease-in, opacity 0.45s ease'
          : spawning
            ? 'transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1)'
            : undefined,
        opacity: dying ? 0 : 1,
      }}
      onContextMenu={onContextMenu}
    >
      {port.tag ? <div className="monster-tag">{port.tag}</div> : null}
      <div className="monster-hover-tip" role="tooltip">
        <div className="monster-hover-tip-line">
          <strong>:{port.port}</strong> · {port.proc || 'unknown'}
        </div>
        <div className="monster-hover-tip-line muted">
          pid {port.pid} · {memStr}
          {cpuStr ? ` · ${cpuStr}` : ''}
        </div>
      </div>
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="monster-svg"
        style={{ overflow: 'visible' }}
      >
        <g className="monster-bob">
          <rect
            x={4}
            y={8}
            width={w - 8}
            height={h - 16}
            rx={14}
            fill={pal.body}
            stroke={pal.stroke}
            strokeWidth="3"
          />
          <Spikes count={spikes} w={w} tier={tier} />
          <Eyes count={eyes} tier={tier} w={w} h={h} boss={boss} />
          <Mouth w={w} h={h} tier={tier} />
          {boss ? (
            <text
              x={w / 2}
              y={h - 6}
              textAnchor="middle"
              fill={pal.stroke}
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              BOSS
            </text>
          ) : null}
        </g>
      </svg>
    </div>
  );
}
