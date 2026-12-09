---
title: Dual-Track Danmaku System
description: Three-tier VOD timed danmaku resolution, supported formats (Bilibili XML, DandanPlay, DPlayer), danmu_api integration, and live plugin_js_v1 state machine.
---

Kinovox includes two native danmaku engines: a **VOD Timed Danmaku Engine** and a **Live WebSocket/HTTP State Machine (`plugin_js_v1`)**.

## 1. VOD Timed Danmaku Resolution Order

1. **Embedded `play().danmakuTracks`** (highest priority): External URLs or inline `comments[]` returned by `KinovoxVod.play()`.
2. **Enabled Manifest Providers (`http_api` / `script_js`)**: Entries referenced in `vod.danmakuIds` receive a **`+10,000`** priority boost, followed by remaining enabled providers ordered by `priority`.
3. **Custom User API (`vodDanmakuApiUrl`)**: Optional `danmu_api` / DandanPlay URL configured in **Settings → Playback** and synced across backups.

Media titles are normalized via `clean_media_title` to strip resolution tags (`4K`, `1080P`, `HD`) before querying, and users can manually search & bind tracks per show from the player HUD.

## 2. Supported Timed Formats

Setting `format: "auto"` enables automatic gzip/deflate decompression and format sniffing across:

- **`bilibili_xml`**: `<d p="timeSec,mode,fontSize,rgbInt,...">text</d>` (`mode` `1-3` scroll, `4` bottom, `5` top)
- **`dandanplay_json`**: `{ "comments": [{ "p": "12.50,1,16777215", "m": "Hello" }] }`
- **`dplayer_json`**: `{ "code": 0, "data": [[12.5, 0, 16777215, "user", "Hello"]] }`

### Declarative `http_api` Provider

```json
{
  "id": "selfhosted-danmu",
  "name": "My danmu_api",
  "driver": "http_api",
  "capabilities": ["danmaku"],
  "source": { "url": "https://danmu.example.com/token123" },
  "danmaku": {
    "protocol": "danmu_api",
    "format": "dandanplay_json",
    "priority": 120,
    "autoMatch": true
  }
}
```

## 3. Live Real-Time Danmaku (`plugin_js_v1`)

When a live plugin's `getDanmaku()` returns `runtime: { driver: "plugin_js_v1" }`, Rust owns the native WebSocket socket & timers and calls five synchronous methods attached to `LiveParsePlugin` (or `module.exports`), where session state is stored in JS keyed by `payload.connectionId`:

- `createDanmakuSession({ connectionId, protocolId, protocolVersion, roomId, userId, args, headers, transport })` -> `{ writes?, timer?, poll?, messages? }`
- `onDanmakuOpen({ connectionId })` -> emit join packet + `{ timer: { mode: "heartbeat", intervalMs } }`
- `onDanmakuFrame({ connectionId, frameType: "binary" | "text", bytesBase64?, text? })` -> decode binary/text frame (supports `Host.runtime.inflateZlib`)
- `onDanmakuTick({ connectionId, reason })` -> emit periodic keepalive packet
- `destroyDanmakuSession({ connectionId, reason })` -> cleanup session map entry on disconnect

Output messages accept `nickname` / `userName`, `text`, hex or RGB numeric `color`, optional `image`, and mixed `segments[]`.
