---
title: livedeck.manifest/v1 Schema Specification
description: Complete schema for top-level and item fields, mirror failover, modular includes, network merge rules, configSchema, resolvers, adRules, and permissions.
---

`livedeck.manifest/v1` is LiveDeck's declarative JSON subscription format separating execution `driver` from domain `capabilities`.

> [!NOTE]
> Add `"$schema": "https://livedeck-app.github.io/schemas/livedeck.manifest.v1.schema.json"` to enable IDE IntelliSense and schema validation.

## 1. Top-Level Fields (`RawManifest`)

Manifest files must be UTF-8 JSON objects up to **`4 MB`**.

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `schema` | `string` | Yes | Must be `"livedeck.manifest/v1"` |
| `id` | `string` | Recommended | `[a-zA-Z0-9._-]+` (1–128 chars); auto-derived via SHA-256 if omitted |
| `name` | `string` | Yes | Display name in UI |
| `author` / `homepage` | `string` | No | Maintainer metadata |
| `updatedAt` / `ttlSec` | `string / number` | No | ISO-8601 timestamp and cache TTL hint in seconds |
| `minAppVersion` | `string` | No | SemVer floor; older clients reject the manifest with `UpgradeRequired` |
| `requiredPermissions` | `ManifestPermission[]` | No | Manifest-level permissions (fail-closed on unknown values) |
| `mirrors` | `string[]` | No | Global CDN mirror prefixes/URLs used for failover |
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
| `capabilities` | `("vod" \| "live" \| "danmaku" \| "subtitle" \| "discover")[]` | Non-empty capability array |
| `requiredPermissions` | `ManifestPermission[]` | Item-level permissions |
| `source` | `{ url, urls?, format?, entry?, version?, sha256?, minAppVersion?, apiVersion? }` | `format`: `"auto" \| "js" \| "zip"`; `apiVersion` (default `1`) marks item `upgrade_required` on older apps; 64-char hex `sha256` verified on download |
| `meta` | `{ icon?, localeNames?, tags?, geoHint?, nsfw?, enabledByDefault? }` | `nsfw: true` hides the item unless unlocked on the local device |
| `rateLimit` | `{ maxConcurrent?, minIntervalMs? }` | Per-item request concurrency and throttle delay |
| `cachePolicy` | `{ homeTtlSec?, detailTtlSec? }` | In-memory cache TTL hints |
| `auth` | `{ mode?, methods?, cookieDomains?, slots? }` | Auth capabilities (`qr`, `webview`, `cookie`) and credential slots such as `slots: ["cloud:quark"]` (`cloud:quark`, `cloud:uc`, `cloud:115`, `cloud:aliyun`, `cloud:baidu`) |
| `configSchema` / `config` | `ConfigFieldSchema[]` / `object` | User-editable `text`, `secret`, `bool`, `number`, `select` fields passed via `payload.config` |
| `vod` | `{ searchable?, quickSearch?, filterable?, categories?, resolverIds?, danmakuIds?, defaultSkip? }` | `danmakuIds` boosts matching providers by `+10,000` priority |
| `danmaku` | `{ protocol?, format?, priority?, autoMatch? }` | `protocol`: `"dandanplay" \| "danmu_api"` |
| `playback` | `{ userAgent?, headers?, relay?, playerHints? }` | `relay`: `"auto" \| "always" \| "off"` (use `"always"` for cloud CDNs needing Cookie/Referer/Range relay) |

## 3. Network Merge, `resolvers`, `adRules` & Permissions

- **Network Inheritance**: Scalar options (`userAgent`, `timeoutMs`, `retry`, etc.) in `item.network` override `manifest.network`; map fields (`headers`, `query`, `cookies`, `hosts`) merge by key. Remote `insecureTls: true` is treated strictly as a hint requiring explicit local user consent.
- **`resolvers`**: Expand `{url}` and `{config.<key>}` templates safely when `play()` returns `parse: 1`.
- **`adRules`**: Automatically strip `#EXT-X-DISCONTINUITY` ad breaks, off-host TS segments, and `segmentUrlRegex` matches in the local HTTP relay.
- **Permissions (Fail-Closed)**: Supported permissions are `"network:public"`, `"network:lan"`, `"storage"`, `"auth:session"`, and `"local_proxy"`. Unknown permissions mark items `BlockedBySecurity`.
