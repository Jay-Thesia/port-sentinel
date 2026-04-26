import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_SETTINGS = {
  scanIntervalMs: 3000,
  autoScan: true,
  showSystemPorts: false,
};

export function usePorts() {
  const [ports, setPorts] = useState([]);
  const [threats, setThreats] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [settingsRev, setSettingsRev] = useState(0);
  const intervalRef = useRef(null);
  const settingsRef = useRef({ scanIntervalMs: 3000 });

  const loadSettings = useCallback(async () => {
    if (!window.portsentinel?.getSettings) {
      settingsRef.current = { ...DEFAULT_SETTINGS };
      return settingsRef.current;
    }
    const s = { ...DEFAULT_SETTINGS, ...(await window.portsentinel.getSettings()) };
    settingsRef.current = s;
    return s;
  }, []);

  const scan = useCallback(async () => {
    if (!window.portsentinel) return;
    setLoading(true);
    setError(null);
    try {
      const { ports: p, threats: t } = await window.portsentinel.scanPorts();
      setPorts(p || []);
      setThreats(t ?? 0);
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings().then((s) => {
      if (s.autoScan !== false) scan();
    });
  }, [loadSettings, scan]);

  useEffect(() => {
    const unsubScan = window.portsentinel?.onTrayScan?.(() => scan());
    return () => unsubScan?.();
  }, [scan]);

  useEffect(() => {
    const tick = async () => {
      const s = await loadSettings();
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      const ms = s.scanIntervalMs;
      if (!ms || ms <= 0) return;
      intervalRef.current = setInterval(() => scan(), ms);
    };
    tick();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [loadSettings, scan, settingsRev]);

  const applySettings = useCallback(
    async (partial) => {
      if (!window.portsentinel?.saveSettings) return;
      await window.portsentinel.saveSettings(partial);
      setSettingsRev((v) => v + 1);
      await loadSettings();
      await scan();
    },
    [loadSettings, scan],
  );

  return {
    ports,
    threats,
    loading,
    error,
    scan,
    applySettings,
    loadSettings,
  };
}
