# Host resource monitor / 本机资源监控

![npm](https://img.shields.io/npm/v/dsh-resource-monitor) ![DSH plugin](https://img.shields.io/badge/DSH-plugin-4B5563) ![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-4B5563) ![Dependencies](https://img.shields.io/badge/dependencies-0-339933)

在 DSH 顶部居中显示整机 CPU 利用率、物理内存占用和磁盘空间使用率的轻量插件，点击可展开详情面板（60 秒趋势图、全部磁盘容量、DSH Host 进程占用、系统信息、阈值与刷新间隔设置）。一个包同时包含后端采样接口（`host-fetch.js`）和前端显示栏（`client.js`），无外部服务、无子进程、无凭据、不修改应用核心。

## 安装

需要支持 `dsh.bundle.patch` 的 DSH 与 Node.js 20+。

### 从 npm 安装

包名 `dsh-resource-monitor`：

1. 在 DSH desktop profile（`~/.dsh/profiles/desktop/package.json`）的 `dependencies` 中加入 `"dsh-resource-monitor": "^1.1.0"`。
2. 在同一文件的 `dsh.profile.bundles` 数组中追加 `"dsh-resource-monitor"`。
3. 在 profile 目录执行 `pnpm install`（或 `npm install`），然后完全重启 DSH。

### 从源码 / 本地目录安装

1. 克隆本仓库或链接到本地目录，例如 `E:\plugin-giyhub\dsh-resource-monitor`。
2. 在 DSH desktop profile（`~/.dsh/profiles/desktop/package.json`）的 `dependencies` 中加入：

```jsonc
"dsh-resource-monitor": "link:E:/plugin-giyhub/dsh-resource-monitor"
```

3. 在同一文件的 `dsh.profile.bundles` 数组中追加 `"dsh-resource-monitor"`。
4. 在 profile 目录执行 `pnpm install`（或使用插件管理器安装），然后完全重启 DSH。

## 功能与行为

- CPU 使用所有逻辑处理器累计 idle/total 时间差的增量，不是 load average，也不是 DSH 进程占用。
- 物理内存 = 总量 − 操作系统报告的空闲内存。
- 磁盘：自动探测本机可用卷（Windows 探测 C:–Z: 中存在的盘符并缓存 5 分钟；其它平台默认根卷 `/`）；可用环境变量 `DSH_RESOURCE_MONITOR_DRIVES` 显式覆盖（逗号分隔，例如 `C:,D:` 或 `/,/data`）。顶栏显示占用率最高的一块，悬停或详情面板列出全部磁盘。百分比是已用空间，不是磁盘读写活动。
- DSH Host 进程：采样 DSH 宿主进程的 CPU 增量（按整机逻辑核心数折算为整机占比）与 RSS 常驻内存，显示在详情面板。
- 系统信息：平台、系统版本、架构、CPU 型号与核心数、系统运行时长、采样时间、Node 版本，显示在详情面板。
- 后端通过需要 owner 权限的 Connection RPC 接口提供数据，共享采样并合并请求，最多每 1 秒读一次；读某个磁盘失败不会影响 CPU、内存或其它磁盘。
- 前端默认每 3 秒刷新一次，可在详情面板选择 2 / 3 / 5 / 10 秒；页面隐藏时暂停，卸载时中止请求。连接失败会继续重试，并把旧值标记为过期，不当作实时值展示。
- 点击顶栏任意指标或 `▾` 按钮打开详情面板：最近 60 秒 CPU / 内存趋势图（前端环形缓冲 + SVG 迷你折线）、全部磁盘容量、DSH Host 占用、系统信息与设置；点击面板外部或按 Esc 关闭。悬浮或键盘聚焦单个指标仍显示即时提示。
- 告警阈值默认 ≥ 85% 警告、≥ 95% 严重警告，可在详情面板调整（警告 5–98%，严重 6–100%，严重值始终大于警告值）。刷新间隔与阈值保存在浏览器 localStorage（键 `dsh-resource-monitor:settings:v1`），可一键恢复默认。
- 折叠图标：点击 `−` 将顶栏折叠为一个小图标（颜色反映当前最严重告警），点击图标恢复；窗口窄于 720 px 时自动只显示图标，点击图标直接打开详情面板，不再完全隐藏。
- 禁用 `dsh-resource-monitor` 即同时隐藏显示栏并停止采样。

## 工作原理

1. `host-fetch.js` 在 host 侧注册 `POST /api/local-resource-monitor/read`，调用 `metrics.js` 中的采样器。
2. `metrics.js` 每次采样返回 `sampledAt`、`cpu.percent`、`memory`、`disk`（最满磁盘，兼容旧字段）、`disks`、`host`（宿主 CPU / RSS）、`system`（系统信息）。
3. `client.js` 通过 `shell.overlay` 槽位渲染顶部资源条，通过 `ctx.connection.rpc.call('/api', 'local-resource-monitor/read', ...)` 拉取数据。
4. `cordis.patch.yml` 以 `local-resource-monitor` 为 id 插入唯一的 bundle 入口。

## 仓库结构

```
dsh-resource-monitor/
├── package.json        # bundle + client 清单、exports
├── cordis.patch.yml    # 插件入口声明
├── host-fetch.js       # 认证后的采样接口
├── metrics.js          # CPU / 内存 / 多磁盘 / Host 进程 / 系统信息采样与合并
├── client.js           # 顶部资源条、趋势图与详情面板 UI
├── locale/             # en / zh 插件元数据
├── icon.svg            # 图标
├── metrics.test.js     # 采样单元测试
└── host-fetch.test.js  # 接口包络测试
```

## 测试

```bash
node metrics.test.js
node host-fetch.test.js
node --check client.js
```

## 说明

这是覆盖在用户选定顶部居中区域的浮层；在标题栏非常拥挤的桌面布局上可能需要调整位置。图标为原创 SVG。
