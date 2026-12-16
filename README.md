# Host resource monitor / 本机资源监控

![DSH plugin](https://img.shields.io/badge/DSH-plugin-4B5563) ![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-4B5563) ![Dependencies](https://img.shields.io/badge/dependencies-0-339933)

在 DSH 顶部居中显示整机 CPU 利用率、物理内存占用和系统盘空间使用率的轻量插件。一个包同时包含后端采样接口（`host-fetch.js`）和前端显示栏（`client.js`），无外部服务、无子进程、无凭据、不修改应用核心。

## 安装

1. 克隆或链接本仓库到本地，例如 `E:\plugin-giyhub\dsh-resource-monitor`。
2. 在 DSH desktop profile（`~/.dsh/profiles/desktop/package.json`）的 `dependencies` 中加入：

```jsonc
"@CYU/dsh-resource-monitor": "link:E:/plugin-giyhub/dsh-resource-monitor"
```

3. 在同一文件的 `dsh.profile.bundles` 数组中追加 `"@CYU/dsh-resource-monitor"`。
4. 在 profile 目录执行 `pnpm install`（或使用插件管理器安装），然后完全重启 DSH。

## 功能与行为

- CPU 使用所有逻辑处理器累计 idle/total 时间差的增量，不是 load average，也不是 DSH 进程占用。
- 物理内存 = 总量 − 操作系统报告的空闲内存。
- 磁盘为 Windows 的 `SystemDrive`（通常 C:）或其它平台的根卷；悬停/聚焦提示中显示 GiB 容量，百分比是已用空间，不是磁盘读写活动。
- 后端通过需要 owner 权限的 Connection RPC 接口提供数据，共享采样并合并请求，最多每 2.5 秒读一次；读磁盘失败不会影响 CPU 和内存。
- 前端每 3 秒刷新一次；页面隐藏或窗口窄于 720 px 时暂停，卸载时中止请求。连接失败会继续重试，且不会把旧值当作实时值展示。
- 占用 ≥ 85% 警告，≥ 95% 严重警告。窗口过小时隐藏，避免遮挡导航。
- 禁用 `@CYU/dsh-resource-monitor` 即同时隐藏显示栏并停止采样。

## 工作原理

1. `host-fetch.js` 在 host 侧注册 `POST /api/local-resource-monitor/read`，调用 `metrics.js` 中的采样器。
2. `client.js` 通过 `shell.overlay` 槽位渲染顶部资源条，通过 `ctx.connection.rpc.call('/api', 'local-resource-monitor/read', ...)` 拉取数据。
3. `cordis.patch.yml` 以 `local-resource-monitor` 为 id 插入唯一的 bundle 入口。

## 仓库结构

```
dsh-resource-monitor/
├── package.json        # bundle + client 清单、exports
├── cordis.patch.yml    # 插件入口声明
├── host-fetch.js       # 认证后的采样接口
├── metrics.js          # CPU / 内存 / 磁盘采样与合并
├── client.js           # 顶部资源条 UI
├── locale/             # en / zh 插件元数据
├── icon.svg            # 图标
├── metrics.test.js     # 采样单元测试
└── host-fetch.test.js  # 接口包络测试
```

## 测试

```bash
node metrics.test.js
node host-fetch.test.js
```

## 说明

这是覆盖在用户选定顶部居中区域的浮层；在标题栏非常拥挤的桌面布局上可能需要调整位置。图标为原创 SVG。
