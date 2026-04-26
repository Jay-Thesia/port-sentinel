import { useEffect, useRef, useState } from 'react';

export default function ContextMenu({
  open,
  x,
  y,
  port,
  onClose,
  onKill,
  onFreePort,
  onTagSave,
  onBookmark,
  onCopyKill,
  onCopyPid,
  onTree,
}) {
  const ref = useRef(null);
  const [tagging, setTagging] = useState(false);
  const [tagVal, setTagVal] = useState('');

  useEffect(() => {
    if (open && port) setTagVal(port.tag || '');
  }, [open, port]);

  useEffect(() => {
    const fn = (e) => {
      if (!ref.current?.contains(e.target)) onClose?.();
    };
    const esc = (e) => e.key === 'Escape' && onClose?.();
    if (open) {
      document.addEventListener('mousedown', fn);
      document.addEventListener('keydown', esc);
    }
    return () => {
      document.removeEventListener('mousedown', fn);
      document.removeEventListener('keydown', esc);
    };
  }, [open, onClose]);

  if (!open || !port) return null;

  const header = `:${port.port} · ${port.proc} · ${port.mem} MB`;

  const clamped = {
    left: Math.min(typeof x === 'number' ? x : 0, window.innerWidth - 240),
    top: Math.min(typeof y === 'number' ? y : 0, window.innerHeight - 320),
  };

  return (
    <div ref={ref} className="ctx-menu no-drag" style={{ left: clamped.left, top: clamped.top }}>
      <div className="ctx-head">{header}</div>
      <button
        type="button"
        className="ctx-item"
        onClick={() => {
          onCopyKill?.();
          onClose?.();
        }}
      >
        Copy kill -9 command
      </button>
      <button
        type="button"
        className="ctx-item"
        onClick={() => {
          onCopyPid?.();
          onClose?.();
        }}
      >
        Copy PID
      </button>
      <button type="button" className="ctx-item" onClick={() => setTagging((t) => !t)}>
        Tag / rename…
      </button>
      {tagging ? (
        <div className="ctx-tag">
          <input
            value={tagVal}
            onChange={(e) => setTagVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onTagSave?.(tagVal);
                setTagging(false);
              }
            }}
            placeholder="Label"
          />
          <button type="button" onClick={() => onTagSave?.(tagVal)}>
            Save
          </button>
        </div>
      ) : null}
      <button
        type="button"
        className="ctx-item"
        onClick={() => {
          onBookmark?.();
          onClose?.();
        }}
      >
        Bookmark as ally
      </button>
      <button
        type="button"
        className="ctx-item"
        onClick={() => {
          onTree?.();
          onClose?.();
        }}
      >
        View process tree
      </button>
      <div className="ctx-divider" />
      <button
        type="button"
        className="ctx-item danger"
        onClick={() => {
          onKill?.();
          onClose?.();
        }}
      >
        Kill process
      </button>
      <button
        type="button"
        className="ctx-item warn"
        onClick={() => {
          onFreePort?.();
          onClose?.();
        }}
      >
        Free port only
      </button>
    </div>
  );
}
