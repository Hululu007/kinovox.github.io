---
title: 从其他生态迁移到 LiveDeck 实战指南
description: 详尽对照表与前后代码实例：将 Python Spider (CatVod/TVBox/FongMi)、drpy/drpy2、苹果 CMS、T4、AngelLive、SimpleLive 与 danmu_api 迁移至 LiveDeck。
---

LiveDeck 对主流开源播放器扩展生态做了系统化兼容和抽象映射，大多数站点与爬虫都能在数分钟内平滑迁移。

## 一、Python Spider（CatVod / TVBox / FongMi）→ `script_js`

### 1.1 方法与返回字段对照表

| TVBox / Python Spider | LiveDeck `LiveDeckVod` | 细节差异说明 |
| :--- | :--- | :--- |
| `homeContent(filter)` | `home({ config })` | 返回 `{ categories, featured }`；各分类筛选项放在 `category.filters` |
| `categoryContent(tid, pg, filter, extend)` | `category({ categoryId, page, filters, config })` | 返回 `{ items, page, totalPages?, hasMore }`；`filters` 即 `extend` 字典 |
| `searchContent(key, quick, pg)` | `search({ keyword, page, config })` | 单源搜索预算 **5 秒**；第 1 页搜索为空时宿主自动转繁体再试 |
| `detailContent(ids)` | `detail({ vodId, config })` | 直接返回单个详情对象（而非 `[item]` 数组） |
| `playerContent(flag, id, vipFlags)` | `play({ vodId, sourceId, episodeId, playData, config })` | 返回 `{ streams, subtitles?, audioTracks?, skip?, danmakuTracks? }` |
| `localProxy(params)` | `proxy({ path, query, params, headers, config })` | 当 `play()` 返回 **`livedeck-proxy://`** URL 时触发 |
| `vod_id / vod_name / vod_pic / vod_remarks` | `vodId / title / poster / remark` | 统一采用小驼峰；剧集推荐准确填写 `episodeNumber` 以便对齐弹幕 |
| `vod_content / vod_actor / vod_director` | `synopsis / actors[] / directors[]` | 演员与导演拆分为字符串数组 |
| `vod_play_from` + `vod_play_url` | `Host.text.parseDelimitedSources(from, url)` | 一行转为标准 `sources[]`（`js_driver` 也容错兼容直接返回这两个字段） |

### 1.2 常见依赖库替换表

| Python / Node 旧库 | LiveDeck QuickJS 原生桥接 |
| :--- | :--- |
| `requests` / `aiohttp` / `urllib` | `await Host.http.get / post / head / request / batch` |
| `BeautifulSoup` / `lxml` / `pyquery` / `xpath` | `Host.html.selectAll / selectTexts / xpath / pdfa / pdfh / pd` |
| `xml.etree` / `xmltodict` | `Host.xml.selectAll / xpath / toJson` |
| `pycryptodome` / `CryptoJS` (AES/DES/RSA/RC4) | `Host.crypto.aesDecrypt / aesEncrypt / desDecrypt / rsaPublicDecrypt / rc4` |
| `hashlib` / `hmac` / `base64` | `Host.crypto.md5 / sha1 / sha256 / sha512 / hmac / base64* / hex*` |
| `gzip` / `zlib` / `gbk` / `urllib.parse` | `Host.codec.gzipDecompress / zlibDecompress / decodeText / urlEncode` |
| `opencc` 简繁转换 | `Host.text.s2t(str)` / `Host.text.t2s(str)` |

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

**迁移后（LiveDeck `script_js`）**：

```js
/// <reference path="../sdk/livedeck-sdk.d.ts" />
(function () {
  const HOST = "https://site.example.com";

  globalThis.LiveDeckVod = {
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

LiveDeck 仅运行内置 **QuickJS** 沙盒，**不会**加载 JVM 字节码或 Android `.jar` 文件：

1. **先确认能否零代码替代**：若该 `.jar` 只是对标准苹果 CMS（`/api.php/provide/vod`）或 T4 接口的薄封装，直接丢弃 `.jar`，在清单中改用声明式 `"driver": "cms"` 或 `"driver": "t4"`。
2. **自定义站点的迁移路径**：使用 **JADX** / **CFR** 反编译 `com.github.catvod.spider.<类名>`，提取请求接口、固定 Header、选择器和加解密密钥，按上表映射到 `LiveDeckVod` 5 个核心方法（含可选 `proxy`）：
   - `OkHttp` / `HttpURLConnection` → `await Host.http.get / post / request`
   - `Jsoup` → `Host.html.selectAll / selectText / selectAttr`（或 `pdfa / pdfh / pd`）
   - `javax.crypto.Cipher` / `MessageDigest` → `Host.crypto.aesDecrypt / rsaPublicDecrypt / md5 / hmac`

---

## 二、`drpy` / `drpy2` 规则迁移

LiveDeck 的 `Host.html` 原生内置 `pdfa`、`pdfh`、`pd`，支持 `&&` 链式规则以及 `Text` / `Html` / 属性名抽取，直接将原规则映射成显式 JS 函数即可：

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

## 三、苹果 CMS V10 & TVBox `sites[]` 声明式迁移

原 TVBox JSON 中的 `type: 0/1`（MacCMS XML/JSON）与 `type: 4`（T4）无需编写任何 JS：

```json
{
  "schema": "livedeck.manifest/v1",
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

## 四、AngelLive / SimpleLive 与 `danmu_api` 迁移

- **AngelLive 直播扩展**：直接添加原 `plugins.json` 链接或本地 `.zip`，`LiveParsePlugin` 与 `Host.http` 信封认证无需修改即可运行。
- **收藏与历史备份导入**：在 **设置 → 备份与同步 → 导入备份** 中直接导入 AngelLive 或 SimpleLive 导出的 `.json` 备份文件。
- **自部署 `danmu_api`**：既可在 **设置 → 播放 → 自定义影视弹幕库 API** 直接填入，也可作为 `driver: "http_api"` 清单项随订阅分发。

---

## 五、迁移 8 条高频避坑清单

1. **小驼峰命名**：列表条目必须用 `vodId` / `title` / `poster` / `remark`，剧集凭据字段是 `playData`。
2. **超时单位差异**：`Host.http.get(..., { timeout: 12 })` 的 `timeout` 单位是 **秒**；清单 JSON 里的 `network.timeoutMs` 单位是 **毫秒**。
3. **`RelayMode` 合法值**：只能是 `"auto"`、`"always"` 或 `"off"`（不是 `"never"`）。
4. **`livedeck-proxy://`**：使用插件内部代理协议名时必须写成 `livedeck-proxy://`。
5. **搜索 5 秒总预算**：聚合搜索并发请求多源时，单源总超时封顶 5 秒；多页/多接口拉取请优先使用 `Host.http.batch(requests, concurrency)`。
6. **无需手动转繁体搜索**：页面搜索第一页返回空时，宿主会在剩余时间内自动使用繁体关键词重试一次。
7. **二进制下载**：获取图片、加密字节流或伪装切片时请显式传 `responseType: "base64"` 或 `"bytes"`。
8. **调试本地服务**：QuickJS 默认受 SSRF 保护禁止访问回环与私网地址，调试本机 Mock 服务时请在扩展管理为该清单开启允许私网访问。
