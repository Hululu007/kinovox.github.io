---
title: 点播源开发实战（5 大完整范式）
description: 手把手编写 livedeck.manifest/v1 与 QuickJS script_js 点播插件：CMS/T4 零代码、HTML 多维筛选、AES/HMAC 签名 API、DASH+字幕+弹幕、多模块 ZIP 与伪装切片代理。
---

本章从最简单的声明式配置到复杂加密逆向，展示 **5 种最实用的 LiveDeck 点播源写法**，全部代码均可直接复制改造使用。

> [!TIP]
> 在 `.js` 顶部添加 `/// <reference path="../sdk/livedeck-sdk.d.ts" />`（[下载类型文件](/sdk/livedeck-sdk.d.ts)），即可在 VS Code 等编辑器里获得 `Host.*` 全部参数、返回值和 `LiveDeckVod` 接口的完整智能提示。如果你使用 Claude Code / Codex / Antigravity 等 AI 助手，也可以直接安装 [官方 AI Skill](/docs/ai-skill/) 辅助编写。

---

## 范式 1：零代码接入 CMS / T4 + HLS 广告净化

如果目标站点已经是标准的苹果 CMS V10 JSON/XML 接口或 T4 接口，无需写任何 JS 脚本，只需声明 `manifest.json` 即可接入，并顺便用 `adRules` 去掉插播广告切片、用 `vod.danmakuIds` 关联弹幕源：

```json
{
  "$schema": "https://livedeck-app.github.io/schemas/livedeck.manifest.v1.schema.json",
  "schema": "livedeck.manifest/v1",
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
/// <reference path="../sdk/livedeck-sdk.d.ts" />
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

  globalThis.LiveDeckVod = {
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
        quality: "2160p",
        codec: "hevc",
        videoUrl: "https://cdn.example.com/video_4k.m4s",
        audioUrl: "https://cdn.example.com/audio_flac.m4s",
        headers: { Referer: "https://www.example.com/", "User-Agent": "LiveDeck/1.0" }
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

---

## 范式 5：多模块 `.zip` 与 `livedeck-proxy://` 剥离伪装图片切片头

当脚本较复杂需要拆分多个文件与 JSON 码表时，打包成 `.zip` 并在包内使用相对 `require("./...")`；如果遇到把 TS 切片伪装在 `.png`/`.jpg` 头部之后的防盗链流，可让 `play()` 返回 **`livedeck-proxy://`** URL 并在 `proxy()` 中设置 `stripImageHeader: true`：

```text
multi-mod.zip
├── index.js        # 入口（globalThis.LiveDeckVod）
├── meta.json       # 静态配置文件
└── lib/
    └── sign.js     # module.exports = { ... }
```

```js
// index.js
const meta = require("./meta.json");

globalThis.LiveDeckVod = {
  // home / category / search / detail...
  async play({ playData }) {
    return {
      streams: [{ label: "代理净化线", url: "livedeck-proxy://hls.m3u8?id=" + playData }]
    };
  },

  async proxy({ path, query, params, headers, config }) {
    if (path === "hls.m3u8") {
      return {
        status: 200,
        contentType: "application/vnd.apple.mpegurl",
        body: `#EXTM3U\n#EXTINF:5.0,\nlivedeck-proxy://seg.ts?id=${params.id}\n`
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
    "sha256": "<sha256sum 算出的64位十六进制哈希>"
  }
}
```

---

## 调试与诊断日志

开发或排查插件问题时，无需开启额外开关：插件脚本里的 `console.log / info / warn / error / debug`、未捕获的异常与调用栈，以及 `Host.http` 超时或 `>= 400` 错误，都会统一写入单文件日志 `<data_dir>/cache/diagnostic.log`。

- 每次启动 LiveDeck 会**自动覆写**该文件，单次运行硬上限 **10 MB**；
- 在客户端 **设置 → 通用 → 缓存与存储** 中可一键 **打开 / 复制** 日志路径，执行 **清理缓存** 时也会一并清除。
