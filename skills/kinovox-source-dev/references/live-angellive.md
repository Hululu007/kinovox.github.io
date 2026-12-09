# Live Extensions (`angellive_zip` & `plugin_repo`) Complete Guide

Kinovox natively runs both **AngelLive JS bundles (`.zip`)** and **`plugin_repo` (`plugins.json`)** catalogs. QuickJS executes Live plugin calls with a **30s timeout**, **64 MB heap**, and **512 KB stack**, supporting both synchronous and `async`/Promise exports.

> **Compatibility boundary**: Kinovox is **downward-compatible (superset)** with upstream AngelLive. Existing AngelLive bundles run unmodified in Kinovox, but plugins targeting upstream AngelLive compatibility must stick to the AngelLive baseline (`Host.http.request` auth envelope, `Host.session.getCookieHeader` / `seedTransactionCookies`, `Host.runtime.inflateZlib` / `inflateGzip` / `decompressGzip`, `Host.makeError` / `Host.raise`) or guard Kinovox extensions via `Host.capabilities` (see [host-sdk.md](./host-sdk.md)).

## 1. Distribution Formats

### A. Single ZIP Bundle (`driver: "angellive_zip"`, `source.format: "zip"`)
Required files inside archive root (max **64 MB** extracted, **512** files):
```text
example-live-1.0.5.zip
├── manifest.json         # REQUIRED AngelLive plugin metadata
├── index.js              # REQUIRED entry exporting globalThis.LiveParsePlugin (or module.exports)
├── danmaku.js            # optional preloadScripts + plugin_js_v1 handler attached to LiveParsePlugin
└── assets/
    └── icon.png          # optional icon referenced by manifest.icon
```

**`manifest.json` inside `.zip`**:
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
> **Never** start `pluginId` with `"playlist:"` — that prefix is reserved exclusively for IPTV instances.

### B. Multi-Plugin Repository (`plugins.json`)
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
      "platformDescription": "HD live streams & real-time danmaku",
      "changelog": ["1.0.5: Fixed stream playback signature"],
      "zipURL": "https://cdn.example.com/example-live-1.0.5.zip",
      "zipURLs": [
        "https://cdn.example.com/example-live-1.0.5.zip",
        "https://mirror.example.com/example-live-1.0.5.zip"
      ],
      "sha256": "<64-char lowercase hex SHA-256>",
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

### C. Inside `kinovox.manifest/v1` (`angellive_zip` & Live `script_js`)
You can distribute both `.zip` live bundles (`driver: "angellive_zip"`) and lightweight single-file JS live plugins (`driver: "script_js"`, `capabilities: ["live"]`) directly in a unified manifest (with `mirrors[]` `{url}` failover, `sha256` verification, `network`, and `rateLimit`):
```json
[
  {
    "id": "live-angellive",
    "name": "AngelLive ZIP Plugin",
    "driver": "angellive_zip",
    "capabilities": ["live", "danmaku"],
    "requiredPermissions": ["network:public", "storage", "auth:session"],
    "source": { "url": "https://cdn.example.com/example-live-1.0.5.zip", "format": "zip", "version": "1.0.5", "sha256": "<64-hex>" },
    "live": { "danmaku": true }
  },
  {
    "id": "live-js",
    "name": "QuickJS Live Script",
    "driver": "script_js",
    "capabilities": ["live"],
    "requiredPermissions": ["network:public"],
    "source": { "url": "https://cdn.example.com/simple-live.js", "format": "js", "apiVersion": 1 }
  }
]
```

---

## 2. `LiveParsePlugin` 9-Method Contract

Attach methods to `globalThis.LiveParsePlugin` (or `module.exports`). All methods take a single object payload and support sync or `async`/Promise returns:

| Method | Payload | Expected Return |
| :--- | :--- | :--- |
| `getHomeFeed` | `{}` | `{ schemaVersion, banners, sections: [{ id, title, items, seeAll? }] }` |
| `getCategories` | `{}` | `Category[]`, where each item may include `subList: [{ id, parentId, name, pic? }]` |
| `getRooms` | `{ id, parentId?, page }` | `RoomItem[]` OR `{ hasMore: boolean, rooms: RoomItem[] }` |
| `search` | `{ keyword, page }` | `RoomItem[]` OR `{ hasMore: boolean, rooms: RoomItem[] }` |
| `getRoomDetail` | `{ roomId, userId? }` | Standardized room detail object (`roomId`, `userId`, `title`, `cover`, `userName`, `status`, `isRecord`, `url`, `danmakuData`, etc.) |
| `getPlayback` | `{ roomId, userId? }` | `[{ cdn, qualitys: [{ roomId, title, qn, url, liveCodeType, liveType, userAgent?, headers?, playbackHints? }] }]` |
| `getLiveState` | `{ roomId, userId? }` | `{ state, rawState?, isLive? }` |
| `resolveShare` | `{ shareCode }` | Standardized `RoomItem` or `{ roomId, ... }` |
| `getDanmaku` | `{ roomId, userId? }` | `{ args, headers, transport: { url }, runtime: { driver: "plugin_js_v1" } }` |

---

## 3. Auth Sessions & AngelLive Cookie Envelope

`Host.http.request` supports both flat parameters and the AngelLive **auth envelope**:

```js
const res = await Host.http.request({
  platformId: "example-live",
  authMode: "platform_cookie", // or "login_transaction" (with transactionId)
  request: {
    url: "https://live-api.example.com/v1/room/play",
    method: "GET",
    headers: { Referer: "https://live.example.com/" }
  }
});
```
- `"platform_cookie"`: auto-injects stored `Cookie` for `platformId` unless overridden.
- `"login_transaction"`: merges temporary QR/WebView login transaction cookies + stored cookies, capturing `Set-Cookie` automatically.
- Direct helpers: `Host.session.getCookieHeader(platformId?)` and `Host.session.seedTransactionCookies(txId, cookies, scope?)`.

---

## 4. Full Runnable AngelLive Plugin Bundle Example

**`index.js`**:
```javascript
/// <reference path="../assets/kinovox-sdk.d.ts" />
(function (global) {
  "use strict";

  const API = "https://live-api.example.com";
  const ORIGIN = "https://live.example.com";

  async function apiGet(path, params) {
    const res = await Host.http.request({
      platformId: "example-live",
      authMode: "platform_cookie",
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
      Host.raise("NETWORK_ERROR", "HTTP " + res.status + " on " + path);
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
      return (body.data || []).map((parent) => ({
        id: String(parent.id),
        name: String(parent.name),
        subList: (parent.subs || []).map((c) => ({
          id: String(c.id),
          parentId: String(parent.id),
          name: String(c.name),
          pic: c.icon || ""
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
      const body = await apiGet("/v1/room/info", { roomId: String(roomId) });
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
          wsUrl: d.danmaku_ws || "wss://chat.example.com/ws",
          roomId: String(roomId),
          token: String(d.ws_token || "")
        }
      };
    },

    async getPlayback({ roomId }) {
      const body = await apiGet("/v1/room/playurl", { roomId: String(roomId) });
      return (body.cdns || []).map((cdn) => ({
        cdn: String(cdn.name || "默认线路"),
        qualitys: (cdn.streams || []).map((q) => ({
          roomId: String(roomId),
          title: String(q.label || "原画 1080P"),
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
      return { state: body.isLive ? "living" : "offline", rawState: body.rawStatus, isLive: Boolean(body.isLive) };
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
        transport: { url: d.wsUrl || "wss://chat.example.com/ws" },
        runtime: { driver: "plugin_js_v1" }
      };
    }
  };
})(globalThis);
```

### Packaging, SHA-256 & Log Debugging
```bash
cd example-live
zip -r ../example-live-1.0.5.zip manifest.json index.js danmaku.js assets/icon.png
sha256sum ../example-live-1.0.5.zip
```
`console.log / warn / error` and uncaught JS stack traces automatically land in `<data_dir>/cache/diagnostic.log` (**10 MB** cap, overwritten on app launch).
