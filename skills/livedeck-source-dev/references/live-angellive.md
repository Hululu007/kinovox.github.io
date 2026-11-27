# Live Extensions (`angellive_zip` & `plugin_repo`) Complete Guide

LiveDeck natively runs both **AngelLive JS bundles (`.zip`)** and **`plugin_repo` (`plugins.json`)** catalogs. QuickJS executes Live plugin calls with a **30s timeout**, **32 MB heap**, and **512 KB stack**.

## 1. Distribution Formats

### A. Single ZIP Bundle (`driver: "angellive_zip"`, `source.format: "zip"`)
Required files inside archive root (max **16 MB**):
```text
sample-live-1.0.0.zip
├── manifest.json         # REQUIRED AngelLive plugin metadata
├── index.js              # REQUIRED entry exporting globalThis.LiveParsePlugin (or exports)
├── danmaku.js            # optional (or preloadScripts) plugin_js_v1 script
└── assets/
    └── icon.png          # optional icon
```

**`manifest.json` inside `.zip`**:
```json
{
  "id": "example_live",
  "name": "Example Live",
  "version": "1.0.0",
  "entry": "index.js",
  "minAppVersion": "0.9.0",
  "preloadScripts": ["utils.js"],
  "authMode": "platform_cookie",
  "capabilities": ["live", "danmaku"],
  "configSchema": [
    { "key": "cookie", "label": "Account Cookie", "type": "secret", "default": "" }
  ]
}
```
> **Never** start `manifest.id` with `"playlist:"` — that prefix is reserved internally for IPTV instances.

### B. Multi-Plugin Repository (`plugins.json`)
You can still publish an AngelLive repository index `plugins.json`, referenced by a `livedeck.manifest/v1` item or imported directly:
```json
{
  "name": "Community Live Plugins",
  "plugins": [
    {
      "id": "example_live",
      "name": "Example Live",
      "version": "1.0.0",
      "url": "https://cdn.example.com/live/example_live-1.0.0.zip",
      "sha256": "e3b0c442...",
      "icon": "https://cdn.example.com/live/example_live.png",
      "description": "HD live platform plugin"
    }
  ]
}
```

---

## 2. `LiveParsePlugin` 9-Method Contract

All methods run synchronously on `globalThis.LiveParsePlugin`:

| Method | Signature | Returns |
| :--- | :--- | :--- |
| `getCategories` | `()` | `LiveCategory[]`: `[{ id, name, children: [{ id, parentId, name, pic? }] }]` |
| `getRecommendRooms` | `(page: number)` | `LiveRoomListResult`: `{ hasMore: boolean, items: LiveRoomItem[] }` |
| `getCategoryRooms` | `(category: { id, parentId?, name? }, page: number)` | `LiveRoomListResult` |
| `searchRooms` | `(keyword: string, page: number)` | `LiveRoomListResult` |
| `searchAnchors` | `(keyword: string, page: number)` | `LiveAnchorListResult`: `{ hasMore: boolean, items: LiveAnchorItem[] }` |
| `getRoomDetail` | `(roomId: string)` | `LiveRoomDetail` (status, streamer info, cover, title, `danmakuData` / session seed) |
| `getPlayQualities` | `(detail: LiveRoomDetail)` | `LivePlayQuality[]`: `[{ quality: string, data: unknown, sort?: number }]` |
| `getPlayUrls` | `(detail: LiveRoomDetail, quality: LivePlayQuality)` | `{ urls: string[], headers?: Record<string, string> }` |
| `getDanmakuArgs` | `(detail: LiveRoomDetail)` (or inside `detail.danmakuData`) | Parameters forwarded to WebSocket `plugin_js_v1` danmaku worker |

### `LiveRoomItem` Fields
```ts
{
  roomId: string,
  title: string,
  cover: string,
  userName: string,
  userAvatar?: string,
  online?: number,
  areaName?: string,
  isLive?: boolean
}
```

---

## 3. Authentication & `Host.session`

Declare `"auth:session"` in `requiredPermissions` inside the subscription manifest. Inside Live plugins:

- **`authMode: "platform_cookie"`**: reads user's logged-in platform cookies / QR session managed by LiveDeck's auth center (`Host.session.getCookie(name)` or injected `Host.session.getAccount()`).
- **`authMode: "login_transaction"`**: multi-step QR / SMS / WebView login transaction persisted in encrypted app session store.
- Always check `Host.capabilities.has("session")` before calling `Host.session.*`, and fall back gracefully to anonymous public APIs or throw an actionable message if login is required for 1080p/4K streams.

---

## 4. Full Runnable AngelLive Plugin Bundle Example

**`manifest.json`**:
```json
{
  "id": "demo_stream",
  "name": "Demo Stream",
  "version": "1.0.0",
  "entry": "index.js",
  "capabilities": ["live", "danmaku"],
  "authMode": "platform_cookie"
}
```

**`index.js`**:
```javascript
(function (global) {
  "use strict";

  var API = "https://live-api.example.com";

  function requestJson(path, params) {
    var query = "";
    if (params) {
      var qs = new URLSearchParams(params).toString();
      if (qs) query = "?" + qs;
    }
    var cookie = Host.capabilities.has("session") && Host.session.getCookie
      ? (Host.session.getCookie() || "")
      : "";
    var headers = {
      "Referer": "https://live.example.com/",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
    };
    if (cookie) headers["Cookie"] = cookie;

    var res = Host.http.get(API + path + query, { headers: headers, timeout: 10 });
    if (res.status >= 400) {
      throw new Error("Upstream HTTP " + res.status + " on " + path);
    }
    return JSON.parse(res.text);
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
      isLive: r.live_status === 1
    };
  }

  global.LiveParsePlugin = {
    getCategories: function () {
      var body = requestJson("/v1/categories");
      return (body.data || []).map(function (parent) {
        return {
          id: String(parent.id),
          name: String(parent.name),
          children: (parent.subs || []).map(function (c) {
            return {
              id: String(c.id),
              parentId: String(parent.id),
              name: String(c.name),
              pic: c.icon || ""
            };
          })
        };
      });
    },

    getRecommendRooms: function (page) {
      var body = requestJson("/v1/rooms/recommend", { page: String(page || 1), size: "30" });
      var list = (body.data && body.data.list) || [];
      return { hasMore: Boolean(body.data && body.data.has_more), items: list.map(mapRoom) };
    },

    getCategoryRooms: function (category, page) {
      var body = requestJson("/v1/rooms/by-cate", {
        cateId: String(category.id),
        page: String(page || 1),
        size: "30"
      });
      var list = (body.data && body.data.list) || [];
      return { hasMore: Boolean(body.data && body.data.has_more), items: list.map(mapRoom) };
    },

    searchRooms: function (keyword, page) {
      var body = requestJson("/v1/search/rooms", { q: keyword, page: String(page || 1) });
      var list = (body.data && body.data.list) || [];
      return { hasMore: Boolean(body.data && body.data.has_more), items: list.map(mapRoom) };
    },

    searchAnchors: function (keyword, page) {
      var body = requestJson("/v1/search/anchors", { q: keyword, page: String(page || 1) });
      var list = (body.data && body.data.list) || [];
      return {
        hasMore: Boolean(body.data && body.data.has_more),
        items: list.map(function (a) {
          return {
            roomId: String(a.room_id),
            userName: String(a.anchor_name || ""),
            avatar: String(a.avatar || ""),
            liveStatus: a.live_status === 1
          };
        })
      };
    },

    getRoomDetail: function (roomId) {
      var body = requestJson("/v1/room/info", { roomId: String(roomId) });
      var d = body.data || {};
      return {
        roomId: String(roomId),
        title: String(d.title || ""),
        cover: String(d.cover || ""),
        userName: String(d.anchor_name || ""),
        userAvatar: String(d.avatar || ""),
        online: Number(d.hot || 0),
        status: d.live_status === 1,
        isRecord: false,
        url: "https://live.example.com/" + roomId,
        introduction: String(d.notice || ""),
        danmakuData: {
          wsUrl: d.danmaku_ws || "wss://chat.example.com/ws",
          roomId: String(roomId),
          token: String(d.ws_token || "")
        }
      };
    },

    getPlayQualities: function (detail) {
      var body = requestJson("/v1/room/qualities", { roomId: String(detail.roomId) });
      return (body.data || []).map(function (q, idx) {
        return {
          quality: String(q.label),   // e.g. "原画 1080P60", "高清 720P"
          data: { qn: q.qn, streamId: q.stream_id },
          sort: idx
        };
      });
    },

    getPlayUrls: function (detail, quality) {
      var qData = quality && quality.data ? quality.data : {};
      var body = requestJson("/v1/room/playurl", {
        roomId: String(detail.roomId),
        qn: String(qData.qn || 10000)
      });
      var cdns = (body.data && body.data.urls) || [];
      return {
        urls: cdns,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          "Referer": "https://live.example.com/"
        }
      };
    }
  };
})(globalThis);
```

### Packaging & Verifying SHA-256
```bash
cd demo_stream
zip -r ../demo_stream-1.0.0.zip manifest.json index.js
sha256sum ../demo_stream-1.0.0.zip
# Windows PowerShell:
# Compress-Archive -Path manifest.json,index.js -DestinationPath ../demo_stream-1.0.0.zip -Force
# Get-FileHash ../demo_stream-1.0.0.zip -Algorithm SHA256
```
