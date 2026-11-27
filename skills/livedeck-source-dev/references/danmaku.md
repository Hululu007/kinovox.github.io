# Danmaku Architecture (VOD Timeline + Live WebSocket `plugin_js_v1`)

LiveDeck separates danmaku into two cleanly decoupled protocols:
1. **VOD Danmaku** (time-coded comments synced to VOD playback)
2. **Live Danmaku** (real-time WebSocket chat stream via `plugin_js_v1` callbacks)

---

## 1. VOD Danmaku (3-Tier Resolution Order)

1. **`play()` inline `danmakuTracks`**: returned directly on `SdkMediaPlayResult`.
2. **Plugin hooks `searchDanmaku` / `getDanmaku`**: invoked on the VOD/danmaku JS plugin.
3. **Linked `http_api` / `script_js` danmaku items**: resolved across `item.vod.danmakuIds` (sorted by `danmaku.priority` desc).

### Supported VOD Formats & Normalized Shape
| `format` | Expected Payload |
| :--- | :--- |
| `bilibili_xml` | Standard `<i><d p="timeSec,mode,fontSize,colorInt,...">text</d></i>` XML |
| `dandanplay_json` | `{ comments: [{ p: "12.5,1,16777215", m: "text" }] }` |
| `dplayer_json` | `{ code: 0, data: [[12.5, 0, 16777215, "uid", "text"], ...] }` |

`SdkTimedDanmakuComment`: `{ timeSec: number, mode?: 0|1|2, color?: number, text: string }`.

### A. Manifest-Only `danmu_api` (`driver: "http_api"`)
```json
{
  "id": "danmu.api.local",
  "name": "Danmu API",
  "driver": "http_api",
  "capabilities": ["danmaku"],
  "requiredPermissions": ["network:lan", "network:public"],
  "source": { "url": "http://127.0.0.1:9321/api/v2", "format": "auto" },
  "danmaku": { "protocol": "danmu_api", "format": "dandanplay_json", "priority": 100, "autoMatch": true }
}
```
Bind via `"vod": { "danmakuIds": ["danmu.api.local"] }` on any VOD item.

### B. Custom VOD Danmaku Hooks (`searchDanmaku` + `getDanmaku`)
```javascript
globalThis.LiveDeckVod = {
  async searchDanmaku({ keyword, config }) {
    const res = await Host.http.get(config.danmuBase + "/api/v2/search/episodes", {
      params: { anime: keyword },
      timeout: 5
    });
    const list = [];
    for (const a of (res.json().animes || [])) {
      for (const ep of (a.episodes || [])) {
        list.push({ episodeId: String(ep.episodeId), animeTitle: a.animeTitle, episodeTitle: ep.episodeTitle });
      }
    }
    return { matches: list };
  },

  async getDanmaku({ episodeId, config }) {
    return {
      url: config.danmuBase + "/api/v2/comment/" + encodeURIComponent(episodeId) + "?withRelated=true",
      format: "dandanplay_json"
    };
  }
};
```

---

## 2. Live WebSocket Danmaku (`plugin_js_v1`)

When `LiveParsePlugin.getDanmaku({ roomId, userId })` returns `runtime: { driver: "plugin_js_v1" }`, Rust owns the native WebSocket I/O + heartbeat timer and invokes 5 callbacks inside the plugin context:

| Callback | Input Payload | Returned Step Output |
| :--- | :--- | :--- |
| `createDanmakuSession` | `{ protocolId, protocolVersion, roomId, userId, args, headers, transport }` | `{ state, writes?, timer?, messages? }` |
| `onDanmakuOpen` | `{ state, ... }` | `{ state, writes?, timer?, messages? }` (join frame + `{ mode: "heartbeat"\|"off", intervalMs }`) |
| `onDanmakuFrame` | `{ state, kind: "binary"\|"text", bytesBase64?, text? }` | `{ state, writes?, messages? }` |
| `onDanmakuTick` | `{ state }` | `{ state, writes?, timer? }` (keepalive heartbeat packet) |
| `destroyDanmakuSession` | `{ state }` | `void` |

- **`writes`**: `Array<{ kind: "binary" | "text", bytesBase64?: string, text?: string }>`
- **`DanmakuMessage`**: `{ nickname?: string, userName?: string, text: string, color?: string | number, image?: { url, alt?, width?, height? }, segments?: Array<{ type: "text"|"image", text?, url?, alt? }> }`

### Complete Runnable Live `plugin_js_v1` Example (Binary Header + `Host.runtime.inflateZlib`)

```javascript
(function (global) {
  "use strict";

  function encodePacket(op, jsonObj) {
    const payload = Host.codec.encodeText(JSON.stringify(jsonObj), "utf-8");
    const totalLen = 16 + payload.length;
    const buf = new Uint8Array(totalLen);
    const dv = new DataView(buf.buffer);
    dv.setUint32(0, totalLen, false);
    dv.setUint16(4, 16, false);
    dv.setUint16(6, 1, false);
    dv.setUint32(8, op, false); // 7=auth, 2=heartbeat
    dv.setUint32(12, 1, false);
    buf.set(payload, 16);
    return Host.crypto.base64Encode(buf);
  }

  function decodePackets(rawBytes, outMessages) {
    let offset = 0;
    const dv = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
    while (offset + 16 <= rawBytes.length) {
      const pktLen = dv.getUint32(offset, false);
      const hdrLen = dv.getUint16(offset + 4, false);
      const proto = dv.getUint16(offset + 6, false);
      const op = dv.getUint32(offset + 8, false);
      if (pktLen < 16 || offset + pktLen > rawBytes.length) break;

      const bodySlice = rawBytes.subarray(offset + hdrLen, offset + pktLen);
      if (proto === 2) {
        const inflated = new Uint8Array(Host.runtime.inflateZlib(Array.from(bodySlice)));
        decodePackets(inflated, outMessages);
      } else if (op === 5) {
        const json = JSON.parse(Host.codec.decodeText(bodySlice, "utf-8"));
        if (json.cmd === "DANMU_MSG") {
          outMessages.push({
            nickname: json.user || "观众",
            text: String(json.text || ""),
            color: json.color || "#FFFFFF"
          });
        }
      }
      offset += pktLen;
    }
  }

  global.createDanmakuSession = function (desc) {
    return { state: { roomId: Number(desc.roomId || 0), token: String((desc.args && desc.args.token) || "") } };
  };

  global.onDanmakuOpen = function (ctx) {
    return {
      state: ctx.state,
      writes: [{ kind: "binary", bytesBase64: encodePacket(7, { roomid: ctx.state.roomId, key: ctx.state.token }) }],
      timer: { mode: "heartbeat", intervalMs: 30000 }
    };
  };

  global.onDanmakuTick = function (ctx) {
    return {
      state: ctx.state,
      writes: [{ kind: "binary", bytesBase64: encodePacket(2, {}) }]
    };
  };

  global.onDanmakuFrame = function (ctx, frame) {
    const messages = [];
    if (frame.kind === "binary" && frame.bytesBase64) {
      const bytes = new Uint8Array(Host.crypto.base64DecodeBytes(frame.bytesBase64));
      decodePackets(bytes, messages);
    }
    return { state: ctx.state, messages: messages };
  };

  global.destroyDanmakuSession = function () {};
})(globalThis);
```
