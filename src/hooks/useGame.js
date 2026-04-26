import { useCallback, useEffect, useRef, useState } from 'react';

const LERP = 0.14;
const RELOAD_MS = 800;
/** Ground strip + runway band (plane never enters this from above). */
export const GROUND_H = 48;
export const RUNWAY_BAND = 64;

export function useGame(arenaRef) {
  const [plane, setPlane] = useState({ x: 200, y: 400, angle: 0 });
  const planeRef = useRef(plane);
  const targetXRef = useRef(200);
  const aimRef = useRef({ x: 200, y: 200 });
  const [reload, setReload] = useState(1);
  const reloadRef = useRef(1);
  const rafRef = useRef(null);

  useEffect(() => {
    planeRef.current = plane;
  }, [plane]);

  const onMouseMove = useCallback(
    (e) => {
      const el = arenaRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      aimRef.current = { x: mx, y: my };
      const pad = 36;
      targetXRef.current = Math.min(Math.max(mx, pad), r.width - pad);
    },
    [arenaRef],
  );

  useEffect(() => {
    let alive = true;
    const loop = () => {
      if (!alive) return;
      const el = arenaRef.current;
      if (!el) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      const r = el.getBoundingClientRect();
      const runwayY = r.height - GROUND_H - RUNWAY_BAND / 2;
      const pad = 36;
      const tx = Math.min(Math.max(targetXRef.current, pad), r.width - pad);
      const p = planeRef.current;
      const nx = p.x + (tx - p.x) * LERP;
      const aim = aimRef.current;
      const dx = aim.x - nx;
      const dy = aim.y - runwayY;
      const angle = Math.atan2(dx, -dy);
      setPlane({ x: nx, y: runwayY, angle });
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      alive = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startReload = useCallback(() => {
    reloadRef.current = 0;
    setReload(0);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / RELOAD_MS);
      reloadRef.current = t;
      setReload(t);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, []);

  const canDrop = useCallback(() => reloadRef.current >= 1, []);

  return {
    plane,
    planeRef,
    aimRef,
    reload,
    reloadRef,
    onMouseMove,
    startReload,
    canDrop,
  };
}
