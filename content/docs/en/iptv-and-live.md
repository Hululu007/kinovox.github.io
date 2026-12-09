---
title: Live Plugins (AngelLive / Manifest) & IPTV Playlists
description: Complete specification & runnable examples for AngelLive plugin_repo subscriptions, kinovox.manifest/v1 live items (angellive_zip / script_js / playlist), all 9 LiveParsePlugin methods, plugin_js_v1 danmaku, cookie envelopes, and M3U / M3U8 IPTV playlists.
---

Kinovox natively supports **AngelLive JS live plugin repositories (`plugin_repo`)**, **unified `kinovox.manifest/v1` live & IPTV entries (`angellive_zip` / live `script_js` / `playlist`)**, and **standalone M3U / M3U8 playlists**, unified under **Extensions & Sources**.

## Part 1: AngelLive Live Plugin Authoring

> [!IMPORTANT]
> **Downward Compatibility**: Kinovox implements a **superset** of AngelLive's plugin runtime—existing upstream AngelLive `.zip` / `plugins.json` plugins run unmodified. If you want your live plugin to also run on upstream AngelLive, stick to the AngelLive baseline APIs or guard Kinovox-only helpers (`Host.crypto`, `Host.html`, `Host.storage`, `Host.cloud`, etc.) via `Host.capabilities` (see [`/docs/js-sdk/`](/docs/js-sdk/)).

### 1. Repository Feed (`plugins.json`)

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
      "platformName": "Example Live",
      "displayName": "Example Live Plugin",
      "platformDescription": "HD streams and real-time WebSocket danmaku",
      "changelog": ["1.0.5: Fixed stream signature"],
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

- Tries `zipURL` first, then falls back through `zipURLs[]` mirrors with strict `sha256` & Zip-Slip validation.
- Picks the highest SemVer version across feeds; startup/tab auto-updates only affect already-installed plugins.
- Local `.json` imports are hosted offline in `data_dir/local_subscriptions/` with 90-day tombstone sync.

### 2. `.zip` Bundle Structure & `manifest.json`

> [!WARNING]
> **Reserved Namespace**: Never use a `pluginId` starting with `playlist:` for a JS plugin. That prefix is reserved exclusively for IPTV playlists.

```text
example-live/
├── manifest.json
├── index.js                 # default entry
├── danmaku.js               # optional, loaded via preloadScripts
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
  "platformName": "Example Live",
  "displayName": "Example Live Plugin",
  "icon": "assets/icon.png",
  "capabilities": {
    "home": { "status": "available" },
    "categories": { "status": "available" },
    "search": { "status": "available" },
    "danmaku": { "status": "available" }
  }
}
```

### 3. `LiveParsePlugin` 9 Exported Methods

Attach exports to `globalThis.LiveParsePlugin` (or `module.exports`). Both synchronous returns and `async`/Promises are supported:

| Method | Payload | Return Format |
| :--- | :--- | :--- |
| `getHomeFeed` | `{}` | `{ schemaVersion, banners, sections: [{ id, title, items, seeAll? }] }` |
| `getCategories` | `{}` | `Category[]`, each optionally containing `subList: SubCategory[]` |
| `getRooms` | `{ id, parentId?, page }` | `RoomItem[]` or `{ hasMore, rooms: RoomItem[] }` |
| `search` | `{ keyword, page }` | `RoomItem[]` or `{ hasMore, rooms: RoomItem[] }` |
| `getRoomDetail` | `{ roomId, userId? }` | Standardized room detail object |
| `getPlayback` | `{ roomId, userId? }` | `[{ cdn, qualitys: [{ roomId, title, qn, url, liveCodeType, liveType, userAgent?, headers?, playbackHints? }] }]` |
| `getLiveState` | `{ roomId, userId? }` | `{ state, rawState?, isLive? }` |
| `resolveShare` | `{ shareCode }` | Resolved `RoomItem` or `{ roomId, ... }` |
| `getDanmaku` | `{ roomId, userId? }` | `{ args, headers, transport, runtime: { driver: "plugin_js_v1" } }` |

### 4. Auth Sessions & Cookie Envelope Injection

`Host.http.request` accepts both flat options and the AngelLive auth envelope (`{ platformId, authMode, transactionId, request: {...} }`):
- `"platform_cookie"`: automatically injects saved platform `Cookie` headers unless explicitly overridden.
- `"login_transaction"`: merges active QR/WebView login transaction cookies and captures `Set-Cookie` headers automatically.

### 5. Complete Runnable AngelLive Bundle (`index.js` + `danmaku.js`)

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
        cdn: String(cdn.name || "Default"),
        qualitys: (cdn.streams || []).map((q) => ({
          roomId: String(roomId),
          title: String(q.label || "Source"),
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

And `danmaku.js` (`plugin_js_v1`, listed in `preloadScripts`, attached to `LiveParsePlugin` with JS `Map` keyed by `connectionId`):

```js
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
    return {
      writes: [{ kind: "text", text: JSON.stringify({ op: "join", roomId: s.roomId, token: s.token }) }],
      timer: { mode: "heartbeat", intervalMs: 30000 }
    };
  };

  plugin.onDanmakuTick = function () {
    return { writes: [{ kind: "text", text: JSON.stringify({ op: "ping" }) }] };
  };

  plugin.onDanmakuFrame = function (payload) {
    let raw = payload.text || "";
    if (payload.frameType === "binary" && payload.bytesBase64) {
      raw = Host.codec.decodeText(Host.runtime.inflateZlib(payload.bytesBase64), "utf-8");
    }
    const messages = [];
    if (raw) {
      try {
        const pkt = JSON.parse(raw);
        if (pkt.type === "chat") {
          messages.push({ nickname: pkt.user || "Viewer", text: String(pkt.text || ""), color: pkt.color || "#FFFFFF" });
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

### 6. Packaging & Diagnostic Logging

```bash
cd example-live
zip -r ../example-live-1.0.5.zip manifest.json index.js danmaku.js assets/icon.png
sha256sum ../example-live-1.0.5.zip
```

All `console.log / warn / error` calls, JS stack traces, and failed HTTP calls (`>= 400`) write directly to `<data_dir>/cache/diagnostic.log` (single-file **10 MiB** cap, overwritten on every app launch, openable/clearable in **Settings → General → Cache & Storage**; default path: Windows `%LOCALAPPDATA%\Kinovox\cache\diagnostic.log`, macOS/Linux `~/.kinovox/cache/diagnostic.log` or `$XDG_DATA_HOME/kinovox/cache/diagnostic.log`, Android `<filesDir>/kinovox/cache/diagnostic.log`).

---

## Part 2: IPTV Playlists (`M3U / M3U8`)

Kinovox loads M3U / M3U8 playlists both as standalone imports (`playlist:<uuid>`) and directly from `kinovox.manifest/v1` items (`driver: "playlist"`, mapped internally to `playlist:m:<manifestId>:<itemId>`):

- **M3U / M3U8 Directives**: `#EXTM3U`, `#PLAYLIST`, `#EXTINF` (`tvg-name`, `tvg-logo`, `group-title`), `#EXTGRP`, `#EXTVLCOPT:http-user-agent=...`, `#EXTVLCOPT:http-referrer=...`, and `#KODIPROP:inputstream.adaptive.stream_headers=...`.
- **Stream Merging & Quality Detection**: Automatic UTF-8 and GB18030 decoding, `$remark` labels, `#` multi-source URL merging per channel, `#EXT-X-STREAM-INF` multi-bitrate detection, and `playback` header/UA forwarding to `libmpv`.

```m3u
#EXTM3U
#EXTINF:-1 tvg-logo="https://example.com/cctv1.png" group-title="General",Channel 1
#EXTVLCOPT:http-user-agent=LivePlayer/2.0
#EXTVLCOPT:http-referrer=https://tv.example.com/
https://cdn1.example.com/ch1.m3u8#https://cdn2.example.com/ch1.m3u8
```

### Manifest Distribution Example (`playlist` + `angellive_zip`)

```json
{
  "schema": "kinovox.manifest/v1",
  "id": "demo-live-suite",
  "name": "Live & IPTV Bundle",
  "items": [
    {
      "id": "iptv-main",
      "name": "M3U IPTV List",
      "driver": "playlist",
      "capabilities": ["live"],
      "requiredPermissions": ["network:public"],
      "source": { "url": "https://cdn.example.com/live.m3u" },
      "playback": { "userAgent": "LivePlayer/2.0" }
    },
    {
      "id": "live-zip",
      "name": "AngelLive ZIP Plugin",
      "driver": "angellive_zip",
      "capabilities": ["live", "danmaku"],
      "requiredPermissions": ["network:public", "storage"],
      "source": { "url": "https://cdn.example.com/example-live-1.0.5.zip", "format": "zip" }
    }
  ]
}
```
