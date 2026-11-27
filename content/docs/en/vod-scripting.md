---
title: VOD Source Authoring Cookbook
description: Five practical recipes for building LiveDeck VOD sources — CMS/T4, HTML scraping + filters, AES/HMAC APIs, DASH + subtitles + danmaku, and multi-module ZIPs with livedeck-proxy://.
---

Reference [`livedeck-sdk.d.ts`](/sdk/livedeck-sdk.d.ts) at the top of your `.js` file (`/// <reference path="../sdk/livedeck-sdk.d.ts" />`) for full IntelliSense, or install the [Official AI Skill](/docs/ai-skill/).

## 1. Zero-Code MacCMS V10 / T4 + `adRules`

```json
{
  "$schema": "https://livedeck-app.github.io/schemas/livedeck.manifest.v1.schema.json",
  "schema": "livedeck.manifest/v1",
  "id": "cms-t4-starter",
  "name": "Zero-Code VOD Pack",
  "adRules": [
    {
      "id": "clean-hls-ads",
      "hosts": [],
      "itemIds": ["site-cms"],
      "stripDiscontinuity": true,
      "stripOffHostSegments": true
    }
  ],
  "items": [
    {
      "id": "site-cms",
      "name": "Example MacCMS",
      "driver": "cms",
      "capabilities": ["vod"],
      "source": { "url": "https://cms.example.com/api.php/provide/vod/" },
      "vod": { "searchable": true, "quickSearch": true },
      "playback": { "relay": "auto" }
    }
  ]
}
```

## 2. HTML Scraping + Multi-Filter + `extractJson`

```js
/// <reference path="../sdk/livedeck-sdk.d.ts" />
(function () {
  const BASE = "https://vod.example.com";

  async function fetchHtml(path) {
    const res = await Host.http.get(Host.text.resolveUrl(BASE, path), {
      headers: { Referer: BASE + "/" },
      timeout: 12 // seconds
    });
    if (!res.ok) Host.raise("NETWORK_ERROR", "HTTP " + res.status);
    return res.bodyText;
  }

  globalThis.LiveDeckVod = {
    async home() {
      const html = await fetchHtml("/");
      return {
        categories: [
          {
            id: "1",
            name: "Movies",
            filters: [
              {
                key: "year",
                name: "Year",
                defaultValue: "",
                options: [{ value: "", label: "All" }, { value: "2026", label: "2026" }]
              }
            ]
          }
        ],
        featured: Host.html.pdfa(html, ".vod-grid .vod-card").map((b) => ({
          vodId: Host.html.pdfh(b, "a&&href"),
          title: Host.html.pdfh(b, "a&&title"),
          poster: Host.html.pd(b, "img&&data-original", BASE),
          remark: Host.html.pdfh(b, ".badge&&Text")
        }))
      };
    },
    async category({ categoryId, page, filters }) {
      const html = await fetchHtml(`/list/${categoryId}?page=${page}&year=${filters.year || ""}`);
      const items = Host.html.pdfa(html, ".vod-card").map((b) => ({
        vodId: Host.html.pdfh(b, "a&&href"),
        title: Host.html.pdfh(b, "a&&title"),
        poster: Host.html.pd(b, "img&&data-original", BASE)
      }));
      return { items, page, hasMore: items.length >= 20 };
    },
    async search({ keyword, page }) {
      const html = await fetchHtml(`/search?wd=${Host.codec.urlEncode(keyword)}&page=${page}`);
      const items = Host.html.pdfa(html, ".vod-card").map((b) => ({
        vodId: Host.html.pdfh(b, "a&&href"),
        title: Host.html.pdfh(b, "a&&title")
      }));
      return { items, page, hasMore: false };
    },
    async detail({ vodId }) {
      const html = await fetchHtml(vodId);
      const playFrom = Host.html.selectTexts(html, ".tabs span").join("$$$");
      const playUrl = Host.html.selectTexts(html, ".ep-links").join("$$$");
      return {
        vodId,
        title: Host.html.pdfh(html, "h1&&Text"),
        sources: Host.text.parseDelimitedSources(playFrom, playUrl)
      };
    },
    async play({ playData }) {
      const html = await fetchHtml(playData);
      const player = JSON.parse(Host.text.extractJson(html, "var player_aaaa=") || "{}");
      return { streams: [{ label: "HD", url: player.url, headers: { Referer: BASE + "/" } }] };
    }
  };
})();
```

## 3. AES Decryption, HMAC Signing & `Host.cache`

Cache short-lived API tokens in memory (`Host.cache.set(key, val, ttlSec)`), sign requests via `Host.crypto.hmac`, and decrypt payloads via `Host.crypto.aesDecrypt({ mode: "cbc", padding: "pkcs7", ... })`:

```js
const AES_KEY = "0123456789abcdef";
const AES_IV = "abcdef9876543210";

async function signedGet(path, queryObj) {
  let token = Host.cache.get("api_token");
  if (!token) {
    const authRes = await Host.http.post("https://app.example.com/v1/guest", "{}");
    token = authRes.json().token;
    Host.cache.set("api_token", token, 600); // cached for 600s
  }

  const ts = String(Math.floor(Host.time.nowMillis() / 1000));
  const sig = Host.crypto.hmac("sha256", "app-secret-key", `${path}|${ts}|${token}`);

  const res = await Host.http.get("https://app.example.com" + path, {
    params: queryObj,
    headers: { "X-Timestamp": ts, "X-Token": token, "X-Sign": sig }
  });

  const plain = Host.crypto.aesDecrypt({
    data: res.json().payload,
    dataEncoding: "base64",
    key: AES_KEY,
    iv: AES_IV,
    mode: "cbc",
    padding: "pkcs7",
    outputEncoding: "utf8"
  });
  return JSON.parse(plain);
}
```

## 4. DASH Video + Audio, Subtitles, Skip Markers & Inline Danmaku

`play()` can return multi-quality streams, separated DASH video/audio URLs, remote or inline subtitles, intro/outro skip segments, and episode `danmakuTracks`:

```js
async function play({ playData }) {
  return {
    streams: [
      {
        label: "4K HDR (DASH)",
        quality: "2160p",
        codec: "hevc",
        videoUrl: "https://cdn.example.com/video_4k.m4s",
        audioUrl: "https://cdn.example.com/audio_flac.m4s",
        headers: { Referer: "https://www.example.com/", "User-Agent": "LiveDeck/1.0" }
      },
      {
        label: "1080P MP4 Backup",
        url: "https://cdn.example.com/fallback_1080p.mp4"
      }
    ],
    subtitles: [
      { label: "Simplified Chinese", lang: "zh", format: "srt", url: "https://cdn.example.com/zh.srt" },
      { label: "Inline Sub", lang: "zh", format: "srt", body: "1\n00:00:01,000 --> 00:00:04,000\nWelcome" }
    ],
    skip: {
      intro: [5.5, 92.0],
      outro: [2420.0, 2550.0],
      segments: [{ start: 600.0, end: 625.0, kind: "ad" }]
    },
    danmakuTracks: [
      { label: "Episode Comments", format: "bilibili_xml", url: "https://comment.example.com/1001.xml" }
    ]
  };
}
```

## 5. Multi-Module `.zip` + `livedeck-proxy://` Image-Header Stripping

When a site disguises `.ts` segments with a fake `.png`/`.jpg` header before the MPEG-TS `0x47` sync byte, bundle modules in a `.zip` and route through `livedeck-proxy://` with `stripImageHeader: true`:

```js
const meta = require("./meta.json");

globalThis.LiveDeckVod = {
  // home / category / search / detail...
  async play({ playData }) {
    return {
      streams: [{ label: "Relay Stream", url: "livedeck-proxy://hls.m3u8?id=" + playData }]
    };
  },

  async proxy({ path, params }) {
    if (path === "hls.m3u8") {
      return {
        status: 200,
        contentType: "application/vnd.apple.mpegurl",
        body: `#EXTM3U\n#EXTINF:5.0,\nlivedeck-proxy://seg.ts?id=${params.id}\n`
      };
    }
    return {
      upstreamUrl: "https://cdn.example.com/disguised_seg.png",
      headers: { Referer: meta.referer },
      stripImageHeader: true
    };
  }
};
```

> Make sure `item.requiredPermissions` includes `"local_proxy"` alongside `"network:public"`.

## 6. Debugging with Diagnostic Log

`console.log / warn / error`, unhandled JS stack traces, and HTTP errors (`>= 400` or timeouts) are written automatically to `<data_dir>/cache/diagnostic.log` (single file, **10 MB** cap, overwritten on every launch, openable or clearable under **Settings → Cache & Storage**).

## 4. DASH Split Streams, Subtitles, Skip & `danmakuTracks`

`play()` natively accepts `videoUrl` + `audioUrl` DASH tracks, URL or inline `subtitles` (`body`), float `skip` intervals (`intro`, `outro`, `segments[]`), and `danmakuTracks[]`.

## 5. Multi-Module ZIP & `livedeck-proxy://` (`stripImageHeader: true`)

Package `index.js`, `lib/*.js`, and `meta.json` into a `.zip` and import modules via jailed relative `require("./lib/...")`. Return `livedeck-proxy://` URLs from `play()` and set `stripImageHeader: true` in `proxy()` to automatically locate `0x47` MPEG-TS sync bytes behind disguised PNG/GIF headers.
