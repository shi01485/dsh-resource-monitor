import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply } from './host-fetch.js';
test('Authenticated fetch route returns metrics and rejects malformed envelope', async () => {
  let route;
  let disposed=false;
  const cleanups=[];
  apply({ effect(fn){cleanups.push(fn());}, connection:{fetch:{register(value){route=value;return ()=>{disposed=true;};}}}});
  assert.equal(route.path,'/api/local-resource-monitor/read');
  const request=body=>new Request('http://localhost'+route.path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const response=await route.fetch(request({rpcId:'test',method:'local-resource-monitor/read',payload:null}));
  const data=await response.json();
  assert.equal(data.rpcId,'test');assert.equal(data.result.ok,true);assert.ok(data.result.value.memory.total>0);
  assert.equal((await route.fetch(request({rpcId:'test',method:'wrong'}))).status,400);
  for(const cleanup of cleanups)await cleanup();assert.equal(disposed,true);
});
