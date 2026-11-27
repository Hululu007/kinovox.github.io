# Legacy Ecosystem Migration Cheatsheet

Quick reference for porting existing community media sources into `livedeck.manifest/v1` and QuickJS plugins.

## 1. Python Spider (TVBox / FongMi) -> `script_js`

| Legacy Python / PySpider | LiveDeck QuickJS Replacement |
| :--- | :--- |
| `requests.get(url, headers=h, timeout=8)` | `Host.http.get(url, { headers: h, timeout: 8 })` |
| `self.fetch(url).json()` | `JSON.parse(Host.http.get(url).text)` |
| `pq(html)` / `BeautifulSoup(html, "lxml")` | `Host.html.queryAll(html, sel)` / `.text()` / `.attr()` |
| `base64.b64decode(s)` | `Host.codec.base64Decode(s)` (or `base64DecodeBytes`) |
| `Crypto.Cipher.AES` (CBC/ECB) | `Host.crypto.aesCbcDecryptBase64(...)` / `aesEcbDecryptBase64(...)` |
| `hashlib.md5` / `hmac.new` | `Host.crypto.md5Hex(...)` / `Host.crypto.hmacSha256Hex(...)` |
| `homeContent(filter)` | `LiveDeckVod.home(ctx)` |
| `categoryContent(tid, pg, filter, extend)` | `LiveDeckVod.category(ctx, tid, pg, extend)` |
| `detailContent(ids)` (`vod_play_from` + `$$$`) | `LiveDeckVod.detail(ctx, vodId)` + `Host.text.parseDelimitedSources(from, url)` |
| `searchContent(key, quick, pg)` | `LiveDeckVod.search(ctx, key, pg, quick)` |
| `playerContent(flag, id, vipFlags)` | `LiveDeckVod.play(ctx, flag, id, vipFlags)` |
| `localProxy(params)` (`http://127.0.0.1:.../proxy?...`) | Return `"livedeck-proxy://..."` in `play()` + implement `LiveDeckVod.proxy(ctx, path, params)` |

### Before (Python) -> After (LiveDeck QuickJS)
```python
# Before (Python)
def detailContent(self, ids):
    r = requests.get(f"{self.host}/api.php/provide/vod?ac=detail&ids={ids[0]}").json()
    v = r["list"][0]
    return {"list": [v]}
```
```javascript
// After (LiveDeck QuickJS, or skip JS completely and use driver: "cms"!)
detail: function (ctx, vodId) {
  var r = JSON.parse(Host.http.get(ctx.baseUrl + "/api.php/provide/vod?ac=detail&ids=" + encodeURIComponent(vodId)).text);
  var v = r.list && r.list[0];
  if (!v) Host.raise("NOT_FOUND", "Missing VOD " + vodId);
  return {
    vodId: String(v.vod_id),
    title: v.vod_name,
    pic: v.vod_pic,
    content: Host.text.cleanHtml(v.vod_content || ""),
    playSources: Host.text.parseDelimitedSources(v.vod_play_from || "", v.vod_play_url || "")
  };
}
```

---

## 2. `drpy` / `drpy2` Rule Object -> `script_js` or `cms`

| `drpy` Field | LiveDeck Strategy |
| :--- | :--- |
| Standard MacCMS `drpy` with `模板: "mxone5"` / `/api.php/provide/vod` | Prefer native `driver: "cms"` + `adRules` (zero JS!) |
| `class_name` + `class_url` (`电影&电视剧` / `1&2`) | Return `categories: [{ id: "1", name: "电影" }, ...]` in `home(ctx)` |
| `filter_url` & `filter` dict | Map into `filters: { "1": [{ key, name, options }] }` and interpolate inside `category(ctx, tid, page, filters)` |
| `pdfh(html, ".a&&href")` / `pdfa(html, ".item")` | `Host.html.attr(html, ".a", "href")` / `Host.html.queryAll(html, ".item")` |
| `pd(html, ".img&&data-src", HOST)` | `Host.html.attr(html, ".img", "data-src")` + prepend `ctx.baseUrl` |
| `HOST` + `headers` | Read from `ctx.baseUrl` and `ctx.headers` |
| `sniffer: 1` / `parse_url` | Return `{ url, parse: 1 }` and register `resolvers[]` in manifest |

---

## 3. TVBox Config JSON (`sites`, `lives`, `ads`, `parses`) -> `livedeck.manifest/v1`

| TVBox JSON Key | LiveDeck `livedeck.manifest/v1` Field |
| :--- | :--- |
| `sites[].type == 0` / `1` (CMS XML / JSON) | `item.driver = "cms"`, `item.source.url = api` |
| `sites[].type == 4` (Remote T4) | `item.driver = "t4"`, `item.source.url = api` |
| `sites[].type == 3` (`csp_*` / JS spider) | Rewrite spider to QuickJS -> `item.driver = "script_js"` |
| `sites[].searchable` / `quickSearch` / `filterable` | `item.vod: { searchable, quickSearch, filterable }` |
| `parses[]` (WebView / JSON sniffers) | Root `resolvers[]` + link via `item.vod.resolverIds` |
| `ads` host list / `#EXT-X-DISCONTINUITY` rules | Root `adRules[]` (`hosts`, `stripDiscontinuity`, `segmentUrlRegex`, `maxSuspectSegmentSec`) |
| `lives[]` M3U/TXT URLs & EPG | `item.driver = "playlist"`, `item.source.url`, `item.live.epgUrl` |

---

## 4. SimpleLive / Dart / AngelLive -> `angellive_zip`

| Legacy Platform | Migration Path |
| :--- | :--- |
| **AngelLive ZIP / `plugins.json`** | Drop directly into `driver: "angellive_zip"` with `"zip"` format; ensure `manifest.json` exists at ZIP root |
| **SimpleLive Dart (`Site` class)** | Port the 9 `LiveParsePlugin` methods (`getCategories`, `getRecommendRooms`, `getCategoryRooms`, `searchRooms`, `searchAnchors`, `getRoomDetail`, `getPlayQualities`, `getPlayUrls`, `getDanmakuArgs`) to synchronous QuickJS using `Host.http` + `Host.crypto`; port WS binary decoder to `plugin_js_v1` + `Host.runtime.inflateZlib` |
| **Node / Workers `danmu_api`** | Register as `driver: "http_api"`, `capabilities: ["danmaku"]`, `danmaku: { protocol: "danmu_api", format: "dandanplay_json" }` and link via `vod.danmakuIds` |

---

## 5. Top 8 Migration Mistakes to Avoid

1. Using `async function home()` / `fetch()` — QuickJS hooks are **synchronous** and have no `fetch()`.
2. Passing milliseconds to `Host.http.get(..., { timeout: 8000 })` -> hangs 8000 seconds (~2.2h); always pass **seconds** (`timeout: 8`)!
3. Using `"relay": "never"` -> valid values are only `"auto" | "always" | "off"`.
4. Returning `"plugin_proxy://..."` instead of `"livedeck-proxy://..."`.
5. Forgetting `"local_proxy"` in `requiredPermissions` when `play()` returns `livedeck-proxy://`.
6. Naming an AngelLive plugin `playlist:...` (reserved exclusively for IPTV items).
7. Importing Node libraries (`crypto-js`, `cheerio`, `axios`) when Rust `Host.crypto` and `Host.html` are built in at native speed inside 32 MB heap.
8. Expecting `insecureTls: true` in remote manifests to skip TLS checks silently (blocked without user opt-in).
