"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Download, FileJson } from "lucide-react";
import { Callout } from "@/components/Callout";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "overview", titleZh: "设计哲学与文档导航", titleEn: "Overview & Navigation" },
  { id: "orthogonal", titleZh: "driver × capabilities 矩阵", titleEn: "Driver × Capability Matrix" },
  { id: "downloads", titleZh: "Schema 与 SDK 下载", titleEn: "Schema & SDK Files" },
];

export default function DocsHubPage() {
  const { lang } = usePrefs();

  const cards = [
    {
      href: "/docs/sources/",
      zhTitle: "01 · 源协议与生态介绍",
      enTitle: "01 · Sources & Manifest v1",
      zhDesc: "livedeck.manifest/v1、AngelLive 直播源、IPTV M3U/TXT、点播弹幕与 NSFW 隔离机制。",
      enDesc: "livedeck.manifest/v1, AngelLive repos, IPTV playlists, VOD danmaku & NSFW isolation.",
    },
    {
      href: "/docs/create-source/",
      zhTitle: "02 · 制作自己的源（含生成器）",
      enTitle: "02 · Build Your Own Source",
      zhDesc: "交互式 Manifest 构建器、单文件 JS / 多模块 ZIP、CMS/T4 声明式源与弹幕源模板。",
      enDesc: "Interactive manifest builder plus full JS, ZIP, CMS, T4 & danmaku templates.",
    },
    {
      href: "/docs/migration/",
      zhTitle: "03 · 其他源迁移教程与示例",
      enTitle: "03 · Migration Guides",
      zhDesc: "Python / TVBox / drpy 爬虫、苹果 CMS、AngelLive / SimpleLive 逐行迁移对照。",
      enDesc: "Side-by-side migration examples from Python/drpy, MacCMS V10, T4 & AngelLive.",
    },
    {
      href: "/docs/js-sdk/",
      zhTitle: "04 · QuickJS SDK 与函数参考",
      enTitle: "04 · QuickJS SDK Reference",
      zhDesc: "沙盒全局对象与 Host.http / html / xml / crypto / codec / text / ws 完整参考。",
      enDesc: "Complete reference of Host.* namespace APIs, DOM/XPath rules & sandbox limits.",
    },
  ];

  return (
    <DocsShell toc={TOC}>
      <section id="overview" className="space-y-4">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "开发者文档" : "Documentation"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "LiveDeck 文档中心" : "LiveDeck Documentation"}
        </h1>
        <p>
          {lang === "zh"
            ? "LiveDeck 采用「Rust 原生核心 + nsh 跨端 UI + QuickJS 扩展沙盒 + livedeck.manifest/v1 清单协议」分层架构，统一承载直播、点播、IPTV 与双轨弹幕。"
            : "LiveDeck pairs a Rust media core and nsh native UI with a sandboxed QuickJS runtime and the declarative livedeck.manifest/v1 protocol."}
        </p>

        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
          {cards.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]"
            >
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                {lang === "zh" ? c.zhTitle : c.enTitle}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {lang === "zh" ? c.zhDesc : c.enDesc}
              </p>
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
        <p>
          {lang === "zh"
            ? "每个扩展由「执行方式（driver）」与「提供能力（capabilities）」正交组合，遵循 Must-Ignore 向前兼容规则。"
            : "Every item separates execution driver from domain capabilities with Must-Ignore forward compatibility."}
        </p>

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="px-4 py-3 font-medium">driver</th>
                <th className="px-4 py-3 font-medium">vod</th>
                <th className="px-4 py-3 font-medium">live</th>
                <th className="px-4 py-3 font-medium">danmaku</th>
                <th className="px-4 py-3 font-medium">
                  {lang === "zh" ? "适用场景" : "Typical Use"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                { d: "cms", vod: "✓", live: "—", dm: "—", zh: "苹果 CMS / MacCMS V10 JSON/XML", en: "MacCMS V10 JSON/XML" },
                { d: "t4", vod: "✓", live: "—", dm: "—", zh: "标准 T4 分页/详情/播放接口", en: "Remote T4 JSON endpoints" },
                { d: "script_js", vod: "✓", live: "✓", dm: "✓", zh: "QuickJS 单文件 .js 或多模块 .zip", en: "QuickJS single .js or .zip bundles" },
                { d: "http_api", vod: "—", live: "—", dm: "✓", zh: "弹弹Play / danmu_api 声明式弹幕源", en: "Zero-code DandanPlay / danmu_api" },
                { d: "playlist", vod: "—", live: "✓", dm: "—", zh: "M3U / M3U8 / #genre# TXT 直播列表", en: "M3U / M3U8 / TXT IPTV playlists" },
              ].map((row) => (
                <tr key={row.d}>
                  <td className="px-4 py-3 font-mono font-medium text-[var(--accent)]">{row.d}</td>
                  <td className="px-4 py-3 font-mono text-[var(--ink)]">{row.vod}</td>
                  <td className="px-4 py-3 font-mono text-[var(--ink-muted)]">{row.live}</td>
                  <td className="px-4 py-3 font-mono text-[var(--ink)]">{row.dm}</td>
                  <td className="px-4 py-3">{lang === "zh" ? row.zh : row.en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Callout variant="tip" title={lang === "zh" ? "Must-Ignore 向前兼容" : "Must-Ignore Forward Compatibility"}>
          {lang === "zh"
            ? "旧版本客户端遇到不认识的新 driver 或新 capability 时只标记该条目为 unsupported，不影响同一清单里其它条目正常加载。"
            : "Unknown drivers or capabilities degrade gracefully without breaking supported items in the same manifest."}
        </Callout>
      </section>

      <section id="downloads" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-xl font-semibold text-[var(--ink)]">
          {lang === "zh" ? "开发类型与 Schema 下载" : "Types & JSON Schema"}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href="/sdk/livedeck-sdk.d.ts"
            download
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
          >
            <div className="flex items-center gap-3">
              <FileJson className="h-4.5 w-4.5 text-[var(--ink-secondary)]" />
              <div>
                <div className="font-mono text-xs font-semibold text-[var(--ink)]">
                  livedeck-sdk.d.ts
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  {lang === "zh" ? "QuickJS Host.* TypeScript 定义" : "TypeScript types for Host.*"}
                </div>
              </div>
            </div>
            <Download className="h-4 w-4 text-[var(--ink-muted)]" />
          </a>

          <a
            href="/schemas/livedeck.manifest.v1.schema.json"
            download
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
          >
            <div className="flex items-center gap-3">
              <FileJson className="h-4.5 w-4.5 text-[var(--ink-secondary)]" />
              <div>
                <div className="font-mono text-xs font-semibold text-[var(--ink)]">
                  livedeck.manifest.v1.schema.json
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  {lang === "zh" ? "IDE manifest.json 校验模型" : "JSON Schema for manifest.json"}
                </div>
              </div>
            </div>
            <Download className="h-4 w-4 text-[var(--ink-muted)]" />
          </a>
        </div>
      </section>
    </DocsShell>
  );
}
