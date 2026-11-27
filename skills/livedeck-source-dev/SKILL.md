---
name: livedeck-source-dev
description: Create, migrate, debug, and validate LiveDeck subscription manifests (livedeck.manifest/v1), QuickJS script_js VOD and danmaku plugins, AngelLive-compatible live plugins (LiveParsePlugin and plugin_js_v1), and IPTV M3U/TXT playlists. Use whenever a user asks to write or fix a LiveDeck source, add a manifest entry, port Python/TVBox/drpy/MacCMS spiders to LiveDeck, or integrate danmu_api / DandanPlay timed danmaku.
---

# LiveDeck Source & Extension Development

Build and verify LiveDeck sources and QuickJS plugins accurately without guessing runtime APIs.

## 1. Choose the Right `driver` & `capabilities`

LiveDeck models every source orthogonally by **`driver` (execution engine) × `capabilities` (domain features)**:

| Need | Recommended `driver` | `capabilities` | Script Required? |
| :--- | :--- | :--- | :--- |
| Standard MacCMS V10 JSON/XML site | `"cms"` | `["vod"]` | No |
| Remote T4 paginated VOD API | `"t4"` | `["vod"]` | No |
| HTML/encrypted/custom VOD scraper | `"script_js"` | `["vod"]` | Yes (`LiveDeckVod`) |
| Standalone DandanPlay / `danmu_api` | `"http_api"` | `["danmaku"]` | No |
| Custom danmaku search/fetch plugin | `"script_js"` | `["danmaku"]` | Yes (`searchDanmaku`/`getDanmaku`) |
| Live platform plugin (AngelLive ZIP) | `"angellive_zip"` / plugin repo | `["live"]` | Yes (`LiveParsePlugin`) |
| IPTV channels (M3U/M3U8/TXT) | `"playlist"` | `["live"]` | No |

Prefer declarative `"cms"`, `"t4"`, and `"http_api"` over `"script_js"` whenever upstream already speaks standard protocols.

## 2. Non-Negotiable Contracts & Common Pitfalls

Verify these rules in every manifest and JS plugin you generate:

1. **Manifest schema & IDs**:
   - Top-level `"schema": "livedeck.manifest/v1"`.
   - `"id"` accepts `[a-zA-Z0-9._-]` only (1–128 chars); `"capabilities"` must be non-empty.
   - `"relay"` values are **`"auto" | "always" | "off"`** (never `"never"`).
   - Add `/// <reference path="./assets/livedeck-sdk.d.ts" />` during development for full TypeScript checking against `Host.*`.
2. **Proxy URL scheme**:
   - Use **`livedeck-proxy://<path>?...`** (never `plugin_proxy://`) when returning proxy URLs from `play()`, and implement `LiveDeckVod.proxy({ path, query, params, headers, config })`.
   - Set `stripImageHeader: true` on `SdkProxyResponse` when upstream masks MPEG-TS (`0x47`) behind fake PNG/GIF bytes.
3. **Timeout units & sandbox caps**:
   - `Host.http.request/get/post(..., { timeout })` expects **seconds** (not ms). Manifest `network.timeoutMs` expects **milliseconds**.
   - Single-call QuickJS timeout is **8s for VOD** and **30s for Live**, with **32 MB** heap and **512 KB** stack. Never parse huge HTML repeatedly in tight loops; use `Host.http.batch(requests, concurrency)` for parallel fetches and `Host.cache` for short-lived tokens.
4. **VOD camelCase return shape**:
   - Items use `vodId`, `title`, `poster`, `remark` (not `vod_id`, `vod_name`, `vod_pic`).
   - Episodes use `episodeId`, `name`, `index`, `episodeNumber`, `playData`.
   - `detail()` supports either structured `sources[]` OR converting legacy `$$$`/`#`/`$` strings via `Host.text.parseDelimitedSources(playFrom, playUrl)`.
5. **Security & NSFW isolation**:
   - SSRF blocks loopback (`127.0.0.1`, `::1`) and RFC1918 private IPs (including redirect hops) unless explicitly approved per manifest or `requiredPermissions` declares `"network:lan"`.
   - Set `"meta": { "nsfw": true }` on adult sources so LiveDeck hides them unless the user unlocks and enables the device-local NSFW toggle.
   - Unknown entries in `requiredPermissions` fail closed (`BlockedBySecurity`); only emit `"network:public"`, `"network:lan"`, `"storage"`, `"auth:session"`, or `"local_proxy"`.
6. **Chinese search fallback**:
   - Do not duplicate search calls for Simplified -> Traditional Chinese; LiveDeck's Rust VOD runner automatically retries with Traditional Chinese once when page 1 search returns empty.

## 3. Workflows

### Creating a New VOD Source
1. Inspect target site endpoints (API JSON vs HTML + encrypted player URL vs CMS/T4).
2. Read [references/manifest-v1.md](references/manifest-v1.md) for manifest fields, `adRules`, and `configSchema`.
3. Read [references/host-sdk.md](references/host-sdk.md) for `Host.http`, `Host.html`, `Host.crypto`, `Host.codec`, and `Host.text`.
4. Write single-file `.js` (or multi-module `.zip` with jailed `require("./lib/...")`) exporting `globalThis.LiveDeckVod`.
5. Compute SHA-256 of `.js`/`.zip` (`sha256sum`) and record `source.sha256` plus CDN `mirrors` in `manifest.json`.

### Porting From Python / TVBox / drpy / MacCMS
1. Read [references/migration-cheatsheet.md](references/migration-cheatsheet.md) for direct method, selector, crypto, and field mappings.
2. Convert TVBox `type: 0/1` to `"cms"` and `type: 4` to `"t4"` declaratively; only write `"script_js"` for custom spiders or `drpy` rules.
3. Convert `drpy` strings cleanly using `Host.html.pdfa`, `Host.html.pdfh`, and `Host.html.pd`.

### Adding Timed Danmaku
- Attach `danmakuTracks` directly inside `LiveDeckVod.play()` if the video source already carries comments/URLs.
- Or add a manifest item with `"capabilities": ["danmaku"]` (`driver: "http_api"` for `dandanplay` / `danmu_api`, or `driver: "script_js"` implementing `searchDanmaku` + `getDanmaku`) and reference its `id` in `vod.danmakuIds`.
