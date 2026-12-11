# VOD Scripting (`script_js`, `cms`, `t4`) & Complete Runnable Examples

Kinovox VOD supports zero-code drivers (`cms`, `t4`) and full QuickJS programmable plugins (`script_js`). Attach exports to `globalThis.KinovoxVod` (or `module.exports`). Both **synchronous and `async`/Promise** exports run inside the **8s VOD budget** (**5s** per-source during aggregated multi-source search). See [assets/kinovox-sdk.d.ts](../assets/kinovox-sdk.d.ts) for exact TypeScript interfaces.

## 1. `KinovoxVod` Contract (Single Payload Argument)

Every method receives a single payload object (including `config`, merged from `configSchema` defaults + user overrides + `item.config`):

| Method | Required? | Payload | Return Shape |
| :--- | :--- | :--- | :--- |
| `home` | **Required** | `{ config }` | `{ categories: SdkVodCategory[], featured: SdkVodItem[] }` (`list` alias also accepted) |
| `category` | **Required** | `{ categoryId, page, filters, config }` | `{ items: SdkVodItem[], page, totalPages?, hasMore }` |
| `search` | Recommended | `{ keyword, page, config }` | `{ items: SdkVodItem[], page, totalPages?, hasMore }` |
| `detail` | **Required** | `{ vodId, config }` | `SdkVodDetail` (with `sources: SdkVodPlaySource[]`, or legacy `vod_play_from`/`vod_play_url`) |
| `play` | **Required** | `{ vodId, sourceId, episodeId, playData, config }` | `SdkMediaPlayResult` (with `streams[]`, or flat `{ url, headers?, parse? }`) |
| `proxy` | If using `kinovox-proxy://` | `{ path, query, params, headers, config }` | `SdkProxyResponse` (`status`, `contentType`, `body` \| `bodyBase64` \| `bodyBytes` \| `upstreamUrl`, `stripImageHeader`) |
| `searchDanmaku` | Optional | `{ keyword, year?, season?, config }` | `{ matches: SdkDanmakuSearchMatch[] }` |
| `getDanmaku` | Optional | `{ episodeId?, title?, episode?, playUrl?, config }` | `{ comments?, url?, format? }` |

### Core Data Shapes
- **`SdkVodCategory`**: `{ id: string, name: string, filters?: SdkVodFilterGroup[] }`
- **`SdkVodFilterGroup`**: `{ key: string, name: string, defaultValue?: string, options: Array<{ value: string, label: string }> }`
- **`SdkVodItem`**: `{ vodId: string, title: string, poster?: string, remark?: string, rating?: string, year?: number, region?: string, genres?: string[], kind?: "movie"|"series"|"anime"|"variety"|"documentary"|"other" }`
- **`SdkVodDetail`**: extends `SdkVodItem` plus `{ synopsis?: string, actors?: string[], directors?: string[], statusText?: string, sources: Array<{ sourceId: string, name: string, episodes: Array<{ episodeId: string, name: string, index: number, playData: string, durationSec?: number }> }> }`
- **`SdkMediaPlayResult`**:
  ```json
  {
    "streams": [{ "label": "HD", "quality": 1080, "url": "https://cdn.example.com/v.m3u8", "headers": { "Referer": "https://site.example.com/" } }],
    "subtitles": [{ "label": "简体中文", "lang": "zh-CN", "format": "ass", "url": "https://..." }],
    "audioTracks": [{ "label": "国语", "lang": "zh", "url": "https://..." }],
    "skip": { "intro": [5.5, 92.0], "outro": [2420.0, 2550.0] },
    "danmakuTracks": [{ "label": "弹幕池", "format": "bilibili_xml", "url": "https://..." }]
  }
  ```
- **Errors & Logging**: Throw `Host.makeError(code, msg)` or `Host.raise(code, msg)`. Recognized mapped codes: `NETWORK_ERROR`, `TIMEOUT`, `SCRIPT_TIMEOUT`, `RATE_LIMITED`, `AUTH_REQUIRED`, `BLOCKED_BY_SECURITY`, `PARSE_ERROR`, `NOT_FOUND`, `CANCELLED`, `UNSUPPORTED_METHOD` (arbitrary codes map to `SCRIPT_ERROR`). Use `console.log/warn/error` freely — all logs and JS stack traces write to `<data_dir>/cache/diagnostic.log` (**10 MB** cap).

---

## 2. Example A: Zero-Code MacCMS V10 + T4 with `adRules` (Manifest Only)

```json
{
  "$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json",
  "schema": "kinovox.manifest/v1",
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

## 3. Example B: HTML VOD Site + Multi-Filter + `extractJson` + `parseDelimitedSources`

```javascript
/// <reference path="../assets/kinovox-sdk.d.ts" />
(function (global) {
  "use strict";

  function baseUrl(config) {
    return String((config && config.siteUrl) || "https://vod.example.com").replace(/\/+$/, "");
  }

  async function fetchHtml(config, pathOrUrl) {
    const base = baseUrl(config);
    const url = Host.text.resolveUrl(base, pathOrUrl);
    const res = await Host.http.get(url, {
      headers: {
        Referer: base + "/",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
      },
      timeout: 7 // seconds
    });
    if (!res.ok) {
      Host.raise("NETWORK_ERROR", "HTTP " + res.status + " for " + url);
    }
    return res.bodyText;
  }

  function parseCards(base, html) {
    return Host.html.pdfa(html, ".vod-grid .vod-card").map(function (block) {
      return {
        vodId: Host.html.pdfh(block, "a&&href"),
        title: Host.html.pdfh(block, "a&&title") || Host.html.pdfh(block, ".title&&Text"),
        poster: Host.html.pd(block, "img&&data-original", base),
        remark: Host.html.pdfh(block, ".badge&&Text")
      };
    }).filter(function (x) { return x.vodId && x.title; });
  }

  global.KinovoxVod = {
    async home({ config }) {
      const base = baseUrl(config);
      const html = await fetchHtml(config, "/");
      const yearFilter = {
        key: "year",
        name: "年份",
        defaultValue: "",
        options: [
          { value: "", label: "全部" },
          { value: "2026", label: "2026" },
          { value: "2025", label: "2025" }
        ]
      };
      return {
        categories: [
          { id: "1", name: "电影", filters: [yearFilter] },
          { id: "2", name: "连续剧", filters: [yearFilter] },
          { id: "4", name: "动漫", filters: [yearFilter] }
        ],
        featured: parseCards(base, html).slice(0, 24)
      };
    },

    async category({ categoryId, page, filters, config }) {
      const base = baseUrl(config);
      const yr = (filters && filters.year) ? "-" + filters.year : "";
      const html = await fetchHtml(config, "/show/" + encodeURIComponent(categoryId) + yr + "/page/" + page + ".html");
      const items = parseCards(base, html);
      return { items: items, page: page, hasMore: items.length >= 20 };
    },

    async search({ keyword, page, config }) {
      const base = baseUrl(config);
      const html = await fetchHtml(config, "/search/" + Host.codec.urlEncode(keyword) + "/page/" + page + ".html");
      const items = parseCards(base, html);
      return { items: items, page: page, hasMore: false };
    },

    async detail({ vodId, config }) {
      const base = baseUrl(config);
      const html = await fetchHtml(config, vodId);
      const fromNames = Host.html.selectTexts(html, ".play-tabs .tab-item").join("$$$");
      const playLists = Host.html.pdfa(html, ".play-lists .list").map(function (ul) {
        return Host.html.selectAll(ul, "a").map(function (a) {
          return (a.text || "正片").trim() + "$" + ((a.attrs && a.attrs.href) || "");
        }).join("#");
      }).join("$$$");

      return {
        vodId: vodId,
        title: Host.html.pdfh(html, "h1&&Text"),
        poster: Host.html.pd(html, ".poster img&&src", base),
        synopsis: Host.html.pdfh(html, ".synopsis&&Text"),
        sources: Host.text.parseDelimitedSources(fromNames, playLists)
      };
    },

    async play({ playData, config }) {
      const base = baseUrl(config);
      const html = await fetchHtml(config, playData);
      const jsonText = Host.text.extractJson(html, "var player_aaaa=");
      const player = JSON.parse(jsonText || "{}");
      if (!player || !player.url) {
        Host.raise("PARSE_ERROR", "player_aaaa.url not found on " + playData);
      }
      let rawUrl = String(player.url);
      if (player.encrypt === 1) rawUrl = unescape(rawUrl);
      if (player.encrypt === 2) rawUrl = unescape(Host.crypto.base64Decode(rawUrl));

      if (/\.m3u8|\.mp4/i.test(rawUrl)) {
        return {
          streams: [{ label: "高清直连", url: rawUrl, headers: { Referer: base + "/" } }]
        };
      }
      return { url: rawUrl, parse: 1 };
    }
  };
})(globalThis);
```

---

## 4. Example C: Encrypted API + HMAC Signing + AES-CBC + `Host.cache`

```javascript
(function (global) {
  "use strict";

  async function getSessionCred(config) {
    const cached = Host.cache.get("session_nonce");
    if (cached) return cached;

    const base = String((config && config.apiBase) || "https://app.example.com");
    const secret = String((config && config.hmacSecret) || "");
    if (!secret) Host.raise("AUTH_REQUIRED", "Missing hmacSecret in item settings");

    const ts = String(Math.floor(Host.time.nowMillis() / 1000));
    const sig = Host.crypto.hmac("sha256", secret, "nonce:" + ts);
    const res = await Host.http.post(base + "/v1/handshake", undefined, {
      json: { ts: ts, sig: sig },
      timeout: 5
    });
    if (!res.ok) Host.raise("AUTH_REQUIRED", "Handshake HTTP " + res.status);
    const data = res.json();
    Host.cache.set("session_nonce", data, 1800);
    return data;
  }

  async function signedCall(config, endpoint, payload) {
    const base = String((config && config.apiBase) || "https://app.example.com");
    const cred = await getSessionCred(config);
    const iv = String((config && config.aesIv) || "0123456789abcdef");

    const cipherB64 = Host.crypto.aesEncrypt({
      data: JSON.stringify(payload),
      key: cred.aesKey,
      iv: iv,
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "base64"
    });
    const mac = Host.crypto.hmac("sha256", cred.hmacKey, cipherB64);

    const res = await Host.http.post(base + endpoint, undefined, {
      json: { token: cred.token, data: cipherB64, mac: mac },
      timeout: 7
    });
    if (!res.ok) Host.raise("NETWORK_ERROR", "HTTP " + res.status);
    const plain = Host.crypto.aesDecrypt({
      data: res.json().data,
      dataEncoding: "base64",
      key: cred.aesKey,
      iv: iv,
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "utf8"
    });
    return JSON.parse(plain);
  }

  global.KinovoxVod = {
    async home({ config }) { return await signedCall(config, "/v1/home", {}); },
    async category({ categoryId, page, filters, config }) { return await signedCall(config, "/v1/list", { categoryId, page, filters }); },
    async search({ keyword, page, config }) { return await signedCall(config, "/v1/search", { keyword, page }); },
    async detail({ vodId, config }) { return await signedCall(config, "/v1/detail", { vodId }); },
    async play({ vodId, sourceId, episodeId, playData, config }) {
      const res = await signedCall(config, "/v1/play", { vodId, sourceId, episodeId, playData });
      return { streams: [{ label: "加密专线", url: res.streamUrl, headers: res.headers || {} }] };
    }
  };
})(globalThis);
```

---

## 5. Example D: DASH Separated Audio/Video, Subtitles, Skip Markers & Inline Danmaku

```javascript
async play({ playData, config }) {
  const res = await Host.http.get(config.apiBase + "/episode/" + encodeURIComponent(playData));
  const info = res.json();
  return {
    streams: [
      {
        label: "4K HDR (DASH)",
        quality: 2160,
        codec: "hevc",
        videoUrl: info.videoUrl,
        audioUrl: info.audioUrl,
        headers: { Referer: config.apiBase + "/" }
      },
      { label: "1080P Backup", url: info.fallbackUrl }
    ],
    subtitles: (info.subs || []).map(function (s) {
      return { label: s.label, lang: s.lang || "zh-CN", format: s.format || "ass", url: s.url };
    }),
    audioTracks: (info.audios || []).map(function (a) {
      return { label: a.label, lang: a.lang, url: a.url };
    }),
    skip: { intro: [5.5, 92.0], outro: [2420.0, 2550.0] },
    danmakuTracks: info.cid ? [{
      label: "弹幕池",
      format: "bilibili_xml",
      url: "https://comment.bilibili.com/" + info.cid + ".xml"
    }] : []
  };
}
```

> **Encrypted MP4 Streams (`decryption`):** If an upstream API returns CENC (`AES-128-CTR`) encrypted MP4 URLs alongside an external 16-byte content key, attach `decryption: { method: "cenc", key: hexKey32 }` on each stream entry (never put the key in `url`, `headers`, or `console.log`).

---

## 6. Example E: Multi-File ZIP + `kinovox-proxy://` + Fake PNG Image Header Stripping

Bundle modules with `zip -r myvod.zip index.js meta.json lib/`, set `item.source` (`"format": "zip"`, `"entry": "index.js"`, `"apiVersion": 1` optional default `1`), and declare `"local_proxy"` + `"network:public"` in `item.requiredPermissions`:

```javascript
const meta = require("./meta.json");

globalThis.KinovoxVod = {
  // home / category / search / detail...
  async play({ playData }) {
    return {
      streams: [{ label: "代理净化线", url: "kinovox-proxy://hls.m3u8?id=" + encodeURIComponent(playData) }]
    };
  },

  async proxy({ path, params }) {
    if (path === "hls.m3u8") {
      return {
        status: 200,
        contentType: "application/vnd.apple.mpegurl",
        body: "#EXTM3U\n#EXTINF:5.0,\nkinovox-proxy://seg.ts?id=" + encodeURIComponent(params.id) + "\n"
      };
    }
    // Or set `upstreamUrl` + `stripImageHeader: true` for direct pass-through stripping!
    return {
      upstreamUrl: meta.cdnBase + "/" + encodeURIComponent(params.id) + ".png",
      headers: { Referer: meta.referer },
      stripImageHeader: true // Locate MPEG-TS 0x47 sync byte and strip fake PNG prefix
    };
  }
};
```

---

## 7. Example F: Multi-Domain Failover + `Host.http.batch` + Cookie Jar & Next.js `__NEXT_DATA__`

```javascript
const DOMAINS = ["https://cdn1.example.com", "https://cdn2.example.com", "https://cdn3.example.com"];

async function pickHealthyHost() {
  const cached = Host.cache.get("active_host");
  if (cached) return cached;

  const probes = DOMAINS.map(function (u) { return { url: u + "/", method: "HEAD", timeout: 4 }; });
  const results = await Host.http.batch(probes, 3);
  for (let i = 0; i < results.length; i += 1) {
    if (results[i].ok && results[i].response && results[i].response.ok) {
      Host.cache.set("active_host", DOMAINS[i], 600);
      return DOMAINS[i];
    }
  }
  return DOMAINS[0];
}

async function fetchWithCookie(path) {
  const base = await pickHealthyHost();
  const res = await Host.http.get(Host.text.resolveUrl(base, path), {
    cookieJar: true,
    headers: { Referer: base + "/" },
    timeout: 7
  });
  return res.bodyText;
}

function parseNextData(html) {
  const raw = Host.text.extractJson(html, '<script id="__NEXT_DATA__" type="application/json">');
  return raw ? JSON.parse(raw) : {};
}
```

---

## 8. Example G: RSA + AES Hybrid Encryption, Legacy GB18030 Decoding & `s2t` / `t2s` Search

```javascript
async function searchLegacySite({ keyword }) {
  const aesKey = "0123456789abcdef";
  const rsaKey = Host.crypto.rsaEncrypt({
    data: aesKey,
    publicKey: "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----",
    outputEncoding: "base64"
  });

  const res = await Host.http.get("https://legacy.example.com/search.asp", {
    params: { q: Host.text.s2t(keyword), k: rsaKey },
    responseType: "bytes",
    timeout: 7
  });
  const html = Host.codec.decodeText(res.bytes || [], "gb18030");
  return { html: html };
}
```

---

## 9. Example H: User `configSchema` + `Host.storage`, Resolver Fallback (`parse: 1`) & `ttlSec` Renewal

```javascript
globalThis.KinovoxVod = {
  async home({ config }) {
    const customHost = (config && config.customHost) || Host.storage.get("last_mirror") || "https://vod.example.com";
    Host.storage.set("last_mirror", customHost);
    return { categories: [], featured: [] };
  },

  async play({ playData, config }) {
    const res = await Host.http.get(config.customHost + "/api/play?id=" + encodeURIComponent(playData));
    const data = res.json();
    if (!data.directUrl) {
      return { url: data.webPlayerPage, parse: 1 }; // triggers manifest root.resolvers[]
    }
    return {
      streams: [{ label: "Signed HD", url: data.directUrl, ttlSec: 300, headers: { Referer: config.customHost + "/" } }]
    };
  }
};
```

---

## 10. Example I: Cloud-Drive Sources (`Host.cloud` for Personal Drives & Pan VOD Sites)

Cloud-drive sources reuse the exact same `driver: "script_js"` and `KinovoxVod` contract, backed by built-in **`Host.cloud`** (`Host.runtime.loadBuiltinScript("cloud")`).
- Manifest requirements: `"auth": { "mode": "cookie", "methods": ["cookie"], "slots": ["cloud:quark", "cloud:uc"] }`, `"requiredPermissions": ["network:public", "auth:session", "local_proxy", "storage"]`, `"playback": { "relay": "always" }`.
- Host automatically grants `cloud:*` items a **20s** default timeout (`home`/`detail`/`play`) and **adaptive 4→10 worker bounded Range relay** for non-HLS streams (fast `4 × 2 MiB` -> polite `10 × 512 KiB` when `< 250 KiB/s`) unless `relay: "off"`. For single-site authenticated VOD (e.g. `auth.loginUrl` + optional `cookieNames`/`storageKeys`/`userAgent`/`hint`), host auto-grants isolated `vod:<item.id>` slot; read with `Host.session.getCookieHeader("vod:<item.id>")` and call `Host.raise("AUTH_REQUIRED", ...)` to auto-open WebView + resume playback.

### I-1. Personal Drive (`quark_drive.js` pattern)

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />
(function () {
  const cloud = Host.cloud;
  const quark = cloud.quark;
  const mapEp = (videos, subs) =>
    videos.map((v, i) => ({
      episodeId: v.fid,
      name: v.file_name + (v.size ? " (" + cloud.formatBytes(v.size) + ")" : ""),
      index: i + 1,
      playData: JSON.stringify({ fid: v.fid, subs: cloud.matchSubtitles(v.file_name, subs) }),
    }));

  globalThis.KinovoxVod = {
    async home() {
      const { list } = await quark.listFolder("0", 1, 100);
      const dirs = list.filter((f) => !f.file && f.file_name !== cloud.TEMP_DIR_NAME);
      const childMap = await quark.listFoldersBatch(dirs.slice(0, 16).map((d) => d.fid), 50);
      const categories = [];
      dirs.forEach((d) => {
        const name = Host.text.htmlUnescape(d.file_name || "Folder");
        const children = (childMap[String(d.fid)] && childMap[String(d.fid)].list) || [];
        const hasVid = children.some(cloud.isVideoFile);
        const subDirs = children.filter((c) => !c.file && c.file_name !== cloud.TEMP_DIR_NAME);
        if (!hasVid && subDirs.length > 0 && subDirs.length <= 12) {
          subDirs.forEach((sf) => categories.push({ id: String(sf.fid), name: name + " / " + sf.file_name }));
        } else {
          categories.push({ id: String(d.fid), name });
        }
      });
      return {
        categories,
        featured: list.filter(cloud.isVideoFile).map((f) => ({ vodId: "file:" + f.fid + ":0", title: f.file_name, remark: cloud.formatBytes(f.size) })),
      };
    },
    async category({ categoryId, page }) {
      const pg = Math.max(1, Number(page || 1));
      const { list, total } = await quark.listFolder(categoryId || "0", pg, 100);
      return {
        items: list.filter((f) => f.file_name !== cloud.TEMP_DIR_NAME && (!f.file || cloud.isVideoFile(f))).map((f) => ({
          vodId: f.file ? "file:" + f.fid + ":" + (categoryId || "0") : "dir:" + f.fid + ":" + encodeURIComponent(f.file_name),
          title: Host.text.htmlUnescape(f.file_name || "Untitled"),
          remark: f.file ? cloud.formatBytes(f.size) : "Folder",
        })),
        page: pg,
        hasMore: pg * 100 < total,
      };
    },
    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const { list, total } = await quark.searchFiles(keyword, pg, 50);
      return {
        items: list.filter((f) => !f.file || cloud.isVideoFile(f)).map((f) => ({
          vodId: f.file ? "file:" + f.fid + ":" + (f.pdir_fid || "0") : "dir:" + f.fid + ":" + encodeURIComponent(f.file_name),
          title: Host.text.htmlUnescape(f.file_name || "Untitled"),
          remark: f.file ? cloud.formatBytes(f.size) : "Folder",
        })),
        page: pg,
        hasMore: pg * 50 < total,
      };
    },
    async detail({ vodId }) {
      const parts = String(vodId || "").split(":");
      if (parts[0] === "dir") {
        const { list } = await quark.listFolder(parts[1] || "0", 1, 200);
        const videos = list.filter(cloud.isVideoFile);
        const subs = list.filter(cloud.isSubtitleFile);
        const sources = videos.length ? [{ sourceId: "dir-" + parts[1], name: "Current Folder", episodes: mapEp(videos, subs) }] : [];
        const subDirs = list.filter((f) => !f.file && f.file_name !== cloud.TEMP_DIR_NAME).slice(0, 48);
        const subMap = await quark.listFoldersBatch(subDirs.map((d) => d.fid), 200);
        subDirs.forEach((d) => {
          const res = subMap[String(d.fid)] || { list: [] };
          const vids = res.list.filter(cloud.isVideoFile);
          if (vids.length) sources.push({ sourceId: "sub-" + d.fid, name: d.file_name, episodes: mapEp(vids, res.list.filter(cloud.isSubtitleFile)) });
        });
        return { vodId, title: decodeURIComponent(parts[2] || "Folder"), sources };
      }
      const { list } = await quark.listFolder(parts[2] || "0", 1, 200);
      const t = list.find((f) => f.fid === parts[1]);
      return {
        vodId,
        title: (t && t.file_name) || parts[1],
        sources: [{ sourceId: "quark", name: "Quark Original", episodes: [{ episodeId: parts[1], name: (t && t.file_name) || parts[1], index: 1, playData: JSON.stringify({ fid: parts[1], subs: cloud.matchSubtitles((t && t.file_name) || "", list.filter(cloud.isSubtitleFile)) }) }] }],
      };
    },
    async play({ playData }) {
      const p = JSON.parse(playData || "{}");
      return await quark.playFile(p.fid, p.subs || []);
    },
  };
})();
```

### I-2. HTML & JSON Cloud VOD Share-Link Sites (`duoduo_pan.js` & `quark4k_pan.js`)

```js
// HTML Pan VOD site (duoduo_pan.js / ouge_pan.js / huban_pan.js)
globalThis.KinovoxVod = {
  async home() { /* fetchSite("/") -> { categories, featured } */ },
  async category({ categoryId, page }) { /* fetchSite(`/index.php/vod/show/id/${categoryId}/page/${page}.html`) */ },
  async search({ keyword, page }) { /* fetchSite(`/index.php/vod/search.html?wd=${encodeURIComponent(keyword)}&page=${page}`) */ },
  async detail({ vodId }) {
    const html = (await Host.http.get(vodId, { insecureTls: true, timeout: 12 })).bodyText;
    return {
      vodId,
      title: Host.text.htmlUnescape(Host.html.text(html, "h1")).trim(),
      synopsis: Host.text.stripHtml(Host.html.rawHtml(html, ".video-info-content")) || undefined,
      sources: await Host.cloud.resolveShareSources(html),
    };
  },
  async play({ playData }) {
    return await Host.cloud.playShare(playData);
  },
};

// JSON API Pan VOD site (quark4k_pan.js)
// In detail(): collect post contentHtml from payload.included and call Host.cloud.resolveShareSources(allHtml)
// In play(): return await Host.cloud.playShare(playData)
```

For custom cloud providers (115 / Aliyun / Tianyi / Baidu / 123 / PikPak), register a `{ isLoggedIn, resolveShares, playShare }` client via `Host.cloud.registerProvider(name, client)`.
