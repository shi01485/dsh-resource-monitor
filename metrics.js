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
export function createSampler() {
  let previous = cpuTimes(os.cpus());
  let lastSample = 0;
  let snapshot;
  let inFlight;
  const drive = process.platform === 'win32' ? `${process.env.SystemDrive || 'C:'}\\` : path.parse(os.homedir()).root;
  async function sample() {
    const current = cpuTimes(os.cpus());
    const percent = cpuPercent(previous, current);
    previous = current;
    const total = os.totalmem();
    const used = total - os.freemem();
    let disk = null;
    try { disk = diskSpace(await statfs(drive), drive); } catch { /* Keep CPU and RAM available on disk failure. */ }
    snapshot = { sampledAt: Date.now(), cpu: { percent }, memory: { total, used, percent: 100 * used / total }, disk };
    lastSample = Date.now();
    return snapshot;
  }
  return { read() {
    if (snapshot && Date.now() - lastSample < 2500) return Promise.resolve(snapshot);
    if (!inFlight) inFlight = sample().finally(() => { inFlight = undefined; });
    return inFlight;
  } };
}
