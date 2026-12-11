---
title: Return Types & Error Codes Reference
description: Complete TypeScript contracts for KinovoxVod, SdkVodDetail, SdkMediaPlayResult, SdkProxyResponse, and all 12 VodErrorCode values.
---

Full TypeScript definitions are published in [`kinovox-sdk.d.ts`](/sdk/kinovox-sdk.d.ts).

## 1. `KinovoxVodPlugin` Interface

- `home({ config })` -> `{ categories: SdkVodCategory[], featured: SdkVodItem[] }`
- `category({ categoryId, page, filters, config })` -> `{ items: SdkVodItem[], page, totalPages?, hasMore }`
- `search({ keyword, page, config })` -> `{ items: SdkVodItem[], page, totalPages?, hasMore }`
- `detail({ vodId, config })` -> `SdkVodDetail`
- `play({ vodId, sourceId, episodeId, playData, config })` -> `SdkMediaPlayResult | SdkVodPlayShorthand`
- Optional `proxy({ path, query, params, headers, config })` -> `SdkProxyResponse`
- Optional `searchDanmaku({ keyword, year?, season?, config })` & `getDanmaku({ episodeId?, title?, episode?, playUrl?, config })`

## 2. `SdkMediaPlayResult` & `SdkProxyResponse`

- `streams[]`: `{ label, quality? (u32 number, never a string like "1080p"), codec?, url?, videoUrl?, audioUrl?, userAgent?, headers?, relay?, parse?, ttlSec?, expiresAt?, playerHints?, decryption?: { method: "cenc"; key: string } }`
- `subtitles[]`: `{ label, lang?, format?, url?, body?, headers? }`
- `audioTracks[]`: `{ label, lang?, url, headers? }`
- `skip`: `{ intro?: [number, number], outro?: [number, number], segments?: [{ start, end, kind }] }`
- `danmakuTracks[]`: `{ label, format?, url?, headers?, comments?: [{ timeSec, mode?, color?, text }] }`
- Root optional `renewable?: boolean`
- `SdkProxyResponse`: `{ status?, contentType?, headers?, body?, bodyBase64?, bodyBytes?, upstreamUrl?, stripImageHeader? }`

## 3. `VodErrorCode` Reference

| Error Code | Retryable | Meaning & Troubleshooting |
| :--- | :---: | :--- |
| `INVALID_MANIFEST` | No | Manifest JSON validation failed; check schema and required fields |
| `UNSUPPORTED_DRIVER` | No | Unsupported `driver` or `minAppVersion` mismatch |
| `NETWORK_ERROR` | Yes | DNS/TCP/TLS error or mirror download failure |
| `TIMEOUT` | Yes | Upstream HTTP request or search budget exceeded |
| `CANCELLED` | No | Aborted by newer navigation or `CancelToken` |
| `RATE_LIMITED` | Yes | Upstream `429` or local `rateLimit` triggered |
| `AUTH_REQUIRED` | No | Missing platform login cookies/credentials |
| `BLOCKED_BY_SECURITY` | No | SSRF blocked private host or manifest contains unknown permission |
| `PARSE_ERROR` | No | Malformed upstream JSON/XML/URL payload |
| `NOT_FOUND` | No | Item missing, or marked `meta.nsfw` while disabled locally |
| `SCRIPT_ERROR` | No | Uncaught QuickJS error, invalid return shape, or jailed `require` violation |
| `SCRIPT_TIMEOUT` | Yes | Execution exceeded `8s` VOD (`20s` for `cloud:*` sources) / `30s` Live timeout |
