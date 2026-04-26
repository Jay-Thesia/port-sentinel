export function monsterScore(mem, cpu) {
  return (mem || 0) + ((cpu || 0) * 20);
}

export function tierFromScore(score) {
  if (score < 80) return 'tiny';
  if (score < 200) return 'medium';
  if (score < 400) return 'large';
  if (score < 700) return 'giant';
  return 'boss';
}

export function tierSize(tier) {
  switch (tier) {
    case 'tiny':
      return { w: 40, h: 36 };
    case 'medium':
      return { w: 70, h: 58 };
    case 'large':
      return { w: 100, h: 84 };
    case 'giant':
      return { w: 130, h: 112 };
    default:
      return { w: 165, h: 145 };
  }
}

export function hashPosition(seed, w, h, pad) {
  let x = seed;
  let s = Math.sin(seed) * 10000;
  x = s - Math.floor(s);
  let y = Math.cos(seed * 1.7) * 10000;
  y = y - Math.floor(y);
  return {
    x: pad + x * (w - pad * 2),
    y: pad + y * (h - pad * 2),
  };
}

/** Monsters only in the sky band above the runway (not on the ground). */
export function hashAirPosition(seed, arenaW, arenaH, groundH, runwayBandH, pad) {
  const airTop = Math.max(pad, arenaH * 0.05);
  const airBottom = arenaH - groundH - runwayBandH - pad;
  const airH = Math.max(96, airBottom - airTop);
  let sx = Math.sin(seed * 0.91) * 10000;
  sx = sx - Math.floor(sx);
  let sy = Math.cos(seed * 1.17) * 10000;
  sy = sy - Math.floor(sy);
  return {
    x: pad + sx * Math.max(40, arenaW - pad * 2),
    y: airTop + sy * airH,
  };
}
