"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  Cast,
  Code2,
  Cpu,
  Download,
  FileCode2,
  GitBranch,
  Layers,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";
import { usePrefs } from "@/components/Providers";

interface BenchmarkRow {
  name: string;
  stack: string;
  cpu: number;
  cpuLabel: string;
  mem: number;
  memLabel: string;
  switches: number;
  switchesLabel: string;
  highlight?: boolean;
}

const WIN_BENCHMARKS: BenchmarkRow[] = [
  {
    name: "LiveDeck",
    stack: "Rust nsh (DirectComposition) + libmpv D3D11 + d3d11va",
    cpu: 3.64,
    cpuLabel: "3.64% CPU (GPU 3D 0.26%)",
    mem: 176.43,
    memLabel: "176.4 MB WS",
    switches: 869.6,
    switchesLabel: "869.6/s",
    highlight: true,
  },
  {
    name: "PureLive v5.6.5",
    stack: "Flutter + media_kit (ANGLE D3D11)",
    cpu: 8.73,
    cpuLabel: "8.73% CPU (GPU 3D 0.57%)",
    mem: 248.29,
    memLabel: "248.3 MB WS",
    switches: 1999.9,
    switchesLabel: "1,999.9/s",
  },
  {
    name: "DTV v4.1.0",
    stack: "Go Wails + Edge WebView2 (xgplayer)",
    cpu: 7.25,
    cpuLabel: "7.25% CPU (GPU 3D 0.62%)",
    mem: 246.86,
    memLabel: "246.9 MB WS",
    switches: 1912.3,
    switchesLabel: "1,912.3/s",
  },
  {
    name: "SimpleLive v1.13.3",
    stack: "Flutter + media_kit (d3d11va-copy)",
    cpu: 11.39,
    cpuLabel: "11.39% CPU (GPU 3D 1.11%)",
    mem: 219.96,
    memLabel: "220.0 MB WS",
    switches: 1913.6,
    switchesLabel: "1,913.6/s",
  },
];

const ANDROID_BENCHMARKS: BenchmarkRow[] = [
  {
    name: "LiveDeck",
    stack: "Rust nsh + NDK AMediaCodec (Async) + AAudio + SurfaceView",
    cpu: 4.17,
    cpuLabel: "4.17% App CPU (1.04% 4-core)",
    mem: 168.07,
    memLabel: "168.1 MB PSS",
    switches: 1139.4,
    switchesLabel: "1,139.4/s",
    highlight: true,
  },
  {
    name: "DTV Mobile",
    stack: "Kotlin Compose + Media3 / ExoPlayer 1.3.1",
    cpu: 7.18,
    cpuLabel: "7.18% App CPU (1.79% 4-core)",
    mem: 184.81,
    memLabel: "184.8 MB PSS",
    switches: 1428.7,
    switchesLabel: "1,428.7/s",
  },
  {
    name: "PureLive v5.6.5",
    stack: "Flutter + media_kit (libmpv)",
    cpu: 7.84,
    cpuLabel: "7.84% App CPU (1.96% 4-core)",
    mem: 202.2,
    memLabel: "202.2 MB PSS",
    switches: 1720.0,
    switchesLabel: "1,720.0/s",
  },
  {
    name: "SimpleLive v1.13.3",
    stack: "Flutter + media_kit (libmpv)",
    cpu: 10.05,
    cpuLabel: "10.05% App CPU (2.51% 4-core)",
    mem: 225.06,
    memLabel: "225.1 MB PSS",
    switches: 1853.8,
    switchesLabel: "1,853.8/s",
  },
];

export default function HomePage() {
  const { lang } = usePrefs();
  const [benchTab, setBenchTab] = useState<"windows" | "android">("windows");
  const rows = benchTab === "windows" ? WIN_BENCHMARKS : ANDROID_BENCHMARKS;
  const maxCpu = benchTab === "windows" ? 12 : 11;
  const maxMem = benchTab === "windows" ? 260 : 240;

  const features = [
    {
      Icon: Zap,
      zhTitle: "纯原生系统渲染",
      enTitle: "True Native Rendering",
      zhDesc:
        "基于 Rust 与 nsh 直接调用平台原生图形管道，拒绝 WebView / Electron 套壳；Windows D3D11 + DirectComposition、Android AMediaCodec 零拷贝直出。",
      enDesc:
        "Built on Rust and nsh native pipelines with zero WebView or Electron overhead. D3D11 + DirectComposition on Windows, async AMediaCodec + AAudio on Android.",
    },
    {
      Icon: Boxes,
      zhTitle: "正交源架构 Manifest v1",
      enTitle: "Orthogonal Manifest v1",
      zhDesc:
        "首创 driver（cms / t4 / script_js / http_api）× capabilities（vod / live / danmaku）正交协议，配合 Must-Ignore 向后兼容与多镜像故障转移。",
      enDesc:
        "Orthogonal driver (cms, t4, script_js, http_api) × capabilities (vod, live, danmaku) schema with Must-Ignore forward compatibility and mirror failover.",
    },
    {
      Icon: Cpu,
      zhTitle: "QuickJS 安全沙盒引擎",
      enTitle: "Sandboxed QuickJS Engine",
      zhDesc:
        "32 MB 堆内存隔离、45 秒空闲回收、SSRF 内网阻断与 8 秒执行保护；内置 Host.http / html / xml / crypto / codec / text 全套宿主能力。",
      enDesc:
        "32 MB heap cap, 45s idle eviction, SSRF protection, and rich built-in Host.http, html, xml, crypto (AES/DES/RSA/RC4), codec & text utilities.",
    },
    {
      Icon: MessageSquareText,
      zhTitle: "直播 + 点播双轨弹幕",
      enTitle: "Live & VOD Timed Danmaku",
      zhDesc:
        "直播间支持 WebSocket/HTTP 实时弹幕状态机；点播支持片源内嵌 danmakuTracks、DandanPlay / danmu_api 声明式接口及时间轴微调。",
      enDesc:
        "Real-time WebSocket/HTTP live danmaku alongside a VOD timed-danmaku engine supporting built-in danmakuTracks, DandanPlay, danmu_api & Bilibili XML.",
    },
    {
      Icon: Cast,
      zhTitle: "跨端投屏、PiP 与中继净化",
      enTitle: "Cast, PiP & Local Relay",
      zhDesc:
        "支持局域网 DLNA 投屏（可选局域网中转代理）与 macOS AirPlay、移动端画中画，以及本地 M3U8 断流标签与广告切片过滤。",
      enDesc:
        "LAN DLNA with optional header-injecting local proxy, macOS AirPlay, mobile PiP, and deterministic M3U8 discontinuity & ad-segment stripping.",
    },
    {
      Icon: RefreshCw,
      zhTitle: "双轨配置、WebDAV 与隐私",
      enTitle: "Dual-Track Sync & Privacy",
      zhDesc:
        "设备偏好与同步数据严格隔离，90 天墓碑保证删源不复活；支持完整 .zip 备份、AngelLive / SimpleLive 迁移与本机独立 NSFW 隐藏开关。",
      enDesc:
        "Device-local vs synced preferences, 90-day tombstone merge over WebDAV, full .zip backup, AngelLive/SimpleLive import, and device-local NSFW isolation.",
    },
  ];

  return (
    <div className="relative">
      {/* Hero */}
      <section className="hero-glow bg-dot-grid relative border-b border-[var(--border)]">
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/90 px-3.5 py-1 text-xs font-medium text-[var(--ink-secondary)] shadow-2xs backdrop-blur-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>
                {lang === "zh"
                  ? "v0.0.1 · Rust + nsh 原生架构 · 支持 Windows / macOS / Linux / Android"
                  : "v0.0.1 · Rust + nsh Native · Windows, macOS, Linux & Android"}
              </span>
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-[var(--ink)] sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
              {lang === "zh" ? (
                <>
                  高性能全平台原生
                  <span className="block bg-gradient-to-r from-[#0070f3] to-[#0ea5e9] bg-clip-text text-transparent">
                    直播与影视聚合客户端
                  </span>
                </>
              ) : (
                <>
                  Native Cross-Platform
                  <span className="block bg-gradient-to-r from-[#0070f3] to-[#0ea5e9] bg-clip-text text-transparent">
                    Live & VOD Media Client
                  </span>
                </>
              )}
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              {lang === "zh"
                ? "基于 Rust 与 nsh 构建，不依赖浏览器内核，提供极致流畅的 libmpv 播放、QuickJS 沙盒扩展生态、点播时间轴弹幕与开放的 livedeck.manifest/v1 协议。"
                : "Built with Rust and nsh without WebView overhead. High-efficiency libmpv playback, QuickJS plugin sandbox, VOD timed danmaku, and the open livedeck.manifest/v1 protocol."}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/download/"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--ink)] px-6 py-3 text-sm font-semibold text-[var(--bg)] shadow-sm transition hover:-translate-y-0.5 hover:opacity-90"
              >
                <Download className="h-4 w-4" />
                <span>{lang === "zh" ? "下载 LiveDeck" : "Download LiveDeck"}</span>
              </Link>
              <Link
                href="/docs/"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-3 text-sm font-semibold text-[var(--ink)] transition hover:-translate-y-0.5 hover:bg-[var(--surface-hover)]"
              >
                <BookOpen className="h-4 w-4 text-[var(--accent)]" />
                <span>{lang === "zh" ? "阅读开发文档" : "Developer Docs"}</span>
                <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" />
              </Link>
              <Link
                href="/docs/create-source/"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3 text-sm font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink)]"
              >
                <FileCode2 className="h-4 w-4" />
                <span>{lang === "zh" ? "制作源 & 生成器" : "Manifest Builder"}</span>
              </Link>
            </div>

            {/* Clean source statement */}
            <div className="mt-7 inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 px-4 py-2 text-xs text-[var(--ink-secondary)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                {lang === "zh"
                  ? "软件本体不内置任何直播源或影视接口，所有扩展与清单均由用户自主导入。"
                  : "No built-in streams or media sources. Import your own manifest, plugin repo, or IPTV playlist."}
              </span>
            </div>
          </div>

          {/* Framed App Screenshot */}
          <div className="mx-auto mt-12 max-w-5xl">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-2 shadow-2xl shadow-slate-900/10 dark:shadow-black/50">
              <img
                src="/images/home.png"
                alt="LiveDeck Application Preview"
                className="w-full rounded-xl border border-[var(--border)] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Bento Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            {lang === "zh" ? "核心架构能力" : "Architecture"}
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            {lang === "zh"
              ? "为高帧率视频与开放扩展生态而生"
              : "Engineered for video performance and open extensibility"}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
            {lang === "zh"
              ? "将播放器硬件管线、插件沙盒运行时与状态同步完全下沉至 Rust 核心层，界面与扩展逻辑各司其职。"
              : "Hardware decoding, sandboxed JS execution, danmaku workers, and cloud sync all run in Rust with crisp native UI."}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((item) => {
            const Icon = item.Icon;
            return (
              <div
                key={item.enTitle}
                className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition hover:border-[var(--border-strong)]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--accent)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[var(--ink)]">
                  {lang === "zh" ? item.zhTitle : item.enTitle}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh" ? item.zhDesc : item.enDesc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Measured Benchmarks */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
                {lang === "zh" ? "同机实测基准" : "Measured Benchmarks"}
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
                {lang === "zh"
                  ? "全链路 CPU、内存与唤醒开销对比"
                  : "CPU, memory & context-switch efficiency"}
              </h2>
              <p className="mt-2 text-xs text-[var(--ink-muted)] sm:text-sm">
                {lang === "zh"
                  ? "测试条件：同设备 B 站 8178490 (1280×720 H.264 + AAC)，关闭弹幕 30 秒稳态平均采样。"
                  : "Same-device 30s steady-state playback benchmark on Bilibili room 8178490 (1280×720 H.264 + AAC, danmaku OFF)."}
              </p>
            </div>

            <div className="inline-flex self-start rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
              <button
                type="button"
                onClick={() => setBenchTab("windows")}
                className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  benchTab === "windows"
                    ? "bg-[var(--surface)] text-[var(--ink)] shadow-2xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                Windows 11 x64
              </button>
              <button
                type="button"
                onClick={() => setBenchTab("android")}
                className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  benchTab === "android"
                    ? "bg-[var(--surface)] text-[var(--ink)] shadow-2xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                Android (x86_64 Native)
              </button>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {rows.map((row) => {
              const cpuPct = Math.min(100, (row.cpu / maxCpu) * 100);
              const memPct = Math.min(100, (row.mem / maxMem) * 100);
              return (
                <div
                  key={row.name}
                  className={`rounded-2xl border p-5 ${
                    row.highlight
                      ? "border-[var(--accent)]/40 bg-[var(--accent-soft)]/35"
                      : "border-[var(--border)] bg-[var(--bg)]"
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-[var(--ink)]">{row.name}</span>
                      {row.highlight ? (
                        <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-white">
                          {lang === "zh" ? "最优能效" : "Lowest Overhead"}
                        </span>
                      ) : null}
                    </div>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      {lang === "zh" ? "上下文切换: " : "Ctx switches: "}
                      {row.switchesLabel}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11.5px] text-[var(--ink-secondary)]">
                    {row.stack}
                  </div>

                  <div className="mt-4 space-y-3 text-xs">
                    <div>
                      <div className="mb-1 flex justify-between font-medium">
                        <span className="text-[var(--ink-secondary)]">CPU</span>
                        <span className="font-mono text-[var(--ink)]">{row.cpuLabel}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div
                          className={`h-full rounded-full ${
                            row.highlight ? "bg-[var(--accent)]" : "bg-slate-400 dark:bg-slate-600"
                          }`}
                          style={{ width: `${cpuPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between font-medium">
                        <span className="text-[var(--ink-secondary)]">
                          {lang === "zh" ? "内存占用" : "Memory"}
                        </span>
                        <span className="font-mono text-[var(--ink)]">{row.memLabel}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div
                          className={`h-full rounded-full ${
                            row.highlight ? "bg-emerald-500" : "bg-slate-400 dark:bg-slate-600"
                          }`}
                          style={{ width: `${memPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Developer Ecosystem Strip */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              {lang === "zh" ? "开发者中心" : "Developer Documentation"}
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
              {lang === "zh"
                ? "几分钟内完成自定义源开发或现有爬虫迁移"
                : "Build new sources or migrate existing spiders in minutes"}
            </h2>
          </div>
          <Link
            href="/docs/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{lang === "zh" ? "浏览全部文档" : "Explore all docs"}</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/docs/sources/",
              Icon: Layers,
              zhTitle: "源协议与生态介绍",
              enTitle: "Sources & Manifest v1",
              zhDesc: "Manifest v1 架构、4 大驱动、IPTV 与时间轴弹幕优先级规则。",
              enDesc: "Deep dive into Manifest v1, 4 drivers, IPTV, and timed danmaku resolution.",
            },
            {
              href: "/docs/create-source/",
              Icon: Code2,
              zhTitle: "自己动手制作源",
              enTitle: "Build Your Own Source",
              zhDesc: "交互式清单生成器，覆盖单文件 .js、多模块 .zip、CMS 与弹幕库。",
              enDesc: "Interactive manifest builder plus full JS, ZIP, CMS, and danmaku templates.",
            },
            {
              href: "/docs/migration/",
              Icon: GitBranch,
              zhTitle: "其他源迁移教程",
              enTitle: "Migration Playbooks",
              zhDesc: "Python / TVBox / drpy、苹果 CMS、AngelLive、SimpleLive 完整迁移示例。",
              enDesc: "Side-by-side migrations from Python/drpy, MacCMS, T4, and AngelLive.",
            },
            {
              href: "/docs/js-sdk/",
              Icon: Terminal,
              zhTitle: "QuickJS SDK 参考",
              enTitle: "QuickJS SDK Reference",
              zhDesc: "Host.http / html / xml / crypto / codec / text / ws 函数与类型全集。",
              enDesc: "Complete Host.* sandbox API signatures, crypto/codec tools & d.ts types.",
            },
          ].map((card) => {
            const Icon = card.Icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:-translate-y-0.5 hover:border-[var(--accent)]/50"
              >
                <div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-[var(--ink)]">
                    {lang === "zh" ? card.zhTitle : card.enTitle}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {lang === "zh" ? card.zhDesc : card.enDesc}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
                  <span>{lang === "zh" ? "查看章节" : "Read guide"}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
