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

Cache short-lived API tokens in memory (`Host.cache.set(key, val, ttlSec)`), sign requests via `Host.crypto.hmac`, and decrypt payloads via `Host.crypto.aesDecrypt({ mode: "cbc", padding: "pkcs7", ... })`.

## 4. DASH Split Streams, Subtitles, Skip & `danmakuTracks`

`play()` natively accepts `videoUrl` + `audioUrl` DASH tracks, URL or inline `subtitles` (`body`), float `skip` intervals (`intro`, `outro`, `segments[]`), and `danmakuTracks[]`.

## 5. Multi-Module ZIP & `livedeck-proxy://` (`stripImageHeader: true`)

Package `index.js`, `lib/*.js`, and `meta.json` into a `.zip` and import modules via jailed relative `require("./lib/...")`. Return `livedeck-proxy://` URLs from `play()` and set `stripImageHeader: true` in `proxy()` to automatically locate `0x47` MPEG-TS sync bytes behind disguised PNG/GIF headers.
