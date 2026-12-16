import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpuTimes, cpuPercent, diskSpace, createSampler } from './metrics.js';
test('CPU sums all cores and calculates idle delta', () => {
  assert.deepEqual(cpuTimes([{times:{idle:20,user:10,sys:5}},{times:{idle:10,user:5,sys:0}}]), {idle:30,total:50});
  assert.equal(cpuPercent({idle:100,total:200},{idle:150,total:300}),50);
  assert.equal(cpuPercent({idle:1,total:1},{idle:1,total:1}),null);
  assert.equal(cpuPercent({idle:0,total:0},{idle:0,total:10}),100);
});
test('Disk space uses total and free blocks', () => {
  assert.deepEqual(diskSpace({blocks:100,bsize:4096,bfree:40},'C:\\'), {drive:'C:\\',total:409600,used:245760,percent:60});
  assert.equal(diskSpace({blocks:0,bsize:4096,bfree:0},'X:'),null);
});
test('Live sampler coalesces requests and returns real host metrics', async () => {
  const sampler=createSampler();
  const [a,b]=await Promise.all([sampler.read(),sampler.read()]);
  assert.equal(a,b);
  assert.equal(await sampler.read(),a);
  assert.ok(a.memory.total>0 && a.memory.used>=0 && a.memory.used<=a.memory.total);
  assert.ok(a.disk && a.disk.total>0 && a.disk.used>=0 && a.disk.used<=a.disk.total);
  console.log(JSON.stringify(a));
});
