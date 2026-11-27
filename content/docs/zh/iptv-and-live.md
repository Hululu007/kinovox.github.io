---
title: 直播插件（AngelLive 兼容）与 IPTV 播放列表
description: 完整规范：AngelLive 插件仓库、LiveParsePlugin 9 个导出方法、登录事务 Cookie 注入，以及 M3U / #genre# TXT 直播列表。
---

LiveDeck 在直播领域原生兼容 **AngelLive JS 插件规范（`plugin_repo` + `.zip` 插件包）** 与 **IPTV 播放列表（M3U / M3U8 / `#genre#` TXT）**，并在扩展页统一聚合调度。

## 一、AngelLive 兼容直播插件开发

### 1. 插件仓库订阅索引（`plugins.json`）

```json
{
  "apiVersion": 1,
  "generatedAt": "2026-11-27T00:00:00Z",
  "sourceName": "Example Live Plugins",
  "plugins": [
    {
      "pluginId": "example-live",
      "version": "1.0.5",
      "platform": "example",
      "platformName": "示例直播",
      "displayName": "示例直播插件",
      "platformDescription": "支持高清直播流与实时弹幕",
      "changelog": ["1.0.5: 修复播放地址鉴权"],
      "zipURL": "https://cdn.example.com/example-live-1.0.5.zip",
      "zipURLs": [
        "https://cdn.example.com/example-live-1.0.5.zip",
        "https://mirror.example.com/example-live-1.0.5.zip"
      ],
      "sha256": "<64位小写SHA-256>",
      "icon": "assets/icon.png",
      "auth": {
        "required": false,
        "credentialKinds": ["cookie"],
        "supportsStatusCheck": true,
        "supportsValidation": true
      },
      "capabilities": {
        "home": { "status": "available" },
        "categories": { "status": "available" },
        "search": { "status": "available" },
        "danmaku": { "status": "available" }
      }
    }
  ]
}
```

LiveDeck 特性：

- 优先尝试 `zipURL`，失败自动故障转移 `zipURLs[]`，强校验 `sha256` 与 Zip-Slip 防护；
- 跨源选取最高 SemVer 版本，启动与扩展页打开（60 秒节流）时自动更新已安装扩展（绝不强制回装已卸载插件）；
- 本地导入 `.json` 仓库时托管于 `data_dir/local_subscriptions/`，支持断网离线浏览与 90 天墓碑同步。

### 2. `.zip` 插件包结构与 `manifest.json`

> [!WARNING]
> **保留命名空间**：任何 JS 直播插件禁止使用以 `playlist:` 开头的 `pluginId`，该命名空间为宿主 IPTV 实例专用。

```text
example-live/
├── manifest.json
├── index.js                 # entry 默认值
├── danmaku.js               # 可选，列在 preloadScripts 中预加载
└── assets/
    └── icon.png
```

```json
{
  "pluginId": "example-live",
  "version": "1.0.5",
  "apiVersion": 1,
  "entry": "index.js",
  "preloadScripts": ["danmaku.js"],
  "platform": "example",
  "platformName": "示例直播",
  "displayName": "示例直播插件",
  "icon": "assets/icon.png",
  "capabilities": {
    "home": { "status": "available" },
    "categories": { "status": "available" },
    "search": { "status": "available" },
    "danmaku": { "status": "available" }
  }
}
```

### 3. `LiveParsePlugin` 9 个导出方法

入口脚本需挂载至 `globalThis.LiveParsePlugin`（或 `module.exports`），支持同步与 `async/Promise` 返回：

| 方法 | 参数 | 返回格式说明 |
| :--- | :--- | :--- |
| `getHomeFeed` | `{}` | `{ schemaVersion, banners, sections: [{ id, title, items, seeAll? }] }` |
| `getCategories` | `{}` | `Category[]`，可带 `subList: SubCategory[]` |
| `getRooms` | `{ id, parentId?, page }` | 兼容返回 `RoomItem[]` 或 `{ hasMore, rooms: RoomItem[] }` |
| `search` | `{ keyword, page }` | 兼容返回 `RoomItem[]` 或 `{ hasMore, rooms: RoomItem[] }` |
| `getRoomDetail` | `{ roomId, userId? }` | 标准化直播间详情对象 |
| `getPlayback` | `{ roomId, userId? }` | `[{ cdn, qualitys: [{ roomId, title, qn, url, liveCodeType, liveType, userAgent?, headers?, playbackHints? }] }]` |
| `getLiveState` | `{ roomId, userId? }` | `{ state, rawState?, isLive? }` |
| `resolveShare` | `{ shareCode }` | 从分享短链或口令解析标准化 `RoomItem` |
| `getDanmaku` | `{ roomId, userId? }` | 返回 `{ args, headers, transport, runtime: { driver: "plugin_js_v1" } }` |

### 4. 登录态与 Cookie 自动注入

`Host.http.request` 原生兼容平铺参数与 AngelLive **认证信封形式**（`{ platformId, authMode, transactionId, request: { ... } }`）：

- `authMode: "platform_cookie"`：自动读取该平台保存在本地 Cookie 保险库里的 `Cookie`；
- `authMode: "login_transaction"`：合并登录事务临时 Cookie 与平台 Cookie；若响应携带 `Set-Cookie` 自动更新至对应 Cookie Jar。

```js
const res = await Host.http.request({
  platformId: "example-live",
  authMode: "platform_cookie",
  request: {
    url: "https://api.example.com/room/play",
    method: "GET"
  }
});
```

---

## 二、IPTV 电视直播列表（M3U / M3U8 / `#genre#` TXT）

无需编写插件包即可直接导入电视直播源，宿主通过 `playlist:<uuid>` 命名空间将其映射为标准直播平台卡片，并缓存于 `playlist_cache/`（10 分钟后台增量保鲜）：

### 1. M3U / M3U8 兼容特性

完整支持以下指令与属性：

- `#EXTM3U` / `#PLAYLIST` 标题识别；
- `#EXTINF` 扩展属性：`tvg-name`、`tvg-logo`（自动填充频道台标）、`group-title`；
- `#EXTGRP:<分组名>` 分组覆盖；
- 请求头透传：`#EXTVLCOPT:http-user-agent=...`、`#EXTVLCOPT:http-referrer=...`、`#KODIPROP:inputstream.adaptive.stream_headers=...`；
- 多线路合并与备注：`$` 备注以及 `#` 分隔的多线路 URL（`http://a.m3u8#http://b.m3u8`）自动合并到同一频道清晰度/线路切换面板。

```m3u
#EXTM3U
#EXTINF:-1 tvg-name="CCTV1" tvg-logo="https://example.com/cctv1.png" group-title="央视",CCTV-1 综合
#EXTVLCOPT:http-user-agent=LivePlayer/2.0
#EXTVLCOPT:http-referrer=https://tv.example.com/
https://cdn1.example.com/cctv1.m3u8#https://cdn2.example.com/cctv1.m3u8
```

### 2. TXT 分组列表格式（UTF-8 / GB18030 自动识别）

```text
央视频道,#genre#
CCTV-1 综合,https://cdn1.example.com/cctv1.m3u8#https://cdn2.example.com/cctv1.m3u8
CCTV-5 体育,https://cdn1.example.com/cctv5.m3u8

地方卫视,#genre#
湖南卫视,https://cdn1.example.com/hn.m3u8
```

> [!NOTE]
> LiveDeck 会自动为 IPTV 频道探测 `#EXT-X-STREAM-INF` Master M3U8 中的多分辨率子流以及 HTTP 30x 重定向，进入纯播放模式（`getDanmaku` 自动标记为不支持）。
