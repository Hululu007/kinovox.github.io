"use client";

import React from "react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { CodeTabs } from "@/components/CodeTabs";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { ManifestGenerator } from "@/components/ManifestGenerator";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "generator", titleZh: "交互式清单生成器", titleEn: "Interactive Manifest Builder" },
  { id: "cms-t4", titleZh: "方式一：零代码 CMS / T4 源", titleEn: "1. Zero-Code CMS & T4" },
  { id: "script-js", titleZh: "方式二：script_js 点播插件", titleEn: "2. script_js VOD Plugin" },
  { id: "zip-bundle", titleZh: "方式三：多模块 ZIP 工程", titleEn: "3. Multi-Module ZIP Bundle" },
  { id: "danmaku-source", titleZh: "方式四：点播弹幕源", titleEn: "4. Danmaku Providers" },
  { id: "verify", titleZh: "校验、镜像与发布清单", titleEn: "Hosting & Verification" },
];

export default function CreateSourceDocsPage() {
  const { lang } = usePrefs();

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "源制作指南" : "Authoring Guide"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "制作你自己的 LiveDeck 源" : "Build Your Own LiveDeck Source"}
        </h1>
        <p>
          {lang === "zh"
            ? "从零编写一份可订阅分发的 manifest.json：既可以直接接入免代码的 CMS / T4 / DandanPlay 接口，也可以使用 QuickJS 编写单文件 .js 或多模块 .zip 爬虫插件。"
            : "Create your own subscribable manifest.json — either declarative zero-code CMS/T4/http_api entries or QuickJS single-file .js and multi-module .zip plugins."}
        </p>
      </section>

      <section id="generator" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "可视化 Manifest 生成器" : "Interactive Manifest Generator"}
        </h2>
        <ManifestGenerator />
      </section>

      <section id="cms-t4" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "方式一：免代码声明 CMS / T4 源" : "1. Declarative CMS & T4 Sources"}
        </h2>
        <p>
          {lang === "zh"
            ? "如果上游已经是标准苹果 CMS V10 JSON/XML 接口或 T4 接口，只需 10 行 JSON 即可完成接入，并可顺便绑定 M3U8 广告过滤规则。"
            : "Standard MacCMS V10 and T4 endpoints work declaratively with zero JavaScript."}
        </p>
        <CodeBlock
          language="json"
          filename="cms-t4-manifest.json"
          code={`{
  "schema": "livedeck.manifest/v1",
  "id": "cms-t4-pack",
  "name": "Standard CMS & T4 Pack",
  "adRules": [
    {
      "id": "default-hls-ad-strip",
      "hosts": [],
      "itemIds": [],
      "stripDiscontinuity": true,
      "stripOffHostSegments": true
    }
  ],
  "items": [
    {
      "id": "example-cms",
      "name": "示例 CMS 源",
      "driver": "cms",
      "capabilities": ["vod"],
      "source": { "url": "https://cms.example.com/api.php/provide/vod/" },
      "vod": { "searchable": true, "quickSearch": true }
    },
    {
      "id": "example-t4",
      "name": "示例 T4 源",
      "driver": "t4",
      "capabilities": ["vod"],
      "source": { "url": "https://t4.example.com/vod" },
      "vod": { "searchable": true, "filterable": true }
    }
  ]
}`}
        />
      </section>

      <section id="script-js" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "方式二：编写单文件 script_js 点播插件" : "2. Single-File script_js VOD Plugin"}
        </h2>
        <p>
          {lang === "zh"
            ? "在脚本顶部引入 /// <reference path=\"../sdk/livedeck-sdk.d.ts\" /> 可获得完整 TS/IDE 补全。脚本向 globalThis.LiveDeckVod 注册 5 个标准方法（支持同步或 async/Promise）："
            : "Export five core methods on globalThis.LiveDeckVod (sync or async): home, category, search, detail, and play, plus optional proxy()."}
        </p>

        <CodeBlock
          language="js"
          filename="scripts/example.js"
          showLineNumbers
          code={`/// <reference path="../sdk/livedeck-sdk.d.ts" />
(function () {
  const BASE = "https://vod.example.com";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";

  async function getHtml(path) {
    const res = await Host.http.get(Host.text.resolveUrl(BASE, path), {
      headers: { "User-Agent": UA, Referer: BASE + "/" },
      timeout: 12
    });
    if (!res.ok) Host.raise("UPSTREAM_HTTP", "HTTP " + res.status);
    return res.bodyText;
  }

  globalThis.LiveDeckVod = {
    async home({ config }) {
      const html = await getHtml("/");
      const featured = Host.html.selectAll(html, ".vod-card").map((n) => ({
        vodId: n.attrs.href || "",
        title: n.attrs.title || n.text,
        poster: Host.text.resolveUrl(BASE, n.attrs["data-src"] || ""),
        remark: Host.html.text(n.html, ".badge"),
        kind: "series"
      }));
      return {
        categories: [
          {
            id: "1",
            name: "电影",
            filters: [
              {
                key: "year",
                name: "年份",
                defaultValue: "",
                options: [
                  { value: "", label: "全部" },
                  { value: "2026", label: "2026" },
                  { value: "2025", label: "2025" }
                ]
              }
            ]
          },
          { id: "2", name: "剧集" }
        ],
        featured
      };
    },

    async category({ categoryId, page, filters }) {
      const yr = encodeURIComponent(filters.year || "");
      const html = await getHtml(\`/list/\${categoryId}?page=\${page}&year=\${yr}\`);
      const items = Host.html.selectAll(html, ".vod-card").map((n) => ({
        vodId: n.attrs.href || "",
        title: n.attrs.title || n.text,
        poster: Host.text.resolveUrl(BASE, n.attrs["data-src"] || "")
      }));
      return { items, page, hasMore: items.length >= 20 };
    },

    async search({ keyword, page }) {
      const html = await getHtml(\`/search?wd=\${Host.codec.urlEncode(keyword)}&page=\${page}\`);
      const items = Host.html.selectAll(html, ".search-item").map((n) => ({
        vodId: Host.html.attr(n.html, "a", "href") || "",
        title: Host.html.text(n.html, "a.title"),
        poster: Host.html.attr(n.html, "img", "src")
      }));
      return { items, page, hasMore: false };
    },

    async detail({ vodId }) {
      const html = await getHtml(vodId);
      // 若接口返回 $$$ / # / $ 分隔串，可直接用 Host.text.parseDelimitedSources
      return {
        vodId,
        title: Host.html.text(html, "h1.title"),
        synopsis: Host.html.text(html, ".synopsis"),
        year: 2026,
        sources: [
          {
            sourceId: "line1",
            name: "高速直连",
            episodes: [
              { episodeId: "ep1", name: "第01集", index: 0, episodeNumber: 1, playData: vodId + "#1" }
            ]
          }
        ]
      };
    },

    async play({ playData }) {
      return {
        streams: [
          {
            label: "1080P HLS",
            url: "https://cdn.example.com/hls/master.m3u8",
            headers: { Referer: BASE + "/" }
          }
        ],
        subtitles: [
          {
            label: "简体中文",
            lang: "zh",
            format: "srt",
            url: "https://cdn.example.com/sub/ep1.srt"
          }
        ],
        skip: {
          intro: [0, 88.5],
          outro: [2420, 2560]
        },
        danmakuTracks: [
          {
            label: "B 站弹幕",
            format: "bilibili_xml",
            url: "https://comment.bilibili.com/123456.xml"
          }
        ]
      };
    }
  };
})();`}
        />
      </section>

      <section id="zip-bundle" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "方式三：多模块 ZIP 工程与本地代理" : "3. Multi-Module ZIP & Local Proxy"}
        </h2>
        <p>
          {lang === "zh"
            ? "当脚本体积较大需要拆分子模块或内置 JSON 码表时，可打包成 .zip 并在 source 中指定 entry（默认 index.js）。沙盒内支持相对路径 CommonJS require(\"./lib/parser\")，限制访问包根目录以内文件（禁止 .. 越狱）。"
            : "Bundle multiple JS/JSON files into a .zip and load modules with jailed relative require(\"./lib/parser\")."}
        </p>

        <CodeTabs
          tabs={[
            {
              label: "ZIP 目录结构",
              language: "text",
              filename: "my-plugin.zip",
              code: `my-plugin.zip
├── index.js          # 入口脚本（globalThis.LiveDeckVod）
├── meta.json         # 静态配置 / 码表 JSON
└── lib/
    └── crypto.js     # 自定义加解密或签名工具（module.exports = ...）`,
            },
            {
              label: "plugin_proxy:// 示例",
              language: "js",
              filename: "proxy-example.js",
              code: `globalThis.LiveDeckVod = {
  // ...
  async play({ playData }) {
    return {
      streams: [{ label: "中继加密流", url: "plugin_proxy://stream?id=" + playData }]
    };
  },
  async proxy({ path, query, params, headers }) {
    const upstream = await Host.http.get("https://cdn.example.com/key.bin", {
      responseType: "base64"
    });
    return {
      status: 200,
      contentType: "video/mp2t",
      bodyBase64: upstream.bodyBase64,
      stripImageHeader: false // 若需剥离伪装 PNG 头部的切片可设为 true
    };
  }
};`,
            },
          ]}
        />
      </section>

      <section id="danmaku-source" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "方式四：制作点播弹幕源" : "4. Creating VOD Danmaku Providers"}
        </h2>
        <CodeTabs
          tabs={[
            {
              label: "http_api（免代码）",
              language: "json",
              filename: "danmaku-http-api.json",
              code: `{
  "id": "my-danmu-api",
  "name": "自建弹幕库",
  "driver": "http_api",
  "capabilities": ["danmaku"],
  "source": { "url": "https://danmu.example.com/api/v2" },
  "danmaku": {
    "protocol": "danmu_api",
    "format": "dandanplay_json",
    "priority": 100,
    "autoMatch": true
  }
}`,
            },
            {
              label: "script_js 弹幕源",
              language: "js",
              filename: "danmaku-script.js",
              code: `globalThis.LiveDeckVod = {
  async searchDanmaku({ keyword, year, season, episode }) {
    // 返回 matches 数组供自动/手动匹配
    return {
      matches: [
        {
          episodeId: "ep-1001",
          animeTitle: keyword,
          episodeTitle: "第" + (episode || 1) + "集",
          episodeNumber: episode || 1,
          commentCount: 840
        }
      ]
    };
  },
  async getDanmaku({ episodeId, title, episode, playUrl }) {
    // 支持直接返回 comments 数组，或返回 { url, format } 交由 Rust 引擎拉取解析
    return {
      comments: [
        { timeSec: 12.5, mode: 0, color: 16777215, text: "前方高能" }
      ]
    };
  }
};`,
            },
          ]}
        />
      </section>

      <section id="verify" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "托管分发与 SHA-256 校验" : "Hosting, Mirrors & Verification"}
        </h2>
        <p>
          {lang === "zh"
            ? "将 manifest.json 与 scripts/ 推送到 GitHub 仓库后，把 Raw 地址与 jsDelivr 镜像地址同时加入 mirrors 字段即可为终端用户提供自动多线容灾。发布生产源时建议为 .js / .zip 补充 source.sha256 哈希。"
            : "Push manifest.json and scripts/ to GitHub, add CDN prefixes to mirrors[], and include source.sha256 hashes for immutable releases."}
        </p>
        <Callout variant="tip" title={lang === "zh" ? "本地快速测试" : "Quick Local Testing"}>
          {lang === "zh"
            ? "在 LiveDeck 客户端「添加订阅」中可直接选择本地 manifest.json 文件导入验证，确认无误后再提交推送到 GitHub Raw 订阅链接。"
            : "Pick your local manifest.json directly inside LiveDeck's Add Subscription dialog to test live before publishing to GitHub."}
        </Callout>
      </section>
    </DocsShell>
  );
}
