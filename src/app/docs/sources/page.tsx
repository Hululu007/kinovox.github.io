"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { CodeTabs } from "@/components/CodeTabs";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "manifest-v1", titleZh: "1. livedeck.manifest/v1 清单", titleEn: "1. livedeck.manifest/v1" },
  { id: "item-fields", titleZh: "2. 条目字段与权限安全", titleEn: "2. Item Fields & Security" },
  { id: "angellive", titleZh: "3. AngelLive 直播插件源", titleEn: "3. AngelLive Plugin Repos" },
  { id: "iptv", titleZh: "4. IPTV 列表 (M3U / TXT)", titleEn: "4. IPTV Playlists" },
  { id: "danmaku", titleZh: "5. 点播弹幕源与优先级", titleEn: "5. VOD Danmaku Sources" },
];

export default function SourcesDocsPage() {
  const { lang } = usePrefs();

  return (
    <DocsShell toc={TOC}>
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "源生态与协议" : "Source Ecosystem"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh"
            ? "LiveDeck 支持的全部源协议介绍"
            : "Supported Source Protocols & Ecosystem"}
        </h1>
        <p>
          {lang === "zh"
            ? "LiveDeck 原生统一支持四类源生态：livedeck.manifest/v1 统一能力清单、AngelLive 直播插件仓库（plugin_repo）、IPTV 电视直播列表（M3U/M3U8/TXT），以及时间轴弹幕接口（DandanPlay / danmu_api）。"
            : "LiveDeck natively unifies four source ecosystems: livedeck.manifest/v1 capability manifests, AngelLive live plugin repositories, M3U/TXT IPTV playlists, and timed VOD danmaku providers."}
        </p>
      </section>

      {/* Section 1 */}
      <section id="manifest-v1" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "1. livedeck.manifest/v1 统一清单协议" : "1. livedeck.manifest/v1 Protocol"}
        </h2>
        <p>
          {lang === "zh"
            ? "livedeck.manifest/v1 是 LiveDeck 为影视点播、直播、弹幕与扩展能力设计的下一代 JSON 订阅格式，支持多清单模块化组合（includes）、CDN 镜像故障转移（mirrors）和本地 HLS 广告切片过滤（adRules）。"
            : "livedeck.manifest/v1 is LiveDeck's declarative JSON manifest schema supporting modular includes, CDN mirror failover, shared network defaults, and local M3U8 ad-filtering rules."}
        </p>

        <CodeBlock
          language="json"
          filename="manifest.json (Full Structure)"
          code={`{
  "schema": "livedeck.manifest/v1",
  "id": "demo-sources",
  "name": "Demo Source Collection",
  "version": "1.0.0",
  "minAppVersion": "0.0.1",
  "mirrors": [
    "https://cdn.jsdelivr.net/gh/example/sources@main/",
    "https://ghfast.top/https://raw.githubusercontent.com/example/sources/main/"
  ],
  "includes": [
    "https://example.com/sub-manifest.json"
  ],
  "network": {
    "userAgent": "LiveDeck/1.0",
    "timeoutMs": 8000,
    "retry": { "maxAttempts": 2, "backoffMs": 300 }
  },
  "adRules": [
    {
      "id": "strip-hls-ads",
      "hosts": ["cdn.example.com", "*.vod-cdn.net"],
      "stripDiscontinuity": true,
      "stripOffHostSegments": true,
      "segmentUrlRegex": ["/ad/", "guanggao", "_ad_"],
      "maxSuspectSegmentSec": 35.0
    }
  ],
  "items": [
    {
      "id": "demo-js",
      "name": "示例站点",
      "driver": "script_js",
      "capabilities": ["vod"],
      "source": {
        "url": "https://raw.githubusercontent.com/example/sources/main/scripts/demo.js",
        "entry": "index.js",
        "version": "1.0.0"
      },
      "meta": {
        "icon": "https://example.com/icon.png",
        "tags": ["电影", "剧集"],
        "nsfw": false,
        "enabledByDefault": true
      },
      "vod": {
        "searchable": true,
        "quickSearch": true,
        "filterable": true,
        "danmakuIds": ["dandanplay-official"]
      },
      "playback": {
        "headers": { "Referer": "https://example.com/" },
        "relay": "auto"
      }
    }
  ]
}`}
        />
      </section>

      {/* Section 2 */}
      <section id="item-fields" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "2. 条目字段说明与安全模型" : "2. Item Fields & Security Model"}
        </h2>

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink)]">
                <th className="px-4 py-3 font-semibold">{lang === "zh" ? "字段" : "Field"}</th>
                <th className="px-4 py-3 font-semibold">{lang === "zh" ? "类型" : "Type"}</th>
                <th className="px-4 py-3 font-semibold">{lang === "zh" ? "说明" : "Description"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="px-4 py-3 font-mono text-[var(--accent)]">driver</td>
                <td className="px-4 py-3 font-mono">string</td>
                <td className="px-4 py-3">
                  {lang === "zh"
                    ? '"cms" | "t4" | "script_js" | "http_api" | "playlist"'
                    : '"cms" | "t4" | "script_js" | "http_api" | "playlist"'}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-[var(--accent)]">capabilities</td>
                <td className="px-4 py-3 font-mono">string[]</td>
                <td className="px-4 py-3">
                  {lang === "zh"
                    ? '支持 ["vod"]、["live"]、["danmaku"] 或多能力组合'
                    : 'Any combination of "vod", "live", "danmaku"'}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-[var(--accent)]">source</td>
                <td className="px-4 py-3 font-mono">object</td>
                <td className="px-4 py-3">
                  {lang === "zh"
                    ? "url（主地址）、urls（备用地址）、entry（ZIP 入口）、version、sha256、minAppVersion"
                    : "url, optional fallback urls[], zip entry, semver version, sha256 & minAppVersion"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-[var(--accent)]">meta.nsfw</td>
                <td className="px-4 py-3 font-mono">boolean</td>
                <td className="px-4 py-3">
                  {lang === "zh"
                    ? "设为 true 时默认在全端隐藏；仅当用户于「设置→通用」连点 5 次版本号并启用「启用NSFW内容」后在本机解锁显示。"
                    : "When true, hidden everywhere unless the user unlocks and enables NSFW on this device."}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-[var(--accent)]">meta.enabledByDefault</td>
                <td className="px-4 py-3 font-mono">boolean</td>
                <td className="px-4 py-3">
                  {lang === "zh"
                    ? "导入勾选弹窗及初始启用默认值（默认为 true）。"
                    : "Initial selection state on manifest import (defaults to true)."}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-[var(--accent)]">configSchema / config</td>
                <td className="px-4 py-3 font-mono">array / object</td>
                <td className="px-4 py-3">
                  {lang === "zh"
                    ? "支持 text / secret / bool / select，运行期通过 payload.config 传给脚本，并在扩展设置中提供表单。"
                    : "Declares user-editable text/secret/bool/select options passed via payload.config."}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-[var(--accent)]">playback.relay</td>
                <td className="px-4 py-3 font-mono">string</td>
                <td className="px-4 py-3">
                  {lang === "zh"
                    ? '"auto" | "always" | "off"。当流带自定义 Header、livedeck-proxy:// 或命中 adRules 时自动启动本地中继。'
                    : '"auto" | "always" | "off". Engages local HTTP relay when headers, livedeck-proxy:// or adRules apply.'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs">
          <Link href="/docs/manifest/" className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline">
            <span>{lang === "zh" ? "查看 livedeck.manifest/v1 全部字段与安全权限完整规范" : "Read the complete livedeck.manifest/v1 field & security specification"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </p>

        <Callout variant="warning" title={lang === "zh" ? "SSRF 隐私边界" : "SSRF Boundary"}>
          {lang === "zh"
            ? "默认阻止请求回环（127.0.0.1）和内网 IP（192.168.x / 10.x）以防止恶意源探测局域网服务；若你导入的是自建 NAS/本地接口清单，可在订阅设置中针对该清单手动开启私网访问权限。"
            : "Loopback and RFC1918 private IPs are blocked by default. Self-hosted servers can be permitted per manifest by enabling local network access in settings."}
        </Callout>
      </section>

      {/* Section 3 */}
      <section id="angellive" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "3. AngelLive 直播插件源 (plugin_repo)" : "3. AngelLive Plugin Repos"}
        </h2>
        <p>
          {lang === "zh"
            ? "LiveDeck 完整兼容 AngelLive 的订阅源索引与 .zip 直播插件协议：优先下载 zipURL，失败时自动故障转移到 zipURLs，校验 SHA-256 并在 QuickJS 沙盒执行 LiveParsePlugin 与 plugin_js_v1 实时弹幕状态机。"
            : "LiveDeck natively consumes AngelLive plugin_repo subscriptions with zipURLs mirror failover, SHA-256 verification, local offline hosting, and QuickJS execution."}
        </p>

        <CodeBlock
          language="json"
          filename="plugins.json"
          code={`{
  "apiVersion": 1,
  "sourceName": "Example Live Plugins",
  "plugins": [
    {
      "pluginId": "example-live",
      "version": "1.0.5",
      "platform": "example",
      "platformName": "示例直播",
      "displayName": "示例直播插件",
      "zipURL": "https://cdn.example.com/example-live-1.0.5.zip",
      "zipURLs": [
        "https://mirror.example.com/example-live-1.0.5.zip"
      ],
      "sha256": "<64-char hex sha256>",
      "capabilities": {
        "home": { "status": "available" },
        "categories": { "status": "available" },
        "search": { "status": "available" },
        "danmaku": { "status": "available" }
      }
    }
  ]
}`}
        />
      </section>

      {/* Section 4 */}
      <section id="iptv" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "4. IPTV 电视直播列表 (M3U / TXT)" : "4. IPTV Playlists (M3U / TXT)"}
        </h2>
        <p>
          {lang === "zh"
            ? "支持 #EXTM3U / M3U8 与 #genre# TXT 列表导入，自动兼容 UTF-8 与 GB18030 编码，自动合并相同频道的 # 多线路，并将 #EXTVLCOPT 与 #KODIPROP 请求头透传至 libmpv。"
            : "Supports M3U/M3U8 and #genre# TXT lists with UTF-8/GB18030 auto-detection, multi-line merging via #, and HTTP header forwarding to libmpv."}
        </p>

        <CodeTabs
          tabs={[
            {
              label: "M3U8",
              language: "m3u",
              filename: "channels.m3u",
              code: `#EXTM3U
#EXTINF:-1 tvg-logo="https://example.com/cctv1.png" group-title="央视",CCTV-1 综合
#EXTVLCOPT:http-user-agent=CustomUA/1.0
#EXTVLCOPT:http-referrer=https://example.com/
http://stream1.example.com/cctv1.m3u8#http://backup.example.com/cctv1.m3u8`,
            },
            {
              label: "TXT (#genre#)",
              language: "text",
              filename: "channels.txt",
              code: `央视频道,#genre#
CCTV-1 综合,http://stream1.example.com/cctv1.m3u8#http://backup.example.com/cctv1.m3u8
CCTV-5 体育,http://stream1.example.com/cctv5.m3u8`,
            },
          ]}
        />
      </section>

      {/* Section 5 */}
      <section id="danmaku" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "5. 点播时间轴弹幕源与匹配优先级" : "5. VOD Timed Danmaku & Resolution Order"}
        </h2>
        <p>
          {lang === "zh"
            ? "在播放影视点播时，LiveDeck 的时间轴弹幕引擎按以下优先级自动收集与匹配弹幕轨道："
            : "During VOD playback, the timed danmaku engine merges and prioritizes tracks in the following order:"}
        </p>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>
            <strong className="text-[var(--ink)]">
              {lang === "zh" ? "片源内置 danmakuTracks" : "Embedded play().danmakuTracks"}
            </strong>
            ：
            {lang === "zh"
              ? "script_js 的 play() 返回结果直接附带的弹幕 URL（Bilibili XML / DandanPlay JSON / DPlayer JSON）或内联 comments。"
              : "Inline comments or external XML/JSON tracks returned directly by play()."}
          </li>
          <li>
            <strong className="text-[var(--ink)]">
              {lang === "zh" ? "Manifest 声明式弹幕源（http_api / script_js）" : "Manifest Danmaku Providers"}
            </strong>
            ：
            {lang === "zh"
              ? "按当前影视源指定的 vod.danmakuIds 优先排序，并参考 provider 的 priority 与 autoMatch。"
              : "Ordered by vod.danmakuIds preference and provider priority."}
          </li>
          <li>
            <strong className="text-[var(--ink)]">
              {lang === "zh" ? "用户在「设置→播放」填写的自定义 API" : "User Custom danmu_api URL"}
            </strong>
            ：
            {lang === "zh"
              ? "兼容自部署的 danmu_api 与弹弹Play 协议服务，支持片名清洗与剧集号自动对齐。"
              : "User-configured danmu_api or DandanPlay compatible endpoint."}
          </li>
        </ol>
        <p className="pt-2 text-xs">
          <Link href="/docs/danmaku/" className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline">
            <span>{lang === "zh" ? "查看点播时间轴格式与直播 plugin_js_v1 状态机完整开发指南" : "Read the full VOD & Live Danmaku Protocols guide"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </p>
      </section>
    </DocsShell>
  );
}
