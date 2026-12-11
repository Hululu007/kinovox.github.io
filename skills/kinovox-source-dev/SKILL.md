---
name: kinovox-source-dev
description: Author, audit, package, and migrate Kinovox subscription manifests (kinovox.manifest/v1), Live extensions (angellive_zip / plugin_repo / live script_js), VOD QuickJS extensions (script_js / cms / t4), IPTV playlists (playlist M3U/M3U8), and Danmaku engines (VOD danmu_api & Live plugin_js_v1). Load only the relevant reference file(s) from references/ based on the task.
---

# Kinovox Source & Extension Developer

Use this skill to create, debug, or migrate Kinovox subscription manifests and QuickJS extensions cleanly on the first pass. Keep your response grounded in the exact schema, runtime quotas, and contracts documented in `references/` and `assets/`.

## 1. Driver & Capability Matrix

Pick the **simplest** `driver` and matching `capabilities` for the target:

| Use Case | `driver` | Typical `capabilities` | Source Artifact |
| :--- | :--- | :--- | :--- |
| Live platform extension (`LiveParsePlugin`) | `angellive_zip` or `script_js` | `["live"]` or `["live", "danmaku"]` | `.zip` bundle (`manifest.json` + `index.js`), `plugins.json` repo, or single `.js` (`script_js`) |
| IPTV / Radio channel list | `playlist` | `["live"]` | `.m3u` or `.m3u8` URL / file (standalone or inside `kinovox.manifest/v1`) |
| MacCMS V10 JSON/XML VOD API | `cms` | `["vod"]` | `api.php/provide/vod` endpoint URL |
| TVBox / T4 remote spider API | `t4` | `["vod"]` | Remote T4 JSON endpoint URL |
| Custom VOD website / encrypted API (`KinovoxVod`) | `script_js` | `["vod"]` | Single `.js` file (`source.format: "js"`) or `.zip` |
| Cloud-drive personal / share VOD (`Host.cloud`, 8 `cloud:*` slots) | `script_js` | `["vod"]` | Single `.js` with `auth.slots`, `network.timeoutMs: 20000`, `playback.relay: "always"` |
| Danmaku service (`danmu_api`, bilibili XML, dandanplay) | `http_api` or `script_js` | `["danmaku"]` | HTTP base URL or JS module, linked via `vod.danmakuIds` |

> Always emit canonical `kinovox.manifest/v1` driver and capability names (`"live"`, `"vod"`, `"danmaku"`).

## 2. Hard Invariants & Common Traps (Read Before Coding)

1. **No `fetch()` / Node / DOM APIs**: QuickJS runs isolated with **64 MB heap**, **512 KB stack**, **8s default VOD timeout** (**20s** for `cloud:*` `home`/`detail`/`play`, **5s** per-source search budget), **30s Live timeout**, and **max 12 concurrent workers globally (`3` per plugin, `45s` idle GC)**. Use `Host.http.*`, `Host.cloud.*`, `Host.html.*`, `Host.xml.*`, `Host.crypto.*`, `Host.codec.*`, `Host.cache.*`, `Host.storage.*`, and `Host.runtime.*`.
2. **Time unit mismatch**: Manifest `network.timeoutMs` / `retry.backoffMs` are in **milliseconds**, whereas `Host.http.request({ timeout })` is in **seconds**.
3. **`RelayMode` values**: Only `"auto"`, `"always"`, `"off"` exist — **never** `"never"`. Cloud-drive CDNs (Quark, UC, 115, etc.) and single-connection-throttled direct MP4/MKV origins require `"relay": "always"` (which activates the adaptive 4→10 chunked Range relay) and `renewable: true` on `MediaPlayResult` when links expire.
4. **Proxy scheme**: Always return `kinovox-proxy://<path>?url=...` (never `plugin_proxy://`) from `play()` when headers, TS ad-stripping, or PNG header removal (`stripImageHeader: true`) are needed.
5. **Fail-closed `requiredPermissions`**: Unknown permission strings mark an item `blocked_by_security`. Only use `"network:public"`, `"network:lan"`, `"storage"`, `"auth:session"`, `"local_proxy"`.
6. **Valid identifiers**: Top-level `id` and `item.id` must be **2–64 lowercase ASCII chars** matching `^[a-z0-9][a-z0-9._-]{1,63}$` (must start with `[a-z0-9]`). **Never** start an AngelLive `pluginId` with `"playlist:"` (reserved for IPTV).
7. **Sync or `async` exports (never hang)**: VOD (`KinovoxVod`), Live (`LiveParsePlugin`), and Danmaku (`plugin_js_v1`) hooks support both synchronous returns and `async`/Promise exports (microtask pump runs up to 20,000 jobs). Never leave unresolved promises or infinite loops.
8. **Bundle & text limits**: Max manifest size **4 MB**; max single JS **4 MB**; max ZIP **64 MB** extracted (max 512 files); max `Host.cache` **256 keys / 8 MB** total. Never leave unencrypted keys in shared repos without marking secret fields as `type: "secret"` in `configSchema`.
9. **Diagnostics (`cache/diagnostic.log`)**: `console.log/info/warn/error/debug`, unhandled JS stack traces, and `Host.http` failures (`>= 400` or timeouts) write automatically to `<data_dir>/cache/diagnostic.log` (single file, **10 MB** cap, overwritten on app launch).
10. **Anti-bot / Cloudflare Transport**: Under default `channel: "auto"`, `Host.http` fills missing browser headers (`headersPreset: "browser"`), upgrades `403`/`429`/CF requests to platform-native TLS stacks (`libcurl` / `NSURLSession` / `HttpURLConnection`) with 30m domain affinity, and opens a one-shot embedded WebView challenge for 5s JS / Turnstile walls (`cache/http_clearance.json`). Scripts usually need zero changes; only pass `channel: "native"`, `headersPreset: "raw"`, or stream `relay: "always"` when an upstream CDN demands it.
11. **`source.version` Cache-Busting & API vs. Stream Headers**: Always increment `source.version` in `manifest.json` after editing any `.js`/`.zip` — otherwise clients serve the cached script. Do not blindly forward page scraping `Referer` or stale UA into `streams[].headers`: if a CDN rejects playback with `403`, strip page `Referer` first and use a modern browser/mobile UA.
12. **Single-Site VOD WebView Login (`vod:<item.id>`)**: For sites requiring user login, set `"requiredPermissions": ["network:public", "auth:session"]` plus `auth.loginUrl`, `auth.cookieDomains`, and optional `cookieNames`, `storageKeys` (auto-captures `localStorage`/`sessionStorage` tokens), `userAgent`, and `hint`. The host auto-grants only `vod:<item.id>` (never cross-site), reads credentials via `Host.session.getCookieHeader("vod:<item.id>")`, and auto-opens WebView + resumes playback whenever `play()` calls `Host.raise("AUTH_REQUIRED", ...)`.
13. **CENC MP4 Stream Decryption (`streams[].decryption`)**: For CENC (`AES-128-CTR`) encrypted MP4 HD streams, attach `decryption: { method: "cenc", key: "<32-char hex>" }` on the stream object (also valid on shorthand returns). The Rust host validates `method === "cenc"` and normalizes the 32-hex key into `libmpv` `demuxer-lavf-o=decryption_key=...`; never embed keys in URLs, headers, or logs.

## 3. Progressive Routing (Load Only What You Need)

| Task Scope | Load Reference / Asset |
| :--- | :--- |
| Full `kinovox.manifest/v1` spec, inheritance, `mirrors`, `includes`, `resolvers`, `adRules`, `configSchema`, `playback`, `nsfw`, errors | [references/manifest-v1.md](references/manifest-v1.md) & [assets/kinovox.manifest.v1.schema.json](assets/kinovox.manifest.v1.schema.json) |
| Writing VOD extensions (`script_js`, `cms`, `t4`), `KinovoxVod` methods, `kinovox-proxy://`, DASH/skip, & runnable examples | [references/vod-scripting-and-examples.md](references/vod-scripting-and-examples.md) |
| Writing Cloud-Drive VOD & share-site plugins (`Host.cloud`, 8 `cloud:*` slots, `relay: "always"`, `registerProvider`) | [references/cloud-drive.md](references/cloud-drive.md) |
| Writing Live extensions (`angellive_zip`, `plugin_repo`, live `script_js`), 9 `LiveParsePlugin` methods, `authMode` / `Host.session` | [references/live-angellive.md](references/live-angellive.md) |
| Configuring VOD `danmu_api` / custom JS danmaku & Live WebSocket `plugin_js_v1` danmaku decoders | [references/danmaku.md](references/danmaku.md) |
| Authoring M3U/M3U8 IPTV playlists (`#EXTVLCOPT`, `#KODIPROP`, `$remark`, `GB18030`, manifest `playlist`) | [references/iptv-playlist.md](references/iptv-playlist.md) |
| Complete QuickJS globals, runtime limits, `Host.*` APIs, return shapes & TypeScript definitions | [references/host-sdk.md](references/host-sdk.md) & [assets/kinovox-sdk.d.ts](assets/kinovox-sdk.d.ts) |
| Debugging (`diagnostic.log` OS paths), all 12 `VodErrorCode` fixes, `kinovox-verify` runtime checks, & ZIP/SHA-256 packaging | [references/debugging-and-packaging.md](references/debugging-and-packaging.md) |
| Porting from Python Spider (`.py`), CatVodOpen / CatPawOpen JS, XPTV JS, Java/JAR (`csp_*`), `drpy`/`drpy2`, MacCMS, T4, AngelLive, SimpleLive, or `danmu_api` | [references/migration-cheatsheet.md](references/migration-cheatsheet.md) |

## 4. Official Runtime & Contract Verifier (`kinovox-verify`)

All syntax, contract, QuickJS runtime, relay, and Cloudflare WebView checks live in one tool — **`kinovox-verify`** ([`src/bin/kinovox-verify.rs`](https://github.com/kinovox/kinovox/blob/main/src/bin/kinovox-verify.rs) in `https://github.com/kinovox/kinovox`, built once with Rust/Cargo):

```bash
git clone --depth 1 https://github.com/kinovox/kinovox.git && cd kinovox
cargo build --release --bin kinovox-verify
# Fast offline QuickJS syntax + KinovoxVod contract + manifest check (single file or directory):
cargo run --release --bin kinovox-verify -- --script path/to/scripts --lint-only
# Full live end-to-end check (home -> detail -> search -> play -> VodRelayServer real segment probe):
cargo run --release --bin kinovox-verify -- --script path/to/source.js --search "关键词" --probe-stream
```

See [references/debugging-and-packaging.md](references/debugging-and-packaging.md) Section 3.5–3.6 for `--manifest`, `--override-script`, `--search`, `--proxy`, `--webview`, real segment payload validation, common VOD pitfalls, and exit codes (`0` / `2` / `1`).
