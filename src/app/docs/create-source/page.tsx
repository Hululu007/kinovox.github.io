"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { CodeTabs } from "@/components/CodeTabs";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { ManifestGenerator } from "@/components/ManifestGenerator";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "generator", titleZh: "交互式 Manifest 构建器", titleEn: "Interactive Builder" },
  { id: "recipe-cms-t4", titleZh: "范式 1：零代码 CMS / T4 + 去广告", titleEn: "Recipe 1: CMS & T4" },
  { id: "recipe-html", titleZh: "范式 2：HTML 抓取与筛选器", titleEn: "Recipe 2: HTML & Filters" },
  { id: "recipe-encrypted-api", titleZh: "范式 3：AES/HMAC 签名 API + 缓存", titleEn: "Recipe 3: Encrypted API & Cache" },
  { id: "recipe-dash-danmaku", titleZh: "范式 4：DASH 分离流 + 字幕 + 弹幕", titleEn: "Recipe 4: DASH, Subtitles & Skip" },
  { id: "recipe-zip-proxy", titleZh: "范式 5：多模块 ZIP 与 livedeck-proxy://", titleEn: "Recipe 5: ZIP Bundle & Proxy" },
  { id: "publish", titleZh: "校验、SHA-256 与镜像分发", titleEn: "Validation & Mirrors" },
];

export default function CreateSourceDocsPage() {
  const { lang } = usePrefs();

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "点播源制作指南" : "VOD Authoring Guide"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "从零制作 LiveDeck 影视源（5 大实战范式）" : "Build Your Own LiveDeck VOD Source"}
        </h1>
        <p>
          {lang === "zh"
            ? "本章覆盖从 10 行免代码配置到完整 QuickJS 爬虫的全流程实战范式，涵盖动态多维度筛选、AES/HMAC 签名 API、DASH 音画分离流、内联/外挂字幕、跳过片头片尾，以及多模块 .zip 打包和伪装图片头切片代理。如需查看直播插件开发请见「制作直播扩展插件」。"
            : "From 10-line declarative CMS/T4 entries to full QuickJS scrapers with AES/HMAC signing, DASH split streams, subtitles, skip markers, multi-module ZIPs, and livedeck-proxy:// relays."}
        </p>
      </section>

      <section id="generator" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "交互式 Manifest 构建器" : "Interactive Manifest Builder"}
        </h2>
        <ManifestGenerator />
      </section>

      {/* Recipe 1 */}
      <section id="recipe-cms-t4" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "范式 1：零代码 CMS / T4 源与 HLS 广告切片过滤" : "Recipe 1: Zero-Code CMS / T4 + Ad Rules"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "苹果 CMS V10（JSON / XML）与 T4 接口可直接以声明方式接入；将 vod.danmakuIds 指向同清单中的弹幕源 ID 即可自动关联弹幕，再结合 adRules 即可自动剥离插播广告切片："
            : "MacCMS V10 and T4 endpoints work without any JS. Bind vod.danmakuIds for automatic danmaku and adRules to clean ad breaks:"}
        </p>
        <CodeBlock
          language="json"
          filename="cms-t4-pack.json"
          code={`{
  "$schema": "https://livedeck-app.github.io/schemas/livedeck.manifest.v1.schema.json",
  "schema": "livedeck.manifest/v1",
  "id": "cms-t4-collection",
  "name": "Standard CMS & T4",
  "adRules": [
    {
      "id": "clean-hls-ads",
      "hosts": [],
      "itemIds": ["site-cms"],
      "stripDiscontinuity": true,
      "stripOffHostSegments": true,
      "segmentUrlRegex": ["/ad/", "_ad_", "guanggao"],
      "maxSuspectSegmentSec": 35.0
    }
  ],
  "items": [
    {
      "id": "site-cms",
      "name": "蓝光资源 CMS",
      "driver": "cms",
      "capabilities": ["vod"],
      "source": { "url": "https://cms.example.com/api.php/provide/vod/" },
      "vod": { "searchable": true, "quickSearch": true, "danmakuIds": ["ddp"] },
      "playback": { "relay": "auto" }
    },
    {
      "id": "site-t4",
      "name": "示例 T4 接口",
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
}`}
        />
      </section>

      {/* Recipe 2 */}
      <section id="recipe-html" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "范式 2：HTML 网页爬虫、多条件筛选与 $$$ 解析" : "Recipe 2: HTML Scraper & Multi-Filters"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "借助原生 Host.html（CSS/XPath/pdfa/pdfh/pd）、Host.text.extractJson 与 Host.text.parseDelimitedSources，几十行简洁 JS 即可完成整站爬取："
            : "Combine Host.html (pdfa/pdfh/pd), Host.text.extractJson and parseDelimitedSources for concise, fast scrapers:"}
        </p>
        <CodeBlock
          language="js"
          filename="scripts/html-site.js"
          showLineNumbers
          code={`/// <reference path="../sdk/livedeck-sdk.d.ts" />
(function () {
  const BASE = "https://vod.example.com";

  async function fetchHtml(path) {
    const res = await Host.http.get(Host.text.resolveUrl(BASE, path), {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36",
        Referer: BASE + "/"
      },
      timeout: 12
    });
    if (!res.ok) Host.raise("UPSTREAM_HTTP", "HTTP " + res.status);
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
    async home() {
      const html = await fetchHtml("/");
      const yearOptions = [
        { value: "", label: "全部" },
        { value: "2026", label: "2026" },
        { value: "2025", label: "2025" },
        { value: "2024", label: "2024" }
      ];
      return {
        categories: [
          {
            id: "1",
            name: "电影",
            filters: [{ key: "year", name: "年份", defaultValue: "", options: yearOptions }]
          },
          {
            id: "2",
            name: "剧集",
            filters: [{ key: "year", name: "年份", defaultValue: "", options: yearOptions }]
          }
        ],
        featured: parseCards(html).slice(0, 24)
      };
    },

    async category({ categoryId, page, filters }) {
      const yr = filters.year ? "-" + filters.year : "";
      const html = await fetchHtml("/show/" + categoryId + yr + "/page/" + page + ".html");
      const items = parseCards(html);
      return { items, page, hasMore: items.length >= 20 };
    },

    async search({ keyword, page }) {
      const html = await fetchHtml("/search/" + Host.codec.urlEncode(keyword) + "/page/" + page + ".html");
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
})();`}
        />
      </section>

      {/* Recipe 3 */}
      <section id="recipe-encrypted-api" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "范式 3：AES 解密、HMAC/MD5 签名与 Host.cache 缓存" : "Recipe 3: AES/HMAC Signing + Cache"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "许多移动端 App 接口需要动态签名和 AES-128-CBC 响应解密。建议把高开销的密钥/域名探测结果放进 Host.cache（进程内内存缓存）或 Host.storage（持久化磁盘），避免每次分页都重新握手。"
            : "Cache dynamic tokens or host endpoints in Host.cache while using native Host.crypto for HMAC signing and AES response decryption."}
        </p>
        <CodeBlock
          language="js"
          filename="scripts/encrypted-app-api.js"
          code={`const AES_KEY = "0123456789abcdef";
const AES_IV = "abcdef9876543210";

async function signedGet(path, queryObj) {
  let token = Host.cache.get("api_token");
  if (!token) {
    const authRes = await Host.http.post("https://app.example.com/v1/guest", "{}");
    token = authRes.json().token;
    Host.cache.set("api_token", token, 600); // 缓存 10 分钟
  }

  const ts = String(Math.floor(Host.time.nowMillis() / 1000));
  const sig = Host.crypto.hmac("sha256", "app-secret-key", path + "|" + ts + "|" + token);

  const res = await Host.http.get("https://app.example.com" + path, {
    params: queryObj,
    headers: { "X-Timestamp": ts, "X-Token": token, "X-Sign": sig }
  });

  const cipherText = res.json().payload;
  const plain = Host.crypto.aesDecrypt({
    data: cipherText,
    dataEncoding: "base64",
    key: AES_KEY,
    iv: AES_IV,
    mode: "cbc",
    padding: "pkcs7",
    outputEncoding: "utf8"
  });
  return JSON.parse(plain);
}`}
        />
      </section>

      {/* Recipe 4 */}
      <section id="recipe-dash-danmaku" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "范式 4：DASH 音画分离流、多字幕与片头片尾跳过" : "Recipe 4: DASH Streams, Subtitles & Skip"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "play() 返回多个 streams 时玩家可在 HUD 一键切换清晰度；提供 videoUrl + audioUrl 时 libmpv 自动音画同步合流；subtitles 支持 URL 或直接内联文本 body。"
            : "Return multiple streams for quality switching, paired videoUrl+audioUrl for DASH playback, URL/inline subtitles, and skip intervals."}
        </p>
        <CodeBlock
          language="js"
          filename="play-rich-result.js"
          code={`async function play({ playData }) {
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
        label: "1080P MP4 兜底",
        url: "https://cdn.example.com/fallback_1080p.mp4"
      }
    ],
    subtitles: [
      { label: "简体中文 (SRT)", lang: "zh", format: "srt", url: "https://cdn.example.com/zh.srt" },
      { label: "内联双语", lang: "zh-en", format: "srt", body: "1\\n00:00:01,000 --> 00:00:04,000\\n欢迎观看" }
    ],
    skip: {
      intro: [5.5, 92.0],
      outro: [2420.0, 2550.0],
      segments: [{ start: 600.0, end: 625.0, kind: "ad" }]
    },
    danmakuTracks: [
      {
        label: "官方时间轴弹幕",
        format: "bilibili_xml",
        url: "https://comment.example.com/1001.xml"
      }
    ]
  };
}`}
        />
      </section>

      {/* Recipe 5 */}
      <section id="recipe-zip-proxy" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "范式 5：多模块 ZIP 工程与 livedeck-proxy:// 切片解密" : "Recipe 5: Multi-Module ZIP & Proxy"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "当脚本需要使用公共工具模块或内置 JSON 映射表时，可将目录打包为 .zip 并在包内使用相对 require(\"./lib/parser\")。若上游 TS 切片伪装了 PNG/GIF 图片头部，返回 livedeck-proxy:// 并在 proxy() 中设置 stripImageHeader: true，Rust 中继会自动剥离伪造头并恢复 MPEG-TS 0x47 同步字节："
            : "Package multi-file plugins as .zip archives with relative require(). Use livedeck-proxy:// and stripImageHeader: true when upstream disguises TS segments with PNG/image headers."}
        </p>

        <CodeTabs
          tabs={[
            {
              label: "ZIP 目录 & index.js",
              language: "js",
              filename: "index.js",
              code: `// 目录结构: zip/index.js, zip/lib/crypto.js, zip/meta.json
const meta = require("./meta.json");
const helper = require("./lib/crypto");

globalThis.LiveDeckVod = {
  async home() { /* ... */ },
  // ...
  async play({ playData }) {
    return {
      streams: [{ label: "中继线路", url: "livedeck-proxy://hls.m3u8?id=" + playData }]
    };
  },
  async proxy({ path, query, params, headers }) {
    if (path === "hls.m3u8") {
      return {
        status: 200,
        contentType: "application/vnd.apple.mpegurl",
        body: "#EXTM3U\\n#EXTINF:5.0,\\nlivedeck-proxy://seg.ts?id=" + params.id + "\\n"
      };
    }
    return {
      upstreamUrl: "https://cdn.example.com/disguised_seg.png",
      headers: { Referer: meta.referer },
      stripImageHeader: true
    };
  }
};`,
            },
            {
              label: "manifest.json 引用 ZIP",
              language: "json",
              filename: "manifest.json",
              code: `{
  "id": "multi-mod-vod",
  "name": "多模块插件示例",
  "driver": "script_js",
  "capabilities": ["vod"],
  "source": {
    "url": "https://cdn.example.com/plugins/multi-mod.zip",
    "format": "zip",
    "entry": "index.js",
    "version": "1.0.0",
    "sha256": "<64-char hex>"
  }
}`,
            },
          ]}
        />
      </section>

      {/* Validation & Mirrors */}
      <section id="publish" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "校验、镜像容灾与发布规范" : "Validation, SHA-256 & Mirror Publishing"}
        </h2>
        <CodeBlock
          language="bash"
          filename="verify-manifest.sh"
          code={`# 1. 计算脚本或 ZIP 包 SHA-256（建议写入 source.sha256 确保完整性）
sha256sum scripts/html-site.js

# 2. 格式校验与本地试跑
# 在 LiveDeck 客户端「扩展与源 -> 添加订阅」中点击选择本地 manifest.json，
# 验证勾选、点播主页、搜索与起播全部正常后，再提交推送到 GitHub Raw + mirrors。`}
        />
        <Callout variant="tip" title={lang === "zh" ? "下一步" : "Next Step"}>
          <Link href="/docs/types/" className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline">
            <span>{lang === "zh" ? "查阅全部返回数据结构与 VodErrorCode 排查" : "See all return types & VodErrorCode"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Callout>
      </section>
    </DocsShell>
  );
}
