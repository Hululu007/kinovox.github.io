---
title: kinovox.manifest/v1 Schema Specification
description: Complete schema for top-level and item fields, mirror failover, modular includes, network merge rules, configSchema, resolvers, adRules, and permissions.
---

`kinovox.manifest/v1` is Kinovox's declarative JSON subscription format separating execution `driver` from domain `capabilities`.

> [!NOTE]
> Add `"$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json"` to enable IDE IntelliSense and schema validation. See [Section 4](#4-full-capabilities-reference-example) for a full 8-item reference covering all 6 drivers and all active fields.

## 1. Top-Level Fields (`RawManifest`)

Manifest files must be UTF-8 JSON objects up to **`4 MB`**.

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `schema` | `string` | Yes | Must be `"kinovox.manifest/v1"` |
| `id` | `string` | Recommended | Lowercase `^[a-z0-9][a-z0-9._-]{1,63}$` (2–64 chars, starting with `[a-z0-9]`); auto-derived via SHA-256 if omitted |
| `name` | `string` | Yes | Display name in UI |
| `author` / `homepage` | `string` | No | Maintainer metadata |
| `updatedAt` / `ttlSec` | `string / number` | No | ISO-8601 timestamp and cache TTL hint in seconds |
| `minAppVersion` | `string` | No | SemVer floor; older clients reject the manifest with `UpgradeRequired` |
| `requiredPermissions` | `ManifestPermission[]` | No | Manifest-level permissions (fail-closed on unknown values) |
| `mirrors` | `string[]` | No | Global CDN mirror URL templates (each entry must contain `{url}`) used for failover |
| `includes` | `string[]` | No | Modular sub-manifest URLs with cycle detection and partial-failure warnings |
| `network` | `NetworkConfig` | No | Base HTTP settings merged into every item |
| `resolvers` | `ResolverConfig[]` | No | Declarative URL resolvers referenced by `vod.resolverIds` |
| `adRules` | `AdRuleConfig[]` | No | HLS M3U8 ad-segment filtering rules |
| `items` | `RawManifestItem[]` | Yes* | Array of manifest entries |

## 2. Item Fields (`RawManifestItem`)

| Field | Values / Shape | Description |
| :--- | :--- | :--- |
| `id` / `name` | `string` | Unique item ID within the manifest & display label |
| `driver` | `"cms" \| "t4" \| "script_js" \| "http_api" \| "playlist" \| "angellive_zip"` | Executor driver |
| `capabilities` | `("live" \| "vod" \| "danmaku")[]` | Non-empty capability array |
| `requiredPermissions` | `ManifestPermission[]` | Item-level permissions |
| `source` | `{ url, urls?, format?, entry?, version?, sha256?, minAppVersion?, apiVersion? }` | `format`: `"auto" \| "js" \| "zip"`; always bump `version` after `.js`/`.zip` edits to bust client cache; `apiVersion` (default `1`) marks item `upgrade_required` on older apps; 64-char hex `sha256` verified on download |
| `meta` | `{ icon?, localeNames?, tags?, geoHint?, nsfw?, enabledByDefault? }` | `nsfw: true` hides the item unless unlocked locally; the VOD source picker groups sources dynamically by clean `tags` appearing `2 <= count < total` times (ignoring noise tags like `cms`/`t4`/`js`/`采集`/`搜索`/`筛选`/`xptv`/`nsfw`/`原画直出`/`原生态js`) |
| `rateLimit` | `{ maxConcurrent?, minIntervalMs? }` | Per-item request concurrency and throttle delay |
| `cachePolicy` | `{ homeTtlSec?, detailTtlSec? }` | In-memory cache TTL (`1..=3600`s) for `vod` home/detail responses |
| `auth` | `{ mode?, methods?, cookieDomains?, slots?, loginUrl?, cookieNames?, storageKeys?, userAgent?, hint? }` | Auth capabilities (`qr`, `webview`, `cookie`), built-in cloud slots (`cloud:quark`, `cloud:uc`, `cloud:115`, `cloud:aliyun`, `cloud:tianyi`, `cloud:baidu`, `cloud:123`, `cloud:pikpak`), and per-site VOD WebView login (`loginUrl`, optional `cookieNames`, SPA `storageKeys` capture from `localStorage`/`sessionStorage`, optional `userAgent` override, `hint`) with strict `vod:<item.id>` slot isolation and `[AUTH_REQUIRED]` auto-resume |
| `configSchema` / `config` | `ConfigFieldSchema[]` / `object` | User-editable `text`, `secret`, `bool`, `number`, `select` fields passed via `payload.config` |
| `live` | `{ danmaku? }` | Live metadata flag indicating real-time `plugin_js_v1` danmaku support |
| `vod` | `{ searchable?, quickSearch?, filterable?, orientation?, categories?, resolverIds?, danmakuIds?, defaultSkip? }` | `searchable` enables single-site "Search This Site", `quickSearch` enables multi-site search, `filterable: true` enables a "Filterable" toggle (`cms` driver auto-prioritizes direct `m3u8` over `/share/` & extracts embedded `/share/` streams); `orientation` (`"auto" \| "landscape" \| "portrait"`) sets default mobile player orientation (use `"portrait"` for dedicated short-drama sites, `"auto"` for mixed sites and override per item via `kind: "short_drama"` or `orientation`); `danmakuIds` boosts matching providers by `+10,000 - idx * 10`; `defaultSkip` (`{ introSec?, outroSec? }`) sets intro/outro skip defaults |
| `danmaku` | `{ protocol?, format?, priority?, autoMatch? }` | `protocol`: `"dandanplay" \| "danmu_api"` |
| `playback` | `{ userAgent?, headers?, relay?, playerHints? }` | `relay`: `"auto" \| "always" \| "off"` (use `"always"` for cloud CDNs needing Cookie/Referer/Range relay and throttled single-connection direct MP4/MKV streams needing adaptive 4→10 chunked Range prefetch) |

## 3. Network Merge, `resolvers`, `adRules` & Permissions

- **Network Inheritance**: Scalar options (`userAgent`, `timeoutMs`, `retry` with `maxAttempts`/`backoffMs` for `5xx`/timeout retries, etc.) in `item.network` override `manifest.network`; map fields (`headers`, `query`, `cookies`) merge by key. Remote `insecureTls: true` is treated strictly as a hint requiring explicit local user consent.
- **`resolvers`**: Evaluates `mode: "json"` resolvers when `play()` returns `parse: true` or a URL matching `match` (plain substring match, not regex). Template placeholders `{url}` and `{config.<key>}` are expanded in `r.url` (`r.headers` are static; `blockUrlRegex` is reserved in schema).
- **`adRules`**: Automatically strip `#EXT-X-DISCONTINUITY` ad breaks, off-host TS segments, and `segmentUrlRegex` matches in the local HTTP relay.
- **Permissions (Fail-Closed)**: Supported permissions are `"network:public"`, `"network:lan"`, `"storage"`, `"auth:session"`, and `"local_proxy"`. Unknown permissions mark items `BlockedBySecurity`.

## 4. Full Capabilities Reference Example

A single valid `kinovox.manifest/v1` reference covering every root field, all 6 drivers (`playlist`, `angellive_zip`, live/VOD/cloud `script_js`, `cms`, `t4`, `http_api`), all 3 capabilities (`live`, `vod`, `danmaku`), `configSchema`, `resolvers`, `adRules`, `cachePolicy`, `defaultSkip`, `playerHints`, and `cloud:quark` slots:

```json
{
  "$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json",
  "schema": "kinovox.manifest/v1",
  "id": "demo-full-capabilities",
  "name": "Kinovox Full Capabilities Reference",
  "author": "Kinovox Community",
  "homepage": "https://kinovox.github.io/docs/manifest-v1/",
  "updatedAt": "2026-11-28T12:00:00Z",
  "ttlSec": 21600,
  "minAppVersion": "0.0.1",
  "requiredPermissions": ["network:public"],
  "includes": [
    "https://cdn.example.com/manifests/extra-sources.json"
  ],
  "mirrors": [
    "https://mirror.example.com/proxy/{url}"
  ],
  "network": {
    "userAgent": "Kinovox/1.0",
    "headers": {
      "Accept-Language": "en-US,en;q=0.9"
    },
    "cookies": {
      "locale": "en-US"
    },
    "followRedirects": true,
    "timeoutMs": 10000,
    "retry": {
      "maxAttempts": 2,
      "backoffMs": 300
    }
  },
  "resolvers": [
    {
      "id": "jx-json",
      "mode": "json",
      "url": "https://jx.example.com/api?key={config.jxKey}&url={url}",
      "method": "GET",
      "headers": {
        "Referer": "https://player.example.com/"
      },
      "match": [".m3u8", ".mp4"],
      "userAgent": "Kinovox/1.0",
      "timeoutMs": 12000
    }
  ],
  "adRules": [
    {
      "id": "strip-hls-ads",
      "hosts": ["cdn.example.com", "*.vod-cdn.net"],
      "itemIds": ["vod-cms-hd", "vod-js-site"],
      "stripDiscontinuity": true,
      "stripOffHostSegments": true,
      "segmentUrlRegex": ["/ad/", "guanggao", "_ad_"],
      "maxSuspectSegmentSec": 35.0
    }
  ],
  "items": [
    {
      "id": "iptv-m3u",
      "name": "M3U IPTV Channels",
      "driver": "playlist",
      "capabilities": ["live"],
      "requiredPermissions": ["network:public"],
      "source": {
        "url": "https://cdn.example.com/live/channels.m3u",
        "urls": ["https://backup.example.com/live/channels.m3u"],
        "format": "auto",
        "version": "1.0.0"
      },
      "meta": {
        "icon": "https://cdn.example.com/icons/iptv.png",
        "tags": ["News", "Sports"]
      },
      "playback": {
        "userAgent": "AptvPlayer/1.4.2",
        "headers": { "Referer": "https://tv.example.com/" }
      }
    },
    {
      "id": "live-angellive",
      "name": "AngelLive ZIP Plugin",
      "driver": "angellive_zip",
      "capabilities": ["live", "danmaku"],
      "requiredPermissions": ["network:public", "storage", "auth:session"],
      "source": {
        "url": "https://cdn.example.com/plugins/example-live-1.0.5.zip",
        "format": "zip",
        "entry": "index.js",
        "version": "1.0.5",
        "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
        "apiVersion": 1
      },
      "auth": {
        "mode": "optional",
        "methods": ["qr", "webview", "cookie"],
        "cookieDomains": [".example.com"]
      },
      "live": { "danmaku": true }
    },
    {
      "id": "live-js",
      "name": "QuickJS Live Script",
      "driver": "script_js",
      "capabilities": ["live"],
      "requiredPermissions": ["network:public"],
      "source": {
        "url": "https://cdn.example.com/plugins/simple-live.js",
        "format": "js",
        "version": "1.0.0",
        "apiVersion": 1
      },
      "rateLimit": { "maxConcurrent": 3, "minIntervalMs": 100 }
    },
    {
      "id": "vod-cms-hd",
      "name": "Standard MacCMS V10",
      "driver": "cms",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public"],
      "source": {
        "url": "https://cms.example.com/api.php/provide/vod",
        "format": "auto"
      },
      "meta": {
        "tags": ["Movies", "Series", "Anime"]
      },
      "rateLimit": { "maxConcurrent": 4, "minIntervalMs": 120 },
      "cachePolicy": { "homeTtlSec": 300, "detailTtlSec": 1800 },
      "vod": {
        "searchable": true,
        "quickSearch": true,
        "filterable": true,
        "danmakuIds": ["danmu-main"],
        "defaultSkip": { "introSec": 85, "outroSec": 110 }
      },
      "playback": { "relay": "auto" }
    },
    {
      "id": "vod-t4-api",
      "name": "Remote T4 Endpoint",
      "driver": "t4",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public"],
      "source": {
        "url": "https://t4.example.com/vod/json"
      },
      "network": {
        "query": { "from": "kinovox" }
      },
      "vod": {
        "searchable": true,
        "quickSearch": false,
        "filterable": true,
        "categories": ["Movies", "Series"],
        "resolverIds": ["jx-json"]
      }
    },
    {
      "id": "vod-js-site",
      "name": "Multi-Module VOD Spider",
      "driver": "script_js",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public", "storage", "local_proxy"],
      "source": {
        "url": "https://cdn.example.com/vod/pro-site.zip",
        "urls": ["https://backup.example.com/vod/pro-site.zip"],
        "format": "zip",
        "entry": "index.js",
        "version": "1.2.0",
        "minAppVersion": "0.0.1",
        "apiVersion": 1
      },
      "meta": {
        "icon": "https://cdn.example.com/icons/pro-site.png",
        "localeNames": { "zh-CN": "高级点播爬虫", "en": "Pro VOD Spider" },
        "tags": ["4K", "Direct"],
        "geoHint": "CN",
        "nsfw": false,
        "enabledByDefault": true
      },
      "configSchema": [
        {
          "key": "apiHost",
          "label": "Custom API Host",
          "type": "text",
          "default": "https://api.example.com",
          "maxLength": 256,
          "required": true
        },
        {
          "key": "jxKey",
          "label": "Resolver Secret",
          "type": "secret",
          "default": "",
          "maxLength": 128
        },
        {
          "key": "prefer4k",
          "label": "Prefer 4K",
          "type": "bool",
          "default": true
        },
        {
          "key": "pageLimit",
          "label": "Page Size",
          "type": "number",
          "default": 20
        },
        {
          "key": "cdnLine",
          "label": "Preferred Line",
          "type": "select",
          "options": ["auto", "main", "backup"],
          "default": "auto"
        }
      ],
      "config": {
        "apiHost": "https://api.example.com",
        "prefer4k": true,
        "pageLimit": 20,
        "cdnLine": "auto"
      },
      "vod": {
        "searchable": true,
        "quickSearch": true,
        "filterable": true,
        "resolverIds": ["jx-json"],
        "danmakuIds": ["danmu-main"]
      },
      "playback": {
        "userAgent": "Mozilla/5.0",
        "headers": { "Referer": "https://api.example.com/" },
        "relay": "auto",
        "playerHints": {
          "hwdec": "auto-safe",
          "demuxerFormat": "hls",
          "preferCodec": ["hevc", "h264"],
          "lowLatency": false,
          "rangeSeek": true
        }
      },
      "extensions": { "maintainerGroup": "community" }
    },
    {
      "id": "vod-quark-pan",
      "name": "Quark Cloud-Drive VOD",
      "driver": "script_js",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public", "storage", "auth:session", "local_proxy"],
      "source": {
        "url": "https://cdn.example.com/vod/quark_site.js",
        "format": "js",
        "version": "1.0.0",
        "apiVersion": 1
      },
      "meta": {
        "tags": ["Cloud", "4K", "Dolby"]
      },
      "auth": {
        "slots": ["cloud:quark"]
      },
      "network": { "timeoutMs": 20000 },
      "playback": { "relay": "always" }
    },
    {
      "id": "danmu-main",
      "name": "Self-Hosted Danmu API",
      "driver": "http_api",
      "capabilities": ["danmaku"],
      "requiredPermissions": ["network:public", "network:lan"],
      "source": {
        "url": "https://danmu.example.com/api/v2",
        "format": "auto"
      },
      "danmaku": {
        "protocol": "danmu_api",
        "format": "dplayer_json",
        "priority": 100,
        "autoMatch": true
      }
    }
  ]
}
```
