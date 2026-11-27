# Danmaku Architecture (VOD Timeline + Live WebSocket `plugin_js_v1`)

LiveDeck splits danmaku into two cleanly decoupled protocols:
1. **VOD Danmaku** (time-coded comments attached to a VOD episode)
2. **Live Danmaku** (real-time WebSocket chat stream via `plugin_js_v1` callbacks)

---

## 1. VOD Danmaku (3-Tier Resolution Order)

When playing a VOD episode, LiveDeck resolves comments in priority order:
1. **`play()` inline `danmakuTracks`**: `SdkVodMediaPlayResult.danmakuTracks` returned directly by the VOD plugin.
2. **Plugin `danmaku(ctx, params)` hook**: invoked on the VOD plugin itself if defined.
3. **Linked `http_api` / `script_js` danmaku items**: resolved across IDs listed in `item.vod.danmakuIds` (sorted by `danmaku.priority`, descending).

### Supported VOD Formats & Normalized Shape
| `format` | Expected Payload |
| :--- | :--- |
| `bilibili_xml` | Standard `<i ...><d p="timeSec,mode,fontSize,colorInt,ts,pool,uid,id">text</d></i>` XML |
| `dandanplay_json` | `{ comments: [{ p: "12.5,1,16777215", m: "text" }] }` |
| `dplayer_json` | `{ code: 0, data: [[12.5, 0, 16777215, "uid", "text"], ...] }` |

Normalized `TimedDanmakuComment`:
```ts
{
  timeSec: number,
  text: string,
  color?: string,      // hex "#ffffff" or normalized decimal
  mode?: "scroll" | "top" | "bottom",
  user?: string
}
```

### A. Manifest-Only `danmu_api` (`driver: "http_api"`)
```json
{
  "id": "danmu.api.local",
  "name": "Danmu API",
  "driver": "http_api",
  "capabilities": ["danmaku"],
  "requiredPermissions": ["network:lan", "network:public"],
  "source": { "url": "http://127.0.0.1:9321/api/v2", "format": "auto" },
  "danmaku": {
    "protocol": "danmu_api",
    "format": "dandanplay_json",
    "priority": 100,
    "autoMatch": true
  }
}
```
And bind it from any VOD item:
```json
"vod": {
  "searchable": true,
  "danmakuIds": ["danmu.api.local"]
}
```

### B. Custom VOD Danmaku Searcher (`driver: "script_js"`, `capabilities: ["danmaku"]`)
```javascript
globalThis.LiveDeckVod = {
  danmaku: function (ctx, params) {
    var title = (params && params.title) || "";
    if (!title) return [];
    var search = JSON.parse(Host.http.get(
      ctx.baseUrl + "/api/v2/search/episodes?anime=" + encodeURIComponent(title),
      { timeout: 5 }
    ).text);
    var firstEp = search.animes && search.animes[0] && search.animes[0].episodes && search.animes[0].episodes[0];
    if (!firstEp) return [];
    return [{
      id: String(firstEp.episodeId),
      name: search.animes[0].animeTitle + " - " + firstEp.episodeTitle,
      format: "dandanplay_json",
      url: ctx.baseUrl + "/api/v2/comment/" + firstEp.episodeId + "?withRelated=true"
    }];
  }
};
```

---

## 2. Live WebSocket Danmaku (`plugin_js_v1`)

Live platforms run stateful WebSocket connections managed in Rust, calling 5 synchronous JS callbacks per session:

| Callback | Signature | Return | Purpose |
| :--- | :--- | :--- | :--- |
| `createDanmakuSession` | `(args)` | `{ url, headers?, heartbeatIntervalMs?, timeoutMs? }` | Compute WS URL + headers from `detail.danmakuData` |
| `onDanmakuOpen` | `(sessionCtx)` | `{ sendFrames: Frame[] }` | Initial auth/join-room handshake frame(s) |
| `onDanmakuFrame` | `(sessionCtx, frame)` | `{ messages?: DanmakuMessage[], sendFrames?: Frame[], close?: boolean }` | Decode incoming `text` or `base64` binary packet into chat messages |
| `onDanmakuTick` | `(sessionCtx)` | `{ sendFrames?: Frame[] }` | Periodic heartbeat packet |
| `destroyDanmakuSession` | `(sessionCtx)` | `void` | Release JS-side session buffers |

### `Frame` & `DanmakuMessage` Shapes
- **Outgoing `Frame`**: `{ type: "text", data: "..." }` OR `{ type: "binary", dataBase64: "..." }`
- **Incoming `frame`**: `{ type: "text" | "binary", text?: string, dataBase64?: string }`
- **`DanmakuMessage`**:
  ```ts
  {
    nickname?: string,   // legacy alias userName also accepted
    text: string,
    color?: string,      // "#RRGGBB"
    image?: string,      // optional sticker/badge URL
    segments?: Array<
      | { type: "text"; text: string }
      | { type: "emoji"; url: string; alt?: string }
    >
  }
  ```

### Complete Runnable Live `plugin_js_v1` Example (Binary Header + Zlib Inflate)

```javascript
(function (global) {
  "use strict";

  function encodePacket(op, jsonObj) {
    var payload = new TextEncoder().encode(JSON.stringify(jsonObj));
    var totalLen = 16 + payload.length;
    var buf = new Uint8Array(totalLen);
    var dv = new DataView(buf.buffer);
    dv.setUint32(0, totalLen, false); // packet length (BE)
    dv.setUint16(4, 16, false);       // header length
    dv.setUint16(6, 1, false);        // protocol ver
    dv.setUint32(8, op, false);       // opcode: 7=auth, 2=heartbeat
    dv.setUint32(12, 1, false);       // seq
    buf.set(payload, 16);
    return Host.codec.base64EncodeBytes(buf);
  }

  function decodePackets(rawBytes, outMessages) {
    var offset = 0;
    var dv = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
    while (offset + 16 <= rawBytes.length) {
      var pktLen = dv.getUint32(offset, false);
      var hdrLen = dv.getUint16(offset + 4, false);
      var proto = dv.getUint16(offset + 6, false);
      var op = dv.getUint32(offset + 8, false);
      if (pktLen < 16 || offset + pktLen > rawBytes.length) break;

      var bodySlice = rawBytes.subarray(offset + hdrLen, offset + pktLen);
      if (proto === 2) {
        // Compressed batch -> inflate with Rust Host.runtime.inflateZlib
        var b64 = Host.codec.base64EncodeBytes(bodySlice);
        var inflated = Host.codec.base64DecodeBytes(Host.runtime.inflateZlib(b64));
        decodePackets(inflated, outMessages);
      } else if (op === 5) {
        var json = JSON.parse(new TextDecoder("utf-8").decode(bodySlice));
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

  global.createDanmakuSession = function (args) {
    return {
      url: args.wsUrl || "wss://chat.example.com/ws",
      headers: { Origin: "https://live.example.com" },
      heartbeatIntervalMs: 30000
    };
  };

  global.onDanmakuOpen = function (sessionCtx) {
    var auth = {
      roomid: Number(sessionCtx.args.roomId || 0),
      key: String(sessionCtx.args.token || "")
    };
    return { sendFrames: [{ type: "binary", dataBase64: encodePacket(7, auth) }] };
  };

  global.onDanmakuTick = function () {
    return { sendFrames: [{ type: "binary", dataBase64: encodePacket(2, {}) }] };
  };

  global.onDanmakuFrame = function (_sessionCtx, frame) {
    if (frame.type !== "binary" || !frame.dataBase64) return {};
    var bytes = Host.codec.base64DecodeBytes(frame.dataBase64);
    var messages = [];
    decodePackets(bytes, messages);
    return { messages: messages };
  };

  global.destroyDanmakuSession = function () {};
})(globalThis);
```
