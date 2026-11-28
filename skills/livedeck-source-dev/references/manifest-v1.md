# `livedeck.manifest/v1` Complete Specification

Every field below maps 1:1 to `livedeck-manifest` (`schema.rs`). Unknown JSON fields in sub-configs are preserved inside `extensions` only where documented; invalid identifiers, URLs, or unknown `requiredPermissions` cause fail-closed validation errors.

## 1. Root Manifest (`RawManifest`)

Max payload size: **4 MB** (`ManifestTooLarge`).

```jsonc
{
  "schema": "livedeck.manifest/v1",       // REQUIRED exact string
  "id": "org.example.media-bundle",       // REQUIRED [a-zA-Z0-9._-], 1..128 chars
  "name": "Example Media Subscription",   // REQUIRED non-empty display name
  "author": "maintainer",                 // optional
  "homepage": "https://example.com",      // optional HTTP/HTTPS URL
  "updatedAt": "2026-11-27T12:00:00Z",    // optional ISO-8601 timestamp
  "ttlSec": 21600,                        // optional refresh TTL in seconds
  "minAppVersion": "0.9.0",               // optional semver gate
  "requiredPermissions": ["network:public"],
  "includes": ["https://cdn.example.com/sub-vod.json"], // remote child manifests (depth/count bounded)
  "mirrors": ["https://mirror.example.com/proxy/{url}"],
  "network": { /* default NetworkConfig inherited by items */ },
  "resolvers": [ /* ResolverConfig[] */ ],
  "adRules": [ /* AdRuleConfig[] */ ],
  "items": [ /* RawManifestItem[] */ ]
}
```

### Root Field Rules
- `schema`: must equal `"livedeck.manifest/v1"`.
- `id`: 1–128 chars `[a-zA-Z0-9._-]`.
- `includes`: sub-manifests merged recursively; circular or excessive includes fail with `IncludeLimitExceeded`.
- `mirrors`: fallback `{url}` templates used when downloading scripts, playlists, or sub-manifests fails on primary URLs.
- `minAppVersion`: semver comparison (`0.9.0`, `1.2.3-beta.1`); if the app is older, affected items get `supportStatus: "upgrade_required"`.

## 2. Subscription Item (`RawManifestItem`)

```jsonc
{
  "id": "vod.example.main",               // REQUIRED [a-zA-Z0-9._-], never "playlist:*"
  "name": "Example VOD",                  // REQUIRED
  "driver": "script_js",                  // angellive_zip | playlist | cms | t4 | script_js | http_api
  "capabilities": ["vod"],                // live | vod | danmaku
  "requiredPermissions": ["network:public", "local_proxy"],
  "source": {
    "url": "https://cdn.example.com/plugins/example.js",
    "urls": ["https://backup.example.com/plugins/example.js"],
    "format": "js",                       // auto | js | zip
    "entry": "index.js",                  // optional entry override inside ZIP
    "version": "1.2.0",
    "sha256": "e3b0c442...",              // optional hex digest checked on download
    "minAppVersion": "0.9.0",             // optional LiveDeck SemVer floor
    "apiVersion": 1                       // optional script API version (default 1; triggers upgrade_required if newer)
  },
  "meta": {
    "icon": "https://cdn.example.com/icons/example.png",
    "localeNames": { "zh-CN": "示例影视", "en": "Example VOD" },
    "tags": ["4k", "anime", "direct"],
    "geoHint": "CN",
    "nsfw": false,                        // hidden unless user enables NSFW toggle in Settings
    "enabledByDefault": true
  },
  "network": { /* overrides/merges root network */ },
  "rateLimit": { "maxConcurrent": 4, "minIntervalMs": 150 },
  "cachePolicy": { "homeTtlSec": 600, "detailTtlSec": 3600 },
  "auth": {
    "mode": "cookie",
    "methods": ["qr", "webview", "cookie"],
    "cookieDomains": [".example.com"],
    "slots": ["cloud:quark"]              // All 8 built-in cloud slots: cloud:quark, cloud:uc, cloud:115, cloud:aliyun, cloud:tianyi, cloud:baidu, cloud:123, cloud:pikpak
  },
  "configSchema": [
    {
      "key": "apiHost",
      "label": "API Domain",
      "type": "text",                     // text | secret | bool | number | select
      "default": "https://api.example.com",
      "maxLength": 256,
      "required": true
    },
    {
      "key": "token",
      "label": "Access Token",
      "type": "secret",                   // stored masked in UI & encrypted storage
      "default": "",
      "maxLength": 128
    },
    {
      "key": "quality",
      "label": "Preferred Quality",
      "type": "select",
      "default": "1080p",
      "options": ["2160p", "1080p"]
    }
  ],
  "config": { "siteMode": "hd" },         // static item config passed into plugin ctx
  "live": {
    "danmaku": true
  },
  "vod": {
    "searchable": true,
    "quickSearch": true,
    "filterable": true,
    "categories": ["movie", "series", "anime"],
    "resolverIds": ["sniff.default"],
    "danmakuIds": ["danmu.official"],
    "defaultSkip": { "introSec": 90, "outroSec": 120 }
  },
  "danmaku": {
    "protocol": "danmu_api",
    "format": "dplayer_json",
    "priority": 100,
    "autoMatch": true
  },
  "playback": {
    "userAgent": "Mozilla/5.0 ...",
    "headers": { "Referer": "https://example.com/" },
    "relay": "auto",                      // auto | always | off
    "playerHints": {
      "hwdec": "auto-safe",
      "demuxerFormat": "hls",
      "preferCodec": ["hevc", "h264"],
      "lowLatency": false,
      "rangeSeek": true
    }
  },
  "extensions": { "customFlag": true }
}
```

## 3. Permissions, Drivers & Security Model

### `requiredPermissions` (Fail-Closed)
Every permission string must be recognized; any unknown value produces `ItemSupportStatus::BlockedBySecurity` (`blocked_by_security`):

| Permission | Meaning |
| :--- | :--- |
| `network:public` | Standard public HTTP/HTTPS requests (`Host.http`, media fetch) |
| `network:lan` | Private/loopback/RFC1918 LAN endpoints (self-hosted NAS, local `danmu_api`, TVBox proxy) |
| `storage` | Persistent plugin storage (`Host.storage`) |
| `auth:session` | Account cookies/credentials (`Host.session`, `auth`) |
| `local_proxy` | Local HTTP relay (`livedeck-proxy://`, HLS rewriting, header injection) |

### `ItemSupportStatus` Outcomes
- `supported`: valid driver, known permissions, `minAppVersion` satisfied.
- `unsupported`: unknown driver (still parsed cleanly, skipped at runtime).
- `upgrade_required`: `item.minAppVersion` or root `minAppVersion` newer than running LiveDeck version.
- `blocked_by_security`: unknown permission or unsafe TLS/policy violation without local approval.

## 4. `network`, `resolvers`, and `adRules`

### `NetworkConfig` (Inheritance: `root.network` <- `item.network`)
- `userAgent`: string
- `headers`: `Record<string, string>` (merged by header name, item overrides root)
- `method`: HTTP verb hint (`"GET"` / `"POST"`)
- `query`: `Record<string, string>` appended query parameters
- `body`: raw string request body hint
- `cookies`: `Record<string, string>` cookie map (merged and forwarded as `Cookie` header)
- `insecureTls`: boolean — **hint only**! LiveDeck ignores remote `insecureTls: true` unless the local user explicitly toggles unsafe TLS trust for that item.
- `followRedirects`: boolean
- `timeoutMs`: integer milliseconds (e.g. `15000`)
- `retry`: `{ "maxAttempts": 3, "backoffMs": 500 }`

### `ResolverConfig` (`root.resolvers[]`)
Used when VOD `play()` returns `{ url, parse: 1 }` or a shared resolver ID is referenced by `vod.resolverIds`:
```json
{
  "id": "sniff.default",
  "mode": "webview",
  "url": "https://jx.example.com/?url={url}",
  "method": "GET",
  "headers": { "Referer": "https://example.com/" },
  "match": ["\\.m3u8(\\?|$)", "\\.mp4(\\?|$)"],
  "blockUrlRegex": ["googleads", "/ad/"],
  "userAgent": "Mozilla/5.0",
  "timeoutMs": 12000
}
```

### `AdRuleConfig` (`root.adRules[]`)
Applies automatic HLS playlist filtering before playback:
```json
{
  "id": "hls.ad.strip",
  "hosts": ["*.ffzycdn.com", "vip.lz-cdn*.com"],
  "itemIds": ["vod.cms.example"],
  "stripDiscontinuity": true,
  "stripOffHostSegments": false,
  "segmentUrlRegex": ["/adjump/", "ad_segment_\\d+\\.ts"],
  "maxSuspectSegmentSec": 12.0
}
```
- `stripDiscontinuity`: drops TS segments enclosed by `#EXT-X-DISCONTINUITY` ad splices matching suspect heuristics.
- `stripOffHostSegments`: drops TS segments whose hostname differs from the playlist origin.
- `segmentUrlRegex`: regex patterns matched against raw segment URLs.
- `maxSuspectSegmentSec`: upper duration bound for suspect ad splice chunks.

## 5. Manifest Error Codes (`ManifestErrorCode`)

| Code | Cause |
| :--- | :--- |
| `INVALID_JSON` | Malformed JSON syntax |
| `MANIFEST_TOO_LARGE` | File exceeds 4 MB cap |
| `INVALID_SCHEMA` | `schema` !== `"livedeck.manifest/v1"` |
| `MISSING_REQUIRED_FIELD` | Missing `schema`, `name`, `items`, or item fields |
| `INVALID_IDENTIFIER` | ID fails `[a-zA-Z0-9._-]`, length 1–128, or reserved `playlist:` |
| `INVALID_URL` | Non-HTTP(S) URL or malformed URI |
| `BLOCKED_BY_SECURITY` | Unrecognized permission or forbidden operation |
| `UPGRADE_REQUIRED` | App version or `apiVersion` exceeds running host |
| `INCLUDE_LIMIT_EXCEEDED` | Cyclic or too-deep `includes` chain |
| `NETWORK_ERROR` / `TIMEOUT` | Remote fetch failed or timed out |
| `HASH_MISMATCH` | Downloaded `source.url` SHA-256 differs from `source.sha256` |
| `STORAGE_ERROR` | Failed persisting subscription state |

## 6. Full Capabilities Reference Example

```json
{
  "$schema": "https://livedeck-app.github.io/schemas/livedeck.manifest.v1.schema.json",
  "schema": "livedeck.manifest/v1",
  "id": "demo-full-capabilities",
  "name": "LiveDeck Full Capabilities Reference",
  "author": "LiveDeck Community",
  "homepage": "https://livedeck-app.github.io/docs/manifest-v1/",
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
    "userAgent": "LiveDeck/1.0",
    "headers": {
      "Accept-Language": "zh-CN,zh;q=0.9"
    },
    "cookies": {
      "locale": "zh-CN"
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
      "match": ["\\.m3u8(\\?|$)", "\\.mp4(\\?|$)"],
      "blockUrlRegex": ["ad\\.example", "/promo/"],
      "userAgent": "LiveDeck/1.0",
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
        "query": { "from": "livedeck" }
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
