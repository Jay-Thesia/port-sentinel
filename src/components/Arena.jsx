import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { GROUND_H, RUNWAY_BAND, useGame } from '../hooks/useGame.js';
import { hashAirPosition } from '../utils/monster.js';
import Monster from './Monster.jsx';
import Plane from './Plane.jsx';
import Bomb from './Bomb.jsx';
import Explosion from './Explosion.jsx';

/** Missile speed (px/frame-ish); slight gravity for a short arc. */
const PROJECTILE_SPEED = 16;
const PROJECTILE_GRAVITY = 0.12;

function useStars() {
  return useMemo(() => {
    const s = [];
    for (let i = 0; i < 80; i++) {
      s.push({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 72,
        o: 0.2 + Math.random() * 0.8,
        r: Math.random() > 0.85 ? 2 : 1,
      });
    }
    return s;
  }, []);
}

const Arena = forwardRef(function Arena({ ports, onMonsterHit, onGroundHit }, ref) {
  const arenaRef = useRef(null);
  const { plane, onMouseMove, startReload, canDrop, reload } = useGame(arenaRef);
  const stars = useStars();
  const [dims, setDims] = useState({ w: 800, h: 500 });
  const [bomb, setBomb] = useState(null);
  const [explosions, setExplosions] = useState([]);
  const [dying, setDying] = useState({});
  const [spawning, setSpawning] = useState({});
  const monsterRefs = useRef(new Map());
  const bombActive = useRef(false);
  const portsRef = useRef(ports);

  useEffect(() => {
    portsRef.current = ports;
  }, [ports]);

  useEffect(() => {
    const el = arenaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setDims({ w: r.width, h: r.height });
    });
    ro.observe(el);
    const r = el.getBoundingClientRect();
    setDims({ w: r.width, h: r.height });
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    ports.forEach((p) => {
      const k = `${p.pid}:${p.port}`;
      if (p.spawned) {
        setSpawning((s) => ({ ...s, [k]: true }));
        setTimeout(() => {
          setSpawning((s) => {
            const n = { ...s };
            delete n[k];
            return n;
          });
        }, 550);
      }
    });
  }, [ports]);

  const positions = useMemo(() => {
    const pad = 20;
    const m = {};
    ports.forEach((p) => {
      const seed = p.pid * 7919 + p.port * 104729;
      m[`${p.pid}:${p.port}`] = hashAirPosition(
        seed,
        dims.w,
        dims.h,
        GROUND_H,
        RUNWAY_BAND,
        pad,
      );
    });
    return m;
  }, [ports, dims]);

  const registerRef = useCallback((pid, port, el) => {
    const k = `${pid}:${port}`;
    if (el) monsterRefs.current.set(k, el);
    else monsterRefs.current.delete(k);
  }, []);

  const addExplosion = useCallback((x, y) => {
    const id = `${Date.now()}-${Math.random()}`;
    setExplosions((e) => [...e, { id, x, y }]);
  }, []);

  const playKillFx = useCallback(
    (port) => {
      const k = `${port.pid}:${port.port}`;
      const el = monsterRefs.current.get(k);
      const arena = arenaRef.current;
      if (!el || !arena) return;
      const r = el.getBoundingClientRect();
      const ar = arena.getBoundingClientRect();
      const x = r.left - ar.left + r.width / 2;
      const y = r.top - ar.top + r.height / 2;
      addExplosion(x, y);
      setDying((d) => ({ ...d, [k]: true }));
      setTimeout(() => {
        setDying((d) => {
          const n = { ...d };
          delete n[k];
          return n;
        });
      }, 600);
    },
    [addExplosion],
  );

  useImperativeHandle(ref, () => ({
    playKillFx,
  }));

  const runBomb = useCallback(
    (startX, startY, targetX, targetY) => {
      if (bombActive.current || !canDrop()) return;
      bombActive.current = true;
      let dx = targetX - startX;
      let dy = targetY - startY;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      let b = {
        x: startX,
        y: startY,
        vx: dx * PROJECTILE_SPEED,
        vy: dy * PROJECTILE_SPEED,
      };
      setBomb({ ...b });
      startReload();

      const arena = arenaRef.current;
      const groundY = dims.h - GROUND_H;

      const step = () => {
        b.vy += PROJECTILE_GRAVITY;
        b.x += b.vx;
        b.y += b.vy;
        setBomb({ ...b });

        let hitKey = null;
        monsterRefs.current.forEach((el, k) => {
          if (!el) return;
          const r = el.getBoundingClientRect();
          const ar = arena.getBoundingClientRect();
          const left = r.left - ar.left;
          const top = r.top - ar.top;
          const right = left + r.width;
          const bottom = top + r.height;
          if (b.x >= left && b.x <= right && b.y >= top && b.y <= bottom) {
            hitKey = k;
          }
        });

        if (hitKey) {
          const [pid, prt] = hitKey.split(':').map(Number);
          const portObj = portsRef.current.find((p) => p.pid === pid && p.port === prt);
          bombActive.current = false;
          setBomb(null);
          if (portObj) {
            setDying((d) => ({ ...d, [hitKey]: true }));
            addExplosion(b.x, b.y);
            onMonsterHit?.(portObj, b.x, b.y);
            setTimeout(() => {
              setDying((d) => {
                const n = { ...d };
                delete n[hitKey];
                return n;
              });
            }, 600);
          }
          return;
        }

        const out =
          b.x < -40 ||
          b.x > dims.w + 40 ||
          b.y < -40 ||
          b.y > dims.h + 40 ||
          b.y > groundY - 2;

        if (out) {
          bombActive.current = false;
          setBomb(null);
          const ex = Math.min(Math.max(b.x, 8), dims.w - 8);
          const ey = Math.min(b.y, groundY - 8);
          addExplosion(ex, ey);
          if (b.y >= groundY - 4) onGroundHit?.(ex, groundY - 8);
          return;
        }

        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    [addExplosion, canDrop, dims.h, dims.w, onGroundHit, onMonsterHit, startReload],
  );

  const onClick = useCallback(
    (e) => {
      if (e.button !== 0) return;
      const el = arenaRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const tx = e.clientX - r.left;
      const ty = e.clientY - r.top;
      const muzzleY = plane.y - 28;
      runBomb(plane.x, muzzleY, tx, ty);
    },
    [plane.x, plane.y, runBomb],
  );

  return (
    <div ref={arenaRef} className="arena" onMouseMove={onMouseMove} onClick={onClick}>
      <div className="stars">
        {stars.map((s) => (
          <span
            key={s.id}
            className="star"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              opacity: s.o,
              width: s.r,
              height: s.r,
            }}
          />
        ))}
      </div>
      <div className="sky-haze" aria-hidden />
      {ports.map((p) => {
        const k = `${p.pid}:${p.port}`;
        const pos = positions[k] || { x: 40, y: 48 };
        return (
          <Monster
            key={k}
            port={p}
            spawning={!!spawning[k]}
            dying={!!dying[k]}
            onRef={(el) => registerRef(p.pid, p.port, el)}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              window.dispatchEvent(
                new CustomEvent('portsentinel:context', {
                  detail: { x: e.clientX, y: e.clientY, port: p },
                }),
              );
            }}
            style={{
              position: 'absolute',
              left: pos.x,
              top: pos.y,
              zIndex: p.bookmarked ? 50 : 10,
            }}
          />
        );
      })}
      <Plane x={plane.x} y={plane.y} angle={plane.angle} reload={reload} />
      {bomb ? <Bomb x={bomb.x} y={bomb.y} /> : null}
      {explosions.map((ex) => (
        <Explosion
          key={ex.id}
          x={ex.x}
          y={ex.y}
          onDone={() => setExplosions((list) => list.filter((z) => z.id !== ex.id))}
        />
      ))}
      <div className="runway-strip" style={{ height: RUNWAY_BAND, bottom: GROUND_H }} />
      <div className="ground" style={{ height: GROUND_H }} />
    </div>
  );
});

export default Arena;
