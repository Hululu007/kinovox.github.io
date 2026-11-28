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

### Complete Before (Python Spider) -> After (LiveDeck QuickJS)

```python
# Before (Python Spider)
class Spider(BaseSpider):
    host = "https://site.example.com"

    def homeContent(self, filter):
        html = self.fetch(self.host + "/").text
        cards = self.pdfa(html, ".module-items .module-item")
        videos = [{
            "vod_id": self.pdfh(c, "a&&href"),
            "vod_name": self.pdfh(c, "a&&title"),
            "vod_pic": self.pd(c, "img&&data-original", self.host),
            "vod_remarks": self.pdfh(c, ".module-item-note&&Text")
        } for c in cards]
        return {"class": [{"type_id": "1", "type_name": "Movies"}], "list": videos}

    def detailContent(self, ids):
        html = self.fetch(self.host + ids[0]).text
        cipher = re.search(r'var raw_urls="([^"]+)";', html).group(1)
        plain_urls = aes_cbc_decrypt(cipher, "1234567890123456", "6543210987654321")
        play_from = "$$$".join(pq(html)(".module-tab-item span").texts())
        return {"list": [{"vod_name": self.pdfh(html, "h1&&Text"), "vod_play_from": play_from, "vod_play_url": plain_urls}]}
```

```js
// After (LiveDeck QuickJS: all 5 core methods)
/// <reference path="../assets/livedeck-sdk.d.ts" />
(function () {
  const HOST = "https://site.example.com";

  globalThis.LiveDeckVod = {
    async home() {
      const r = await Host.http.get(HOST + "/");
      const cards = Host.html.pdfa(r.bodyText, ".module-items .module-item");
      return {
        categories: [{ id: "1", name: "Movies" }, { id: "2", name: "Series" }],
        featured: cards.map((card) => ({
          vodId: Host.html.pdfh(card, "a&&href"),
          title: Host.html.pdfh(card, "a&&title"),
          poster: Host.html.pd(card, "img&&data-original", HOST),
          remark: Host.html.pdfh(card, ".module-item-note&&Text"),
        })),
      };
    },

    async category({ categoryId, page }) {
      const r = await Host.http.get(`${HOST}/vodtype/${encodeURIComponent(categoryId)}-${Number(page || 1)}.html`);
      const items = Host.html.pdfa(r.bodyText, ".module-item").map((card) => ({
        vodId: Host.html.pdfh(card, "a&&href"),
        title: Host.html.pdfh(card, "a&&title"),
        poster: Host.html.pd(card, "img&&data-original", HOST),
      }));
      return { items, page: Number(page || 1), hasMore: items.length >= 16 };
    },

    async search({ keyword, page }) {
      const r = await Host.http.get(HOST + "/vodsearch/-------------.html", {
        params: { wd: String(keyword || ""), page: String(page || 1) },
      });
      const items = Host.html.pdfa(r.bodyText, ".module-search-item").map((c) => ({
        vodId: Host.html.pdfh(c, "a&&href"),
        title: Host.html.pdfh(c, "h3&&Text"),
        poster: Host.html.pd(c, "img&&data-original", HOST),
      }));
      return { items, page: Number(page || 1), hasMore: false };
    },

    async detail({ vodId }) {
      const r = await Host.http.get(Host.text.resolveUrl(HOST, vodId));
      const cipher = Host.text.between(r.bodyText, 'var raw_urls="', '";') || "";
      const plainUrls = Host.crypto.aesDecrypt({
        data: cipher,
        dataEncoding: "base64",
        key: "1234567890123456",
        iv: "6543210987654321",
        mode: "cbc",
        padding: "pkcs7",
        outputEncoding: "utf8",
      });
      const playFrom = Host.html.selectTexts(r.bodyText, ".module-tab-item span").join("$$$");
      return {
        vodId,
        title: Host.html.pdfh(r.bodyText, "h1&&Text"),
        synopsis: Host.html.pdfh(r.bodyText, ".show-desc&&Text"),
        sources: Host.text.parseDelimitedSources(playFrom, plainUrls),
      };
    },

    async play({ playData }) {
      const html = (await Host.http.get(Host.text.resolveUrl(HOST, playData))).bodyText;
      const player = JSON.parse(Host.text.extractJson(html, "var player_aaaa=") || "{}");
      return {
        streams: [{ label: "Default", url: player.url, headers: { Referer: HOST + "/" } }],
      };
    },
  };
})();
```

### 1.5 Java / `.jar` Spider (`csp_*` TVBox JAR) -> `cms` / `t4` / `script_js`

LiveDeck does **not** execute JVM bytecode or Android `.jar` spiders:

1. Check if the JAR only wraps a standard MacCMS JSON/XML or T4 endpoint — if so, drop the JAR and use declarative `driver: "cms"` or `driver: "t4"` directly.
2. Otherwise decompile `com.github.catvod.spider.<Name>` (e.g. with **JADX** or **CFR**), extract endpoints, headers, CSS/regex selectors, and cipher keys, then port the 5 spider methods (`homeContent`, `categoryContent`, `detailContent`, `searchContent`, `playerContent`, plus optional `localProxy`) to `LiveDeckVod`:
   - `OkHttp` / `HttpURLConnection` -> `await Host.http.get/post/request`
   - `Jsoup` -> `Host.html.selectAll` / `selectText` / `selectAttr` (or `pdfa`/`pdfh`/`pd`)
   - `javax.crypto.Cipher` / `MessageDigest` -> `Host.crypto.aesDecrypt` / `rsaPublicDecrypt` / `md5` / `hmac`

```js
// Decompiled Java Spider (`OkHttp` + `Jsoup` + AES) -> LiveDeck `LiveDeckVod.play()`
async play({ playData, config }) {
  const res = await Host.http.get(config.apiHost + "/api/play", {
    params: { id: playData },
    headers: { "X-Client": "android", "User-Agent": "okhttp/4.12.0" },
    timeout: 10
  });
  const enc = res.json().data;
  const playUrl = Host.crypto.aesDecrypt({
    data: enc, dataEncoding: "base64",
    key: config.aesKey, iv: config.aesIv,
    mode: "cbc", padding: "pkcs7", outputEncoding: "utf8"
  });
  return { streams: [{ label: "Default", url: playUrl }] };
}
```

---

## 2. `drpy` / `drpy2` Rule Object -> `script_js` or `cms`

| `drpy` Field | LiveDeck Strategy |
| :--- | :--- |
| Standard MacCMS `drpy` with `/api.php/provide/vod` | Prefer native `driver: "cms"` + `adRules` (zero JS!) |
| `class_name` + `class_url` | Return `categories: [{ id, name, filters }]` in `home({ config })` |
| `pdfh(html, ".a&&href")` / `pdfa(html, ".item")` / `pd(...)` | Built-in! Use `Host.html.pdfh`, `Host.html.pdfa`, `Host.html.pd` directly |
| `HOST` + `headers` | Pass via `item.config` and `item.network.headers` |
| `sniffer: 1` / `parse_url` | Return `{ url, parse: 1 }` and register `resolvers[]` in manifest |

```js
// Original drpy rule: '.stui-vodlist li;a&&title;a&&data-original;.pic-text&&Text;a&&href'
async function home() {
  const html = (await Host.http.get("https://drpy.example.com/")).bodyText;
  return {
    categories: [{ id: "1", name: "Movies" }, { id: "2", name: "Series" }],
    featured: Host.html.pdfa(html, ".stui-vodlist li").map((row) => ({
      title: Host.html.pdfh(row, "a&&title"),
      poster: Host.html.pd(row, "a&&data-original", "https://drpy.example.com"),
      remark: Host.html.pdfh(row, ".pic-text&&Text"),
      vodId: Host.html.pdfh(row, "a&&href"),
    })),
  };
}
```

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

```json
{
  "$schema": "https://livedeck-app.github.io/schemas/livedeck.manifest.v1.schema.json",
  "schema": "livedeck.manifest/v1",
  "id": "tvbox-migrated-pack",
  "name": "Migrated TVBox Pack",
  "adRules": [
    { "id": "strip-ads", "hosts": ["ad.example.net"], "stripDiscontinuity": true, "maxSuspectSegmentSec": 6.5 }
  ],
  "items": [
    {
      "id": "cms-1",
      "name": "MacCMS Site",
      "driver": "cms",
      "capabilities": ["vod"],
      "source": { "url": "https://cms.example.com/api.php/provide/vod/" },
      "vod": { "searchable": true, "quickSearch": true, "filterable": true, "adRuleIds": ["strip-ads"] }
    },
    {
      "id": "t4-1",
      "name": "Remote T4",
      "driver": "t4",
      "capabilities": ["vod"],
      "source": { "url": "https://t4.example.com/vod" },
      "vod": { "searchable": true, "filterable": true }
    },
    {
      "id": "iptv-1",
      "name": "Live TV",
      "driver": "playlist",
      "capabilities": ["live"],
      "source": { "url": "https://tv.example.com/channels.m3u", "format": "auto" }
    }
  ]
}
```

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
