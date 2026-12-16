import os from 'node:os';
import { statfs } from 'node:fs/promises';
import path from 'node:path';

export function cpuTimes(cpus) {
  return cpus.reduce((sum, cpu) => {
    sum.idle += cpu.times.idle;
    sum.total += Object.values(cpu.times).reduce((a, b) => a + b, 0);
    return sum;
  }, { idle: 0, total: 0 });
}
export function cpuPercent(previous, current) {
  const total = current.total - previous.total;
  return total > 0 ? Math.max(0, Math.min(100, 100 * (1 - (current.idle - previous.idle) / total))) : null;
}
export function diskSpace(stats, drive) {
  const total = Number(stats.blocks) * Number(stats.bsize);
  const free = Number(stats.bfree) * Number(stats.bsize);
  return total > 0 ? { drive, total, used: total - free, percent: 100 * (total - free) / total } : null;
}

function normalizeDrive(drive) {
  const value = String(drive).trim();
  if (process.platform === 'win32' && /^[A-Za-z]:$/.test(value)) return value.toUpperCase() + '\\';
  return value;
}
function configuredDrives() {
  const raw = process.env.DSH_RESOURCE_MONITOR_DRIVES;
  if (!raw) return null;
  const list = raw.split(',').map(normalizeDrive).filter(Boolean);
  return list.length ? [...new Set(list)] : null;
}
function platformCandidates() {
  if (process.platform === 'win32') {
    const drives = new Set([normalizeDrive(process.env.SystemDrive || 'C:')]);
    for (let code = 67; code <= 90; code++) drives.add(String.fromCharCode(code) + ':\\');
    return [...drives];
  }
  return [path.parse(os.homedir()).root || '/'];
}

export function createSampler(options = {}) {
  const cpuList = os.cpus();
  const cpuCount = Math.max(1, cpuList.length);
  const cpuModel = cpuList[0]?.model || 'Unknown CPU';
  let previous = cpuTimes(cpuList);
  let prevHostCpu = process.cpuUsage();
  let prevHostTime = Number(process.hrtime.bigint() / 1000n);
  let lastSample = 0;
  let snapshot;
  let inFlight;
  const cacheMs = Number.isFinite(options.cacheMs) ? Math.max(100, options.cacheMs) : 1000;
  const configured = Array.isArray(options.drives) && options.drives.length
    ? options.drives.map(normalizeDrive)
    : configuredDrives();
  let discovered = null;
  let discoveredAt = 0;

  async function drivesToSample() {
    if (configured) return configured;
    if (discovered && Date.now() - discoveredAt < 300000) return discovered;
    const candidates = platformCandidates();
    const found = (await Promise.all(candidates.map(async drive => {
      try { await statfs(drive); return drive; } catch { return null; }
    }))).filter(Boolean);
    if (found.length) {
      discovered = found;
      discoveredAt = Date.now();
      return discovered;
    }
    return discovered || candidates.slice(0, 1);
  }
  async function sampleDisks() {
    const drives = await drivesToSample();
    const results = await Promise.all(drives.map(async drive => {
      try { return diskSpace(await statfs(drive), drive); } catch { return null; }
    }));
    return results.filter(Boolean);
  }
  function hostUsage() {
    const now = Number(process.hrtime.bigint() / 1000n);
    const current = process.cpuUsage();
    const used = (current.user - prevHostCpu.user) + (current.system - prevHostCpu.system);
    const wall = now - prevHostTime;
    prevHostCpu = current;
    prevHostTime = now;
    const cpuPercentValue = wall > 0 && used >= 0
      ? Math.min(100, Math.max(0, 100 * used / (wall * cpuCount)))
      : null;
    const memory = process.memoryUsage();
    return { cpuPercent: cpuPercentValue, rss: memory.rss, heapUsed: memory.heapUsed, heapTotal: memory.heapTotal };
  }
  function systemInfo() {
    return {
      platform: process.platform,
      release: os.release(),
      arch: os.arch(),
      cpuModel,
      cpuCount,
      uptime: os.uptime(),
      node: process.versions.node,
    };
  }
  async function sample() {
    const current = cpuTimes(os.cpus());
    const percent = cpuPercent(previous, current);
    previous = current;
    const total = os.totalmem();
    const used = total - os.freemem();
    const disks = await sampleDisks();
    const worst = disks.length ? disks.reduce((a, b) => (b.percent > a.percent ? b : a)) : null;
    snapshot = {
      sampledAt: Date.now(),
      cpu: { percent },
      memory: { total, used, percent: 100 * used / total },
      disk: worst,
      disks,
      host: hostUsage(),
      system: systemInfo(),
    };
    lastSample = Date.now();
    return snapshot;
  }
  return {
    read() {
      if (snapshot && Date.now() - lastSample < cacheMs) return Promise.resolve(snapshot);
      if (!inFlight) inFlight = sample().finally(() => { inFlight = undefined; });
      return inFlight;
    },
  };
}
