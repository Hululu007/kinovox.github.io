---
title: 点播源与网盘源开发实战（9 大完整范式）
description: 手把手编写 kinovox.manifest/v1 与 QuickJS script_js 点播/网盘插件：CMS/T4、HTML 筛选、AES/HMAC 签名、DASH+字幕+弹幕、多模块 ZIP 代理、并发探测+Next.js、RSA+GB18030+简繁、配置项与流链接续签、夸克个人目录与网盘影视站。
---

本章从最简单的声明式配置到复杂加密逆向与网盘解析，覆盖 **9 种最实战的 Kinovox 点播/网盘源写法**，全部代码均可直接复制改造使用。

> [!TIP]
> 在 `.js` 顶部添加 `/// <reference path="../sdk/kinovox-sdk.d.ts" />`（[下载类型文件](/sdk/kinovox-sdk.d.ts)），即可在 VS Code 等编辑器里获得 `Host.*` 全部参数、返回值和 `KinovoxVod` 接口的完整智能提示。如果你使用 Claude Code / Codex / Antigravity 等 AI 助手，也可以直接安装 [官方 AI Skill](/docs/ai-skill/) 辅助编写。

---

## 范式 1：零代码接入 CMS / T4 + HLS 广告净化

如果目标站点已经是标准的苹果 CMS V10 JSON/XML 接口或 T4 接口，无需写任何 JS 脚本，只需声明 `manifest.json` 即可接入，并顺便用 `adRules` 去掉插播广告切片、用 `vod.danmakuIds` 关联弹幕源：

```json
{
  "$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json",
  "schema": "kinovox.manifest/v1",
  "id": "cms-t4-starter",
  "name": "免代码影视订阅",
  "adRules": [
    {
      "id": "clean-hls-ads",
      "hosts": [],
      "itemIds": ["example-cms"],
      "stripDiscontinuity": true,
      "stripOffHostSegments": true,
      "segmentUrlRegex": ["/ad/", "_ad_", "guanggao"],
      "maxSuspectSegmentSec": 35.0
    }
  ],
  "items": [
    {
      "id": "example-cms",
      "name": "示例 CMS 源",
      "driver": "cms",
      "capabilities": ["vod"],
      "source": { "url": "https://cms.example.com/api.php/provide/vod/" },
      "vod": { "searchable": true, "quickSearch": true, "danmakuIds": ["ddp"] },
      "playback": { "relay": "auto" }
    },
    {
      "id": "example-t4",
      "name": "示例 T4 源",
      "driver": "t4",
      "capabilities": ["vod"],
      "source": { "url": "https://t4.example.com/vod" },
      "vod": { "searchable": true, "filterable": true }
    },
    {
      "id": "ddp",
      "name": "弹弹Play 弹幕库",
      "driver": "http_api",
      "capabilities": ["danmaku"],
      "source": { "url": "https://api.dandanplay.net" },
      "danmaku": { "protocol": "dandanplay", "priority": 100, "autoMatch": true }
    }
  ]
}
```

---

## 范式 2：HTML 网页爬虫 + 多条件筛选器 + `extractJson`

使用 `Host.html.pdfa` / `pdfh` / `pd`、`Host.text.extractJson` 与 `Host.text.parseDelimitedSources`，几十行即可完成全功能影视网站抓取：

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />
(function () {
  const BASE = "https://vod.example.com";

  async function fetchHtml(path) {
    const res = await Host.http.get(Host.text.resolveUrl(BASE, path), {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36",
        Referer: BASE + "/"
      },
      timeout: 12 // 注意：Host.http 的 timeout 单位是秒！
    });
    if (!res.ok) Host.raise("NETWORK_ERROR", "HTTP " + res.status);
    return res.bodyText;
  }

  function parseCards(html) {
    return Host.html.pdfa(html, ".vod-grid .vod-card").map((block) => ({
      vodId: Host.html.pdfh(block, "a&&href"),
      title: Host.html.pdfh(block, "a&&title") || Host.html.pdfh(block, ".title&&Text"),
      poster: Host.html.pd(block, "img&&data-original", BASE),
      remark: Host.html.pdfh(block, ".badge&&Text")
    }));
  }

  globalThis.KinovoxVod = {
    async home({ config }) {
      const html = await fetchHtml("/");
      const yearFilter = {
        key: "year",
        name: "年份",
        defaultValue: "",
        options: [
          { value: "", label: "全部" },
          { value: "2026", label: "2026" },
          { value: "2025", label: "2025" }
        ]
      };
      return {
        categories: [
          { id: "1", name: "电影", filters: [yearFilter] },
          { id: "2", name: "剧集", filters: [yearFilter] }
        ],
        featured: parseCards(html).slice(0, 24)
      };
    },

    async category({ categoryId, page, filters }) {
      const yr = filters.year ? "-" + filters.year : "";
      const html = await fetchHtml(`/show/${categoryId}${yr}/page/${page}.html`);
      const items = parseCards(html);
      return { items, page, hasMore: items.length >= 20 };
    },

    async search({ keyword, page }) {
      const html = await fetchHtml(`/search/${Host.codec.urlEncode(keyword)}/page/${page}.html`);
      const items = parseCards(html);
      return { items, page, hasMore: false };
    },

    async detail({ vodId }) {
      const html = await fetchHtml(vodId);
      const fromNames = Host.html.selectTexts(html, ".play-tabs .tab-item").join("$$$");
      const playLists = Host.html
        .pdfa(html, ".play-lists .list")
        .map((ul) =>
          Host.html
            .selectAll(ul, "a")
            .map((a) => (a.text || "正片") + "$" + (a.attrs.href || ""))
            .join("#")
        )
        .join("$$$");

      return {
        vodId,
        title: Host.html.pdfh(html, "h1&&Text"),
        poster: Host.html.pd(html, ".poster img&&src", BASE),
        synopsis: Host.html.pdfh(html, ".synopsis&&Text"),
        sources: Host.text.parseDelimitedSources(fromNames, playLists)
      };
    },

    async play({ playData }) {
      const html = await fetchHtml(playData);
      const jsonText = Host.text.extractJson(html, "var player_aaaa=");
      const player = JSON.parse(jsonText || "{}");
      if (!player.url) Host.raise("PARSE_ERROR", "Missing player_aaaa.url");
      return {
        streams: [{ label: "高清直连", url: player.url, headers: { Referer: BASE + "/" } }]
      };
    }
  };
})();
```

---

## 范式 3：AES 解密、HMAC/MD5 签名与 `Host.cache` Token 缓存

针对带请求签名和加密 JSON 载荷的接口，使用 `Host.cache` 缓存动态令牌，结合 `Host.crypto` 原生 Rust 算法实现零依赖解密：

```js
const AES_KEY = "0123456789abcdef";
const AES_IV = "abcdef9876543210";

async function signedGet(path, queryObj) {
  let token = Host.cache.get("api_token");
  if (!token) {
    const authRes = await Host.http.post("https://app.example.com/v1/guest", "{}");
    token = authRes.json().token;
    Host.cache.set("api_token", token, 600); // 缓存 600 秒
  }

  const ts = String(Math.floor(Host.time.nowMillis() / 1000));
  const sig = Host.crypto.hmac("sha256", "app-secret-key", `${path}|${ts}|${token}`);

  const res = await Host.http.get("https://app.example.com" + path, {
    params: queryObj,
    headers: { "X-Timestamp": ts, "X-Token": token, "X-Sign": sig }
  });

  const plain = Host.crypto.aesDecrypt({
    data: res.json().payload,
    dataEncoding: "base64",
    key: AES_KEY,
    iv: AES_IV,
    mode: "cbc",
    padding: "pkcs7",
    outputEncoding: "utf8"
  });
  return JSON.parse(plain);
}
```

---

## 范式 4：DASH 音画分离流 + 字幕 + 片头片尾跳过 + 随片弹幕

`play()` 可以同时返回多条清晰度、独立的 DASH 音视频轨、远程/内联字幕、片头片尾时间段以及多条 `danmakuTracks`：

```js
async function play({ playData }) {
  return {
    streams: [
      {
        label: "4K HDR (DASH)",
        quality: 2160,
        codec: "hevc",
        videoUrl: "https://cdn.example.com/video_4k.m4s",
        audioUrl: "https://cdn.example.com/audio_flac.m4s",
        headers: { Referer: "https://www.example.com/", "User-Agent": "Kinovox/1.0" }
      },
      {
        label: "1080P MP4 备用",
        url: "https://cdn.example.com/fallback_1080p.mp4"
      }
    ],
    subtitles: [
      { label: "简体中文 (SRT)", lang: "zh", format: "srt", url: "https://cdn.example.com/zh.srt" },
      { label: "内联字幕", lang: "zh", format: "srt", body: "1\n00:00:01,000 --> 00:00:04,000\n欢迎观看" }
    ],
    skip: {
      intro: [5.5, 92.0],
      outro: [2420.0, 2550.0],
      segments: [{ start: 600.0, end: 625.0, kind: "ad" }]
    },
    danmakuTracks: [
      {
        label: "自带时间轴弹幕",
        format: "bilibili_xml",
        url: "https://comment.example.com/1001.xml"
      }
    ]
  };
}
```

> **MP4 CENC 加密流解密（可选）**：当上游返回基于 CENC (`AES-128-CTR`) 加密的高清 MP4 直链时，可在对应流条目上附加 `decryption: { method: "cenc", key: "<32位十六进制密钥>" }`。Rust 宿主层会做格式校验与小写规范化，并通过原生 `libmpv` 参数完成硬件友好的流式解密；切勿把解密密钥拼入 `url`、`headers` 或日志中。

---

## 范式 5：多模块 `.zip` 与 `kinovox-proxy://` 剥离伪装图片切片头

当脚本较复杂需要拆分多个文件与 JSON 码表时，打包成 `.zip` 并在包内使用相对 `require("./...")`；如果遇到把 TS 切片伪装在 `.png`/`.jpg` 头部之后的防盗链流，可让 `play()` 返回 **`kinovox-proxy://`** URL 并在 `proxy()` 中设置 `stripImageHeader: true`：

```text
multi-mod.zip
├── index.js        # 入口（globalThis.KinovoxVod）
├── meta.json       # 静态配置文件
└── lib/
    └── sign.js     # module.exports = { ... }
```

```js
// index.js
const meta = require("./meta.json");

globalThis.KinovoxVod = {
  // home / category / search / detail...
  async play({ playData }) {
    return {
      streams: [{ label: "代理净化线", url: "kinovox-proxy://hls.m3u8?id=" + playData }]
    };
  },

  async proxy({ path, query, params, headers, config }) {
    if (path === "hls.m3u8") {
      return {
        status: 200,
        contentType: "application/vnd.apple.mpegurl",
        body: `#EXTM3U\n#EXTINF:5.0,\nkinovox-proxy://seg.ts?id=${params.id}\n`
      };
    }
    return {
      upstreamUrl: "https://cdn.example.com/disguised_seg.png",
      headers: { Referer: meta.referer },
      stripImageHeader: true // 自动定位 0x47 MPEG-TS 同步字节并剥离 PNG 伪装头部
    };
  }
};
```

在 `manifest.json` 中引用 ZIP 包（并建议补充 `sha256` 和 `mirrors`）：

```json
{
  "id": "multi-mod-vod",
  "name": "多模块代理示例",
  "driver": "script_js",
  "capabilities": ["vod"],
  "requiredPermissions": ["network:public", "local_proxy"],
  "source": {
    "url": "https://cdn.example.com/plugins/multi-mod.zip",
    "format": "zip",
    "entry": "index.js",
    "version": "1.0.0",
    "apiVersion": 1,
    "sha256": "<sha256sum 算出的64位十六进制哈希>"
  }
}
```

---

## 范式 6：多域名故障转移 + `Host.http.batch` 并发探测 + Cookie Jar 与 Next.js 数据提取

当网站主域名频繁失效、带防盗 Cookie（`cookieJar`），或者采用 Next.js SSR（页面内嵌 `<script id="__NEXT_DATA__">` JSON）时：

```js
const DOMAINS = ["https://cdn1.example.com", "https://cdn2.example.com", "https://cdn3.example.com"];

async function pickHealthyHost() {
  const cached = Host.cache.get("active_host");
  if (cached) return cached;

  const probes = DOMAINS.map((host) => ({ url: host + "/", method: "HEAD", timeout: 4 }));
  const results = await Host.http.batch(probes, 3);
  for (let i = 0; i < results.length; i += 1) {
    if (results[i].ok && results[i].response && results[i].response.ok) {
      Host.cache.set("active_host", DOMAINS[i], 600);
      return DOMAINS[i];
    }
  }
  return DOMAINS[0];
}

async function fetchWithCookie(path) {
  const base = await pickHealthyHost();
  const res = await Host.http.get(Host.text.resolveUrl(base, path), {
    cookieJar: true,
    headers: { Referer: base + "/" },
    timeout: 7
  });
  return res.bodyText;
}

// 解析 Next.js 页面内嵌 __NEXT_DATA__
function parseNextData(html) {
  const raw = Host.text.extractJson(html, '<script id="__NEXT_DATA__" type="application/json">');
  return raw ? JSON.parse(raw) : {};
}
```

---

## 范式 7：RSA + AES 混合加密、老旧 GBK/GB18030 网页解码与简繁检索兜底

部分站点的接口先用 RSA 公钥加密会话密钥，再用 AES 解密业务响应；另一些老站点返回 `GBK` / `GB18030` 字节流或仅收录繁体标题：

```js
async function searchAndDecode({ keyword }) {
  // 1. RSA 加密动态对称密钥 + AES 解密 API 载荷
  const aesKey = "0123456789abcdef";
  const rsaKey = Host.crypto.rsaEncrypt({
    data: aesKey,
    publicKey: "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----",
    outputEncoding: "base64"
  });

  // 2. 自动把简体搜索词转为繁体（Host.text.s2t / t2s）
  const tradKeyword = Host.text.s2t(keyword);
  const res = await Host.http.get("https://legacy.example.com/search.asp", {
    params: { q: tradKeyword, k: rsaKey },
    responseType: "bytes",
    timeout: 7
  });

  // 3. 对 GBK / GB18030 原始字节按正确字符集解码后再用 Host.html 提取
  const html = Host.codec.decodeText(res.bytes || [], "gb18030");
  return { html, items: [] };
}
```

---

## 范式 8：用户配置（`configSchema` + `Host.storage`）、外置解析回退（`parse: 1`）与限时链接续签

需要用户填写自建域名/Token，或者遇到需要原生 WebView 嗅探的加密播放页，以及播放直链带有短时效签名的场景：

```js
globalThis.KinovoxVod = {
  async home({ config }) {
    // 优先读取清单 configSchema 中用户保存的镜像站，其次读取持久化 Host.storage
    const customHost = (config && config.customHost) || Host.storage.get("last_mirror") || "https://vod.example.com";
    Host.storage.set("last_mirror", customHost);
    // ...
    return { categories: [], featured: [] };
  },

  async play({ playData, config }) {
    const res = await Host.http.get(`${config.customHost}/api/play?id=${encodeURIComponent(playData)}`);
    const data = res.json();

    // 若接口暂未吐出直接视频流，返回 parse: 1 交由清单 root.resolvers[] 进行嗅探
    if (!data.directUrl) {
      return { url: data.webPlayerPage, parse: 1 };
    }

    // 带时效签名的直链声明 ttlSec，播放器过期前会自动重调 play() 续签
    return {
      streams: [
        {
          label: "签名高清",
          url: data.directUrl,
          ttlSec: 300,
          headers: { Referer: config.customHost + "/" }
        }
      ]
    };
  }
};
```

---

## 范式 9：网盘个人目录与网盘影视站（内置 `Host.cloud` + `auth.slots` + `relay: "always"`）

网盘源复用**完全相同**的 `driver: "script_js"` 与 `KinovoxVod` 接口，宿主已经内置了 **`Host.cloud`**（也可通过 `Host.runtime.loadBuiltinScript("cloud")` 获取），封装了夸克 / UC 的认证注入、`__puus` 自动续签、`Host.http.batch` 目录扫描、`_Kinovox_Temp` 转存清理、原画直连 + 转码回退和字幕关联；同时对声明了 `cloud:*` 槽位的源，`home` / `detail` / `play` 默认超时自动放宽到 **20 秒**（最高可配到 30 秒）。

`manifest.json` 只需补齐 4 个关键字段：
1. `"auth": { "mode": "cookie", "methods": ["cookie"], "slots": ["cloud:quark", "cloud:uc"] }`（个人目录按需填对应槽位；网盘影视站可同时挂多网盘槽位）；
2. `"requiredPermissions"` 包含 `"auth:session"`、`storage`、`network:public`、`local_proxy`；
3. `"playback": { "relay": "always" }`；
4. `play()` 返回 `renewable: true`。

```json
{
  "id": "quark-drive-js",
  "name": "夸克网盘（个人目录）",
  "driver": "script_js",
  "capabilities": ["vod"],
  "requiredPermissions": ["network:public", "auth:session", "local_proxy", "storage"],
  "source": { "url": "https://example.com/scripts/quark_drive.js", "format": "js", "version": "1.1.0", "apiVersion": 1 },
  "auth": { "mode": "cookie", "methods": ["cookie"], "slots": ["cloud:quark"] },
  "playback": { "relay": "always" },
  "vod": { "searchable": true, "quickSearch": true }
}
```

### 示例 9A：夸克网盘个人目录（`Host.cloud.quark`）

```js
/// <reference path="../sdk/kinovox-sdk.d.ts" />
(function () {
  const cloud = Host.cloud;
  const quark = cloud.quark;

  globalThis.KinovoxVod = {
    async home() {
      const { list } = await quark.listFolder("0", 1, 100);
      const dirs = list.filter((f) => !f.file && f.file_name !== cloud.TEMP_DIR_NAME);
      const childMap = await quark.listFoldersBatch(dirs.slice(0, 16).map((d) => d.fid), 50);
      const categories = [];
      dirs.forEach((d) => {
        const name = Host.text.htmlUnescape(d.file_name || "目录");
        const children = (childMap[String(d.fid)] && childMap[String(d.fid)].list) || [];
        const hasVideo = children.some(cloud.isVideoFile);
        const subDirs = children.filter((c) => !c.file && c.file_name !== cloud.TEMP_DIR_NAME);
        if (!hasVideo && subDirs.length > 0 && subDirs.length <= 12) {
          subDirs.forEach((sf) => categories.push({ id: String(sf.fid), name: name + " / " + Host.text.htmlUnescape(sf.file_name) }));
        } else {
          categories.push({ id: String(d.fid), name });
        }
      });
      return { categories, featured: list.filter(cloud.isVideoFile).map((f) => ({ vodId: `file:${f.fid}:0`, title: f.file_name })) };
    },

    async category({ categoryId, page }) {
      const pg = Math.max(1, Number(page || 1));
      const { list, total } = await quark.listFolder(categoryId || "0", pg, 100);
      const items = list
        .filter((f) => f.file_name !== cloud.TEMP_DIR_NAME && (!f.file || cloud.isVideoFile(f)))
        .map((f) => ({
          vodId: f.file ? `file:${f.fid}:${categoryId || "0"}` : `dir:${f.fid}:${encodeURIComponent(f.file_name)}`,
          title: Host.text.htmlUnescape(f.file_name || "未命名"),
          poster: f.thumbnail || undefined,
          remark: f.file ? cloud.formatBytes(f.size) : "文件夹",
        }));
      return { items, page: pg, hasMore: pg * 100 < total };
    },

    async detail({ vodId }) {
      const [, fid, title] = String(vodId).split(":");
      if (vodId.startsWith("file:")) {
        return { vodId, title: fid, sources: [{ sourceId: "quark", name: "夸克原画", episodes: [{ episodeId: fid, name: "播放原文件", index: 1, playData: JSON.stringify({ fid }) }] }] };
      }
      const { list } = await quark.listFolder(fid, 1, 200);
      const videos = list.filter(cloud.isVideoFile);
      const subs = list.filter(cloud.isSubtitleFile);
      const sources = videos.length ? [{ sourceId: "dir-" + fid, name: "当前目录", episodes: videos.map((v, i) => ({ episodeId: v.fid, name: v.file_name, index: i + 1, playData: JSON.stringify({ fid: v.fid, subs: cloud.matchSubtitles(v.file_name, subs) }) })) }] : [];
      return { vodId, title: decodeURIComponent(title || "网盘目录"), sources };
    },

    async play({ playData }) {
      const parsed = JSON.parse(playData || "{}");
      return await quark.playFile(parsed.fid, parsed.subs || []);
    },
  };
})();
```

### 示例 9B & 9C：网盘影视站（HTML 解析站 vs JSON API 站，自动兼容夸克 + UC）

站点插件只需负责抓列表、搜索和详请页 HTML/JSON，然后把正文传给 **`Host.cloud.resolveShareSources(htmlOrShares)`** 和 **`Host.cloud.playShare(playData)`** 即可：

```js
// 9B. HTML 网页网盘站示例（如 多多网盘、欧歌网盘、虎斑网盘）
globalThis.KinovoxVod = {
  async home() { /* fetchSite("/") + parseCards(...) */ },
  async category({ categoryId, page }) { /* fetchSite(...) */ },
  async search({ keyword, page }) { /* fetchSite(...) */ },
  async detail({ vodId }) {
    const { html } = await fetchSite(vodId);
    const title = Host.text.htmlUnescape(Host.html.text(html, "h1")).trim();
    const sources = await Host.cloud.resolveShareSources(html); // 自动提取夸克/UC分享链接并展开全部集数
    return { vodId, title, sources };
  },
  async play({ playData }) {
    return await Host.cloud.playShare(playData); // 自动转存到 _Kinovox_Temp 并返回直连+转码流
  },
};

// 9C. JSON API 网盘站示例（如 夸克4K、爱盼网盘）
globalThis.KinovoxVod = {
  async home() {
    const payload = (await Host.http.get("https://quark4k.com/api/discussions?filter[tag]=yingshiziyuan&include=firstPost")).json();
    const featured = (payload.data || []).map((d) => ({ vodId: "disc:" + d.id, title: d.attributes.title, remark: "4K夸克" }));
    return { categories: [{ id: "yingshiziyuan", name: "影视资源" }], featured };
  },
  async category({ categoryId, page }) { /* 分页请求 JSON API */ },
  async search({ keyword, page }) { /* 关键词请求 JSON API */ },
  async detail({ vodId }) {
    const id = vodId.replace(/^disc:/, "");
    const payload = (await Host.http.get("https://quark4k.com/api/discussions/" + encodeURIComponent(id))).json();
    const allHtml = (payload.included || []).map((x) => x.attributes?.contentHtml || "").join("\n");
    return { vodId, title: payload.data.attributes.title, sources: await Host.cloud.resolveShareSources(allHtml) };
  },
  async play({ playData }) {
    return await Host.cloud.playShare(playData);
  },
};
```

> 完整可直接运行的 7 个社区网盘脚本（`quark_drive.js`、`duoduo_pan.js`、`ouge_pan.js`、`huban_pan.js`、`pan_4kzn.js`、`quark4k_pan.js`、`aipan_pan.js`）见 [`unifangg/kinovox-sources`](https://github.com/unifangg/kinovox-sources/tree/main/scripts)。

---

## 范式 10：点播单站点内置网页登录（`vod:<item.id>`）

如果某个独立影视/动漫站点需要用户先登录自己的账号才返回播放地址，不需要让用户在配置里填写明文账号密码：

1. 在 `manifest.json` 的 `requiredPermissions` 加入 `"auth:session"`，并在该条目的 `auth` 中配置 `loginUrl` 与 `cookieDomains`：
   - 可选 `cookieNames`：仅捕获或判定指定 Cookie 名（含 `HttpOnly` Cookie）；
   - 可选 `storageKeys`：对把 JWT/Token 存在 `localStorage` 或 `sessionStorage` 的现代 SPA 站点，内置 WebView 会在登录完成后自动提取对应 Key 并合入凭据；
   - 可选 `userAgent` / `hint`：覆写登录页 UA（例如绕过屏蔽移动端浏览器的站点）并展示登录提示。
2. 宿主会为该条目自动开放严格隔离的独立槽位 **`vod:<item.id>`**（不可跨站点读取他人 `vod:*` 槽位，也不会修改通用接口结构，保持零破坏性兼容）。
3. 在脚本中通过 `Host.session.getCookieHeader("vod:<item.id>")` 读取登录态（包含捕获到的 `storageKeys` 键值对）；若尚未登录或上游返回 `401` 失效，抛出 `Host.raise("AUTH_REQUIRED", "请先登录后观看")`，客户端会自动弹出内置全屏/桌面 WebView 登录页并在同步凭据后**自动续播**。

```json
"auth": {
  "mode": "cookie",
  "methods": ["webview", "cookie"],
  "loginUrl": "https://example.com/login",
  "cookieDomains": ["example.com", ".example.com"],
  "cookieNames": ["session_id"],
  "storageKeys": ["auth:v2"],
  "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
  "hint": "登录后将自动保存凭证并继续播放。"
}
```

---

## 调试与诊断日志

> [!TIP]
> **Cloudflare / 反爬站点通常无需改写脚本**：`Host.http` 会自动补齐标准浏览器请求头，并在遇到指纹校验或 5 秒盾时自动升级至平台原生 TLS 通道或弹出一次性 WebView 过盾（同域封面海报与后续播放流也会自动走本地中继并携带 `cf_clearance`）。仅当确定上游必拦 `ureq` 想省去首跳试探时可传 `channel: "native"`；对请求头极其敏感的 API 可传 `headersPreset: "raw"`；只有独立媒体 CDN 单独拦截播放器直连时，才需在 `play()` 流对象（或清单 `playback.relay`）显式开启 `relay: "always"`。

开发或排查插件问题时，无需开启额外开关：插件脚本里的 `console.log / info / warn / error / debug`、未捕获的异常与调用栈，以及 `Host.http` 超时或 `>= 400` 错误，都会统一写入单文件日志 `<data_dir>/cache/diagnostic.log`。

- 每次启动 Kinovox 会**自动覆写**该文件，单次运行硬上限 **10 MiB**；
- 在客户端 **设置 → 通用 → 缓存与存储** 中可一键 **打开 / 复制** 日志路径，执行 **清理缓存** 时也会一并清除；
- 各平台默认路径（`<data_dir>/cache/diagnostic.log`）：
  - **Windows**：`%LOCALAPPDATA%\Kinovox\cache\diagnostic.log`
  - **macOS / Linux**：`$XDG_DATA_HOME/kinovox/cache/diagnostic.log`（未设置 `XDG_DATA_HOME` 时为 `~/.kinovox/cache/diagnostic.log`）
  - **Android**：`<App filesDir>/kinovox/cache/diagnostic.log`（通常为 `/data/user/0/<包名>/files/kinovox/cache/diagnostic.log`）

### 使用官方运行时与静态预检工具 `kinovox-verify`

为避免外部 Node / Python 脚本的语法检查或 TLS 指纹与真实宿主不一致，官网文档仓库本身不含任何脚本/Rust 代码；离线静态预检与真实端到端调试统一由主仓库的 **`kinovox-verify`** 完成（源码位于 [`https://github.com/kinovox/kinovox`](https://github.com/kinovox/kinovox) 的 [`src/bin/kinovox-verify.rs`](https://github.com/kinovox/kinovox/blob/main/src/bin/kinovox-verify.rs)，支持 Windows / macOS / Linux）：

```bash
# 1. 从 GitHub 克隆 Kinovox 主仓库（需本机已安装 Rust 工具链）
git clone --depth 1 https://github.com/kinovox/kinovox.git
cd kinovox
cargo build --release --bin kinovox-verify

# 2. 离线预检（不发网络请求：QuickJS 语法加载、KinovoxVod 签名、plugin_proxy:// / RelayMode / timeout 避坑 + manifest 校验）
cargo run --release --bin kinovox-verify -- --script /path/to/scripts --lint-only
cargo run --release --bin kinovox-verify -- --manifest /path/to/manifest.json --lint-only

# 3. 实机全链路校验本地单脚本（含搜索、VodRelayServer HLS 分片与海报实测）
cargo run --release --bin kinovox-verify -- --script /path/to/my-source.js --search "关键词" --probe-stream

# 4. 校验 manifest.json 指定源，支持本地脚本覆写、代理指定（--proxy）及桌面端原生 WebView 处理 CF 5 秒盾
cargo run --release --bin kinovox-verify -- --manifest /path/to/manifest.json --only my-cf-source --override-script my-cf-source=/path/to/local.js --webview --probe-stream
```

- 退出码 `0` = `ok`；`2` = `needs_webview_challenge`（准确识别到 CF 盾而不会误报死链）；`1` = 解析或播放失败。默认使用临时目录隔离运行，不修改桌面端本地缓存（如需只读复用桌面端已过盾/网盘凭据，可追加 `--use-local-clearance` 或 `--use-local-cloud-auth`）；如需经代理验证海外/区域站点可加 `--proxy http://127.0.0.1:<port>`（注入 `KINOVOX_HTTP_PROXY`），严格区分 `direct` / `proxy-only` / `dead`。
- **真媒体分片验收（拒绝“假 200”）**：`--probe-stream` 内置 `validate_media_payload` 校验，不仅看 HTTP 200，还会实拉 `#EXTM3U` 的首个真实分片字节，拒绝 HTML 错误页、JSON 报错、XML 或嵌套返回 M3U8 假文件，同时兼容 MPEG-TS（`0x47`）、MP4（`ftyp`）及伪装 PNG 头内嵌 `0x47` 切片。

### 常见影视源排障与验收清单

| 现象 / 问题类型 | 常见原因 | 标准修法 |
| :--- | :--- | :--- |
| **接口返回 HTTP 200，但播放器黑屏或秒退** | CDN 实际吐回 HTML 拦截页、JSON 403 或嵌套死循环 M3U8 | 必须以 `kinovox-verify --probe-stream` 实测分片字节过关为准，禁止只凭 HTTP 200 判活 |
| **首页正常但搜不到片 / 搜索报错** | HTML 搜索页触发 JS 质询、选择器混入导航链接，或超出 5 秒单源预算 | 用 `--search <关键词>` 实测；优先切站点自带 AJAX / Suggest JSON 接口（如 `/index.php/ajax/suggest`）并剔除导航噪点 |
| **接口能通但拉流报 CDN `403`** | 把网页抓包的 `Referer` 或过时 UA 原封不动带入 `streams[].headers` / `playback.headers` | 媒体 CDN 拒收页面 `Referer` 时优先剥离该头；选用现代浏览器/移动端 UA 或默认 `Host.http`（`channel: "auto"` + `headersPreset: "browser"`） |
| **CMS `/share/` 线路卡顿或优先于直连线路** | 部分苹果 CMS 把慢速 `/share/` 网页线排在 `m3u8` 线之前 | 内置 `cms` 驱动已自动将直连 `m3u8` 线路排在最前，并支持从 `/share/` HTML 自动提取内嵌直链（标记 `renewable: true`）；自定义 `script_js` 建议在 `detail()` 剔除死线路并优先直连 |
| **改完 `.js` 后客户端行为未更新** | 修改脚本后忘记递增 `manifest.json` 的 `source.version` | 每次更新 `.js` / `.zip` 务必同步递增 `source.version` 以刷新客户端缓存 |
| **海外直连 MP4/MKV 缓冲极慢（只有几十 KB/s）** | 上游节点对单连接 TCP 限速，原生播放器单线拉流跑不满带宽 | 在返回流或 `playback` 中开启 `relay: "always"`，自动走本地 4→10 并发自适应分片预取 |
| **选源弹窗分组乱、单站搜索按钮状态不对** | `meta.tags` 写入过多噪声词，或未准确设置 `searchable` / `quickSearch` / `filterable` | `meta.tags` 控制为 1–3 个简洁分类词（如 `电影`、`网盘`）；`searchable` 控制单站「搜本站」，`quickSearch` 控制全局并发搜，`filterable` 控制弹窗筛选开关 |
