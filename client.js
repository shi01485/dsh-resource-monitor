window.__ModuleLoader__.load({
  id: '@CYU/dsh-resource-monitor',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const ns = 'localResourceMonitor';
    const dictionaries = {
      en: { label: 'Host resources', cpu: 'CPU', memory: 'Memory', disk: 'Disk', loading: 'Sampling…', unavailable: 'Unavailable', retry: 'Connection lost · retrying', detail: 'Host computer · refreshes every 3 seconds', space: 'Space used (not disk activity)', high: 'High usage', critical: 'Critical usage', stale: 'Last sample — connection lost' },
      zh: { label: '本机资源', cpu: 'CPU', memory: '内存', disk: '磁盘', loading: '采样中…', unavailable: '不可用', retry: '连接中断 · 正在重试', detail: 'DSH 所在电脑 · 每 3 秒刷新', space: '空间使用率（非磁盘活动率）', high: '高占用', critical: '严重占用', stale: '上次采样值 — 连接已中断' },
    };
    const css = `
      .lrm-bar { position:fixed; top:6px; left:50%; transform:translateX(-50%); z-index:10; display:flex; align-items:center; gap:14px; box-sizing:border-box; max-width:calc(100vw - 430px); padding:5px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 78%,transparent); backdrop-filter:blur(10px); color:var(--dsw-alias-label-primary); font:11px/18px inherit; font-size:11px; line-height:18px; font-variant-numeric:tabular-nums; white-space:nowrap; pointer-events:auto; -webkit-app-region:no-drag; }
      .lrm-metric { display:flex; align-items:center; gap:5px; cursor:help; outline-offset:3px; }
      .lrm-label { color:var(--dsw-alias-label-secondary); }
      .lrm-value { min-width:30px; text-align:right; }
      .lrm-warn { color:var(--dsw-alias-state-warn-primary); }
      .lrm-error { color:var(--dsw-alias-state-error-primary); }
      .lrm-track { width:22px; height:3px; background:var(--dsw-alias-border-l1); border-radius:3px; overflow:hidden; }
      .lrm-fill { display:block; height:100%; background:var(--dsw-alias-brand-primary); }
      .lrm-warn .lrm-fill { background:var(--dsw-alias-state-warn-primary); }
      .lrm-error .lrm-fill { background:var(--dsw-alias-state-error-primary); }
      .lrm-status { color:var(--dsw-alias-state-warn-primary); }
      .lrm-tooltip { display:none; position:absolute; top:calc(100% + 8px); left:50%; transform:translateX(-50%); max-width:min(420px,80vw); width:max-content; white-space:normal; padding:8px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-overlay); color:var(--dsw-alias-label-primary); font-weight:normal; }
      .lrm-metric:hover .lrm-tooltip,.lrm-metric:focus .lrm-tooltip { display:block; }
      .lrm-bar { width:max-content; }
      @media(min-width:720px) and (max-width:850px) { .lrm-bar { gap:6px; font-size:10px; padding:3px 6px; } }
      @media(max-width:1000px) { .lrm-bar { gap:9px; padding:4px 9px; max-width:calc(100vw - 340px); } .lrm-track { display:none; } }
      @media(max-width:719px) { .lrm-bar { display:none; } }
    `;
    return {
      inject: ['slots', 'locale', 'connection'],
      apply(ctx) {
        for (const [locale, dict] of Object.entries(dictionaries)) ctx.effect(() => ctx.locale.register(ns, locale, dict));
        const t = ctx.locale.bind(ns);
        function Monitor() {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot());
          const [state, setState] = React.useState({ data: null, failed: false });
          React.useEffect(() => {
            let stopped = false;
            let timer;
            let active;
            async function poll() {
              if (stopped) return;
              if (!document.hidden && window.innerWidth >= 720) {
                active = new AbortController();
                const timeout = setTimeout(() => active.abort(), 5000);
                try {
                  const result = await ctx.connection.rpc.call('/api', 'local-resource-monitor/read', null, active.signal);
                  if (!result.ok) throw new Error(result.error.message);
                  if (!stopped) setState({ data: result.value, failed: false });
                } catch {
                  if (!stopped) setState(previous => ({ ...previous, failed: true }));
                } finally { clearTimeout(timeout); }
              }
              if (!stopped) timer = setTimeout(poll, 3000);
            }
            poll();
            return () => { stopped = true; clearTimeout(timer); active?.abort(); };
          }, []);
          const gb = value => (value / 1073741824).toFixed(1);
          function metric(key, value, detail) {
            const percent = value?.percent;
            const available = Number.isFinite(percent);
            const severity = available && percent >= 95 ? 'lrm-error' : available && percent >= 85 ? 'lrm-warn' : '';
            const label = key === 'disk' && value?.drive ? `${t('disk')} ${value.drive.replace(/\\$/, '')}` : t(key);
            const title = `${t(key)}: ${available ? `${percent.toFixed(1)}%` : t('unavailable')}${detail ? ` · ${detail}` : ''} · ${t('detail')}${state.failed ? ` · ${t('stale')}` : ''}`;
            const fullTitle = `${severity ? `${t(percent >= 95 ? 'critical' : 'high')} · ` : ''}${title}`;
            return h('span', { key, className: `lrm-metric ${severity}`, tabIndex: 0, 'aria-label': `${label} ${available ? `${Math.round(percent)}%` : t('unavailable')}`, 'aria-describedby': `lrm-tip-${key}` },
              h('span', { className: 'lrm-label' }, label),
              h('span', { className: 'lrm-value' }, `${severity ? '! ' : ''}${available ? `${Math.round(percent)}%` : '—'}`),
              h('span', { className: 'lrm-track', 'aria-hidden': true }, h('span', { className: 'lrm-fill', style: { width: `${available ? percent : 0}%` } })),
              h('span', { className: 'lrm-tooltip', id: `lrm-tip-${key}`, role: 'tooltip' }, fullTitle));
          }
          const data = state.data;
          return h(React.Fragment, null, h('style', null, css),
            h('section', { className: 'lrm-bar', 'aria-label': t('label') },
              metric('cpu', data?.cpu),
              metric('memory', data?.memory, data ? `${gb(data.memory.used)} / ${gb(data.memory.total)} GiB` : ''),
              metric('disk', data?.disk, data?.disk ? `${gb(data.disk.used)} / ${gb(data.disk.total)} GiB · ${t('space')}` : t('space')),
              !data || state.failed ? h('span', { className: 'lrm-status', role: 'status', title: t(state.failed ? 'retry' : 'loading'), 'aria-label': t(state.failed ? 'retry' : 'loading') }, state.failed ? '↻' : '…') : null));
        }
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: 'local-resource-monitor', order: 10 }, Monitor));
      },
    };
  },
});
