"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "overview", titleZh: "文档导航与分层架构", titleEn: "Overview & Architecture" },
  { id: "orthogonal", titleZh: "driver × capabilities 正交矩阵", titleEn: "Driver × Capability Matrix" },
  { id: "downloads", titleZh: "开发类型与 Schema 下载", titleEn: "Types & Schema Files" },
];

export default function DocsHubPage() {
  const { lang } = usePrefs();

  const sections = [
    {
      href: "/docs/guide/",
      zhTitle: "01 · 用户使用指南",
      enTitle: "01 · User Guide",
      zhDesc: "订阅导入、点播操控与弹幕、DLNA 代理投屏、WebDAV 同步与 NSFW 5 连击开关。",
      enDesc: "Importing sources, VOD gestures, DLNA relay, WebDAV sync & NSFW unlock.",
    },
    {
      href: "/docs/sources/",
      zhTitle: "02 · 源生态总览",
      enTitle: "02 · Sources Overview",
      zhDesc: "全面了解 Manifest v1、AngelLive 直播扩展、IPTV M3U/TXT 与时间轴弹幕。",
      enDesc: "Overview of Manifest v1, AngelLive plugins, IPTV lists & danmaku.",
    },
    {
      href: "/docs/manifest/",
      zhTitle: "03 · Manifest v1 完整字段规范",
      enTitle: "03 · Manifest v1 Schema Spec",
      zhDesc: "顶层与条目全部字段、网络继承合并、resolvers、adRules 与权限门禁。",
      enDesc: "Complete schema tables, network merge, resolvers, adRules & permissions.",
    },
    {
      href: "/docs/danmaku/",
      zhTitle: "04 · 双轨弹幕协议指南",
      enTitle: "04 · Danmaku Protocols",
      zhDesc: "点播 XML/JSON 格式、danmakuTracks 优先级与直播 plugin_js_v1 状态机。",
      enDesc: "VOD timed danmaku formats & live plugin_js_v1 WebSocket state machine.",
    },
    {
      href: "/docs/create-source/",
      zhTitle: "05 · 制作影视点播源（含生成器）",
      enTitle: "05 · Build VOD Sources",
      zhDesc: "交互式构建器、5 大实战范式（CMS/T4/HTML/AES/DASH/ZIP/Proxy）。",
      enDesc: "Interactive builder + 5 complete recipes from CMS to multi-module ZIP & proxy.",
    },
    {
      href: "/docs/live-plugins/",
      zhTitle: "06 · 制作直播扩展插件",
      enTitle: "06 · Build Live Plugins",
      zhDesc: "AngelLive 兼容包结构、LiveParsePlugin 9 个方法与 Cookie 登录事务注入。",
      enDesc: "Package layout, LiveParsePlugin methods, cookie auth & plugins.json.",
    },
    {
      href: "/docs/migration/",
      zhTitle: "07 · 其他源迁移实战",
      enTitle: "07 · Migration Playbooks",
      zhDesc: "Python Spider / drpy / 苹果 CMS / T4 / AngelLive / SimpleLive / danmu_api 迁移。",
      enDesc: "Side-by-side migrations from Python, drpy, MacCMS, T4 & AngelLive.",
    },
    {
      href: "/docs/js-sdk/",
      zhTitle: "08 · QuickJS Host.* 函数详册",
      enTitle: "08 · QuickJS SDK Reference",
      zhDesc: "沙盒配额与全局对象、http / html / xml / crypto / codec / text / ws 完整详表。",
      enDesc: "Interactive API explorer, parameter tables & runnable snippets.",
    },
    {
      href: "/docs/types/",
      zhTitle: "09 · 数据结构与错误码手册",
      enTitle: "09 · Types & Error Codes",
      zhDesc: "LiveDeckVod 返回类型、SdkMediaPlayResult、SdkProxyResponse 与 VodErrorCode。",
      enDesc: "All TypeScript contracts and VodErrorCode troubleshooting.",
    },
  ];

  return (
    <DocsShell toc={TOC}>
      <section id="overview" className="space-y-4">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "开发者与用户文档" : "Documentation"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "LiveDeck 完整文档手册" : "LiveDeck Documentation"}
        </h1>
        <p>
          {lang === "zh"
            ? "LiveDeck 采用「Rust 原生核心 + nsh 跨端 UI + QuickJS 沙盒运行时 + livedeck.manifest/v1 清单协议」分层架构。以下 9 个核心技术章节覆盖从客户端使用、清单协议规范到扩展开发与迁移的全套细节。"
            : "Comprehensive technical manual covering LiveDeck usage, livedeck.manifest/v1 protocol specification, QuickJS Host.* SDK, live & VOD source authoring, danmaku protocols, and migrations."}
        </p>

        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
            >
              <div>
                <h2 className="text-[13.5px] font-semibold text-[var(--ink)]">
                  {lang === "zh" ? c.zhTitle : c.enTitle}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh" ? c.zhDesc : c.enDesc}
                </p>
              </div>
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--ink)]">
                <span>{lang === "zh" ? "阅读" : "Read"}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section id="orthogonal" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "核心正交设计：driver × capabilities" : "Orthogonal Design: driver × capabilities"}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-4 py-3 font-medium">driver</th>
                <th className="px-4 py-3 font-medium">vod</th>
                <th className="px-4 py-3 font-medium">live</th>
                <th className="px-4 py-3 font-medium">danmaku</th>
                <th className="px-4 py-3 font-medium">{lang === "zh" ? "说明" : "Description"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["cms", "✓", "—", "—", "苹果 CMS V10 JSON / XML 标准点播采集", "MacCMS V10 JSON / XML"],
                ["t4", "✓", "—", "—", "T4 分页 / 筛选 / 播放接口", "Remote T4 paginated endpoints"],
                ["script_js", "✓", "✓", "✓", "QuickJS 沙盒单文件 .js 或多模块 .zip", "QuickJS single .js or multi-module .zip"],
                ["http_api", "—", "—", "✓", "免代码对接 DandanPlay / danmu_api 弹幕库", "Zero-code DandanPlay / danmu_api servers"],
                ["playlist", "—", "✓", "—", "M3U / M3U8 / #genre# TXT IPTV 列表", "M3U / M3U8 / TXT playlists"],
              ].map(([d, v, l, dm, zh, en]) => (
                <tr key={d}>
                  <td className="px-4 py-2.5 font-mono font-medium text-[var(--accent)]">{d}</td>
                  <td className="px-4 py-2.5 font-mono">{v}</td>
                  <td className="px-4 py-2.5 font-mono">{l}</td>
                  <td className="px-4 py-2.5 font-mono">{dm}</td>
                  <td className="px-4 py-2.5">{lang === "zh" ? zh : en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="downloads" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "标准规范与类型文件" : "Specs & Type Files"}
        </h2>
        <div className="flex flex-wrap gap-3 text-xs">
          <a
            href="/sdk/livedeck-sdk.d.ts"
            download
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-mono font-medium text-[var(--ink)] hover:border-[var(--border-strong)]"
          >
            livedeck-sdk.d.ts ↓
          </a>
          <a
            href="/schemas/livedeck.manifest.v1.schema.json"
            download
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-mono font-medium text-[var(--ink)] hover:border-[var(--border-strong)]"
          >
            livedeck.manifest.v1.schema.json ↓
          </a>
        </div>
      </section>
    </DocsShell>
  );
}
