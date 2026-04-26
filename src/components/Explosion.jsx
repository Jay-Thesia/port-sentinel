import { useEffect, useRef, useState } from 'react';

export default function Explosion({ x, y, onDone }) {
  const [phase, setPhase] = useState(0);
  const doneRef = useRef(false);

  useEffect(() => {
    const t0 = performance.now();
    const tick = (now) => {
      const t = (now - t0) / 600;
      setPhase(Math.min(1, t));
      if (t < 1) requestAnimationFrame(tick);
      else if (!doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
    };
    const id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [onDone]);

  const o = 1 - phase;
  const s = 40 + phase * 120;

  return (
    <div className="explosion" style={{ left: x, top: y, opacity: o }}>
      <div className="ex-ring outer" style={{ width: s, height: s, marginLeft: -s / 2, marginTop: -s / 2 }} />
      <div
        className="ex-ring mid"
        style={{
          width: s * 0.65,
          height: s * 0.65,
          marginLeft: (-s * 0.65) / 2,
          marginTop: (-s * 0.65) / 2,
        }}
      />
      <div
        className="ex-ring core"
        style={{
          width: s * 0.35,
          height: s * 0.35,
          marginLeft: (-s * 0.35) / 2,
          marginTop: (-s * 0.35) / 2,
        }}
      />
    </div>
  );
}
