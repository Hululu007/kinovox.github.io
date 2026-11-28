---
title: Migration Playbooks
description: Port Python spiders (TVBox / FongMi / CatVod), drpy rules, MacCMS, T4, AngelLive, SimpleLive, and danmu_api endpoints to LiveDeck.
---

## 1. Python Spider (CatVod / TVBox / FongMi) -> `LiveDeckVod`

| Legacy Spider | LiveDeck `LiveDeckVod` | Notes |
| :--- | :--- | :--- |
| `homeContent(filter)` | `home({ config })` | Returns `{ categories, featured }` |
| `categoryContent(tid, pg, filter, extend)` | `category({ categoryId, page, filters })` | Returns `{ items, page, hasMore }` |
| `searchContent(key, quick, pg)` | `search({ keyword, page })` | 5s per-source budget; page 1 auto-retries Traditional Chinese |
| `detailContent(ids)` | `detail({ vodId })` | Returns single detail object; use `Host.text.parseDelimitedSources` |
| `playerContent(flag, id, vipFlags)` | `play({ vodId, sourceId, episodeId, playData })` | Returns `{ streams, subtitles?, skip?, danmakuTracks? }` |
| `localProxy(params)` | `proxy({ path, query, params, headers })` | Triggered by **`livedeck-proxy://`** URLs |
| `vod_id / vod_name / vod_pic / vod_remarks` | `vodId / title / poster / remark` | CamelCase fields |
| `requests` / `aiohttp` | `Host.http.get / post / batch` | `timeout` option is in **seconds** |
| `BeautifulSoup` / `pyquery` / `lxml` | `Host.html.selectAll / xpath / pdfa / pdfh / pd` | Built-in native scrapers |
| `pycryptodome` / `CryptoJS` | `Host.crypto.aesDecrypt / rsaPublicDecrypt / hmac` | Native Rust crypto |
| `gzip` / `gbk` / `opencc` | `Host.codec.gzipDecompress / decodeText / Host.text.s2t` | Built-in codecs & s2t |

### Java / `.jar` Spiders (`csp_*` TVBox JAR) -> `cms` / `t4` / `script_js`

LiveDeck runs a sandboxed **QuickJS** engine and does **not** execute JVM bytecode or Android `.jar` files:

1. Check first whether the JAR merely wraps a standard MacCMS (`/api.php/provide/vod`) or T4 service — if so, drop the JAR and use declarative `driver: "cms"` or `driver: "t4"`.
2. Otherwise, decompile `com.github.catvod.spider.<Name>` (e.g. with **JADX** or **CFR**) to extract endpoints, headers, selectors, and cipher keys, then port the spider methods to `LiveDeckVod` (`OkHttp` -> `Host.http`, `Jsoup` -> `Host.html`, `javax.crypto` -> `Host.crypto`).

## 2. `drpy` / `drpy2` Rules -> `script_js`

Because `Host.html.pdfa`, `pdfh`, and `pd` natively support `&&` selectors (`Text`, `Html`, attributes), translating `drpy` rules into clean async `LiveDeckVod` functions requires minimal code with zero black-box runtime overhead.

## 3. Declarative MacCMS V10, T4, AngelLive & `danmu_api`

- TVBox `type: 0/1` -> `"driver": "cms"`, `"capabilities": ["vod"]`
- TVBox `type: 4` -> `"driver": "t4"`, `"capabilities": ["vod"]`
- AngelLive `.zip` & `plugins.json` -> Directly supported; JSON backups import cleanly in **Settings → Backup & Sync**
- `danmu_api` / DandanPlay -> `"driver": "http_api"`, `"capabilities": ["danmaku"]`

## 4. Eight Key Pitfalls to Check

1. CamelCase fields: `vodId`, `title`, `poster`, `remark`, `playData`.
2. `Host.http` `timeout` is **seconds**; manifest `network.timeoutMs` is **milliseconds**.
3. `RelayMode` accepts `"auto" | "always" | "off"` (never `"never"`).
4. Proxy URLs use `livedeck-proxy://` (never `plugin_proxy://`).
5. Search runs concurrently with a 5s per-source budget; batch multi-endpoint calls via `Host.http.batch()`.
6. Do not manually duplicate searches for Traditional Chinese; LiveDeck handles it automatically.
7. Set `responseType: "base64"` or `"bytes"` for binary keys, images, and TS segments.
8. SSRF blocks loopback/LAN hosts by default unless enabled per manifest.
