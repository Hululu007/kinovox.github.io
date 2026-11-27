"use client";

import React from "react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { CodeTabs } from "@/components/CodeTabs";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "python-drpy", titleZh: "1. Python / TVBox / drpy 迁移", titleEn: "1. Python / TVBox / drpy" },
  { id: "cms-t4", titleZh: "2. 苹果 CMS & T4 迁移", titleEn: "2. MacCMS & T4" },
  { id: "angellive-simple", titleZh: "3. AngelLive / SimpleLive 迁移", titleEn: "3. AngelLive / SimpleLive" },
  { id: "iptv-danmaku", titleZh: "4. IPTV 与弹幕库迁移", titleEn: "4. IPTV & Danmaku" },
  { id: "pitfalls", titleZh: "5. 常见迁移踩坑清单", titleEn: "5. Common Pitfalls" },
];

export default function MigrationDocsPage() {
  const { lang } = usePrefs();

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "迁移指南与实战" : "Migration Playbooks"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh"
            ? "常见源与爬虫迁移至 LiveDeck 教程"
            : "Migrating Existing Sources & Spiders to LiveDeck"}
        </h1>
        <p>
          {lang === "zh"
            ? "本页提供从 Python Spider / TVBox (drpy) / 苹果 CMS / T4 / AngelLive / SimpleLive / danmu_api 迁移至 LiveDeck 的完整对照表与逐行代码实例。"
            : "Complete mapping tables and real-world side-by-side examples for porting Python spiders, TVBox drpy rules, MacCMS, AngelLive, and danmu_api."}
        </p>
      </section>

      <section id="python-drpy" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "1. Python / TVBox / drpy 爬虫迁移到 script_js" : "1. Python / TVBox / drpy -> script_js"}
        </h2>

        <h3 className="text-base font-semibold text-[var(--ink)]">
          {lang === "zh" ? "方法与常用库对照表" : "Method & Library Equivalents"}
        </h3>
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink)]">
                <th className="px-4 py-3 font-semibold">Python / TVBox / drpy</th>
                <th className="px-4 py-3 font-semibold">LiveDeck QuickJS</th>
                <th className="px-4 py-3 font-semibold">{lang === "zh" ? "差异说明" : "Notes"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] font-mono text-xs">
              <tr>
                <td className="px-4 py-2.5">homeContent(filter)</td>
                <td className="px-4 py-2.5 text-[var(--accent)]">LiveDeckVod.home(&#123; config &#125;)</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "返回 { categories, featured }" : "Returns { categories, featured }"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">categoryContent(tid, pg, filter, extend)</td>
                <td className="px-4 py-2.5 text-[var(--accent)]">LiveDeckVod.category(&#123; categoryId, page, filters &#125;)</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "返回 { items, page, hasMore }" : "Returns { items, page, hasMore }"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">searchContent(key, quick, pg)</td>
                <td className="px-4 py-2.5 text-[var(--accent)]">LiveDeckVod.search(&#123; keyword, page &#125;)</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "返回 { items, page, hasMore }" : "Returns { items, page, hasMore }"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">detailContent(ids)</td>
                <td className="px-4 py-2.5 text-[var(--accent)]">LiveDeckVod.detail(&#123; vodId &#125;)</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "可用 Host.text.parseDelimitedSources 解析 $$$" : "Use Host.text.parseDelimitedSources"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">playerContent(flag, id, vipFlags)</td>
                <td className="px-4 py-2.5 text-[var(--accent)]">LiveDeckVod.play(&#123; vodId, sourceId, episodeId, playData &#125;)</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "返回 { streams, headers, danmakuTracks, skip }" : "Returns { streams, subtitles, skip, danmakuTracks }"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">localProxy(params)</td>
                <td className="px-4 py-2.5 text-[var(--accent)]">LiveDeckVod.proxy(&#123; path, params, headers &#125;)</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "配合 plugin_proxy:// 协议" : "Dispatched via plugin_proxy://"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">requests / aiohttp / fetch</td>
                <td className="px-4 py-2.5 text-emerald-600 dark:text-emerald-400">Host.http.get / post / batch</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "原生 Rust HTTP，并发支持 Host.http.batch" : "Native Rust reqwest HTTP"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">pq / BeautifulSoup / pdfa / pdfh / pd</td>
                <td className="px-4 py-2.5 text-emerald-600 dark:text-emerald-400">Host.html.selectAll / pdfa / pdfh / pd / xpath</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "完整兼容 drpy && 与 -- 语法" : "Native drpy pdfa/pdfh/pd syntax"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">CryptoJS / pycryptodome (AES/DES/RSA)</td>
                <td className="px-4 py-2.5 text-emerald-600 dark:text-emerald-400">Host.crypto.aesDecrypt / rsaPublicDecrypt / hmac</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "C/Rust 实现，零纯 JS 性能损耗" : "Native Rust crypto"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">opencc / GBK 转码 / gzip</td>
                <td className="px-4 py-2.5 text-emerald-600 dark:text-emerald-400">Host.text.s2t / Host.codec.decodeText / gzipDecompress</td>
                <td className="px-4 py-2.5 font-sans">
                  {lang === "zh" ? "内置繁简转换与多种字符集解码" : "Built-in s2t/t2s & GBK/gzip"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 className="pt-2 text-base font-semibold text-[var(--ink)]">
          {lang === "zh" ? "实战迁移对比：带 AES 解密与剧集串解析的网站" : "Real Example: Encrypted HTML Spider Migration"}
        </h3>

        <CodeTabs
          tabs={[
            {
              label: "迁移后: LiveDeck script_js",
              language: "js",
              filename: "migrated-site.js",
              showLineNumbers: true,
              code: `(function () {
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

    async detail({ vodId }) {
      const r = await Host.http.get(Host.text.resolveUrl(HOST, vodId));
      // 假设网页内嵌加密播放列表: vod_play_from + encrypted_urls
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
        sources: Host.text.parseDelimitedSources(playFrom, plainUrls)
      };
    },

    async play({ playData }) {
      const playerJson = Host.text.extractJson(
        (await Host.http.get(Host.text.resolveUrl(HOST, playData))).bodyText,
        "var player_aaaa="
      );
      const parsed = JSON.parse(playerJson || "{}");
      return {
        streams: [{ label: "默认线路", url: parsed.url, headers: { Referer: HOST + "/" } }]
      };
    }
  };
})();`,
            },
            {
              label: "迁移前: Python Spider",
              language: "python",
              filename: "legacy_spider.py",
              showLineNumbers: true,
              code: `class Spider(BaseSpider):
    host = "https://site.example.com"

    def homeContent(self, filter):
        html = self.fetch(self.host + "/").text
        cards = self.pdfa(html, ".module-items .module-item")
        videos = []
        for c in cards:
            videos.append({
                "vod_id": self.pdfh(c, "a&&href"),
                "vod_name": self.pdfh(c, "a&&title"),
                "vod_pic": self.pd(c, "img&&data-original", self.host),
                "vod_remarks": self.pdfh(c, ".module-item-note&&Text")
            })
        return {"class": [{"type_id": "1", "type_name": "电影"}], "list": videos}

    def detailContent(self, ids):
        html = self.fetch(self.host + ids[0]).text
        cipher = re.search(r'var raw_urls="([^"]+)";', html).group(1)
        plain_urls = aes_cbc_decrypt(cipher, "1234567890123456", "6543210987654321")
        play_from = "$$$".join(pq(html)(".module-tab-item span").texts())
        return {"list": [{"vod_name": self.pdfh(html, "h1&&Text"), "vod_play_from": play_from, "vod_play_url": plain_urls}]}`,
            },
          ]}
        />
      </section>

      <section id="cms-t4" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "2. 苹果 CMS V10 & TVBox sites 配置迁移" : "2. MacCMS V10 & TVBox Config Migration"}
        </h2>
        <p>
          {lang === "zh"
            ? "原有 TVBox sites[] 中的 type: 0 / type: 1（CMS JSON/XML）和 type: 4（T4）无需写任何脚本，直接映射到 manifest.json 的 items，且可将原散落的播放器请求头与去广告规则统一声明在顶层。"
            : "TVBox type 0/1 (MacCMS) and type 4 (T4) entries convert directly to declarative driver: \"cms\" / \"t4\" items."}
        </p>

        <CodeTabs
          tabs={[
            {
              label: "LiveDeck manifest.json",
              language: "json",
              code: `{
  "schema": "livedeck.manifest/v1",
  "id": "migrated-sites",
  "name": "Migrated CMS & T4",
  "adRules": [
    {
      "id": "strip-ads",
      "hosts": [],
      "itemIds": ["site-a"],
      "stripDiscontinuity": true,
      "stripOffHostSegments": true
    }
  ],
  "items": [
    {
      "id": "site-a",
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
}`,
            },
            {
              label: "原 TVBox 配置片段",
              language: "json",
              code: `{
  "sites": [
    { "key": "site_a", "name": "资源站 A", "type": 1, "api": "https://api.example.com/api.php/provide/vod/", "searchable": 1 },
    { "key": "site_t4", "name": "T4 站点", "type": 4, "api": "https://t4.example.com/vod", "searchable": 1 }
  ]
}`,
            },
          ]}
        />
      </section>

      <section id="angellive-simple" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "3. AngelLive / SimpleLive 数据与插件迁移" : "3. AngelLive & SimpleLive Migration"}
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            <strong className="text-[var(--ink)]">
              {lang === "zh" ? "直播插件几乎零改动运行：" : "Near-zero-change plugin runtime:"}
            </strong>{" "}
            {lang === "zh"
              ? "LiveDeck 原生兼容 AngelLive 插件仓库订阅（plugins.json）、LiveParsePlugin 方法签名、Host.http 的平铺/认证信封两种写法，以及 plugin_js_v1 实时弹幕状态机。"
              : "LiveDeck runs AngelLive plugin_repo feeds, LiveParsePlugin exports, and plugin_js_v1 danmaku workers directly."}
          </li>
          <li>
            <strong className="text-[var(--ink)]">
              {lang === "zh" ? "收藏与历史记录一键导入：" : "Favorites & history import:"}
            </strong>{" "}
            {lang === "zh"
              ? "在「设置 → 备份与同步」可直接选择 AngelLive 导出文件或 SimpleLive JSON 备份，LiveDeck 会自动映射平台 ID 与分组偏好。"
              : "Import AngelLive and SimpleLive JSON backups directly in Settings → Backup & Sync."}
          </li>
        </ul>
      </section>

      <section id="iptv-danmaku" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "4. 自建 danmu_api 与弹弹Play 对接迁移" : "4. danmu_api & DandanPlay Migration"}
        </h2>
        <CodeBlock
          language="json"
          filename="danmu-provider.json"
          code={`{
  "id": "selfhosted-danmu",
  "name": "我的弹幕库",
  "driver": "http_api",
  "capabilities": ["danmaku"],
  "source": { "url": "https://danmu.myserver.com/your-token" },
  "danmaku": {
    "protocol": "danmu_api",
    "format": "dandanplay_json",
    "priority": 120,
    "autoMatch": true
  }
}`}
        />
      </section>

      <section id="pitfalls" className="space-y-3">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "5. 常见迁移踩坑检查表" : "5. Common Migration Pitfalls"}
        </h2>
        <Callout variant="warning" title={lang === "zh" ? "移植时注意这 4 点" : "Watch Out For These 4 Details"}>
          <ul className="list-disc space-y-1.5 pl-4 text-xs sm:text-sm">
            <li>
              <strong className="text-[var(--ink)]">timeout 单位与单次执行预算</strong>：Host.http 的
              timeout 为秒（默认自动对齐安全预算），单次脚本调用超时为 8 秒（直播插件 30 秒），多页面抓取请优先用{" "}
              <code className="font-mono">Host.http.batch(requests, concurrency)</code>。
            </li>
            <li>
              <strong className="text-[var(--ink)]">返回值字段名</strong>：点播条目用{" "}
              <code className="font-mono">vodId / title / poster / remark</code>（驼峰），而非蛇形{" "}
              <code className="font-mono">vod_id / vod_name / vod_pic</code>。
            </li>
            <li>
              <strong className="text-[var(--ink)]">中文繁简搜索</strong>：若源是繁体站，无需自己在搜索里额外转繁体——LiveDeck 后端在首次搜索为空时会自动用繁体关键词重试一次。
            </li>
            <li>
              <strong className="text-[var(--ink)]">响应体二进制</strong>：图片或密钥流等非 UTF-8 响应请传{" "}
              <code className="font-mono">responseType: "base64"</code> 或 <code className="font-mono">"bytes"</code>，避免 UTF-8 替换破坏数据。
            </li>
          </ul>
        </Callout>
      </section>
    </DocsShell>
  );
}
