import { createSampler } from './metrics.js';
export const inject = ['connection'];
export function apply(ctx, config = {}) {
  const sampler = createSampler(config && typeof config === 'object' ? config : {});
  ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/local-resource-monitor/read', methods: ['POST'], requestBody: 'buffered',
    async fetch(request) {
      const body = await request.json();
      if (body.method !== 'local-resource-monitor/read' || typeof body.rpcId !== 'string') return new Response('Invalid request', { status: 400 });
      return Response.json({ type: 'server-response', rpcId: body.rpcId, result: { ok: true, value: await sampler.read() } }, { headers: { 'Cache-Control': 'no-store' } });
    },
  }));
}
