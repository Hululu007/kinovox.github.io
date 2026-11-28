---
title: 用户与快速上手指南
description: 从导入订阅源、点播播放手势与时间轴弹幕，到 DLNA 代理投屏、WebDAV 云同步与隐藏 NSFW 开关。
---

本节介绍如何在桌面端与移动端快速配置并高效使用 KinoDeck。

## 1. 导入订阅源与自动识别

打开 **扩展与源 → 添加订阅**，你可以直接粘贴 HTTPS 链接或选择本地文件，KinoDeck 会自动嗅探内容格式并分流处理：

1. **统一能力清单（`kinodeck.manifest/v1`）**：弹出导入确认清单，可自由勾选或取消单个直播、IPTV、点播、网盘或弹幕源。导入本地文件时，KinoDeck 会将其托管备份至 `data_dir/local_manifests/`，后续原文件移动或删除仍可离线读取。
2. **直播插件仓库（`AngelLive plugin_repo`）**：识别 `plugins.json`，支持一键批量安装、单独更新以及基于 `sha256` 的镜像容灾下载。
3. **IPTV 列表（M3U / M3U8）**：预览解析出的频道数、分组结构，自动识别 `UTF-8` 与 `GB18030` 编码，并可预先设置默认 `User-Agent`。

## 2. 点播播放器手势与时间轴弹幕

| 功能 | 交互与可配置项 |
| :--- | :--- |
| **连续双击快进/快退** | 移动端双击左/右半区快退或快进（支持 `5s / 10s / 15s / 30s` 步长），短时间内连续点击可累加跳转秒数 |
| **长按临时倍速** | 长按画面以自定义倍速快进（默认 `2.0x`，可在播放设置调整 `1.5x–3.0x`），松手恢复原速 |
| **片头片尾跳过** | 支持全局设置跳过秒数或自动读取片源返回的 `skip.intro` / `skip.outro` / `skip.segments` 精准跳过 |
| **点播弹幕控制** | 播放器内支持实时切换内置或外部弹幕轨道、正负秒数偏移校准、以及手动输入关键词重新搜索绑定剧集（选择会自动持久化） |
| **自定义弹幕库 API** | 可在 **设置 → 播放 → 自定义影视弹幕库 API** 填写自部署 `danmu_api` 或弹弹Play 地址，并随备份跨端同步 |

## 3. 局域网 DLNA 投屏与 AirPlay

当播放流依赖 `Referer`、`User-Agent`、`Cookie` 或运行在插件本地代理（`kinodeck-proxy://`）上时，直接把原链发给智能电视往往返回 `403 Forbidden`。

- **开启「局域网中转代理」**：在投屏设备弹窗中勾选代理开关后，KinoDeck 会在局域网 IP 上启动转发中继，注入所有必需请求头并自动重写 M3U8 切片地址再推流给电视，兼容乐播投屏与各类原生 DLNA 设备。
- **macOS AirPlay**：在 macOS 端支持原生 AirPlay 投送。

## 4. 双轨存储与 WebDAV 云同步

KinoDeck 将应用数据严格隔离为「永不同步的本机偏好（`local/`）」与「支持云端合并与墓碑防复活（`synced/`）」两大目录：

```text
data_dir/
├── local/
│   ├── device.json              # LocalSettings：主题、语言、音量、窗口模式、allowNsfw（永不同步）
│   └── webdav.json              # WebDAV 服务器地址与凭据（仅本机存储）
├── synced/
│   ├── settings.json            # SyncedSettings：点播倍速、跳过秒数、屏蔽关键词、自定义弹幕 API
│   ├── manifests.json           # 清单快照 + 本地 itemOverrides + 90 天 tombstones
│   ├── subscriptions.json       # 插件仓库订阅 + 90 天 tombstones
│   ├── playlists.json           # IPTV 实例 + 90 天 tombstones
│   ├── live_favorites.json      # 直播收藏 + 90 天 tombstones
│   ├── vod_favorites.json       # 点播收藏 + 90 天 tombstones
│   └── vod_history.json         # 点播续播进度 + 90 天 tombstones
└── local_manifests/             # 本地导入的 manifest.json 托管副本
```

> [!TIP]
> **90 天墓碑（Tombstones）合并规则**：当你在一台设备删除某个订阅源或收藏条目时，KinoDeck 会记录一条删除时间戳。即使另一台设备仍保留旧记录，WebDAV 合并也会按最新时间戳决策，确保已删内容不会跨端复活。支持完整 `.zip` 导出与 AngelLive / SimpleLive JSON 备份迁移导入。

## 5. 隐藏的 NSFW 开关（连续点击 5 次版本号解锁）

当 `kinodeck.manifest/v1` 中某个条目的 `meta.nsfw` 为 `true` 时，KinoDeck 默认在**扩展列表、导入勾选弹窗、点播主页、聚合搜索及 Rust 后端**全部过滤隐藏。

如需开启显示：

1. 进入 **设置 → 通用 → 关于**（或「版本与更新」版本徽标）。
2. 在 **2.5 秒内连续点击版本号胶囊（例如 `v0.0.1`）5 次**（第 3–4 次会提示剩余点击次数）。
3. 解锁后将出现 **「启用NSFW内容」** 开关，打开后已导入清单中标记为 `nsfw: true` 的扩展与影视源会**立刻生效显示**，无需重新导入。

> [!WARNING]
> 该开关状态仅保存于本机 `local/device.json` 的 `general.allowNsfw` 字段，**绝不会随 WebDAV 或 `.zip` 备份同步到其它设备**。随时关闭开关即可重新全链路隐藏。

## 6. 常见问题排查

- **Windows 绿色包双击无画面？**：请将压缩包内的 `KinoDeck/` 完整文件夹解压出来，确保 `KinoDeck.exe` 同目录存在 `libmpv-2.dll`。
- **本地自建测试服务/NAS 接口报错？**：出于 SSRF 防护，KinoDeck 默认阻止扩展请求回环与内网 IP。请在扩展管理中找到对应清单并手动启用允许私网访问。
