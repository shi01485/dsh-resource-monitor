window.__ModuleLoader__.load({
  id: '@CYU/dsh-resource-monitor',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const ns = 'localResourceMonitor';
    const dictionaries = {
      en: {
        label: 'Host resources', cpu: 'CPU', memory: 'Memory', disk: 'Disk', loading: 'Sampling…', unavailable: 'Unavailable',
        retry: 'Connection lost · retrying', detail: 'DSH host computer', space: 'Space used (not disk activity)',
        high: 'High usage', critical: 'Critical usage', stale: 'Last sample — connection lost',
        host: 'DSH Host process', hostCpu: 'Host CPU', hostMemory: 'Host memory (RSS)',
        hostNote: 'CPU is normalized by all logical cores; memory is resident set size.',
        details: 'Show details', close: 'Close', detailsTitle: 'Host resource details', trends: 'Last 60 seconds',
        cpuTrend: 'CPU trend', memTrend: 'Memory trend', collecting: 'Collecting samples…', disksAll: 'Disk capacity',
        system: 'System information', systemOs: 'OS', systemCpu: 'CPU', systemUptime: 'Uptime', systemSampled: 'Sampled at', systemNode: 'Node',
        refresh: 'Refresh interval', seconds: 's', thresholds: 'Alert thresholds (%)', warnLabel: 'Warning', criticalLabel: 'Critical',
        reset: 'Reset defaults', collapse: 'Collapse to icon', expand: 'Expand resource monitor', openDetails: 'Show resource details',
        cores: 'cores',
      },
      zh: {
        label: '本机资源', cpu: 'CPU', memory: '内存', disk: '磁盘', loading: '采样中…', unavailable: '不可用',
        retry: '连接中断 · 正在重试', detail: 'DSH 所在电脑', space: '空间使用率（非磁盘活动率）',
        high: '高占用', critical: '严重占用', stale: '上次采样值 — 连接已中断',
        host: 'DSH Host 进程', hostCpu: '宿主 CPU', hostMemory: '宿主内存 (RSS)',
        hostNote: 'CPU 按整机逻辑核心数折算；内存为常驻集大小。',
        details: '查看详情', close: '关闭', detailsTitle: '本机资源详情', trends: '最近 60 秒',
        cpuTrend: 'CPU 趋势', memTrend: '内存趋势', collecting: '正在收集采样…', disksAll: '磁盘容量',
        system: '系统信息', systemOs: '系统', systemCpu: '处理器', systemUptime: '已运行', systemSampled: '采样时间', systemNode: 'Node',
        refresh: '刷新间隔', seconds: '秒', thresholds: '告警阈值（%）', warnLabel: '警告', criticalLabel: '严重',
        reset: '恢复默认', collapse: '折叠为图标', expand: '展开资源监控', openDetails: '查看资源详情',
        cores: '核',
      },
    };
    const REFRESH_OPTIONS = [2, 3, 5, 10];
    const DEFAULT_SETTINGS = { refreshSeconds: 3, warnPercent: 85, criticalPercent: 95, collapsed: false };
    const SETTINGS_KEY = 'dsh-resource-monitor:settings:v1';
    function clampInt(value, min, max, fallback) {
      const number = Number(value);
      if (!Number.isFinite(number)) return fallback;
      return Math.min(max, Math.max(min, Math.round(number)));
    }
    function normalizeSettings(value) {
      const source = value && typeof value === 'object' ? value : {};
      const warnPercent = clampInt(source.warnPercent, 5, 98, DEFAULT_SETTINGS.warnPercent);
      let criticalPercent = clampInt(source.criticalPercent, 6, 100, DEFAULT_SETTINGS.criticalPercent);
      if (criticalPercent <= warnPercent) criticalPercent = Math.min(100, warnPercent + 1);
      const refreshSeconds = REFRESH_OPTIONS.includes(Number(source.refreshSeconds)) ? Number(source.refreshSeconds) : DEFAULT_SETTINGS.refreshSeconds;
      return { refreshSeconds, warnPercent, criticalPercent, collapsed: Boolean(source.collapsed) };
    }
    function loadSettings() {
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY);
        return normalizeSettings(raw ? JSON.parse(raw) : null);
      } catch {
        return { ...DEFAULT_SETTINGS };
      }
    }
    function saveSettings(settings) {
      try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
    }
    function gb(value) { return (value / 1073741824).toFixed(1); }
    function mb(value) { return (value / 1048576).toFixed(0); }
    function driveLabel(drive) { return String(drive || '').replace(/[\\/]+$/, '') || '/'; }
    function formatUptime(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) return '—';
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      if (days > 0) return days + 'd ' + hours + 'h ' + minutes + 'm';
      if (hours > 0) return hours + 'h ' + minutes + 'm';
      return minutes + 'm';
    }
    function formatTime(ms) {
      try { return new Date(ms).toLocaleTimeString([], { hour12: false }); } catch { return ''; }
    }
    function severityOf(percent, settings) {
      if (!Number.isFinite(percent)) return '';
      return percent >= settings.criticalPercent ? 'lrm-error' : percent >= settings.warnPercent ? 'lrm-warn' : '';
    }
    function worstSeverity(data, settings) {
      if (!data) return '';
      const values = [data.cpu?.percent, data.memory?.percent].concat((data.disks || []).map(d => d.percent));
      let worst = '';
      for (const value of values) {
        const severity = severityOf(value, settings);
        if (severity === 'lrm-error') return severity;
        if (severity === 'lrm-warn') worst = severity;
      }
      return worst;
    }
    const css = `
      .lrm-bar { position:fixed; top:6px; left:50%; transform:translateX(-50%); z-index:10; display:flex; align-items:center; gap:14px; box-sizing:border-box; max-width:calc(100vw - 430px); width:max-content; padding:5px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 78%,transparent); backdrop-filter:blur(10px); color:var(--dsw-alias-label-primary); font-size:11px; line-height:18px; font-variant-numeric:tabular-nums; white-space:nowrap; pointer-events:auto; -webkit-app-region:no-drag; }
      .lrm-metric { display:flex; align-items:center; gap:5px; cursor:pointer; outline-offset:3px; }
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
      .lrm-bar.lrm-open .lrm-tooltip { display:none; }
      .lrm-btn { appearance:none; border:0; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; line-height:1; padding:2px 4px; border-radius:4px; cursor:pointer; }
      .lrm-btn:hover,.lrm-btn:focus-visible { background:var(--dsw-alias-border-l1); color:var(--dsw-alias-label-primary); outline:none; }
      .lrm-bar.lrm-collapsed { max-width:calc(100vw - 16px); padding:4px 6px; gap:0; }
      .lrm-icon-btn { display:flex; align-items:center; justify-content:center; width:24px; height:24px; padding:0; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-brand-primary); cursor:pointer; }
      .lrm-icon-btn:hover,.lrm-icon-btn:focus-visible { background:var(--dsw-alias-border-l1); outline:none; }
      .lrm-icon-btn.lrm-warn { color:var(--dsw-alias-state-warn-primary); }
      .lrm-icon-btn.lrm-error { color:var(--dsw-alias-state-error-primary); }
      .lrm-panel { position:absolute; top:calc(100% + 8px); left:50%; transform:translateX(-50%); width:380px; max-width:calc(100vw - 24px); max-height:min(72vh,600px); overflow:auto; box-sizing:border-box; padding:12px 14px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-overlay); color:var(--dsw-alias-label-primary); font-size:12px; line-height:18px; white-space:normal; text-align:left; cursor:default; box-shadow:0 8px 24px rgba(0,0,0,.18); }
      .lrm-panel-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; }
      .lrm-section { margin-top:10px; padding-top:8px; border-top:1px solid var(--dsw-alias-border-l1); }
      .lrm-section-title { color:var(--dsw-alias-label-secondary); font-weight:600; margin-bottom:4px; }
      .lrm-row { display:flex; justify-content:space-between; gap:12px; }
      .lrm-row > span:first-child { flex:none; }
      .lrm-row > span:last-child { text-align:right; overflow-wrap:anywhere; }
      .lrm-disks .lrm-row { font-variant-numeric:tabular-nums; }
      .lrm-muted { color:var(--dsw-alias-label-secondary); }
      .lrm-note { color:var(--dsw-alias-label-secondary); font-size:11px; line-height:16px; margin-top:4px; }
      .lrm-trend { margin-bottom:8px; }
      .lrm-trend-head { display:flex; justify-content:space-between; color:var(--dsw-alias-label-secondary); margin-bottom:2px; }
      .lrm-spark { display:block; width:100%; height:46px; }
      .lrm-spark-grid { stroke:var(--dsw-alias-border-l1); stroke-width:1; }
      .lrm-spark-warn { stroke:var(--dsw-alias-state-warn-primary); stroke-width:1; stroke-dasharray:3 3; opacity:.6; }
      .lrm-spark-crit { stroke:var(--dsw-alias-state-error-primary); stroke-width:1; stroke-dasharray:3 3; opacity:.6; }
      .lrm-spark-empty { height:46px; display:flex; align-items:center; justify-content:center; color:var(--dsw-alias-label-secondary); border:1px dashed var(--dsw-alias-border-l1); border-radius:6px; }
      .lrm-setting-row { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:6px; }
      .lrm-setting-row select,.lrm-setting-row input { font:inherit; color:var(--dsw-alias-label-primary); background:transparent; border:1px solid var(--dsw-alias-border-l1); border-radius:4px; padding:1px 4px; }
      .lrm-setting-row select { cursor:pointer; }
      .lrm-thresholds { display:flex; align-items:center; gap:4px; }
      .lrm-thresholds input { width:48px; text-align:right; font-variant-numeric:tabular-nums; }
      .lrm-reset { border:1px solid var(--dsw-alias-border-l1); padding:2px 8px; }
      @media(min-width:720px) and (max-width:850px) { .lrm-bar { gap:6px; font-size:10px; padding:3px 6px; } }
      @media(max-width:1000px) { .lrm-bar { gap:9px; padding:4px 9px; max-width:calc(100vw - 340px); } .lrm-track { display:none; } }
    `;
    function GaugeIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': true, focusable: false },
        h('rect', { x: 2, y: 8, width: 3, height: 6, rx: 0.5, fill: 'currentColor' }),
        h('rect', { x: 6.5, y: 5, width: 3, height: 9, rx: 0.5, fill: 'currentColor' }),
        h('rect', { x: 11, y: 2, width: 3, height: 12, rx: 0.5, fill: 'currentColor' }));
    }
    function Sparkline(props) {
      const W = 320;
      const H = 46;
      const PAD = 4;
      const now = Date.now();
      const visible = (props.points || []).filter(p => Number.isFinite(p.value) && p.t >= now - 60000);
      let chart = null;
      if (visible.length >= 2) {
        const x = p => Math.max(0, Math.min(W, W - ((now - p.t) / 60000) * W));
        const y = v => PAD + (100 - Math.max(0, Math.min(100, v))) / 100 * (H - PAD * 2);
        const coords = visible.map(p => x(p).toFixed(1) + ',' + y(p.value).toFixed(1)).join(' ');
        const last = visible[visible.length - 1];
        chart = h('svg', { className: 'lrm-spark', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', role: 'img', 'aria-label': props.label + ' · ' + props.t('trends') },
          h('line', { x1: 0, x2: W, y1: y(50), y2: y(50), className: 'lrm-spark-grid' }),
          h('line', { x1: 0, x2: W, y1: y(props.settings.warnPercent), y2: y(props.settings.warnPercent), className: 'lrm-spark-warn' }),
          h('line', { x1: 0, x2: W, y1: y(props.settings.criticalPercent), y2: y(props.settings.criticalPercent), className: 'lrm-spark-crit' }),
          h('polyline', { points: coords, fill: 'none', stroke: 'var(--dsw-alias-brand-primary)', strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round', vectorEffect: 'non-scaling-stroke' }),
          h('circle', { cx: x(last), cy: y(last.value), r: 2.2, fill: 'var(--dsw-alias-brand-primary)' }));
      }
      return h('div', { className: 'lrm-trend' },
        h('div', { className: 'lrm-trend-head' }, h('span', null, props.label), h('span', null, props.t('trends'))),
        chart || h('div', { className: 'lrm-spark-empty' }, props.t('collecting')));
    }
    return {
      inject: ['slots', 'locale', 'connection'],
      apply(ctx) {
        for (const [locale, dict] of Object.entries(dictionaries)) ctx.effect(() => ctx.locale.register(ns, locale, dict));
        const t = ctx.locale.bind(ns);
        function Monitor() {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot());
          const [state, setState] = React.useState({ data: null, failed: false });
          const [settings, setSettings] = React.useState(loadSettings);
          const [open, setOpen] = React.useState(false);
          const [narrow, setNarrow] = React.useState(() => window.innerWidth < 720);
          const historyRef = React.useRef([]);
          const barRef = React.useRef(null);
          const refreshSeconds = settings.refreshSeconds;
          const updateSettings = React.useCallback(patch => {
            setSettings(previous => {
              const next = normalizeSettings({ ...previous, ...patch });
              saveSettings(next);
              return next;
            });
          }, []);
          React.useEffect(() => {
            const onResize = () => setNarrow(window.innerWidth < 720);
            window.addEventListener('resize', onResize);
            return () => window.removeEventListener('resize', onResize);
          }, []);
          React.useEffect(() => {
            let stopped = false;
            let timer;
            let active;
            async function poll() {
              if (stopped) return;
              if (!document.hidden) {
                active = new AbortController();
                const timeout = setTimeout(() => active.abort(), 5000);
                try {
                  const result = await ctx.connection.rpc.call('/api', 'local-resource-monitor/read', null, active.signal);
                  if (!result.ok) throw new Error(result.error.message);
                  if (!stopped) {
                    setState({ data: result.value, failed: false });
                    const now = Date.now();
                    historyRef.current.push({ t: now, cpu: result.value.cpu?.percent, mem: result.value.memory?.percent });
                    const cutoff = now - 60000;
                    while (historyRef.current.length && historyRef.current[0].t < cutoff) historyRef.current.shift();
                  }
                } catch {
                  if (!stopped) setState(previous => ({ ...previous, failed: true }));
                } finally { clearTimeout(timeout); }
              }
              if (!stopped) timer = setTimeout(poll, refreshSeconds * 1000);
            }
            poll();
            return () => { stopped = true; clearTimeout(timer); active?.abort(); };
          }, [refreshSeconds]);
          React.useEffect(() => {
            if (!open) return;
            const onDown = event => { if (barRef.current && !barRef.current.contains(event.target)) setOpen(false); };
            const onKey = event => { if (event.key === 'Escape') setOpen(false); };
            document.addEventListener('pointerdown', onDown, true);
            document.addEventListener('keydown', onKey);
            return () => {
              document.removeEventListener('pointerdown', onDown, true);
              document.removeEventListener('keydown', onKey);
            };
          }, [open]);
          const data = state.data;
          const disks = Array.isArray(data?.disks) ? data.disks : (data?.disk ? [data.disk] : []);
          const worst = data?.disk || disks[0] || null;
          const host = data?.host || null;
          const system = data?.system || null;
          function metric(key, value, detail) {
            const percent = value?.percent;
            const available = Number.isFinite(percent);
            const severity = severityOf(percent, settings);
            const label = key === 'disk' && value?.drive ? t('disk') + ' ' + driveLabel(value.drive) : t(key);
            const title = label + ': ' + (available ? percent.toFixed(1) + '%' : t('unavailable')) + (detail ? ' · ' + detail : '')
              + ' · ' + t('detail') + ' · ' + t('refresh') + ' ' + settings.refreshSeconds + t('seconds')
              + (state.failed ? ' · ' + t('stale') : '');
            const fullTitle = (severity ? t(percent >= settings.criticalPercent ? 'critical' : 'high') + ' · ' : '') + title;
            return h('span', { key, className: 'lrm-metric ' + severity, tabIndex: 0, 'aria-label': label + ' ' + (available ? Math.round(percent) + '%' : t('unavailable')), 'aria-describedby': 'lrm-tip-' + key },
              h('span', { className: 'lrm-label' }, label),
              h('span', { className: 'lrm-value' }, (severity ? '! ' : '') + (available ? Math.round(percent) + '%' : '—')),
              h('span', { className: 'lrm-track', 'aria-hidden': true }, h('span', { className: 'lrm-fill', style: { width: (available ? Math.max(0, Math.min(100, percent)) : 0) + '%' } })),
              h('span', { className: 'lrm-tooltip', id: 'lrm-tip-' + key, role: 'tooltip' }, fullTitle));
          }
          function renderPanel() {
            const diskList = disks.length
              ? h('div', { className: 'lrm-disks' }, disks.map(disk => {
                  const severity = severityOf(disk.percent, settings);
                  return h('div', { key: disk.drive, className: 'lrm-row ' + severity },
                    h('span', null, driveLabel(disk.drive)),
                    h('span', null, gb(disk.used) + ' / ' + gb(disk.total) + ' GiB · ' + (Number.isFinite(disk.percent) ? disk.percent.toFixed(1) : '—') + '%'));
                }))
              : h('div', { className: 'lrm-muted' }, t('unavailable'));
            const hostText = host
              ? h('div', null,
                  h('div', { className: 'lrm-row' }, h('span', { className: 'lrm-muted' }, t('hostCpu')), h('span', null, Number.isFinite(host.cpuPercent) ? host.cpuPercent.toFixed(1) + '%' : '—')),
                  h('div', { className: 'lrm-row' }, h('span', { className: 'lrm-muted' }, t('hostMemory')), h('span', null, mb(host.rss) + ' MB')),
                  h('div', { className: 'lrm-note' }, t('hostNote')))
              : h('div', { className: 'lrm-muted' }, t('unavailable'));
            const systemText = system
              ? h('div', null,
                  h('div', { className: 'lrm-row' }, h('span', { className: 'lrm-muted' }, t('systemOs')), h('span', null, system.platform + ' ' + system.release + ' · ' + system.arch)),
                  h('div', { className: 'lrm-row' }, h('span', { className: 'lrm-muted' }, t('systemCpu')), h('span', null, system.cpuModel + ' · ' + system.cpuCount + ' ' + t('cores'))),
                  h('div', { className: 'lrm-row' }, h('span', { className: 'lrm-muted' }, t('systemUptime')), h('span', null, formatUptime(system.uptime))),
                  h('div', { className: 'lrm-row' }, h('span', { className: 'lrm-muted' }, t('systemSampled')), h('span', null, data ? formatTime(data.sampledAt) : '—')),
                  h('div', { className: 'lrm-row' }, h('span', { className: 'lrm-muted' }, t('systemNode')), h('span', null, system.node)))
              : h('div', { className: 'lrm-muted' }, t('unavailable'));
            const cpuPoints = historyRef.current.map(sample => ({ t: sample.t, value: sample.cpu }));
            const memPoints = historyRef.current.map(sample => ({ t: sample.t, value: sample.mem }));
            return h('div', { className: 'lrm-panel', role: 'dialog', 'aria-label': t('detailsTitle'), onClick: event => event.stopPropagation() },
              h('div', { className: 'lrm-panel-head' },
                h('strong', null, t('detailsTitle')),
                h('button', { type: 'button', className: 'lrm-btn', 'aria-label': t('close'), title: t('close'), onClick: () => setOpen(false) }, '×')),
              h(Sparkline, { points: cpuPoints, label: t('cpuTrend'), settings, t }),
              h(Sparkline, { points: memPoints, label: t('memTrend'), settings, t }),
              h('div', { className: 'lrm-section' }, h('div', { className: 'lrm-section-title' }, t('disksAll')), diskList),
              h('div', { className: 'lrm-section' }, h('div', { className: 'lrm-section-title' }, t('host')), hostText),
              h('div', { className: 'lrm-section' }, h('div', { className: 'lrm-section-title' }, t('system')), systemText),
              h('div', { className: 'lrm-section' },
                h('div', { className: 'lrm-section-title' }, t('refresh') + ' · ' + t('thresholds')),
                h('div', { className: 'lrm-setting-row' },
                  h('label', { htmlFor: 'lrm-refresh' }, t('refresh')),
                  h('select', { id: 'lrm-refresh', value: settings.refreshSeconds, onChange: event => updateSettings({ refreshSeconds: Number(event.target.value) }) },
                    REFRESH_OPTIONS.map(seconds => h('option', { key: seconds, value: seconds }, seconds + ' ' + t('seconds'))))),
                h('div', { className: 'lrm-setting-row' },
                  h('label', null, t('thresholds')),
                  h('span', { className: 'lrm-thresholds' },
                    h('input', { type: 'number', min: 5, max: 98, value: settings.warnPercent, 'aria-label': t('warnLabel'), title: t('warnLabel'), onChange: event => { if (event.target.value !== '') updateSettings({ warnPercent: Number(event.target.value) }); } }),
                    h('span', null, ' / '),
                    h('input', { type: 'number', min: 6, max: 100, value: settings.criticalPercent, 'aria-label': t('criticalLabel'), title: t('criticalLabel'), onChange: event => { if (event.target.value !== '') updateSettings({ criticalPercent: Number(event.target.value) }); } }))),
                h('div', { className: 'lrm-setting-row' },
                  h('span', { className: 'lrm-note' }, t('warnLabel') + ' / ' + t('criticalLabel')),
                  h('button', { type: 'button', className: 'lrm-btn lrm-reset', onClick: () => updateSettings({ refreshSeconds: DEFAULT_SETTINGS.refreshSeconds, warnPercent: DEFAULT_SETTINGS.warnPercent, criticalPercent: DEFAULT_SETTINGS.criticalPercent }) }, t('reset')))));
          }
          const collapsed = settings.collapsed || narrow;
          if (collapsed) {
            const summary = data
              ? t('label') + ' · ' + t('cpu') + ' ' + (Number.isFinite(data.cpu?.percent) ? Math.round(data.cpu.percent) + '%' : '—')
                + ' · ' + t('memory') + ' ' + (Number.isFinite(data.memory?.percent) ? Math.round(data.memory.percent) + '%' : '—')
                + ' · ' + t('disk') + ' ' + (Number.isFinite(worst?.percent) ? Math.round(worst.percent) + '%' : '—')
              : t('label');
            const onIcon = event => {
              event.stopPropagation();
              if (narrow) setOpen(previous => !previous);
              else updateSettings({ collapsed: false });
            };
            return h(React.Fragment, null, h('style', null, css),
              h('section', { ref: barRef, className: 'lrm-bar lrm-collapsed' + (open ? ' lrm-open' : ''), 'aria-label': t('label') },
                h('button', { type: 'button', className: 'lrm-icon-btn ' + worstSeverity(data, settings), 'aria-label': narrow ? t('openDetails') : t('expand'), title: summary, onClick: onIcon }, h(GaugeIcon)),
                open ? renderPanel() : null));
          }
          return h(React.Fragment, null, h('style', null, css),
            h('section', { ref: barRef, className: 'lrm-bar' + (open ? ' lrm-open' : ''), 'aria-label': t('label'), onClick: () => { if (!open) setOpen(true); } },
              metric('cpu', data?.cpu),
              metric('memory', data?.memory, data ? gb(data.memory.used) + ' / ' + gb(data.memory.total) + ' GiB' : ''),
              metric('disk', worst, worst ? gb(worst.used) + ' / ' + gb(worst.total) + ' GiB · ' + t('space') : t('space')),
              !data || state.failed ? h('span', { className: 'lrm-status', role: 'status', title: t(state.failed ? 'retry' : 'loading'), 'aria-label': t(state.failed ? 'retry' : 'loading') }, state.failed ? '↻' : '…') : null,
              h('button', { type: 'button', className: 'lrm-btn', 'aria-label': t('details'), 'aria-expanded': open, title: t('details'), onClick: event => { event.stopPropagation(); setOpen(previous => !previous); } }, open ? '▴' : '▾'),
              h('button', { type: 'button', className: 'lrm-btn', 'aria-label': t('collapse'), title: t('collapse'), onClick: event => { event.stopPropagation(); setOpen(false); updateSettings({ collapsed: true }); } }, '−'),
              open ? renderPanel() : null));
        }
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: 'local-resource-monitor', order: 10 }, Monitor));
      },
    };
  },
});
