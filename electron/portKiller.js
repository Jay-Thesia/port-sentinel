import { execFile } from 'child_process';
import { promisify } from 'util';
import os from 'os';

const execFileAsync = promisify(execFile);

const platform = os.platform();

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function killProcess(pid) {
  if (!pid || pid < 1) throw new Error('Invalid PID');
  if (platform === 'win32') {
    await execFileAsync('taskkill', ['/PID', String(pid), '/T', '/F'], {
      windowsHide: true,
    });
  } else {
    await execFileAsync('kill', ['-9', String(pid)]);
  }
}

/** SIGTERM then SIGKILL */
export async function freePort(pid) {
  if (!pid || pid < 1) throw new Error('Invalid PID');
  if (platform === 'win32') {
    try {
      await execFileAsync('taskkill', ['/PID', String(pid), '/T'], {
        windowsHide: true,
      });
    } catch {
      await execFileAsync('taskkill', ['/PID', String(pid), '/T', '/F'], {
        windowsHide: true,
      });
    }
    return;
  }
  try {
    await execFileAsync('kill', ['-15', String(pid)]);
  } catch {
    /* may already be dead */
  }
  await sleep(400);
  try {
    await execFileAsync('kill', ['-0', String(pid)]);
    await execFileAsync('kill', ['-9', String(pid)]);
  } catch {
    /* gone */
  }
}

async function execSafe(cmd, args) {
  try {
    const { stdout } = await execFileAsync(cmd, args, {
      maxBuffer: 1024 * 1024,
      windowsHide: true,
    });
    return stdout || '';
  } catch (e) {
    return e.stdout || '';
  }
}

export async function getProcessTree(pid) {
  const chain = [];
  let cur = pid;
  const guard = new Set();
  while (cur && cur > 0 && !guard.has(cur)) {
    guard.add(cur);
    const info = await getOneProcessInfo(cur);
    if (!info) break;
    chain.push(info);
    cur = info.ppid;
    if (chain.length > 32) break;
  }
  return chain;
}

async function getOneProcessInfo(pid) {
  if (platform === 'win32') {
    const out = await execSafe('wmic', [
      'process',
      'where',
      `ProcessId=${pid}`,
      'get',
      'Name,ParentProcessId,ProcessId',
      '/format:list',
    ]);
    let name = 'unknown';
    let ppid = 0;
    let cpid = pid;
    for (const line of out.split(/\r?\n/)) {
      const t = line.trim();
      if (t.startsWith('Name=')) name = t.slice(5).trim();
      else if (t.startsWith('ParentProcessId='))
        ppid = parseInt(t.slice(16).trim(), 10) || 0;
      else if (t.startsWith('ProcessId='))
        cpid = parseInt(t.slice(10).trim(), 10) || cpid;
    }
    return { pid: cpid, ppid, name: name.replace(/\.exe$/i, '') };
  }
  const out = await execSafe('ps', ['-p', String(pid), '-o', 'pid=', '-o', 'ppid=', '-o', 'command=']);
  const line = out.trim();
  const m = line.match(/^(\d+)\s+(\d+)\s+([\s\S]+)$/);
  if (!m) return null;
  return {
    pid: parseInt(m[1], 10),
    ppid: parseInt(m[2], 10),
    name: m[3].trim().split(/\s+/)[0]?.split('/').pop() || 'unknown',
  };
}
