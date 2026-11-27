"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Code2, Cpu, Download, FileJson, GitBranch, Layers } from "lucide-react";
import { Callout } from "@/components/Callout";
import { DocsShell, type TocHeading } from "@/components/DocsShell";
import { usePrefs } from "@/components/Providers";

const TOC: TocHeading[] = [
  { id: "overview", titleZh: "设计哲学与核心模型", titleEn: "Core Architecture" },
  { id: "orthogonal", titleZh: "driver × capabilities 矩阵", titleEn: "Driver × Capability Matrix" },
  { id: "downloads", titleZh: "Schema 与 SDK 下载", titleEn: "Schema & SDK Files" },
];

export default function DocsHubPage() {
  const { lang } = usePrefs();

  const cards = [
    {
      href: "/docs/sources/",
      Icon: Layers,
      zhTitle: "1. 源协议与生态介绍",
      enTitle: "1. Sources & Manifest v1",
      zhDesc: "全面拆解 livedeck.manifest/v1、AngelLive 直播源、IPTV M3U/TXT、点播弹幕源与 NSFW 过滤规则。",
      enDesc: "Understand livedeck.manifest/v1, AngelLive repos, IPTV lists, VOD danmaku & NSFW isolation.",
    },
    {
      href: "/docs/create-source/",
      Icon: Code2,
      zhTitle: "2. 制作自己的源（含生成器）",
      enTitle: "2. Build Your Own Source",
      zhDesc: "包含交互式 Manifest 构建器、单文件 JS / 多模块 ZIP、CMS/T4 声明式源与弹幕源完整模板。",
      enDesc: "Interactive manifest builder plus full templates for JS, ZIP packages, CMS, T4 & danmaku.",
    },
    {
      href: "/docs/migration/",
      Icon: GitBranch,
      zhTitle: "3. 其他源迁移教程与示例",
      enTitle: "3. Migration Guides",
      zhDesc: "手把手教你把 Python / TVBox / drpy 爬虫、苹果 CMS、AngelLive / SimpleLive 迁移到 LiveDeck。",
      enDesc: "Step-by-step migration examples from Python/drpy, MacCMS V10, T4 & AngelLive.",
    },
    {
      href: "/docs/js-sdk/",
      Icon: Cpu,
      zhTitle: "4. QuickJS SDK 与函数参考",
      enTitle: "4. QuickJS SDK Reference",
      zhDesc: "完整列出沙盒全局对象与 Host.http / html / xml / crypto / codec / text / ws 的参数与返回值。",
      enDesc: "Complete reference of Host.* namespace APIs, DOM/XPath rules, crypto & QuickJS sandbox limits.",
    },
  ];

  return (
    <DocsShell toc={TOC}>
      <section id="overview" className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
          <BookOpen className="h-3.5 w-3.5" />
          <span>{lang === "zh" ? "开发者文档中心" : "Developer Documentation"}</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "LiveDeck 文档总览" : "LiveDeck Documentation"}
        </h1>
        <p>
          {lang === "zh"
            ? "LiveDeck 采用「Rust 原生核心 + nsh 跨端 UI + QuickJS 扩展沙盒 + 声明式清单协议 livedeck.manifest/v1」的分层架构，在一套统一的模型下同时承载直播、影视点播、IPTV 列表与时间轴/实时弹幕。"
            : "LiveDeck pairs a Rust media core and nsh native UI with a sandboxed QuickJS runtime and the declarative livedeck.manifest/v1 protocol."}
        </p>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
          {cards.map((c) => {
            const Icon = c.Icon;
            return (
              <Link
                key={c.href}
                href={c.href}
                className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--accent)]/50"
              >
                <div className="flex items-center gap-2.5 text-[var(--ink)]">
                  <Icon className="h-4.5 w-4.5 text-[var(--accent)]" />
                  <h2 className="text-base font-semibold">
                    {lang === "zh" ? c.zhTitle : c.enTitle}
                  </h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh" ? c.zhDesc : c.enDesc}
                </p>
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
                  <span>{lang === "zh" ? "立即阅读" : "Open"}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section id="orthogonal" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "核心正交设计：driver × capabilities" : "Orthogonal Design: driver × capabilities"}
        </h2>
        <p>
          {lang === "zh"
            ? "LiveDeck 将每个扩展拆分为「如何执行（driver）」和「提供什么能力（capabilities）」两个独立维度，未来扩展新能力只需纯增量追加字段，遵循 Must-Ignore 向前兼容契约，不会破坏已有清单。"
            : "Every item in livedeck.manifest/v1 separates how code executes (driver) from what domain features it provides (capabilities), preserving strict forward compatibility via Must-Ignore rules."}
        </p>

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink)]">
                <th className="px-4 py-3 font-semibold">driver</th>
                <th className="px-4 py-3 font-semibold">vod</th>
                <th className="px-4 py-3 font-semibold">live</th>
                <th className="px-4 py-3 font-semibold">danmaku</th>
                <th className="px-4 py-3 font-semibold">
                  {lang === "zh" ? "适用场景" : "Typical Use"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="px-4 py-3 font-mono font-semibold text-[var(--accent)]">cms</td>
                <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">✓</td>
                <td className="px-4 py-3 text-[var(--ink-muted)]">—</td>
                <td className="px-4 py-3 text-[var(--ink-muted)]">—</td>
                <td className="px-4 py-3">
                  {lang === "zh" ? "标准苹果 CMS / MacCMS V10 JSON/XML" : "Standard MacCMS V10 JSON/XML"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono font-semibold text-[var(--accent)]">t4</td>
                <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">✓</td>
                <td className="px-4 py-3 text-[var(--ink-muted)]">—</td>
                <td className="px-4 py-3 text-[var(--ink-muted)]">—</td>
                <td className="px-4 py-3">
                  {lang === "zh" ? "服务端标准 T4 分页/详情/播放接口" : "Remote T4 paginated JSON endpoints"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono font-semibold text-[var(--accent)]">script_js</td>
                <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">✓</td>
                <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">✓</td>
                <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">✓</td>
                <td className="px-4 py-3">
                  {lang === "zh"
                    ? "QuickJS 单文件 .js 或多模块 .zip 爬虫/解析/弹幕"
                    : "QuickJS single .js or multi-module .zip plugins"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono font-semibold text-[var(--accent)]">http_api</td>
                <td className="px-4 py-3 text-[var(--ink-muted)]">—</td>
                <td className="px-4 py-3 text-[var(--ink-muted)]">—</td>
                <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">✓</td>
                <td className="px-4 py-3">
                  {lang === "zh" ? "零代码对接弹弹Play / danmu_api 弹幕库" : "Zero-code DandanPlay / danmu_api servers"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono font-semibold text-[var(--accent)]">playlist</td>
                <td className="px-4 py-3 text-[var(--ink-muted)]">—</td>
                <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">✓</td>
                <td className="px-4 py-3 text-[var(--ink-muted)]">—</td>
                <td className="px-4 py-3">
                  {lang === "zh" ? "M3U / M3U8 / #genre# TXT 电视直播" : "M3U / M3U8 / TXT IPTV playlists"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <Callout variant="tip" title={lang === "zh" ? "Must-Ignore 向前兼容" : "Must-Ignore Forward Compatibility"}>
          {lang === "zh"
            ? "当一份清单引入新版能力或驱动时，旧版客户端只会把该条目状态标记为 unsupported（并在界面说明最低版本要求），同清单内其余已支持的条目依然可正常加载使用。"
            : "Unknown capabilities or drivers degrade gracefully: unsupported items remain non-fatal while supported items in the same manifest load normally."}
        </Callout>
      </section>

      <section id="downloads" className="space-y-4">
        <h2 className="border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--ink)]">
          {lang === "zh" ? "开发类型与 Schema 下载" : "Download Type Definitions & JSON Schema"}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <a
            href="/sdk/livedeck-sdk.d.ts"
            download
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]"
          >
            <div className="flex items-center gap-3">
              <FileJson className="h-5 w-5 text-[var(--accent)]" />
              <div>
                <div className="font-mono text-sm font-semibold text-[var(--ink)]">livedeck-sdk.d.ts</div>
                <div className="text-xs text-[var(--ink-muted)]">
                  {lang === "zh" ? "QuickJS Host.* TypeScript 类型补全" : "TypeScript types for Host.* QuickJS SDK"}
                </div>
              </div>
            </div>
            <Download className="h-4 w-4 text-[var(--ink-muted)]" />
          </a>

          <a
            href="/schemas/livedeck.manifest.v1.schema.json"
            download
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]"
          >
            <div className="flex items-center gap-3">
              <FileJson className="h-5 w-5 text-emerald-500" />
              <div>
                <div className="font-mono text-sm font-semibold text-[var(--ink)]">
                  livedeck.manifest.v1.schema.json
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  {lang === "zh" ? "IDE manifest.json 自动补全校验" : "JSON Schema for manifest.json validation"}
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
