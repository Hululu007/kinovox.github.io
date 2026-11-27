# VOD Scripting (`script_js`, `cms`, `t4`) & Complete Runnable Examples

LiveDeck VOD supports zero-code drivers (`cms`, `t4`) and full QuickJS programmable plugins (`script_js`). In QuickJS VOD plugins, your script attaches exports to `globalThis.LiveDeckVod` (or `module.exports`). **Every method executes synchronously** inside the **8s VOD budget** (**5s** per-source during aggregated multi-source search).

## 1. `LiveDeckVod` Contract (8 Methods + Context)

Each method receives `(ctx: SdkVodContext, ...args)`:

```ts
ctx = {
  sourceId: string,
  baseUrl: string,
  config: Record<string, unknown>,     // merged configSchema defaults + user overrides + item.config
  userAgent: string,
  headers: Record<string, string>,
  timeoutMs: number
}
```

| Method | Required? | Signature | Return Type |
| :--- | :--- | :--- | :--- |
| `init` | Optional | `(ctx)` | `void` (hydrate keys, validate config) |
| `home` | **Required** | `(ctx)` | `{ categories: SdkVodCategory[], filters?: Record<string, SdkVodFilterGroup[]>, list: SdkVodItem[] }` |
| `category` | **Required** | `(ctx, tid: string, page: number, filters?: Record<string, string>)` | `SdkVodPage` (`{ page, pageCount, limit, total, list }`) |
| `detail` | **Required** | `(ctx, vodId: string)` | `SdkVodDetail` (includes `playSources: SdkVodPlaySource[]`) |
| `search` | Recommended | `(ctx, keyword: string, page: number, quick?: boolean)` | `SdkVodPage` |
| `play` | **Required** | `(ctx, flag: string, episodeId: string, flags?: string[])` | `SdkVodMediaPlayResult` |
| `proxy` | If using `livedeck-proxy://` | `(ctx, url: string, params: Record<string, string>)` | `SdkProxyResponse` (`bodyBase64`, `contentType`, `status`, `stripImageHeader`) |
| `danmaku` | Optional | `(ctx, params: { vodId?: string, episodeId?: string, title?: string, url?: string })` | `SdkDanmakuTrack[]` |

### Core Data Shapes
- **`SdkVodCategory`**: `{ id: string; name: string }`
- **`SdkVodFilterGroup`**: `{ key: string; name: string; options: Array<{ name: string; value: string }> }`
- **`SdkVodItem`**: `{ vodId: string; title: string; pic?: string; remarks?: string; score?: string; year?: string; area?: string; tag?: string }`
- **`SdkVodDetail`**: extends `SdkVodItem` plus `{ kind?: "movie"|"series"|"anime"|"variety"|"documentary"|"short"|"other", subTitle?: string, actors?: string, directors?: string, content?: string, playSources: Array<{ name: string; episodes: Array<{ name: string; id: string; isAd?: boolean; skip?: { introSec?: number; outroSec?: number } }> }> }`
- **`SdkVodMediaPlayResult`**:
  ```json
  {
    "url": "https://cdn.example.com/v.m3u8",
    "parse": 0,
    "headers": { "Referer": "https://site.example.com/" },
    "subtitles": [{ "name": "简体中文", "lang": "zh-CN", "format": "ass", "url": "https://..." }],
    "audioTracks": [{ "name": "国语", "lang": "zh", "url": "https://..." }],
    "skip": { "introSec": 90, "outroSec": 120 },
    "danmakuTracks": [{ "id": "bili", "name": "B站", "format": "bilibili_xml", "url": "https://..." }]
  }
  ```
- **Error Reporting**: `throw Host.makeError("AUTH_FAILED", "Cookie expired")` or `Host.raise("RATE_LIMITED", "Try again later")`. Standard `VodErrorCode` values:
  - `NETWORK_ERROR`, `TIMEOUT`, `INVALID_RESPONSE`, `PARSE_FAILED`, `NOT_FOUND`, `AUTH_FAILED`, `RATE_LIMITED`, `BLOCKED`, `UNSUPPORTED`, `PLUGIN_ERROR`, `PROXY_ERROR`, `INVALID_ARGUMENT`.

---

## 2. Example A: Zero-Code MacCMS V10 + T4 with `adRules` (Manifest Only)

When the target already exposes `/api.php/provide/vod` (JSON or XML) or a T4 endpoint, you don't need any JS file:

```json
{
  "schema": "livedeck.manifest/v1",
  "id": "vod.zero.code.bundle",
  "name": "Zero-Code CMS & T4 Bundle",
  "requiredPermissions": ["network:public"],
  "adRules": [
    {
      "id": "strip.common.hls.ads",
      "itemIds": ["cms.fast"],
      "stripDiscontinuity": true,
      "stripOffHostSegments": false,
      "segmentUrlRegex": ["_ad_\\d+\\.ts", "/adjump/"],
      "maxSuspectSegmentSec": 12
    }
  ],
  "items": [
    {
      "id": "cms.fast",
      "name": "Fast CMS JSON",
      "driver": "cms",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public"],
      "source": { "url": "https://cms.example.com/api.php/provide/vod", "format": "auto" },
      "vod": { "searchable": true, "quickSearch": true, "defaultSkip": { "introSec": 80, "outroSec": 100 } },
      "playback": { "relay": "auto" }
    },
    {
      "id": "t4.remote",
      "name": "Remote T4 Spider",
      "driver": "t4",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public"],
      "source": { "url": "https://t4.example.com/spider", "format": "auto" },
      "vod": { "searchable": true, "quickSearch": false, "filterable": true }
    }
  ]
}
```

---

## 3. Example B: Standard HTML VOD Site + Multi-Filter + `player_aaaa` + `parseDelimitedSources`

Complete runnable `script_js` for classic SSR video sites using CSS selectors, URL template filters, and embedded `var player_aaaa = {...}` JSON:

```javascript
(function (global) {
  "use strict";

  function baseUrl(ctx) {
    return String(ctx.config.siteUrl || ctx.baseUrl || "https://vod.example.com").replace(/\/+$/, "");
  }

  function absUrl(ctx, raw) {
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    if (raw.indexOf("//") === 0) return "https:" + raw;
    var root = baseUrl(ctx);
    return raw.charAt(0) === "/" ? root + raw : root + "/" + raw;
  }

  function fetchHtml(ctx, pathOrUrl) {
    var url = absUrl(ctx, pathOrUrl);
    var res = Host.http.get(url, {
      headers: Object.assign({ Referer: baseUrl(ctx) + "/" }, ctx.headers || {}),
      timeout: Math.max(2, Math.floor((ctx.timeoutMs || 8000) / 1000))
    });
    if (res.status >= 400) {
      Host.raise("NETWORK_ERROR", "HTTP " + res.status + " for " + url);
    }
    return res.text;
  }

  function parseCards(ctx, html) {
    var cards = Host.html.queryAll(html, ".module-item, .vod-card");
    return cards.map(function (node) {
      var h = node.html || "";
      var link = Host.html.attr(h, "a", "href") || "";
      var title = Host.html.attr(h, "a", "title") || Host.html.text(h, ".module-poster-item-title") || "";
      var pic = Host.html.attr(h, "img", "data-original") || Host.html.attr(h, "img", "src") || "";
      var remarks = Host.html.text(h, ".module-item-note") || "";
      return {
        vodId: absUrl(ctx, link),
        title: title.trim(),
        pic: absUrl(ctx, pic),
        remarks: remarks.trim()
      };
    }).filter(function (x) { return x.vodId && x.title; });
  }

  global.LiveDeckVod = {
    home: function (ctx) {
      var html = fetchHtml(ctx, "/");
      var cats = [
        { id: "1", name: "电影" },
        { id: "2", name: "连续剧" },
        { id: "3", name: "综艺" },
        { id: "4", name: "动漫" }
      ];
      var yearOpts = [
        { name: "全部", value: "" },
        { name: "2026", value: "2026" },
        { name: "2025", value: "2025" },
        { name: "2024", value: "2024" }
      ];
      var sortOpts = [
        { name: "最新", value: "time" },
        { name: "最热", value: "hits" },
        { name: "评分", value: "score" }
      ];
      return {
        categories: cats,
        filters: {
          "1": [{ key: "year", name: "年份", options: yearOpts }, { key: "by", name: "排序", options: sortOpts }],
          "2": [{ key: "year", name: "年份", options: yearOpts }, { key: "by", name: "排序", options: sortOpts }],
          "3": [{ key: "year", name: "年份", options: yearOpts }],
          "4": [{ key: "year", name: "年份", options: yearOpts }]
        },
        list: parseCards(ctx, html)
      };
    },

    category: function (ctx, tid, page, filters) {
      filters = filters || {};
      var by = filters.by || "time";
      var year = filters.year || "";
      var path = "/vodshow/" + encodeURIComponent(tid) + "---" + encodeURIComponent(by) + "-----" + page + "---" + encodeURIComponent(year) + ".html";
      var html = fetchHtml(ctx, path);
      var list = parseCards(ctx, html);
      return { page: page, pageCount: list.length >= 24 ? page + 1 : page, limit: 24, total: 0, list: list };
    },

    detail: function (ctx, vodId) {
      var html = fetchHtml(ctx, vodId);
      var title = Host.html.text(html, "h1") || "未知片名";
      var pic = Host.html.attr(html, ".module-info-poster img", "data-original") || "";
      var content = Host.html.text(html, ".module-info-introduction-content") || "";

      // Extract line tabs & episode groups via HTML selectors or MacCMS delimiter helper
      var tabNames = Host.html.texts(html, ".module-tab-items-box .module-tab-item span");
      var listNodes = Host.html.queryAll(html, ".module-play-list");
      var playSources = listNodes.map(function (listNode, idx) {
        var links = Host.html.queryAll(listNode.html, "a");
        var episodes = links.map(function (a) {
          return {
            name: (a.text || "").trim() || "正片",
            id: absUrl(ctx, (a.attrs && a.attrs.href) || "")
          };
        }).filter(function (ep) { return ep.id; });
        return { name: (tabNames[idx] || ("线路" + (idx + 1))).trim(), episodes: episodes };
      }).filter(function (s) { return s.episodes.length > 0; });

      return { vodId: vodId, title: title.trim(), pic: absUrl(ctx, pic), content: content.trim(), playSources: playSources };
    },

    search: function (ctx, keyword, page) {
      var html = fetchHtml(ctx, "/vodsearch/" + encodeURIComponent(keyword) + "----------" + page + "---.html");
      var list = parseCards(ctx, html);
      return { page: page, pageCount: list.length >= 10 ? page + 1 : page, limit: 20, total: 0, list: list };
    },

    play: function (ctx, flag, episodeId) {
      var html = fetchHtml(ctx, episodeId);
      var playerJson = Host.text.extractJson(html, "player_aaaa");
      if (playerJson && playerJson.url) {
        var rawUrl = playerJson.url;
        if (playerJson.encrypt === 1) rawUrl = unescape(rawUrl);
        if (playerJson.encrypt === 2) rawUrl = unescape(Host.codec.base64Decode(rawUrl));
        if (/\.m3u8|\.mp4/i.test(rawUrl)) {
          return {
            url: rawUrl,
            parse: 0,
            headers: { "User-Agent": ctx.userAgent, Referer: baseUrl(ctx) + "/" }
          };
        }
        return { url: rawUrl, parse: 1 };
      }
      Host.raise("PARSE_FAILED", "player_aaaa not found on " + episodeId);
    }
  };
})(globalThis);
```

---

## 4. Example C: Encrypted API + HMAC Signature + AES-128-CBC + `Host.cache`

Demonstrates caching auth nonces in `Host.cache` (max 256 keys / 8 MB total) and decrypting API payloads using `Host.crypto`:

```javascript
(function (global) {
  "use strict";

  function getApiKey(ctx) {
    var cached = Host.cache.get("session_nonce");
    if (cached) return JSON.parse(cached);

    var ts = Host.time.unix();
    var secret = String(ctx.config.hmacSecret || "");
    if (!secret) Host.raise("AUTH_FAILED", "Missing hmacSecret in item settings");

    var sig = Host.crypto.hmacSha256Hex(secret, "nonce:" + ts);
    var res = Host.http.postJson(ctx.baseUrl + "/v1/handshake", { ts: ts, sig: sig }, { timeout: 5 });
    var data = JSON.parse(res.text);
    if (!data || !data.aesKey) Host.raise("AUTH_FAILED", "Handshake rejected");

    Host.cache.set("session_nonce", JSON.stringify(data), 1800);
    return data;
  }

  function signedRequest(ctx, endpoint, payload) {
    var cred = getApiKey(ctx);
    var iv = String(ctx.config.aesIv || "0123456789abcdef");
    var cipherB64 = Host.crypto.aesCbcEncryptBase64(JSON.stringify(payload), cred.aesKey, iv);
    var mac = Host.crypto.hmacSha256Hex(cred.hmacKey, cipherB64);

    var res = Host.http.postJson(ctx.baseUrl + endpoint, {
      token: cred.token,
      data: cipherB64,
      mac: mac
    }, { timeout: 7 });

    var body = JSON.parse(res.text);
    var plain = Host.crypto.aesCbcDecryptBase64(body.data, cred.aesKey, iv);
    return JSON.parse(plain);
  }

  global.LiveDeckVod = {
    home: function (ctx) {
      var data = signedRequest(ctx, "/v1/home", {});
      return { categories: data.categories || [], list: data.items || [] };
    },
    category: function (ctx, tid, page, filters) {
      return signedRequest(ctx, "/v1/list", { tid: tid, page: page, filters: filters || {} });
    },
    detail: function (ctx, vodId) {
      return signedRequest(ctx, "/v1/detail", { id: vodId });
    },
    search: function (ctx, keyword, page) {
      return signedRequest(ctx, "/v1/search", { q: keyword, page: page });
    },
    play: function (ctx, flag, episodeId) {
      var res = signedRequest(ctx, "/v1/play", { flag: flag, id: episodeId });
      return {
        url: res.streamUrl,
        parse: 0,
        headers: res.headers || {}
      };
    }
  };
})(globalThis);
```

---

## 5. Example D: Subtitles, Multi-Audio Tracks, Skip Markers & Inline Danmaku

For anime/movie sources providing ASS/SRT subtitles, multi-language audio, OP/ED skip markers, and episode danmaku URLs:

```javascript
play: function (ctx, flag, episodeId) {
  var info = JSON.parse(Host.http.get(ctx.baseUrl + "/api/episode/" + encodeURIComponent(episodeId)).text);
  return {
    url: info.videoUrl,
    parse: 0,
    headers: { Referer: ctx.baseUrl + "/" },
    subtitles: (info.subs || []).map(function (s) {
      return {
        name: s.label,
        lang: s.lang || "zh-CN",
        format: s.format || "ass", // srt | ass | ssa | vtt
        url: s.url                 // or body: rawSubtitleText
      };
    }),
    audioTracks: (info.audios || []).map(function (a) {
      return { name: a.label, lang: a.lang, url: a.url };
    }),
    skip: {
      introSec: info.opEndSec || 90,
      outroSec: info.edStartOffsetSec || 115
    },
    danmakuTracks: info.cid ? [{
      id: "bili:" + info.cid,
      name: "弹幕池",
      format: "bilibili_xml",
      url: "https://comment.bilibili.com/" + info.cid + ".xml"
    }] : []
  };
}
```

---

## 6. Example E: Multi-File ZIP + `livedeck-proxy://` + Fake PNG Image Header Stripping

Some CDNs disguise `.ts` HLS segments by prepending fake PNG/BMP/GIF bytes before the `0x47` MPEG-TS sync byte. Rewrite segment URLs in `proxy()` to point back through `livedeck-proxy://` with `stripImageHeader: true`.

Folder layout (`zip -r myvod.zip index.js lib/`):
```text
myvod.zip
├── index.js
└── lib/
    └── hls.js
```

**`lib/hls.js`**:
```javascript
exports.rewritePlaylist = function (rawM3u8, baseUrl) {
  return rawM3u8.split(/\r?\n/).map(function (line) {
    var trimmed = line.trim();
    if (!trimmed || trimmed.charAt(0) === "#") return line;
    var segUrl = /^https?:\/\//i.test(trimmed) ? trimmed : baseUrl.replace(/[^/]+$/, "") + trimmed;
    return "livedeck-proxy://seg?url=" + encodeURIComponent(segUrl) + "&img=1";
  }).join("\n");
};
```

**`index.js`**:
```javascript
var hls = require("./lib/hls.js");

globalThis.LiveDeckVod = {
  home: function (ctx) { /* ... */ return { categories: [], list: [] }; },
  category: function (ctx, tid, page) { /* ... */ return { page: page, pageCount: 1, limit: 20, total: 0, list: [] }; },
  detail: function (ctx, vodId) { /* ... */ return { vodId: vodId, title: "", playSources: [] }; },
  search: function (ctx, kw, page) { /* ... */ return { page: page, pageCount: 1, limit: 20, total: 0, list: [] }; },

  play: function (ctx, flag, episodeId) {
    var m3u8Url = ctx.baseUrl + "/stream/" + encodeURIComponent(episodeId) + ".m3u8";
    return {
      url: "livedeck-proxy://m3u8?url=" + encodeURIComponent(m3u8Url),
      parse: 0
    };
  },

  proxy: function (ctx, path, params) {
    var target = params.url || "";
    if (!target) Host.raise("PROXY_ERROR", "Missing target url");

    if (params.img === "1") {
      // Binary response: ask Rust proxy server to slice everything before MPEG-TS 0x47 sync byte
      var bin = Host.http.get(target, {
        headers: { Referer: ctx.baseUrl + "/" },
        responseType: "base64",
        timeout: 7
      });
      return {
        status: bin.status,
        contentType: "video/mp2t",
        bodyBase64: bin.bodyBase64,
        stripImageHeader: true
      };
    }

    var m3u8 = Host.http.get(target, { headers: { Referer: ctx.baseUrl + "/" }, timeout: 7 });
    var rewritten = hls.rewritePlaylist(m3u8.text, target);
    return {
      status: 200,
      contentType: "application/vnd.apple.mpegurl",
      bodyBase64: Host.codec.base64Encode(rewritten)
    };
  }
};
```
> Manifest `item.requiredPermissions` for Example E MUST include `"local_proxy"` alongside `"network:public"`.
