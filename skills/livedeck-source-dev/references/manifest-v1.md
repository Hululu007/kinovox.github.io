# livedeck.manifest/v1 Reference

## Top-Level Fields
- `schema`: `"livedeck.manifest/v1"` (required)
- `id`: `[a-zA-Z0-9._-]+` (auto-derived via SHA-256 of normalized origin URL if omitted)
- `name`: Display name (required)
- `author`, `homepage`, `updatedAt` (ISO-8601), `ttlSec`
- `minAppVersion`: SemVer gate; older clients reject the manifest with `UpgradeRequired`
- `requiredPermissions`: Array of `"network:public" | "network:lan" | "storage" | "auth:session" | "local_proxy"` (fail-closed on unknown)
- `mirrors`: `string[]` CDN URLs / prefixes used for failover downloads
- `includes`: `string[]` sub-manifest URLs (cycle & cap guarded)
- `network`: Parent `NetworkConfig` merged into every item
- `resolvers`: `[{ id, mode, url, method?, headers?, match?, blockUrlRegex?, userAgent?, timeoutMs? }]` (`{url}` and `{config.<key>}` templates)
- `adRules`: `[{ id, hosts?, itemIds?, stripDiscontinuity?, stripOffHostSegments?, segmentUrlRegex?, maxSuspectSegmentSec? }]`
- `items`: `RawManifestItem[]`

## Item Fields
- `id`, `name`, `driver`: `"cms" | "t4" | "script_js" | "http_api" | "playlist" | "angellive_zip"`
- `capabilities`: Non-empty subset of `"vod" | "live" | "danmaku" | "subtitle" | "discover"`
- `source`: `{ url, urls?, format?: "auto"|"js"|"zip", entry?: "index.js", version?, sha256?, minAppVersion? }`
- `meta`: `{ icon?, localeNames?, tags?, geoHint?, nsfw?, enabledByDefault? }`
- `network`: Child `NetworkConfig` (`headers`, `query`, `cookies`, `hosts` merge by key; scalars override parent; `insecureTls: true` requires user approval)
- `rateLimit`: `{ maxConcurrent?, minIntervalMs? }`
- `cachePolicy`: `{ homeTtlSec?, detailTtlSec? }`
- `auth`: `{ mode?, methods?, cookieDomains? }`
- `configSchema`: `[{ key, label, type: "text"|"secret"|"bool"|"number"|"select", default?, options?, maxLength?, required? }]`
- `config`: Default key-value map merged with user overrides -> passed as `payload.config`
- `vod`: `{ searchable?, quickSearch?, filterable?, categories?, resolverIds?, danmakuIds?, defaultSkip?: { introSec?, outroSec? } }`
- `danmaku`: `{ protocol?: "dandanplay"|"danmu_api", format?: "auto"|"bilibili_xml"|"dandanplay_json"|"dplayer_json", priority?, autoMatch? }`
- `playback`: `{ userAgent?, headers?, relay?: "auto"|"always"|"off", playerHints?: { hwdec?, demuxerFormat?, preferCodec?, lowLatency?, rangeSeek? } }`
