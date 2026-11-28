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
  "mirrors": ["https://mirror.example.com/manifest.json"],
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
- `mirrors`: fallback URLs for updating this root manifest if the primary URL fails.
- `minAppVersion`: semver comparison (`0.9.0`, `1.2.3-beta.1`); if the app is older, affected items get `supportStatus: "upgrade_required"`.

## 2. Subscription Item (`RawManifestItem`)

```jsonc
{
  "id": "vod.example.main",               // REQUIRED [a-zA-Z0-9._-], never "playlist:*"
  "name": "Example VOD",                  // REQUIRED
  "driver": "script_js",                  // angellive_zip | playlist | cms | t4 | script_js | http_api
  "capabilities": ["vod", "discover"],    // live | vod | danmaku | subtitle | discover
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
    "slots": ["cloud:quark"]              // Optional cloud/platform slot IDs (e.g. cloud:quark, cloud:uc, cloud:115)
  },
  "configSchema": [
    {
      "key": "apiHost",
      "label": "API Domain",
      "type": "text",                     // text | secret | bool | number | select
      "default": "https://api.example.com",
      "description": "Custom mirror domain",
      "options": []
    },
    {
      "key": "token",
      "label": "Access Token",
      "type": "secret",                   // stored masked in UI & encrypted storage
      "default": ""
    },
    {
      "key": "quality",
      "label": "Preferred Quality",
      "type": "select",
      "default": "1080p",
      "options": [
        { "label": "4K", "value": "2160p" },
        { "label": "1080p", "value": "1080p" }
      ]
    }
  ],
  "config": { "siteMode": "hd" },         // static item config passed into plugin ctx
  "live": {
    "danmaku": true,
    "epgUrl": "https://epg.example.com/e.xml.gz",
    "catchup": "append"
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
      "preferCodec": "h264",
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
- `cookies`: `Record<string, string>` cookie map
- `proxy`: proxy URL (`http://...`, `socks5://...`)
- `hosts`: `Record<string, string>` static DNS host overrides (`"api.example.com": "1.2.3.4"`)
- `doh`: DoH resolver URL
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
| `INVALID_MANIFEST` | Generic structural/parse failure |
| `INVALID_JSON` | Malformed JSON syntax |
| `MANIFEST_TOO_LARGE` | File exceeds 4 MB cap |
| `INVALID_SCHEMA` | `schema` !== `"livedeck.manifest/v1"` |
| `MISSING_REQUIRED_FIELD` | Missing `schema`, `id`, `name`, or item fields |
| `INVALID_IDENTIFIER` | ID fails `[a-zA-Z0-9._-]`, length 1–128, or reserved `playlist:` |
| `INVALID_URL` | Non-HTTP(S) URL or malformed URI |
| `BLOCKED_BY_SECURITY` | Unrecognized permission or forbidden operation |
| `UPGRADE_REQUIRED` | App version below `minAppVersion` |
| `INCLUDE_LIMIT_EXCEEDED` | Cyclic or too-deep `includes` chain |
| `NETWORK_ERROR` / `TIMEOUT` | Remote fetch failed or timed out |
| `HASH_MISMATCH` | Downloaded `source.url` SHA-256 differs from `source.sha256` |
| `STORAGE_ERROR` | Failed persisting subscription state |

## 6. Complete Multi-Item Production Manifest Example

```json
{
  "schema": "livedeck.manifest/v1",
  "id": "community.livedeck.starter",
  "name": "Starter Hybrid Subscription",
  "author": "livedeck-app",
  "homepage": "https://livedeck-app.github.io",
  "updatedAt": "2026-11-27T08:00:00Z",
  "ttlSec": 21600,
  "minAppVersion": "0.9.0",
  "requiredPermissions": ["network:public"],
  "mirrors": [
    "https://cdn.jsdelivr.net/gh/example/repo@main/manifest.json"
  ],
  "network": {
    "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "timeoutMs": 12000,
    "retry": { "maxAttempts": 2, "backoffMs": 400 }
  },
  "adRules": [
    {
      "id": "cms.ad.clean",
      "hosts": ["*.cdn-ad-host.example"],
      "stripDiscontinuity": true,
      "stripOffHostSegments": false,
      "segmentUrlRegex": ["/ad/\\d+\\.ts"],
      "maxSuspectSegmentSec": 10.0
    }
  ],
  "items": [
    {
      "id": "live.angellive.sample",
      "name": "Sample Live",
      "driver": "angellive_zip",
      "capabilities": ["live", "danmaku"],
      "requiredPermissions": ["network:public"],
      "source": {
        "url": "https://cdn.example.com/live/sample-live-1.0.0.zip",
        "format": "zip",
        "version": "1.0.0",
        "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
      },
      "meta": {
        "tags": ["live", "danmaku"],
        "nsfw": false,
        "enabledByDefault": true
      },
      "live": { "danmaku": true }
    },
    {
      "id": "iptv.cn.free",
      "name": "Free IPTV Channels",
      "driver": "playlist",
      "capabilities": ["live"],
      "requiredPermissions": ["network:public"],
      "source": { "url": "https://cdn.example.com/iptv/channels.m3u", "format": "auto" },
      "playback": { "relay": "auto" }
    },
    {
      "id": "vod.cms.hd",
      "name": "HD CMS Resource",
      "driver": "cms",
      "capabilities": ["vod"],
      "requiredPermissions": ["network:public"],
      "source": { "url": "https://api.example.com/api.php/provide/vod", "format": "auto" },
      "vod": {
        "searchable": true,
        "quickSearch": true,
        "filterable": false,
        "danmakuIds": ["danmu.selfhosted"],
        "defaultSkip": { "introSec": 85, "outroSec": 110 }
      },
      "playback": { "relay": "off" }
    },
    {
      "id": "vod.js.encrypted",
      "name": "Encrypted JS Site",
      "driver": "script_js",
      "capabilities": ["vod", "discover"],
      "requiredPermissions": ["network:public", "local_proxy", "storage"],
      "source": {
        "url": "https://cdn.example.com/vod/encrypted-site.js",
        "format": "js",
        "version": "1.0.0",
        "apiVersion": 1
      },
      "configSchema": [
        { "key": "apiBase", "label": "Site Mirror", "type": "text", "default": "https://site.example.com" },
        { "key": "signKey", "label": "HMAC Key", "type": "secret", "default": "" }
      ],
      "playback": { "relay": "auto", "playerHints": { "lowLatency": false, "rangeSeek": true } }
    },
    {
      "id": "danmu.selfhosted",
      "name": "Local Danmu API",
      "driver": "http_api",
      "capabilities": ["danmaku"],
      "requiredPermissions": ["network:lan", "network:public"],
      "source": { "url": "http://127.0.0.1:9321/api/v2", "format": "auto" },
      "danmaku": { "protocol": "danmu_api", "format": "dplayer_json", "priority": 100, "autoMatch": true }
    }
  ]
}
