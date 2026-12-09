---
title: 直播插件（AngelLive / Manifest）与 IPTV 播放列表
description: 完整规范：AngelLive 插件仓库、kinovox.manifest/v1 直播条目（angellive_zip / script_js / playlist）、LiveParsePlugin 9 个导出方法，以及 M3U / M3U8 直播列表。
---

Kinovox 在直播领域同时支持 **AngelLive JS 插件规范（`plugin_repo` + `.zip` 插件包）**、**统一清单 `kinovox.manifest/v1` 中的直播与 IPTV 条目（`angellive_zip` / 直播 `script_js` / `playlist`）** 以及 **独立 M3U / M3U8 播放列表**，并在扩展页与直播平台页统一调度。

## 一、AngelLive 兼容直播插件开发

> [!IMPORTANT]
> **向下兼容说明**：Kinovox 对原版 AngelLive 直播插件采用**超集兼容**——原版 AngelLive `.zip` / `plugins.json` 插件可直接运行，无需修改。若你的直播插件还希望回跑在原版 AngelLive 上，请勿无降级直接调用 `Host.crypto`、`Host.html`、`Host.storage`、`Host.cloud` 等 Kinovox 独有扩展，具体边界见 [`/docs/js-sdk/`](/docs/js-sdk/)。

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

Kinovox 特性：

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

### 5. 完整可运行的 AngelLive 直播插件示例（`index.js` + `danmaku.js`）

下面展示一个包含全部 9 个 `LiveParsePlugin` 导出方法、登录态信封请求与 `plugin_js_v1` 实时弹幕脚本的完整 `.zip` 插件示例：

#### `index.js`

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />
(function (global) {
  "use strict";

  const API = "https://live-api.example.com";
  const ORIGIN = "https://live.example.com";

  async function apiGet(path, params, authMode) {
    const res = await Host.http.request({
      platformId: "example-live",
      authMode: authMode || "platform_cookie",
      request: {
        url: API + path,
        method: "GET",
        params: params || {},
        headers: {
          Referer: ORIGIN + "/",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
        },
        timeout: 10
      }
    });
    if (!res.ok) {
      Host.raise("NETWORK_ERROR", `HTTP ${res.status} on ${path}`);
    }
    return res.json();
  }

  function mapRoom(r) {
    return {
      roomId: String(r.room_id),
      title: String(r.title || ""),
      cover: String(r.cover || ""),
      userName: String(r.anchor_name || ""),
      userAvatar: String(r.avatar || ""),
      online: Number(r.hot || 0),
      areaName: String(r.area_name || ""),
      liveStatus: r.live_status === 1 ? "living" : "offline",
      isLive: r.live_status === 1
    };
  }

  global.LiveParsePlugin = {
    async getHomeFeed() {
      const body = await apiGet("/v1/home");
      return {
        schemaVersion: 1,
        banners: body.banners || [],
        sections: (body.sections || []).map((s) => ({
          id: String(s.id),
          title: String(s.title),
          items: (s.rooms || []).map(mapRoom),
          seeAll: Boolean(s.hasMore)
        }))
      };
    },

    async getCategories() {
      const body = await apiGet("/v1/categories");
      return (body.data || []).map((cat) => ({
        id: String(cat.id),
        name: String(cat.name),
        subList: (cat.children || []).map((sub) => ({
          id: String(sub.id),
          parentId: String(cat.id),
          name: String(sub.name),
          pic: sub.icon || ""
        }))
      }));
    },

    async getRooms({ id, parentId, page }) {
      const body = await apiGet("/v1/rooms", {
        cateId: String(id),
        parentId: String(parentId || ""),
        page: String(page || 1)
      });
      const list = (body.data && body.data.list) || [];
      return { hasMore: Boolean(body.data && body.data.hasMore), rooms: list.map(mapRoom) };
    },

    async search({ keyword, page }) {
      const body = await apiGet("/v1/search", { q: keyword, page: String(page || 1) });
      const list = (body.data && body.data.list) || [];
      return { hasMore: Boolean(body.data && body.data.hasMore), rooms: list.map(mapRoom) };
    },

    async getRoomDetail({ roomId }) {
      const body = await apiGet("/v1/room/detail", { roomId: String(roomId) });
      const d = body.data || {};
      return {
        roomId: String(roomId),
        userId: String(d.uid || ""),
        title: String(d.title || ""),
        cover: String(d.cover || ""),
        userName: String(d.anchor_name || ""),
        userAvatar: String(d.avatar || ""),
        online: Number(d.hot || 0),
        status: d.live_status === 1,
        isRecord: false,
        url: ORIGIN + "/" + roomId,
        introduction: String(d.notice || ""),
        danmakuData: {
          wsUrl: d.ws_url || "wss://chat.example.com/sub",
          roomId: String(roomId),
          token: String(d.ws_token || "")
        }
      };
    },

    async getPlayback({ roomId }) {
      const body = await apiGet("/v1/room/play", { roomId: String(roomId) });
      return (body.cdns || []).map((cdn) => ({
        cdn: String(cdn.name || "默认线路"),
        qualitys: (cdn.streams || []).map((q) => ({
          roomId: String(roomId),
          title: String(q.label || "原画"),
          qn: Number(q.qn || 10000),
          url: String(q.url),
          liveCodeType: String(q.format || "flv"),
          liveType: "example",
          userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          headers: { Referer: ORIGIN + "/" }
        }))
      }));
    },

    async getLiveState({ roomId }) {
      const body = await apiGet("/v1/room/state", { roomId: String(roomId) });
      return {
        state: body.isLive ? "living" : "offline",
        rawState: body.rawStatus,
        isLive: Boolean(body.isLive)
      };
    },

    async resolveShare({ shareCode }) {
      const m = String(shareCode || "").match(/live\.example\.com\/(\d+)/i);
      const id = m ? m[1] : String(shareCode || "").trim();
      return await this.getRoomDetail({ roomId: id });
    },

    async getDanmaku({ roomId, userId }) {
      const detail = await this.getRoomDetail({ roomId, userId });
      const d = detail.danmakuData || {};
      return {
        args: { roomId: String(roomId), token: String(d.token || "") },
        headers: { Origin: ORIGIN },
        transport: { url: d.wsUrl || "wss://chat.example.com/sub" },
        runtime: { driver: "plugin_js_v1" }
      };
    }
  };
})(globalThis);
```

#### `danmaku.js`（可选，写入 `manifest.json` 的 `preloadScripts`）

```js
// 状态由 JS 侧按 payload.connectionId 维护，并挂载在 LiveParsePlugin 上
(function () {
  "use strict";
  const sessions = new Map();
  const plugin = (globalThis.LiveParsePlugin = globalThis.LiveParsePlugin || {});

  plugin.createDanmakuSession = function (desc) {
    sessions.set(desc.connectionId, {
      roomId: String(desc.roomId || ""),
      token: String((desc.args && desc.args.token) || "")
    });
    return {};
  };

  plugin.onDanmakuOpen = function (payload) {
    const s = sessions.get(payload.connectionId);
    if (!s) return {};
    const auth = JSON.stringify({ op: "join", roomId: s.roomId, token: s.token });
    return {
      writes: [{ kind: "text", text: auth }],
      timer: { mode: "heartbeat", intervalMs: 30000 }
    };
  };

  plugin.onDanmakuTick = function () {
    return {
      writes: [{ kind: "text", text: JSON.stringify({ op: "ping" }) }]
    };
  };

  plugin.onDanmakuFrame = function (payload) {
    let raw = payload.text || "";
    if (payload.frameType === "binary" && payload.bytesBase64) {
      const bytes = Host.runtime.inflateZlib(payload.bytesBase64);
      raw = Host.codec.decodeText(bytes, "utf-8");
    }
    const messages = [];
    if (raw) {
      try {
        const pkt = JSON.parse(raw);
        if (pkt.type === "chat") {
          messages.push({
            nickname: pkt.user || "观众",
            text: String(pkt.text || ""),
            color: pkt.color || "#FFFFFF"
          });
        }
      } catch (_) {}
    }
    return { messages };
  };

  plugin.destroyDanmakuSession = function (payload) {
    sessions.delete(payload.connectionId);
  };
})();
```

### 6. 打包、校验 SHA-256 与日志调试

```bash
cd example-live
zip -r ../example-live-1.0.5.zip manifest.json index.js danmaku.js assets/icon.png
sha256sum ../example-live-1.0.5.zip

# Windows PowerShell:
# Compress-Archive -Path manifest.json,index.js,danmaku.js,assets -DestinationPath ../example-live-1.0.5.zip -Force
# Get-FileHash ../example-live-1.0.5.zip -Algorithm SHA256
```

- **调试排障**：脚本里的 `console.log / warn / error`、未捕获异常堆栈以及 `Host.http` >= 400 失败都会实时写入 `<data_dir>/cache/diagnostic.log`（单文件上限 **10 MiB**，每次重启自动覆盖，可在 **设置 → 通用 → 缓存与存储** 一键打开或清理；默认路径为 Windows `%LOCALAPPDATA%\Kinovox\cache\diagnostic.log`、macOS/Linux `~/.kinovox/cache/diagnostic.log` 或 `$XDG_DATA_HOME/kinovox/cache/diagnostic.log`、Android `<filesDir>/kinovox/cache/diagnostic.log`）。

---

## 二、IPTV 电视直播列表（M3U / M3U8）

无需编写插件包即可导入 M3U / M3U8 电视直播源：

- **独立导入**：直接添加 `.m3u` / `.m3u8` 链接或本地文件，映射为 `playlist:<uuid>`；
- **清单聚合导入**：在 `kinovox.manifest/v1` 中配置 `"driver": "playlist"`、`capabilities: ["live"]`，宿主演绎为 `playlist:m:<manifestId>:<itemId>`，统一享受镜像故障转移与配置同步；
- 均完整缓存于 `playlist_cache/`（10 分钟后台增量保鲜）。

### 1. M3U / M3U8 兼容特性

完整支持以下指令与属性：

- `#EXTM3U` / `#PLAYLIST` 标题识别；
- `#EXTINF` 扩展属性：`tvg-name`、`tvg-logo`（自动填充频道台标）、`group-title`；
- `#EXTGRP:<分组名>` 分组覆盖；
- 请求头透传：`#EXTVLCOPT:http-user-agent=...`、`#EXTVLCOPT:http-referrer=...`、`#EXTVLCOPT:http-origin=...`、`#KODIPROP:inputstream.adaptive.stream_headers=...` / `manifest_headers=...`；
- 多线路合并与备注：`$` 备注以及 `#` 分隔的多线路 URL（`http://a.m3u8#http://b.m3u8`）自动合并到同一频道清晰度/线路切换面板。

```m3u
#EXTM3U
#EXTINF:-1 tvg-name="CCTV1" tvg-logo="https://example.com/cctv1.png" group-title="央视",CCTV-1 综合
#EXTVLCOPT:http-user-agent=LivePlayer/2.0
#EXTVLCOPT:http-referrer=https://tv.example.com/
https://cdn1.example.com/cctv1.m3u8#https://cdn2.example.com/cctv1.m3u8
```

### 2. 在 `kinovox.manifest/v1` 中同时分发直播扩展与 M3U 列表

```json
{
  "schema": "kinovox.manifest/v1",
  "id": "demo-live-suite",
  "name": "直播聚合清单",
  "items": [
    {
      "id": "iptv-main",
      "name": "M3U 电视直播",
      "driver": "playlist",
      "capabilities": ["live"],
      "requiredPermissions": ["network:public"],
      "source": { "url": "https://cdn.example.com/live.m3u" },
      "playback": { "userAgent": "LivePlayer/2.0" }
    },
    {
      "id": "live-zip",
      "name": "AngelLive ZIP 直播扩展",
      "driver": "angellive_zip",
      "capabilities": ["live", "danmaku"],
      "requiredPermissions": ["network:public", "storage"],
      "source": { "url": "https://cdn.example.com/example-live-1.0.5.zip", "format": "zip" }
    }
  ]
}
```

> [!NOTE]
> Kinovox 会自动为 IPTV 频道探测 `#EXT-X-STREAM-INF` Master M3U8 中的多分辨率子流以及 HTTP 30x 重定向，进入纯播放模式（`getDanmaku` 自动标记为不支持）。
