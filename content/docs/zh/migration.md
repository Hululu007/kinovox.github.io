---
title: 从其他生态迁移到 Kinovox 实战指南
description: 详尽对照表与前后代码实例：将 Python Spider (.py)、CatVodOpen / CatPawOpen 猫源 JS、XPTV JS、Java/JAR、drpy/drpy2、苹果 CMS、T4、AngelLive、SimpleLive 与 danmu_api 迁移至 Kinovox。
---

Kinovox 对主流开源播放器扩展生态做了系统化兼容和抽象映射，大多数站点与爬虫都能在数分钟内平滑迁移。

## 一、Python Spider（`.py`：CatVod / TVBox / FongMi）→ `script_js`

### 1.1 方法与返回字段对照表

| TVBox / Python Spider (`.py`) | Kinovox `KinovoxVod` | 细节差异说明 |
| :--- | :--- | :--- |
| `homeContent(filter)` | `home({ config })` | 返回 `{ categories, featured }`；各分类筛选项放在 `category.filters` |
| `categoryContent(tid, pg, filter, extend)` | `category({ categoryId, page, filters, config })` | 返回 `{ items, page, totalPages?, hasMore }`；`filters` 即 `extend` 字典 |
| `searchContent(key, quick, pg)` | `search({ keyword, page, config })` | 单源搜索预算 **5 秒**；第 1 页搜索为空时宿主自动转繁体再试 |
| `detailContent(ids)` | `detail({ vodId, config })` | 直接返回单个详情对象（而非 `[item]` 数组） |
| `playerContent(flag, id, vipFlags)` | `play({ vodId, sourceId, episodeId, playData, config })` | 返回 `{ streams, subtitles?, audioTracks?, skip?, danmakuTracks? }` |
| `localProxy(params)` / `self.getProxyUrl()` | `proxy({ path, query, params, headers, config })` | 在 `play()` 中返回 **`kinovox-proxy://<path>?...`** 触发 |
| `vod_id / vod_name / vod_pic / vod_remarks` | `vodId / title / poster / remark` | 统一采用小驼峰；剧集推荐准确填写 `episodeNumber` 以便对齐弹幕 |
| `vod_content / vod_actor / vod_director` | `synopsis / actors[] / directors[]` | 演员与导演拆分为字符串数组 |
| `vod_play_from` + `vod_play_url` | `Host.text.parseDelimitedSources(from, url)` | 一行转为标准 `sources[]`（`js_driver` 也容错兼容直接返回这两个字段） |

### 1.2 常见依赖库与 `.py` 模式替换表

| Python 常见写法 / 依赖库 | Kinovox QuickJS 原生桥接 |
| :--- | :--- |
| `requests` / `aiohttp` / `self.fetch` / `self.post` | `await Host.http.get / post / head / request / batch` |
| `requests.Session()`（维持 Cookie / Token） | 开启 `Host.http` 请求参数 `cookieJar: true`，或从响应读取 `set-cookie` 并缓存到 `Host.cache` / `Host.storage` |
| `BeautifulSoup` / `lxml` / `pyquery` / `xpath` | `Host.html.selectAll / selectTexts / xpath / pdfa / pdfh / pd` |
| `re.search` / JSON 提取 / `json.loads` | 原生 `RegExp`、`Host.text.between`、`Host.text.extractJson`、`JSON.parse` |
| `xml.etree` / `xmltodict` | `Host.xml.selectAll / xpath / toJson` |
| `pycryptodome` / `CryptoJS` (AES/DES/RSA/RC4) | `Host.crypto.aesDecrypt / aesEncrypt / desDecrypt / rsaPublicDecrypt / rc4` |
| `hashlib` / `hmac` / `base64` | `Host.crypto.md5 / sha1 / sha256 / sha512 / hmac / base64* / hex*` |
| `gzip` / `zlib` / `gbk` / `urllib.parse` | `Host.codec.gzipDecompress / zlibDecompress / decodeText / urlEncode` |
| `opencc` 简繁转换 | `Host.text.s2t(str)` / `Host.text.t2s(str)` |
| 网盘解析类 `.py`（夸克 / UC / 阿里 / 115 等） | 直接使用内置 [`Host.cloud` + `auth.slots`](/docs/cloud-drive/)（配 `playback.relay: "always"`） |

### 1.3 前后迁移完整代码对比

**迁移前（Python Spider）**：

```python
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
        return {"class": [{"type_id": "1", "type_name": "电影"}], "list": videos}

    def detailContent(self, ids):
        html = self.fetch(self.host + ids[0]).text
        cipher = re.search(r'var raw_urls="([^"]+)";', html).group(1)
        plain_urls = aes_cbc_decrypt(cipher, "1234567890123456", "6543210987654321")
        play_from = "$$$".join(pq(html)(".module-tab-item span").texts())
        return {"list": [{"vod_name": self.pdfh(html, "h1&&Text"), "vod_play_from": play_from, "vod_play_url": plain_urls}]}
```

**迁移后（Kinovox `script_js`）**：

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />
(function () {
  const HOST = "https://site.example.com";

  globalThis.KinovoxVod = {
    async home() {
      const r = await Host.http.get(HOST + "/");
      const cards = Host.html.pdfa(r.bodyText, ".module-items .module-item");
      return {
        categories: [{ id: "1", name: "电影" }, { id: "2", name: "连续剧" }],
        featured: cards.map((card) => ({
          vodId: Host.html.pdfh(card, "a&&href"),
          title: Host.html.pdfh(card, "a&&title"),
          poster: Host.html.pd(card, "img&&data-original", HOST),
          remark: Host.html.pdfh(card, ".module-item-note&&Text")
        }))
      };
    },

    async category({ categoryId, page }) {
      const r = await Host.http.get(`${HOST}/vodtype/${categoryId}-${page}.html`);
      const items = Host.html.pdfa(r.bodyText, ".module-item").map((card) => ({
        vodId: Host.html.pdfh(card, "a&&href"),
        title: Host.html.pdfh(card, "a&&title"),
        poster: Host.html.pd(card, "img&&data-original", HOST)
      }));
      return { items, page, hasMore: items.length >= 16 };
    },

    async search({ keyword, page }) {
      const r = await Host.http.get(HOST + "/vodsearch/-------------.html", {
        params: { wd: keyword, page: String(page) }
      });
      const items = Host.html.pdfa(r.bodyText, ".module-search-item").map((c) => ({
        vodId: Host.html.pdfh(c, "a&&href"),
        title: Host.html.pdfh(c, "h3&&Text"),
        poster: Host.html.pd(c, "img&&data-original", HOST)
      }));
      return { items, page, hasMore: false };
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
        outputEncoding: "utf8"
      });
      const playFrom = Host.html.selectTexts(r.bodyText, ".module-tab-item span").join("$$$");
      return {
        vodId,
        title: Host.html.pdfh(r.bodyText, "h1&&Text"),
        synopsis: Host.html.pdfh(r.bodyText, ".show-desc&&Text"),
        sources: Host.text.parseDelimitedSources(playFrom, plainUrls)
      };
    },

    async play({ playData }) {
      const html = (await Host.http.get(Host.text.resolveUrl(HOST, playData))).bodyText;
      const player = JSON.parse(Host.text.extractJson(html, "var player_aaaa=") || "{}");
      return {
        streams: [{ label: "默认线路", url: player.url, headers: { Referer: HOST + "/" } }]
      };
    }
  };
})();
```

### 1.4 Java / `.jar` 爬虫（TVBox `csp_*`）迁移指引

Kinovox 仅运行内置 **QuickJS** 沙盒，**不会**加载 JVM 字节码或 Android `.jar` 文件：

1. **先确认能否零代码替代**：若该 `.jar` 只是对标准苹果 CMS（`/api.php/provide/vod`）或 T4 接口的薄封装，直接丢弃 `.jar`，在清单中改用声明式 `"driver": "cms"` 或 `"driver": "t4"`。
2. **自定义站点的迁移路径**：使用 **JADX** / **CFR** 反编译 `com.github.catvod.spider.<类名>`，提取请求接口、固定 Header、选择器和加解密密钥，按上表映射到 `KinovoxVod` 5 个核心方法（含可选 `proxy`）：
   - `OkHttp` / `HttpURLConnection` → `await Host.http.get / post / request`
   - `Jsoup` → `Host.html.selectAll / selectText / selectAttr`（或 `pdfa / pdfh / pd`）
   - `javax.crypto.Cipher` / `MessageDigest` → `Host.crypto.aesDecrypt / rsaPublicDecrypt / md5 / hmac`

---

## 二、CatVodOpen / CatPawOpen 猫源 JS（与 XPTV JS）→ `script_js`

> [!TIP]
> **先判断是否为服务端 T4**：如果某个 CatPawOpen 源已经部署为远程 HTTP T4 服务，无需迁移脚本，直接在清单写 `"driver": "t4"` 即可零代码接入。纯本地 JS 猫源（`index.js`）则是最容易迁入 Kinovox 的格式——无需更换编程语言，只需去掉 `cat.js` / `cheerio` / `CryptoJS` 等外部依赖，改用宿主内置 `Host.*` 并直接返回普通 JS 对象。

### 2.1 CatVodOpen / CatPawOpen JS 方法与宿主 API 对照

| 猫源 JS（CatVodOpen / CatPawOpen） | Kinovox `KinovoxVod` | 迁移要点 |
| :--- | :--- | :--- |
| `__jsEvalReturn()` 导出 `{ init, home, homeVod, category, detail, play, search }` | `globalThis.KinovoxVod = { home, category, search, detail, play, proxy }`（或 `module.exports`） | 方法入参改为**单个对象**；无需手动包 `JSON.stringify(...)`，直接返回对象 |
| `init(cfg)` 读取 `cfg.ext` / 站点配置 | `p.config`（来自清单 `item.config`） | 按方法按需从 `p.config` 读取配置，无需单独 `init` 生命周期 |
| `home(filter)` + `homeVod()` | `home({ config })` | 合并为一个方法，返回 `{ categories, featured }` |
| `category(tid, pg, filter, extend)` | `category({ categoryId, page, filters, config })` | 位置参数改为解构对象，返回 `{ items, page, hasMore }` |
| `detail(id)` | `detail({ vodId, config })` | 直接返回单个详情对象；可用 `Host.text.parseDelimitedSources` |
| `play(flag, id, flags)` | `play({ vodId, sourceId, episodeId, playData, config })` | 返回 `{ streams: [{ label, url, headers? }] }` |
| `search(wd, quick, pg)` | `search({ keyword, page, config })` | 返回 `{ items, page, hasMore }` |
| `req(url, { method, headers, data, postType, buffer })` | `await Host.http.request / get / post` | `buffer: 2` 改为 `responseType: "base64"`；响应文本为 `res.bodyText` / `res.json()` |
| `import 'assets://js/lib/cat.js'` / `load(html)`（cheerio） | 删除外部导入，改用 `Host.html.*` | `Host.html.selectAll / selectText / selectAttr / xpath / pdfa / pdfh / pd` |
| `CryptoJS` / `jsencrypt` | `Host.crypto.*` | `aesDecrypt`、`desDecrypt`、`rsaPublicDecrypt`、`md5`、`hmac` 等均为原生 Rust |
| `local.get(ns, key)` / `local.set(ns, key, val)` | `Host.storage.get/set` 或 `Host.cache.get/set` | 持久化用 `Host.storage`（需 `storage` 权限）；带 TTL 缓存用 `Host.cache` |
| 网盘分享解析（夸克 / 阿里 / UC / 115） | `Host.cloud` + `auth.slots` + `playback.relay: "always"` | 见 [网盘源开发指南](/docs/cloud-drive/) |

### 2.2 猫源 JS 前后迁移完整代码对比

**迁移前（CatVodOpen / CatPawOpen JS）**：

```js
import { load, _ } from 'assets://js/lib/cat.js';

let siteUrl = 'https://cat.example.com';

async function init(cfg) {
  if (cfg.ext) siteUrl = cfg.ext;
}

async function home(filter) {
  return JSON.stringify({ class: [{ type_id: '1', type_name: '电影' }] });
}

async function homeVod() {
  const res = await req(siteUrl + '/', { headers: { 'User-Agent': 'okhttp/4.12.0' } });
  const $ = load(res.content);
  const list = $('.module-item').map((_, el) => ({
    vod_id: $(el).find('a').attr('href'),
    vod_name: $(el).find('a').attr('title'),
    vod_pic: $(el).find('img').attr('data-original'),
    vod_remarks: $(el).find('.module-item-note').text().trim(),
  })).get();
  return JSON.stringify({ list });
}

async function detail(id) {
  const res = await req(siteUrl + id);
  const $ = load(res.content);
  const playFrom = $('.module-tab-item span').map((_, el) => $(el).text()).get().join('$$$');
  const playUrl = $('.module-play-list').map((_, g) =>
    $(g).find('a').map((__, a) => $(a).text() + '$' + $(a).attr('href')).get().join('#')
  ).get().join('$$$');
  return JSON.stringify({ list: [{ vod_id: id, vod_name: $('h1').text(), vod_play_from: playFrom, vod_play_url: playUrl }] });
}

export function __jsEvalReturn() {
  return { init, home, homeVod, detail };
}
```

**迁移后（Kinovox `script_js`）**：

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />
(function () {
  const DEFAULT_HOST = "https://cat.example.com";
  const hostOf = (config) => (config && config.host) || DEFAULT_HOST;

  globalThis.KinovoxVod = {
    async home({ config }) {
      const host = hostOf(config);
      const res = await Host.http.get(host + "/", { headers: { "User-Agent": "okhttp/4.12.0" } });
      const featured = Host.html.selectAll(res.bodyText, ".module-item").map((el) => ({
        vodId: Host.html.selectAttr(el.html, "a", "href"),
        title: Host.html.selectAttr(el.html, "a", "title"),
        poster: Host.html.pd(el.html, "img&&data-original", host),
        remark: Host.html.selectText(el.html, ".module-item-note"),
      }));
      return {
        categories: [{ id: "1", name: "电影" }],
        featured,
      };
    },

    async detail({ vodId, config }) {
      const host = hostOf(config);
      const html = (await Host.http.get(Host.text.resolveUrl(host, vodId))).bodyText;
      const playFrom = Host.html.selectTexts(html, ".module-tab-item span").join("$$$");
      const playUrl = Host.html
        .selectAll(html, ".module-play-list")
        .map((g) =>
          Host.html
            .selectAll(g.html, "a")
            .map((a) => `${a.text}$${a.attrs.href || ""}`)
            .join("#")
        )
        .join("$$$");
      return {
        vodId,
        title: Host.html.selectText(html, "h1"),
        sources: Host.text.parseDelimitedSources(playFrom, playUrl),
      };
    },
  };
})();
```

### 2.3 XPTV JS 源对照速查

| XPTV JS API | Kinovox 等价写法 |
| :--- | :--- |
| `getConfig()`（返回站点名与 tabs 分类） | 站点名写入清单 `item.name`，分类在 `KinovoxVod.home()` 返回 `categories` |
| `getCards(ext)`（`{ id, page }`） | `KinovoxVod.category({ categoryId, page, filters, config })` |
| `getTracks(ext)`（`{ id }`） | `KinovoxVod.detail({ vodId, config })` |
| `getPlayinfo(ext)`（`{ url }`） | `KinovoxVod.play({ playData, config })` |
| `search(ext)`（`{ text, page }`） | `KinovoxVod.search({ keyword, page, config })` |
| `$fetch.get / post` + `cheerio.load` + `jsonify(obj)` | `await Host.http.get / post` + `Host.html.*` + 直接 `return obj`（无需 `jsonify`） |

---

## 三、`drpy` / `drpy2` 规则迁移

Kinovox 的 `Host.html` 原生内置 `pdfa`、`pdfh`、`pd`，支持 `&&` 链式规则以及 `Text` / `Html` / 属性名抽取，直接将原规则映射成显式 JS 函数即可：

```js
// 原 drpy 规则: '.stui-vodlist li;a&&title;a&&data-original;.pic-text&&Text;a&&href'
async function home() {
  const html = (await Host.http.get("https://drpy.example.com/")).bodyText;
  return {
    categories: [{ id: "1", name: "电影" }, { id: "2", name: "剧集" }],
    featured: Host.html.pdfa(html, ".stui-vodlist li").map((row) => ({
      title: Host.html.pdfh(row, "a&&title"),
      poster: Host.html.pd(row, "a&&data-original", "https://drpy.example.com"),
      remark: Host.html.pdfh(row, ".pic-text&&Text"),
      vodId: Host.html.pdfh(row, "a&&href")
    }))
  };
}
```

---

## 四、苹果 CMS V10 & TVBox `sites[]` 声明式迁移

原 TVBox JSON 中的 `type: 0/1`（MacCMS XML/JSON）与 `type: 4`（T4）无需编写任何 JS：

```json
{
  "schema": "kinovox.manifest/v1",
  "id": "migrated-sites",
  "name": "Migrated CMS & T4",
  "items": [
    {
      "id": "site-cms",
      "name": "资源站 A",
      "driver": "cms",
      "capabilities": ["vod"],
      "source": { "url": "https://api.example.com/api.php/provide/vod/" }
    },
    {
      "id": "site-t4",
      "name": "T4 站点",
      "driver": "t4",
      "capabilities": ["vod"],
      "source": { "url": "https://t4.example.com/vod" }
    }
  ]
}
```

---

## 五、AngelLive / SimpleLive 与 `danmu_api` 迁移

- **AngelLive 直播扩展**：直接添加原 `plugins.json` 链接或本地 `.zip`，`LiveParsePlugin` 与 `Host.http` 信封认证无需修改即可运行。
- **收藏与历史备份导入**：在 **设置 → 备份与同步 → 导入备份** 中直接导入 AngelLive 或 SimpleLive 导出的 `.json` 备份文件。
- **自部署 `danmu_api`**：既可在 **设置 → 播放 → 自定义影视弹幕库 API** 直接填入，也可作为 `driver: "http_api"` 清单项随订阅分发。

---

## 六、迁移 8 条高频避坑清单

1. **小驼峰命名**：列表条目必须用 `vodId` / `title` / `poster` / `remark`，剧集凭据字段是 `playData`。
2. **超时单位差异**：`Host.http.get(..., { timeout: 12 })` 的 `timeout` 单位是 **秒**；清单 JSON 里的 `network.timeoutMs` 单位是 **毫秒**。
3. **`RelayMode` 合法值**：只能是 `"auto"`、`"always"` 或 `"off"`（不是 `"never"`）。
4. **`kinovox-proxy://`**：使用插件内部代理协议名时必须写成 `kinovox-proxy://`。
5. **搜索 5 秒总预算**：聚合搜索并发请求多源时，单源总超时封顶 5 秒；多页/多接口拉取请优先使用 `Host.http.batch(requests, concurrency)`。
6. **无需手动转繁体搜索**：页面搜索第一页返回空时，宿主会在剩余时间内自动使用繁体关键词重试一次。
7. **二进制下载**：获取图片、加密字节流或伪装切片时请显式传 `responseType: "base64"` 或 `"bytes"`。
8. **调试本地服务**：QuickJS 默认受 SSRF 保护禁止访问回环与私网地址，调试本机 Mock 服务时请在扩展管理为该清单开启允许私网访问。
