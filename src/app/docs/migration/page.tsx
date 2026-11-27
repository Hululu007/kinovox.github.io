"use client";

import React from "react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { CodeTabs } from "@/components/CodeTabs";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "python-spider", titleZh: "1. Python / CatVod / FongMi 爬虫迁移", titleEn: "1. Python / CatVod / FongMi" },
  { id: "drpy-rules", titleZh: "2. drpy / drpyS 规则源迁移", titleEn: "2. drpy / drpyS Rules" },
  { id: "cms-t4", titleZh: "3. 苹果 CMS V10 & TVBox sites 迁移", titleEn: "3. MacCMS & T4" },
  { id: "angellive-simple", titleZh: "4. AngelLive / SimpleLive 迁移", titleEn: "4. AngelLive & SimpleLive" },
  { id: "iptv-danmaku", titleZh: "5. IPTV 与弹幕库迁移", titleEn: "5. IPTV & Danmaku" },
  { id: "pitfalls", titleZh: "6. 常见踩坑与性能调优清单", titleEn: "6. Pitfalls & Tuning" },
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
            ? "从其他生态迁移到 LiveDeck 完整指南"
            : "Migrating Existing Sources & Spiders to LiveDeck"}
        </h1>
        <p>
          {lang === "zh"
            ? "本手册提供从 Python Spider（CatVod / TVBox / FongMi）、drpy/drpy2 JS 规则、苹果 CMS V10 / T4、AngelLive / SimpleLive，以及 M3U / danmu_api 迁移到 LiveDeck 的逐行字段映射、标准库替换表及真实前后代码对照。"
            : "Step-by-step mappings and full before/after examples from Python spiders, drpy rules, MacCMS, T4, AngelLive, SimpleLive & danmu_api."}
        </p>
      </section>

      {/* 1. Python Spider */}
      <section id="python-spider" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "1. Python / CatVod / FongMi Spider 迁移" : "1. Python / CatVod / FongMi -> script_js"}
        </h2>

        <h3 className="text-sm font-semibold text-[var(--ink)]">
          {lang === "zh" ? "1.1 方法与返回字段对照表" : "1.1 Methods & Field Mapping"}
        </h3>
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-3.5 py-2.5 font-medium">TVBox / Python Spider</th>
                <th className="px-3.5 py-2.5 font-medium">LiveDeck QuickJS</th>
                <th className="px-3.5 py-2.5 font-medium">{lang === "zh" ? "细节差异" : "Notes"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["homeContent(filter)", "LiveDeckVod.home({ config })", "返回 { categories, featured }；filters 挂在每个 category 下"],
                ["categoryContent(tid, pg, filter, extend)", "LiveDeckVod.category({ categoryId, page, filters, config })", "返回 { items, page, hasMore }；extend 直接就是 filters 对象"],
                ["searchContent(key, quick, pg)", "LiveDeckVod.search({ keyword, page, config })", "单源搜索总预算 5 秒；简搜无结果时宿主自动用繁体重试"],
                ["detailContent(ids)", "LiveDeckVod.detail({ vodId, config })", "返回单个对象（非数组）；可直接用 Host.text.parseDelimitedSources 解析 $$$"],
                ["playerContent(flag, id, vipFlags)", "LiveDeckVod.play({ vodId, sourceId, episodeId, playData })", "返回 { streams, subtitles?, skip?, danmakuTracks? }"],
                ["localProxy(params)", "LiveDeckVod.proxy({ path, query, params, headers })", "由 livedeck-proxy://<path>?... URL 触发"],
                ["vod_id / vod_name / vod_pic / vod_remarks", "vodId / title / poster / remark", "驼峰命名；synopsis / actors[] / directors[] 对应简介与演职表"],
                ["requests / aiohttp / urllib", "Host.http.get / post / request / batch", "异步 Promise；timeout 单位为秒"],
                ["BeautifulSoup / lxml / pyquery", "Host.html.selectAll / xpath / pdfa / pdfh / pd", "原生 Rust scraper，不依赖第三方 npm 包"],
                ["pycryptodome / CryptoJS (AES/DES/RSA)", "Host.crypto.aesDecrypt / desDecrypt / rsaPublicDecrypt", "支持 CBC/ECB/CTR/GCM 与 PKCS5/PKCS7/Zero/None"],
                ["gzip / zlib / gbk / opencc", "Host.codec.gzipDecompress / decodeText / Host.text.s2t", "内置 GBK/GB18030 转码与繁简互转"],
              ].map(([py, ld, note]) => (
                <tr key={py}>
                  <td className="px-3.5 py-2 font-mono">{py}</td>
                  <td className="px-3.5 py-2 font-mono font-medium text-[var(--accent)]">{ld}</td>
                  <td className="px-3.5 py-2 text-[var(--ink-secondary)]">{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="pt-2 text-sm font-semibold text-[var(--ink)]">
          {lang === "zh" ? "1.2 迁移实战：带 AES 解密 + 本地代理切片" : "1.2 Real Migration: AES Decrypt + Local Proxy"}
        </h3>
        <CodeTabs
          tabs={[
            {
              label: "迁移后 (LiveDeck script_js)",
              language: "js",
              filename: "migrated-spider.js",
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

    async category({ categoryId, page }) {
      const r = await Host.http.get(HOST + "/vodtype/" + categoryId + "-" + page + ".html");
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
        streams: [{ label: "原画", url: player.url, headers: { Referer: HOST + "/" } }]
      };
    }
  };
})();`,
            },
            {
              label: "迁移前 (Python Spider)",
              language: "python",
              filename: "legacy_spider.py",
              showLineNumbers: true,
              code: `class Spider(BaseSpider):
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
        return {"list": [{"vod_name": self.pdfh(html, "h1&&Text"), "vod_play_from": play_from, "vod_play_url": plain_urls}]}`,
            },
          ]}
        />
      </section>

      {/* 2. drpy */}
      <section id="drpy-rules" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "2. drpy / drpy2 规则源迁移" : "2. drpy / drpy2 Rule Migration"}
        </h2>
        <p className="text-sm">
          {lang === "zh"
            ? "drpy 核心的选择器语法（pdfa、pdfh、pd 中的 && 链式分割、Text / Html / 属性提取）已直接内置在 QuickJS 的 Host.html 中，因此只需把静态规则表改写成显式的 async 函数即可，运行速度更快且零运行时黑盒依赖："
            : "Host.html natively supports drpy-style pdfa/pdfh/pd selectors (&& chaining, Text, Html, attributes), making drpy rule migration direct and clean."}
        </p>

        <CodeTabs
          tabs={[
            {
              label: "LiveDeck 显式函数写法",
              language: "js",
              code: `// 规则对应关系:
// 推荐: '.stui-vodlist li;a&&title;a&&data-original;.pic-text&&Text;a&&href'
async function home() {
  const html = (await Host.http.get("https://drpy.example.com/")).bodyText;
  const rows = Host.html.pdfa(html, ".stui-vodlist li");
  return {
    categories: [{ id: "1", name: "电影" }, { id: "2", name: "剧集" }],
    featured: rows.map((row) => ({
      title: Host.html.pdfh(row, "a&&title"),
      poster: Host.html.pd(row, "a&&data-original", "https://drpy.example.com"),
      remark: Host.html.pdfh(row, ".pic-text&&Text"),
      vodId: Host.html.pdfh(row, "a&&href")
    }))
  };
}`,
            },
            {
              label: "原 drpy rule 对象",
              language: "js",
              code: `var rule = {
  title: '示例站点',
  host: 'https://drpy.example.com',
  url: '/type/fyclass-fypage.html',
  class_name: '电影&剧集',
  class_url: '1&2',
  推荐: '.stui-vodlist li;a&&title;a&&data-original;.pic-text&&Text;a&&href'
};`,
            },
          ]}
        />
      </section>

      {/* 3. CMS & T4 */}
      <section id="cms-t4" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "3. 苹果 CMS V10 & TVBox sites 配置迁移" : "3. MacCMS V10 & T4 Migration"}
        </h2>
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
              label: "原 TVBox sites[]",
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

      {/* 4. AngelLive & SimpleLive */}
      <section id="angellive-simple" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "4. AngelLive / SimpleLive 数据与插件迁移" : "4. AngelLive & SimpleLive Migration"}
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            <strong className="text-[var(--ink)]">AngelLive 直播扩展：</strong>
            {lang === "zh"
              ? "直接添加 plugins.json 仓库链接或本地导入 .zip，Host.http 信封认证与 plugin_js_v1 弹幕状态机开箱即用。"
              : "Import plugins.json or local .zip directly with native LiveParsePlugin and plugin_js_v1 support."}
          </li>
          <li>
            <strong className="text-[var(--ink)]">历史与收藏备份迁移：</strong>
            {lang === "zh"
              ? "打开客户端「设置 → 备份与同步 → 导入备份」，可直接选择 AngelLive 导出包或 SimpleLive JSON 备份文件，自动转换平台 ID、直播收藏置顶与历史观看记录。"
              : "Import AngelLive and SimpleLive JSON backups directly in Settings → Backup & Sync."}
          </li>
        </ul>
      </section>

      {/* 5. IPTV & Danmaku */}
      <section id="iptv-danmaku" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "5. IPTV 与弹幕库 (danmu_api) 迁移" : "5. IPTV & danmu_api Migration"}
        </h2>
        <CodeBlock
          language="json"
          filename="danmu-api-provider.json"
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

      {/* 6. Pitfalls */}
      <section id="pitfalls" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "6. 常见迁移踩坑与性能调优（8 条必读）" : "6. Migration Pitfalls & Performance Tuning"}
        </h2>
        <Callout variant="warning" title={lang === "zh" ? "开发者核对清单" : "Developer Checklist"}>
          <ol className="list-decimal space-y-1.5 pl-4 text-xs sm:text-sm">
            <li><strong className="text-[var(--ink)]">字段名区分大小写</strong>：列表条目用 <code className="font-mono">vodId / title / poster / remark</code>，详情播放集用 <code className="font-mono">playData</code>（而非 <code className="font-mono">url</code>）。</li>
            <li><strong className="text-[var(--ink)]">detail() 同时支持结构化与 $$$ 串</strong>：老站如果吐出 <code className="font-mono">vod_play_from</code> 与 <code className="font-mono">vod_play_url</code>，推荐调用 <code className="font-mono">Host.text.parseDelimitedSources(from, url)</code> 转换为标准 <code className="font-mono">sources[]</code>。</li>
            <li><strong className="text-[var(--ink)]">单源搜索 5 秒总预算</strong>：并发搜索每个源上限 5 秒；尽量精简搜索接口的串行 HTTP 次数，多接口优先使用 <code className="font-mono">Host.http.batch()</code>。</li>
            <li><strong className="text-[var(--ink)]">繁体站无需重复搜繁体</strong>：LiveDeck 后端在首次 search() 返回空列表时会自动用繁体关键词再试一次。</li>
            <li><strong className="text-[var(--ink)]">超时单位是秒</strong>：<code className="font-mono">Host.http.get(..., {"{ timeout: 12 }"})</code> 的 timeout 单位是秒（Manifest 网络配置中的 <code className="font-mono">timeoutMs</code> 是毫秒）。</li>
            <li><strong className="text-[var(--ink)]">二进制响应</strong>：下载伪装图片切片或加密字节流时务必设置 <code className="font-mono">responseType: "base64"</code> 或 <code className="font-mono">"bytes"</code>。</li>
            <li><strong className="text-[var(--ink)]">本地测试地址 SSRF 拦截</strong>：QuickJS 默认阻止访问 127.0.0.1 和局域网 IP；调试本地 Mock 服务时请在订阅设置中勾选允许该清单访问私网。</li>
            <li><strong className="text-[var(--ink)]">无状态 Worker 复用意大利</strong>：同一个插件的 QuickJS Worker 在 45 秒空闲内会跨请求复用，但随时可能回收，重要跨重启数据请存 <code className="font-mono">Host.storage</code>，短期 Token 用 <code className="font-mono">Host.cache</code>。</li>
          </ol>
        </Callout>
      </section>
    </DocsShell>
  );
}
