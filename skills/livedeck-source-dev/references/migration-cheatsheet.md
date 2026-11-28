# Legacy Ecosystem Migration Cheatsheet

Quick reference for porting existing community media sources into `livedeck.manifest/v1` and QuickJS plugins.

## 1. Python Spider (TVBox / FongMi) -> `script_js`

| Legacy Python / PySpider | LiveDeck QuickJS Replacement |
| :--- | :--- |
| `requests.get(url, headers=h, timeout=8)` | `await Host.http.get(url, { headers: h, timeout: 8 })` |
| `self.fetch(url).json()` | `(await Host.http.get(url)).json()` |
| `pq(html)` / `BeautifulSoup(html, "lxml")` | `Host.html.selectAll(html, sel)` / `Host.html.text(...)` / `Host.html.attr(...)` |
| `base64.b64decode(s)` | `Host.crypto.base64Decode(s)` (or `base64DecodeBytes`) |
| `Crypto.Cipher.AES` (CBC/ECB) | `Host.crypto.aesDecrypt({ data, key, iv, mode: "cbc", padding: "pkcs7" })` |
| `hashlib.md5` / `hmac.new` | `Host.crypto.md5(...)` / `Host.crypto.hmac("sha256", key, data)` |
| `homeContent(filter)` | `LiveDeckVod.home({ config })` -> `{ categories, featured }` |
| `categoryContent(tid, pg, filter, extend)` | `LiveDeckVod.category({ categoryId, page, filters, config })` -> `{ items, page, hasMore }` |
| `detailContent(ids)` (`vod_play_from` + `$$$`) | `LiveDeckVod.detail({ vodId, config })` + `Host.text.parseDelimitedSources(from, url)` |
| `searchContent(key, quick, pg)` | `LiveDeckVod.search({ keyword, page, config })` |
| `playerContent(flag, id, vipFlags)` | `LiveDeckVod.play({ vodId, sourceId, episodeId, playData, config })` |
| `localProxy(params)` (`http://127.0.0.1:.../proxy?...`) | Return `"livedeck-proxy://..."` in `play()` + implement `LiveDeckVod.proxy({ path, query, params, headers, config })` |

### Before (Python) -> After (LiveDeck QuickJS)
```python
# Before (Python)
def detailContent(self, ids):
    r = requests.get(f"{self.host}/api.php/provide/vod?ac=detail&ids={ids[0]}").json()
    return {"list": [r["list"][0]]}
```
```javascript
// After (LiveDeck QuickJS — or skip JS completely and use driver: "cms"!)
async detail({ vodId, config }) {
  const res = await Host.http.get(config.baseUrl + "/api.php/provide/vod?ac=detail&ids=" + encodeURIComponent(vodId));
  const v = res.json().list && res.json().list[0];
  if (!v) Host.raise("NOT_FOUND", "Missing VOD " + vodId);
  return {
    vodId: String(v.vod_id),
    title: v.vod_name,
    poster: v.vod_pic,
    synopsis: v.vod_content || "",
    sources: Host.text.parseDelimitedSources(v.vod_play_from || "", v.vod_play_url || "")
  };
}
```

### 1.5 Java / `.jar` Spider (`csp_*` TVBox JAR) -> `cms` / `t4` / `script_js`

LiveDeck does **not** execute JVM bytecode or Android `.jar` spiders:

1. Check if the JAR only wraps a standard MacCMS JSON/XML or T4 endpoint — if so, drop the JAR and use declarative `driver: "cms"` or `driver: "t4"` directly.
2. Otherwise decompile `com.github.catvod.spider.<Name>` (e.g. with **JADX** or **CFR**), extract endpoints, headers, CSS/regex selectors, and cipher keys, then port the 5 spider methods (`homeContent`, `categoryContent`, `detailContent`, `searchContent`, `playerContent`, plus optional `localProxy`) to `LiveDeckVod`:
   - `OkHttp` / `HttpURLConnection` -> `await Host.http.get/post/request`
   - `Jsoup` -> `Host.html.selectAll` / `selectText` / `selectAttr` (or `pdfa`/`pdfh`/`pd`)
   - `javax.crypto.Cipher` / `MessageDigest` -> `Host.crypto.aesDecrypt` / `rsaPublicDecrypt` / `md5` / `hmac`

---

## 2. `drpy` / `drpy2` Rule Object -> `script_js` or `cms`

| `drpy` Field | LiveDeck Strategy |
| :--- | :--- |
| Standard MacCMS `drpy` with `/api.php/provide/vod` | Prefer native `driver: "cms"` + `adRules` (zero JS!) |
| `class_name` + `class_url` | Return `categories: [{ id, name, filters }]` in `home({ config })` |
| `pdfh(html, ".a&&href")` / `pdfa(html, ".item")` / `pd(...)` | Built-in! Use `Host.html.pdfh`, `Host.html.pdfa`, `Host.html.pd` directly |
| `HOST` + `headers` | Pass via `item.config` and `item.network.headers` |
| `sniffer: 1` / `parse_url` | Return `{ url, parse: 1 }` and register `resolvers[]` in manifest |

---

## 3. TVBox Config JSON (`sites`, `lives`, `ads`, `parses`) -> `livedeck.manifest/v1`

| TVBox JSON Key | LiveDeck `livedeck.manifest/v1` Field |
| :--- | :--- |
| `sites[].type == 0` / `1` (CMS XML / JSON) | `item.driver = "cms"`, `item.source.url = api` |
| `sites[].type == 4` (Remote T4) | `item.driver = "t4"`, `item.source.url = api` |
| `sites[].type == 3` (`csp_*` `.jar` / Python / JS spider) | Prefer `cms`/`t4` if wrapping standard API; otherwise port to QuickJS -> `item.driver = "script_js"` |
| `sites[].searchable` / `quickSearch` / `filterable` | `item.vod: { searchable, quickSearch, filterable }` |
| `parses[]` (WebView / JSON sniffers) | Root `resolvers[]` + link via `item.vod.resolverIds` |
| `ads` host list / `#EXT-X-DISCONTINUITY` rules | Root `adRules[]` (`hosts`, `stripDiscontinuity`, `segmentUrlRegex`, `maxSuspectSegmentSec`) |
| `lives[]` M3U/M3U8 URLs | `item.driver = "playlist"`, `item.capabilities = ["live"]`, `item.source.url` |

---

## 4. AngelLive / SimpleLive / `danmu_api` -> LiveDeck

| Legacy Platform | Migration Path |
| :--- | :--- |
| **AngelLive ZIP / `plugins.json`** | Compatible directly via `driver: "angellive_zip"` / `plugins.json` subscription |
| **SimpleLive Dart (`Site` class)** | Port the 9 `LiveParsePlugin` methods (`getHomeFeed`, `getCategories`, `getRooms`, `search`, `getRoomDetail`, `getPlayback`, `getLiveState`, `resolveShare`, `getDanmaku`) using `Host.http` + `Host.crypto`; port WS frame decoder to `plugin_js_v1` + `Host.runtime.inflateZlib` |
| **Node / Workers `danmu_api`** | Register as `driver: "http_api"`, `capabilities: ["danmaku"]`, `danmaku: { protocol: "danmu_api", format: "dandanplay_json" }` and link via `vod.danmakuIds` |

---

## 5. Top 8 Migration Mistakes to Avoid

1. Calling `fetch()` — QuickJS has no `fetch()`; use `await Host.http.get/post/request` and read `res.bodyText` / `res.json()`.
2. Passing milliseconds to `Host.http.get(..., { timeout: 8000 })` -> hangs 8000s (~2.2h); always pass **seconds** (`timeout: 8`)!
3. Using `"relay": "never"` -> valid values are only `"auto" | "always" | "off"`.
4. Returning `"plugin_proxy://..."` instead of `"livedeck-proxy://..."`.
5. Forgetting `"local_proxy"` in `requiredPermissions` when `play()` returns `livedeck-proxy://`.
6. Naming an AngelLive plugin `pluginId: "playlist:..."` (reserved exclusively for IPTV).
7. Importing Node libraries (`crypto-js`, `cheerio`, `axios`) when Rust `Host.crypto` and `Host.html` are built in natively inside 32 MB heap.
8. Expecting `insecureTls: true` in remote manifests to skip TLS checks silently (blocked without explicit user opt-in).
