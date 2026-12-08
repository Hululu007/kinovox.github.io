---
title: Migration Playbooks
description: Port Python spiders (.py), CatVodOpen / CatPawOpen JS, XPTV JS, Java/JAR, drpy rules, MacCMS, T4, AngelLive, SimpleLive, and danmu_api endpoints to Kinovox.
---

## 1. Python Spider (`.py`: CatVod / TVBox / FongMi) -> `KinovoxVod`

| Legacy Python Spider (`.py`) | Kinovox `KinovoxVod` / `Host` | Notes |
| :--- | :--- | :--- |
| `homeContent(filter)` | `home({ config })` | Returns `{ categories, featured }` |
| `categoryContent(tid, pg, filter, extend)` | `category({ categoryId, page, filters, config })` | Returns `{ items, page, hasMore }` |
| `searchContent(key, quick, pg)` | `search({ keyword, page, config })` | 5s per-source budget; page 1 auto-retries Traditional Chinese |
| `detailContent(ids)` | `detail({ vodId, config })` | Returns single detail object; use `Host.text.parseDelimitedSources` |
| `playerContent(flag, id, vipFlags)` | `play({ vodId, sourceId, episodeId, playData, config })` | Returns `{ streams, subtitles?, skip?, danmakuTracks? }` |
| `localProxy(params)` / `self.getProxyUrl()` | `proxy({ path, query, params, headers, config })` | Triggered by **`kinovox-proxy://<path>?...`** URLs |
| `vod_id / vod_name / vod_pic / vod_remarks` | `vodId / title / poster / remark` | CamelCase fields |
| `requests` / `aiohttp` / `self.fetch` / `self.post` | `await Host.http.get / post / request / batch` | `timeout` option is in **seconds** |
| `requests.Session()` | Pass `cookieJar: true` on `Host.http.request`, or read `set-cookie` into `Host.cache` / `Host.storage` | Pass session headers explicitly when not using `cookieJar` |
| `BeautifulSoup` / `pyquery` / `lxml` | `Host.html.selectAll / xpath / pdfa / pdfh / pd` | Built-in native scrapers |
| `re.search` / `json.loads` | `RegExp` / `Host.text.between` / `Host.text.extractJson` | Built-in JSON extraction helpers |
| `pycryptodome` / `CryptoJS` | `Host.crypto.aesDecrypt / rsaPublicDecrypt / hmac` | Native Rust crypto |
| `gzip` / `gbk` / `opencc` | `Host.codec.gzipDecompress / decodeText / Host.text.s2t` | Built-in codecs & s2t |
| Cloud-drive `.py` spiders (Quark / UC / 115 / Ali) | [`Host.cloud` + `auth.slots`](/docs/cloud-drive/) | Set `playback.relay: "always"` |

### Java / `.jar` Spiders (`csp_*` TVBox JAR) -> `cms` / `t4` / `script_js`

Kinovox runs a sandboxed **QuickJS** engine and does **not** execute JVM bytecode or Android `.jar` files:

1. Check first whether the JAR merely wraps a standard MacCMS (`/api.php/provide/vod`) or T4 service — if so, drop the JAR and use declarative `driver: "cms"` or `driver: "t4"`.
2. Otherwise, decompile `com.github.catvod.spider.<Name>` (e.g. with **JADX** or **CFR**) to extract endpoints, headers, selectors, and cipher keys, then port the spider methods to `KinovoxVod` (`OkHttp` -> `Host.http`, `Jsoup` -> `Host.html`, `javax.crypto` -> `Host.crypto`).

## 2. CatVodOpen / CatPawOpen JS & XPTV JS -> `script_js`

> If a CatPawOpen source is already hosted as an HTTP T4 service, use `"driver": "t4"` directly with zero JS porting. Pure local CatVodOpen/CatPawOpen JS (`index.js`) maps cleanly onto QuickJS without rewriting the language:

| CatVodOpen / CatPawOpen JS | Kinovox `KinovoxVod` / `Host` | Notes |
| :--- | :--- | :--- |
| `__jsEvalReturn()` -> `{ init, home, homeVod, category, detail, play, search }` | `globalThis.KinovoxVod` (or `module.exports`) | Pass a single options object and return **plain objects** (no `JSON.stringify`) |
| `init(cfg)` (`cfg.ext`) | `p.config` (manifest `item.config`) | Read config per call |
| `home(filter)` + `homeVod()` | `home({ config })` -> `{ categories, featured }` | Merged into one hook |
| `req(url, { method, headers, data, postType, buffer })` | `await Host.http.request / get / post` | `buffer: 2` -> `responseType: "base64"` |
| `import 'assets://js/lib/cat.js'` / `load(html)` (cheerio) | Remove external imports -> `Host.html.*` | `selectAll / selectText / selectAttr / xpath / pdfa / pdfh / pd` |
| `CryptoJS` / `jsencrypt` | `Host.crypto.*` | Native Rust AES, DES, RSA, MD5, HMAC |
| `local.get / set` | `Host.storage.get/set` or `Host.cache.get/set` | Persistent storage requires `"storage"` permission |
| Cloud-drive share JS | `Host.cloud` + `auth.slots` + `playback.relay: "always"` | See [Cloud-Drive Sources Guide](/docs/cloud-drive/) |

```js
// After (CatVodOpen / CatPawOpen JS -> Kinovox `script_js`)
(function () {
  const hostOf = (config) => (config && config.host) || "https://cat.example.com";

  globalThis.KinovoxVod = {
    async home({ config }) {
      const host = hostOf(config);
      const html = (await Host.http.get(host + "/")).bodyText;
      return {
        categories: [{ id: "1", name: "Movies" }],
        featured: Host.html.selectAll(html, ".module-item").map((el) => ({
          vodId: Host.html.selectAttr(el.html, "a", "href"),
          title: Host.html.selectAttr(el.html, "a", "title"),
          poster: Host.html.pd(el.html, "img&&data-original", host),
          remark: Host.html.selectText(el.html, ".module-item-note"),
        })),
      };
    },
    async detail({ vodId, config }) {
      const html = (await Host.http.get(Host.text.resolveUrl(hostOf(config), vodId))).bodyText;
      const playFrom = Host.html.selectTexts(html, ".module-tab-item span").join("$$$");
      const playUrl = Host.html
        .selectAll(html, ".module-play-list")
        .map((g) => Host.html.selectAll(g.html, "a").map((a) => `${a.text}$${a.attrs.href || ""}`).join("#"))
        .join("$$$");
      return { vodId, title: Host.html.selectText(html, "h1"), sources: Host.text.parseDelimitedSources(playFrom, playUrl) };
    },
  };
})();
```

**XPTV JS quick mapping**: map `getConfig()` categories -> `home().categories`, `getCards(ext)` -> `category({ categoryId, page })`, `getTracks(ext)` -> `detail({ vodId })`, `getPlayinfo(ext)` -> `play({ playData })`, `search(ext)` -> `search({ keyword, page })`, `$fetch` -> `Host.http`, and return plain JS objects instead of `jsonify(...)`.

## 3. `drpy` / `drpy2` Rules -> `script_js`

Because `Host.html.pdfa`, `pdfh`, and `pd` natively support `&&` selectors (`Text`, `Html`, attributes), translating `drpy` rules into clean async `KinovoxVod` functions requires minimal code with zero black-box runtime overhead.

## 4. Declarative MacCMS V10, T4, AngelLive & `danmu_api`

- TVBox `type: 0/1` -> `"driver": "cms"`, `"capabilities": ["vod"]`
- TVBox `type: 4` -> `"driver": "t4"`, `"capabilities": ["vod"]`
- AngelLive `.zip` & `plugins.json` -> Directly supported; JSON backups import cleanly in **Settings → Backup & Sync**
- `danmu_api` / DandanPlay -> `"driver": "http_api"`, `"capabilities": ["danmaku"]`

## 5. Eight Key Pitfalls to Check

1. CamelCase fields: `vodId`, `title`, `poster`, `remark`, `playData`.
2. `Host.http` `timeout` is **seconds**; manifest `network.timeoutMs` is **milliseconds**.
3. `RelayMode` accepts `"auto" | "always" | "off"` (never `"never"`).
4. Proxy URLs use `kinovox-proxy://` (never `plugin_proxy://`).
5. Search runs concurrently with a 5s per-source budget; batch multi-endpoint calls via `Host.http.batch()`.
6. Do not manually duplicate searches for Traditional Chinese; Kinovox handles it automatically.
7. Set `responseType: "base64"` or `"bytes"` for binary keys, images, and TS segments.
8. SSRF blocks loopback/LAN hosts by default unless enabled per manifest.
