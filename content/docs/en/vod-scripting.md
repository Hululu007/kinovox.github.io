---
title: VOD Source Authoring Cookbook (9 Complete Recipes)
description: Nine practical recipes for Kinovox VOD sources — CMS/T4, HTML filters, AES/HMAC APIs, DASH+subtitles+danmaku, multi-module ZIP proxy, domain failover+Next.js, RSA+GB18030+S2T/T2S, user config+resolver+stream renewal, and cloud-drive sources.
---

Reference [`kinovox-sdk.d.ts`](/sdk/kinovox-sdk.d.ts) at the top of your `.js` file (`/// <reference path="../sdk/kinovox-sdk.d.ts" />`) for full IntelliSense, or install the [Official AI Skill](/docs/ai-skill/).

## 1. Zero-Code MacCMS V10 / T4 + `adRules`

```json
{
  "$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json",
  "schema": "kinovox.manifest/v1",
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
/// <reference path="../sdk/kinovox-sdk.d.ts" />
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

  globalThis.KinovoxVod = {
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
        quality: 2160,
        codec: "hevc",
        videoUrl: "https://cdn.example.com/video_4k.m4s",
        audioUrl: "https://cdn.example.com/audio_flac.m4s",
        headers: { Referer: "https://www.example.com/", "User-Agent": "Kinovox/1.0" }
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

> **MP4 CENC Stream Decryption (Optional):** When an upstream API serves CENC (`AES-128-CTR`) encrypted HD MP4 streams, attach `decryption: { method: "cenc", key: "<32-char hex>" }` to the stream entry. The Rust host validates and normalizes the hex key and passes it natively to `libmpv` (`demuxer-lavf-o=decryption_key=...`) — never append decryption keys to URLs, headers, or logs.

## 5. Multi-Module `.zip` + `kinovox-proxy://` Image-Header Stripping

When a site disguises `.ts` segments with a fake `.png`/`.jpg` header before the MPEG-TS `0x47` sync byte, bundle modules in a `.zip` and route through `kinovox-proxy://` with `stripImageHeader: true`:

```js
const meta = require("./meta.json");

globalThis.KinovoxVod = {
  // home / category / search / detail...
  async play({ playData }) {
    return {
      streams: [{ label: "Relay Stream", url: "kinovox-proxy://hls.m3u8?id=" + playData }]
    };
  },

  async proxy({ path, params }) {
    if (path === "hls.m3u8") {
      return {
        status: 200,
        contentType: "application/vnd.apple.mpegurl",
        body: `#EXTM3U\n#EXTINF:5.0,\nkinovox-proxy://seg.ts?id=${params.id}\n`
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

Reference it in `manifest.json`:

```json
{
  "id": "multi-mod-vod",
  "name": "Multi-Module Proxy VOD",
  "driver": "script_js",
  "capabilities": ["vod"],
  "requiredPermissions": ["network:public", "local_proxy"],
  "source": {
    "url": "https://cdn.example.com/plugins/multi-mod.zip",
    "format": "zip",
    "entry": "index.js",
    "version": "1.0.0",
    "apiVersion": 1,
    "sha256": "<64-char-hex-sha256>"
  }
}
```

## 6. Multi-Domain Failover + `Host.http.batch` + Cookie Jar & Next.js `__NEXT_DATA__`

Probe mirrors concurrently with `Host.http.batch`, cache the healthy origin in `Host.cache`, enable stateful `cookieJar: true`, and parse SSR `<script id="__NEXT_DATA__">` payloads:

```js
const DOMAINS = ["https://cdn1.example.com", "https://cdn2.example.com", "https://cdn3.example.com"];

async function pickHealthyHost() {
  const cached = Host.cache.get("active_host");
  if (cached) return cached;

  const results = await Host.http.batch(DOMAINS.map((u) => ({ url: u + "/", method: "HEAD", timeout: 4 })), 3);
  for (let i = 0; i < results.length; i += 1) {
    if (results[i].ok && results[i].response && results[i].response.ok) {
      Host.cache.set("active_host", DOMAINS[i], 600);
      return DOMAINS[i];
    }
  }
  return DOMAINS[0];
}

function parseNextData(html) {
  const raw = Host.text.extractJson(html, '<script id="__NEXT_DATA__" type="application/json">');
  return raw ? JSON.parse(raw) : {};
}
```

## 7. Hybrid RSA + AES, Legacy GBK/GB18030 Decoding & `s2t` / `t2s` Search

```js
async function searchLegacySite({ keyword }) {
  const aesKey = "0123456789abcdef";
  const encryptedKey = Host.crypto.rsaEncrypt({
    data: aesKey,
    publicKey: "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----",
    outputEncoding: "base64"
  });

  const res = await Host.http.get("https://legacy.example.com/search.asp", {
    params: { q: Host.text.s2t(keyword), k: encryptedKey },
    responseType: "bytes",
    timeout: 7
  });
  return Host.codec.decodeText(res.bytes || [], "gb18030");
}
```

## 8. User `configSchema` + `Host.storage`, Resolver Fallback (`parse: 1`) & Signed URL Renewal

```js
globalThis.KinovoxVod = {
  async home({ config }) {
    const host = (config && config.customHost) || Host.storage.get("last_mirror") || "https://vod.example.com";
    Host.storage.set("last_mirror", host);
    return { categories: [], featured: [] };
  },

  async play({ playData, config }) {
    const data = (await Host.http.get(`${config.customHost}/api/play?id=${encodeURIComponent(playData)}`)).json();
    if (!data.directUrl) {
      return { url: data.webPlayerPage, parse: 1 }; // Triggers manifest root.resolvers[]
    }
    return {
      streams: [{ label: "Signed HD", url: data.directUrl, ttlSec: 300 }]
    };
  }
};
```

## 9. Cloud-Drive Sources (`Host.cloud` + `auth.slots` + `relay: "always"`)

Cloud-drive plugins run on the exact same `driver: "script_js"` + `KinovoxVod` runtime, backed by the built-in **`Host.cloud`** SDK (also loadable via `Host.runtime.loadBuiltinScript("cloud")`). Declare `"auth": { "mode": "cookie", "methods": ["cookie"], "slots": ["cloud:quark", "cloud:uc"] }`, `"playback": { "relay": "always" }`, request `"auth:session"` + `"storage"` + `"local_proxy"` + `"network:public"`, and return `renewable: true` from `play()`. Items declaring `cloud:*` slots also automatically receive a **20s** default `home` / `detail` / `play` timeout.

- **Personal Drive (`quark_drive.js`)**: Call `Host.cloud.quark.listFolder`, `Host.cloud.quark.listFoldersBatch`, and `Host.cloud.quark.playFile(fid, subs)` (which handles `__puus` refresh, raw + transcode streams, and `renewable: true`).
- **Cloud VOD Sites (HTML or JSON API)**: Scrape cards via `Host.html.*` (`duoduo_pan.js`) or JSON APIs (`quark4k_pan.js`, `aipan_pan.js`), then pass the detail HTML or share refs straight to `await Host.cloud.resolveShareSources(html)` in `detail()` and `await Host.cloud.playShare(playData)` in `play()` — automatically supporting both Quark and UC Pan! Full runnable files live in [`unifangg/kinovox-sources`](https://github.com/unifangg/kinovox-sources/tree/main/scripts).

## 10. Single-Site VOD WebView Login (`vod:<item.id>`)

For standalone VOD sites requiring a user account (without storing plaintext passwords):

1. Request `"auth:session"` in `requiredPermissions` and set `auth.loginUrl` + `auth.cookieDomains` in `manifest.json` (plus optional `cookieNames` for `HttpOnly`/session cookies, `storageKeys` to capture SPA `localStorage`/`sessionStorage` tokens automatically, `userAgent` override if the site blocks mobile browsers, and `hint`).
2. The host automatically provisions an isolated slot **`vod:<item.id>`** (scripts cannot read other sites' `vod:*` slots).
3. In JS, read credentials with `Host.session.getCookieHeader("vod:<item.id>")`. If missing or expired (`401`), call `Host.raise("AUTH_REQUIRED", "...")`; Kinovox automatically opens the embedded WebView sign-in flow and **resumes playback** as soon as login succeeds.

```json
"auth": {
  "mode": "cookie",
  "methods": ["webview", "cookie"],
  "loginUrl": "https://example.com/login",
  "cookieDomains": ["example.com", ".example.com"],
  "cookieNames": ["session_id"],
  "storageKeys": ["auth:v2"],
  "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
  "hint": "Sign in to capture your session and resume playback automatically."
}
```

## 11. Debugging with Diagnostic Log

> [!TIP]
> **Anti-bot / Cloudflare sites rarely need script changes**: `Host.http` fills missing Chrome headers automatically, upgrades to OS-native TLS on fingerprint blocks, and opens a one-shot WebView verification prompt for JS/Turnstile challenges (posters and playback on cleared domains are relayed automatically with `cf_clearance`). Use `channel: "native"` only to skip the initial `ureq` probe, `headersPreset: "raw"` when an endpoint rejects browser defaults, and `relay: "always"` on a stream (or `playback.relay: "always"`) only if a separate media CDN blocks `libmpv` directly.

`console.log / warn / error`, unhandled JS stack traces, and HTTP errors (`>= 400` or timeouts) are written automatically to `<data_dir>/cache/diagnostic.log` (single file, **10 MiB** cap, overwritten on every launch, openable or clearable under **Settings → General → Cache & Storage**):

- **Windows**: `%LOCALAPPDATA%\Kinovox\cache\diagnostic.log`
- **macOS / Linux**: `$XDG_DATA_HOME/kinovox/cache/diagnostic.log` (or `~/.kinovox/cache/diagnostic.log` when `XDG_DATA_HOME` is unset)
- **Android**: `<app filesDir>/kinovox/cache/diagnostic.log` (typically `/data/user/0/<package>/files/kinovox/cache/diagnostic.log`)

### Runtime & Preflight Verification with `kinovox-verify`

Both offline syntax/contract preflight (`--lint-only`) and real end-to-end runtime verification run through a single official CLI — **`kinovox-verify`** at [`src/bin/kinovox-verify.rs`](https://github.com/kinovox/kinovox/blob/main/src/bin/kinovox-verify.rs) in [`https://github.com/kinovox/kinovox`](https://github.com/kinovox/kinovox) (works on Windows, macOS, and Linux — clone and build once with Rust/Cargo):

```bash
# 1. Clone the main Kinovox repository and build kinovox-verify
git clone --depth 1 https://github.com/kinovox/kinovox.git
cd kinovox
cargo build --release --bin kinovox-verify

# 2. Offline preflight (QuickJS syntax + KinovoxVod signature + common pitfall lint + manifest validation, no network)
cargo run --release --bin kinovox-verify -- --script /path/to/scripts --lint-only
cargo run --release --bin kinovox-verify -- --manifest /path/to/manifest.json --lint-only

# 3. Verify a standalone local JS file end-to-end including search and real segment-byte probing
cargo run --release --bin kinovox-verify -- --script /path/to/my-source.js --search "Keyword" --probe-stream

# 4. Verify manifest items with optional local script override, proxy (--proxy), and desktop WebView challenge
cargo run --release --bin kinovox-verify -- --manifest /path/to/manifest.json --only my-cf-source --override-script my-cf-source=/path/to/local.js --webview --probe-stream
```

- Exit codes: `0` (`ok`), `2` (`needs_webview_challenge` — CF 5s / Turnstile detected rather than misclassified as dead `403`), `1` (`failed`). Runs are isolated in a temp directory by default; pass `--use-local-clearance` or `--use-local-cloud-auth` to reuse existing desktop clearance or `cloud:*` cookies read-only, or `--proxy http://127.0.0.1:<port>` (`KINOVOX_HTTP_PROXY`) to verify geo-restricted sites and classify sources cleanly as `direct` / `proxy-only` / `dead`.
- **Real segment payload verification (rejecting false 200s)**: `--probe-stream` runs `validate_media_payload` on `#EXTM3U` playlists and real first-segment bytes — rejecting false-200 HTML block pages, JSON error responses, XML, and recursive playlist segments while accepting MPEG-TS (`0x47`), MP4 (`ftyp`), and PNG-disguised TS (`\x89PNG...0x47`).

### Common VOD Source Pitfalls & Verification Checklist

| Symptom / Failure Pattern | Root Cause | Standard Fix |
| :--- | :--- | :--- |
| **HTTP 200 in probe, but playback fails immediately** | Media CDN returned an HTML block page, JSON error, XML, or nested playlist instead of real segments | Always verify with `kinovox-verify --probe-stream` (probing actual TS `0x47` / MP4 `ftyp` / PNG-TS bytes), never trust HTTP 200 alone |
| **`home()` works, `search()` returns empty or errors** | HTML search page triggers JS challenge, captures nav links, or exceeds the 5s per-source budget | Always run `--search <keyword>`; prefer site AJAX / Suggest JSON endpoints (e.g. `/index.php/ajax/suggest`), prune non-VOD cards, stay under 5s |
| **API succeeds, CDN returns `403` on stream URL** | Blindly forwarding page scraping `Referer` or an outdated UA into `streams[].headers` / `playback.headers` | Strip page `Referer` when CDNs reject it; use a modern browser/mobile UA or default `Host.http` (`channel: "auto"`, `headersPreset: "browser"`) |
| **CMS `/share/` lines hang ahead of direct `m3u8` lines** | Feeds place slow `/share/` HTML pages before direct `.m3u8` URLs | Built-in `cms` driver automatically ranks direct `m3u8` ahead of `/share/` and extracts embedded `.m3u8` from `/share/` HTML (`renewable: true`); in `script_js`, prune dead lines and rank fast lines first in `detail()` |
| **Updated `.js` pushed, client still runs old script** | Modified script without incrementing `source.version` in `manifest.json` | Always bump `source.version` (e.g. `1.0.1`) on every `.js`/`.zip` edit to bust client cache |
| **Direct MP4/MKV buffers slowly (~40 KB/s) despite fast multi-thread downloaders** | Upstream throttles single-connection `mpv` range reads | Set `relay: "always"` on the stream or `playback.relay: "always"` to engage the adaptive 4→10 chunked Range relay |
| **Missing picker tags or mismatched search toggles** | `meta.tags` contains noise labels, or `searchable`/`quickSearch`/`filterable` mismatch script behavior | Keep `meta.tags` to 1–3 concise content tags; set `searchable` (single-site), `quickSearch` (global aggregated), and `filterable` (picker toggle) accurately |
