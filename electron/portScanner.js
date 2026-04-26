import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import os from 'os';

const execFileAsync = promisify(execFile);

const SYSTEM_PORTS = new Set([22, 80, 443]);

let previousKeys = new Set();

function keyOf(p) {
  return `${p.port}:${p.pid}`;
}

function classifyState(port, rawState) {
  const st = (rawState || 'LISTEN').toUpperCase();
  if (SYSTEM_PORTS.has(port) && port < 1024) return 'SYSTEM';
  if (st.includes('ESTABLISH')) return 'ESTABLISHED';
  return 'LISTEN';
}

async function execSafe(cmd, args, opts = {}) {
  try {
    const { stdout } = await execFileAsync(cmd, args, {
      maxBuffer: 10 * 1024 * 1024,
      windowsHide: true,
      ...opts,
    });
    return stdout || '';
  } catch (e) {
    return e.stdout || '';
  }
}

/** Batch CPU (%) and RSS (MB) for PIDs — Unix */
async function fetchUnixMetrics(pids) {
  const uniq = [...new Set(pids.filter((n) => n > 0))];
  const map = new Map();
  if (uniq.length === 0) return map;
  const platform = os.platform();
  const args =
    platform === 'darwin'
      ? ['-axo', 'pid,pcpu,rss']
      : ['-Ao', 'pid,pcpu,rss'];
  const out = await execSafe('ps', args);
  const lines = out.split(/\r?\n/).slice(1);
  const want = new Set(uniq.map(String));
  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;
    const parts = t.split(/\s+/);
    if (parts.length < 3) continue;
    const pid = parts[0];
    if (!want.has(pid)) continue;
    const cpu = parseFloat(parts[1]) || 0;
    const rssKb = parseInt(parts[2], 10) || 0;
    map.set(parseInt(pid, 10), { cpu, mem: rssKb / 1024 });
  }
  for (const pid of uniq) {
    if (!map.has(pid)) {
      const m = await fetchOneUnix(pid);
      map.set(pid, m);
    }
  }
  return map;
}

async function fetchOneUnix(pid) {
  const out = await execSafe('ps', ['-p', String(pid), '-o', '%cpu=', '-o', 'rss=']);
  const parts = out.trim().split(/\s+/);
  const cpu = parseFloat(parts[0]) || 0;
  const rssKb = parseInt(parts[1], 10) || 0;
  return { cpu, mem: rssKb / 1024 };
}

/** Windows: memory MB + rough CPU via WMIC */
async function fetchWindowsMetrics(pids) {
  const uniq = [...new Set(pids.filter((n) => n > 0))];
  const map = new Map();
  for (const pid of uniq) {
    try {
      const { stdout } = await execFileAsync(
        'wmic',
        ['process', 'where', `ProcessId=${pid}`, 'get', 'WorkingSetSize,PageFileUsage,UserModeTime,KernelModeTime', '/format:csv'],
        { windowsHide: true, maxBuffer: 1024 * 1024 },
      );
      const lines = stdout.split(/\r?\n/).filter(Boolean);
      const last = lines[lines.length - 1];
      if (!last) {
        map.set(pid, { cpu: 0, mem: 0 });
        continue;
      }
      const cols = last.split(',');
      const ws = parseInt(cols[1], 10) || 0;
      const mem = ws / (1024 * 1024);
      map.set(pid, { cpu: 0, mem });
    } catch {
      map.set(pid, { cpu: 0, mem: 0 });
    }
  }
  return map;
}

async function parseLsof() {
  const out = await execSafe('lsof', [
    '-i',
    '-P',
    '-n',
    '-sTCP:LISTEN,ESTABLISHED',
  ]);
  const rows = [];
  const lineRe = /(\S+)\s+(\d+)\s+.+?\s+(TCP|UDP)\s+(\S+):(\d+)\s+\((\w+)\)/;
  for (const line of out.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('COMMAND')) continue;
    const m = line.match(lineRe);
    if (!m) continue;
    const proc = m[1];
    const pid = parseInt(m[2], 10);
    const proto = m[3];
    const port = parseInt(m[5], 10);
    const stateRaw = m[6];
    rows.push({
      port,
      pid,
      proc,
      state: classifyState(port, stateRaw),
      proto,
    });
  }
  return dedupeRows(rows);
}

function dedupeRows(rows) {
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    const k = `${r.port}-${r.pid}-${r.state}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
  }
  return out;
}

async function parseNetstatWindows() {
  const out = await execSafe('netstat', ['-ano']);
  const rows = [];
  for (const line of out.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('Proto')) continue;
    const parts = t.split(/\s+/);
    if (parts.length < 4) continue;
    const proto = parts[0];
    if (!proto.includes('TCP') && !proto.includes('UDP')) continue;
    const local = parts[1];
    const state = parts.length >= 5 ? parts[3] : 'LISTENING';
    const pidStr = parts[parts.length - 1];
    const pid = parseInt(pidStr, 10);
    if (!Number.isFinite(pid)) continue;
    const m = local.match(/:(\d+)$/);
    if (!m) continue;
    const port = parseInt(m[1], 10);
    const st =
      state === 'LISTENING' || state === 'LISTEN'
        ? 'LISTEN'
        : state.includes('ESTABLISH')
          ? 'ESTABLISHED'
          : 'LISTEN';
    rows.push({
      port,
      pid,
      proc: '',
      state: classifyState(port, st),
      proto: proto.replace('v6', 'v4'),
    });
  }
  return dedupeRows(rows);
}

async function resolveWindowsNames(pids) {
  const map = new Map();
  const out = await execSafe('tasklist', ['/FO', 'CSV', '/NH']);
  for (const line of out.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const match = line.match(/^"([^"]+)","(\d+)"/);
    if (!match) continue;
    const name = match[1].replace(/\.exe$/i, '');
    const pid = parseInt(match[2], 10);
    map.set(pid, name);
  }
  for (const pid of pids) {
    if (!map.has(pid)) {
      const one = await execSafe('tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH']);
      const m2 = one.match(/^"([^"]+)"/);
      if (m2) map.set(pid, m2[1].replace(/\.exe$/i, ''));
    }
  }
  return map;
}

/**
 * Full scan — cross-platform unified port list.
 * @param {{ showSystemPorts?: boolean }} opts
 */
export async function scanPorts(opts = {}) {
  const { showSystemPorts = true } = opts;
  const platform = os.platform();
  let base = [];

  if (platform === 'win32') {
    base = await parseNetstatWindows();
    const pids = base.map((b) => b.pid);
    const names = await resolveWindowsNames(pids);
    const metrics = await fetchWindowsMetrics(pids);
    base = base.map((b) => {
      const nm = names.get(b.pid) || 'unknown';
      const met = metrics.get(b.pid) || { cpu: 0, mem: 0 };
      return {
        ...b,
        proc: nm || b.proc,
        cpu: met.cpu,
        mem: Math.round(met.mem * 10) / 10,
      };
    });
  } else {
    base = await parseLsof();
    const pids = base.map((b) => b.pid);
    const metrics = await fetchUnixMetrics(pids);
    base = base.map((b) => {
      const met = metrics.get(b.pid) || { cpu: 0, mem: 0 };
      return {
        ...b,
        cpu: met.cpu,
        mem: Math.round(met.mem * 10) / 10,
      };
    });
  }

  if (!showSystemPorts) {
    base = base.filter((b) => b.state !== 'SYSTEM');
  }

  const curKeys = new Set();
  const ports = base.map((b) => {
    const k = keyOf(b);
    curKeys.add(k);
    const spawned = !previousKeys.has(k);
    return {
      port: b.port,
      pid: b.pid,
      proc: b.proc || 'unknown',
      state: b.state,
      cpu: b.cpu,
      mem: b.mem,
      spawned,
    };
  });

  previousKeys = curKeys;

  return ports;
}

export function resetScanCache() {
  previousKeys = new Set();
}

/** Optional: Linux VmRSS from /proc */
export async function getLinuxMemMb(pid) {
  try {
    const st = await fs.promises.readFile(`/proc/${pid}/status`, 'utf8');
    const m = st.match(/^VmRSS:\s+(\d+)\s+kB/im);
    if (m) return Math.round((parseInt(m[1], 10) / 1024) * 10) / 10;
  } catch {
    /* ignore */
  }
  return null;
}
