"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { CodeBlock } from "@/components/CodeBlock";
import { usePrefs } from "@/components/Providers";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const WIN_BENCHMARKS = [
  {
    name: "LiveDeck",
    stack: "Rust nsh (DirectComposition) + libmpv D3D11 + d3d11va",
    cpu: "3.64%",
    cpuVal: 3.64,
    gpu: "0.26%",
    mem: "176.4 MB",
    switches: "869.6/s",
    highlight: true,
  },
  {
    name: "DTV v4.1.0",
    stack: "Go Wails + Edge WebView2 (xgplayer)",
    cpu: "7.25%",
    cpuVal: 7.25,
    gpu: "0.62%",
    mem: "246.9 MB",
    switches: "1,912.3/s",
  },
  {
    name: "PureLive v5.6.5",
    stack: "Flutter + media_kit (ANGLE D3D11)",
    cpu: "8.73%",
    cpuVal: 8.73,
    gpu: "0.57%",
    mem: "248.3 MB",
    switches: "1,999.9/s",
  },
  {
    name: "SimpleLive v1.13.3",
    stack: "Flutter + media_kit (d3d11va-copy)",
    cpu: "11.39%",
    cpuVal: 11.39,
    gpu: "1.11%",
    mem: "220.0 MB",
    switches: "1,913.6/s",
  },
];

const ANDROID_BENCHMARKS = [
  {
    name: "LiveDeck",
    stack: "Rust nsh + NDK AMediaCodec (Async) + AAudio",
    cpu: "4.17%",
    cpuVal: 4.17,
    gpu: "0 dropped",
    mem: "168.1 MB PSS",
    switches: "1,139.4/s",
    highlight: true,
  },
  {
    name: "DTV Mobile",
    stack: "Kotlin Compose + Media3 / ExoPlayer",
    cpu: "7.18%",
    cpuVal: 7.18,
    gpu: "0 dropped",
    mem: "184.8 MB PSS",
    switches: "1,428.7/s",
  },
  {
    name: "PureLive v5.6.5",
    stack: "Flutter + media_kit (libmpv)",
    cpu: "7.84%",
    cpuVal: 7.84,
    gpu: "0 dropped",
    mem: "202.2 MB PSS",
    switches: "1,720.0/s",
  },
  {
    name: "SimpleLive v1.13.3",
    stack: "Flutter + media_kit (libmpv)",
    cpu: "10.05%",
    cpuVal: 10.05,
    gpu: "0 dropped",
    mem: "225.1 MB PSS",
    switches: "1,853.8/s",
  },
];

const SAMPLE_MANIFEST = `{
  "schema": "livedeck.manifest/v1",
  "id": "demo-pack",
  "name": "Demo Collection",
  "items": [
    {
      "id": "example-vod",
      "name": "Example VOD",
      "driver": "script_js",
      "capabilities": ["vod"],
      "source": { "url": "https://example.com/vod.js", "version": "1.0.0" },
      "vod": { "searchable": true, "danmakuIds": ["dandanplay"] },
      "playback": { "headers": { "Referer": "https://example.com/" }, "relay": "auto" }
    }
  ]
}`;

const SAMPLE_SCRIPT_JS = `/// <reference path="./livedeck-sdk.d.ts" />
globalThis.LiveDeckVod = {
  async home() {
    const res = await Host.http.get("https://vod.example.com/");
    const cards = Host.html.pdfa(res.bodyText, ".vod-list .card");
    return {
      categories: [{ id: "1", name: "电影" }, { id: "2", name: "剧集" }],
      featured: cards.map((c) => ({
        vodId: Host.html.pdfh(c, "a&&href"),
        title: Host.html.pdfh(c, "a&&title"),
        poster: Host.html.pd(c, "img&&data-src", "https://vod.example.com")
      }))
    };
  },
  async play({ playData }) {
    return {
      streams: [{ label: "1080P", url: playData }],
      skip: { intro: [0, 88], outro: [2410, 2550] },
      danmakuTracks: [{ label: "弹幕", format: "bilibili_xml", url: "https://dm.example/1.xml" }]
    };
  }
};`;

const SAMPLE_DANMAKU = `{
  "id": "dandanplay-official",
  "name": "DandanPlay",
  "driver": "http_api",
  "capabilities": ["danmaku"],
  "source": { "url": "https://api.dandanplay.net" },
  "danmaku": {
    "protocol": "dandanplay",
    "format": "dandanplay_json",
    "priority": 100,
    "autoMatch": true
  }
}`;

export default function HomePage() {
  const { lang } = usePrefs();

  return (
    <div className="bg-[var(--bg)] text-[var(--ink)]">
      {/* 1. Editorial Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            RUST · NSH · LIBMPV · QUICKJS
          </div>

          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.035em] leading-[1.08] text-[var(--ink)] sm:text-5xl lg:text-[60px]">
            {lang === "zh" ? "轻快原生的直播与影视体验" : "Native live & VOD, without the bloat."}
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-[var(--ink-secondary)] sm:text-[17px]">
            {lang === "zh"
              ? "基于 Rust 与 nsh 直接使用系统原生图形管线渲染，告别浏览器套壳。内置 QuickJS 插件沙盒、时间轴弹幕与开放清单协议。"
              : "Built with Rust and nsh native rendering pipelines — zero WebView overhead. Sandboxed QuickJS extensions, timed danmaku, and livedeck.manifest/v1."}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/download/">
              <Button size="lg">
                {lang === "zh" ? "下载客户端" : "Download"}
              </Button>
            </Link>
            <Link href="/docs/">
              <Button variant="outline" size="lg">
                <span>{lang === "zh" ? "开发者文档" : "Documentation"}</span>
                <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" />
              </Button>
            </Link>
          </div>

          <div className="mt-6 text-xs text-[var(--ink-muted)]">
            {lang === "zh"
              ? "Windows · macOS · Linux · Android — GPL-3.0 开源 · 软件本体不内置任何源"
              : "Windows · macOS · Linux · Android — GPL-3.0 Open Source · Zero built-in sources"}
          </div>
        </motion.div>

        {/* Product Showcase Frame */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-14 max-w-5xl"
        >
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.16)] dark:shadow-[0_24px_80px_-24px_rgba(0,0,0,0.65)]">
            <img
              src="/images/home.png"
              alt="LiveDeck Interface"
              className="w-full rounded-[11px] border border-[var(--border)] object-cover"
            />
          </div>
        </motion.div>
      </section>

      {/* 2. Three Architectural Pillars */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {[
            {
              idx: "01",
              zhTitle: "系统原生渲染",
              enTitle: "True Native Rendering",
              zhDesc:
                "Windows 直通 D3D11 + DirectComposition，Android 直走 NDK AMediaCodec 与 AAudio。无 Electron、无 WebView2 常驻进程，稳态零 UI 重绘。",
              enDesc:
                "D3D11 + DirectComposition on Windows; async NDK AMediaCodec + AAudio on Android. Zero WebView overhead and zero steady-state UI repaints.",
            },
            {
              idx: "02",
              zhTitle: "开放扩展协议",
              enTitle: "Orthogonal Extension Protocol",
              zhDesc:
                "livedeck.manifest/v1 将驱动与能力解耦，同时支持零代码 CMS / T4 / DandanPlay 与多模块 QuickJS 沙盒插件，完整兼容 AngelLive 与 IPTV。",
              enDesc:
                "livedeck.manifest/v1 decouples driver execution from capabilities, unifying MacCMS, T4, DandanPlay, QuickJS plugins, AngelLive & IPTV.",
            },
            {
              idx: "03",
              zhTitle: "弹幕、投屏与同步",
              enTitle: "Danmaku, Cast & Sync",
              zhDesc:
                "支持直播实时弹幕与点播时间轴弹幕、局域网代理 DLNA / AirPlay 投屏、WebDAV 90 天墓碑防复活同步，以及本机隔离的隐藏 NSFW 开关。",
              enDesc:
                "Live & VOD timed danmaku, header-injecting DLNA/AirPlay relay, WebDAV sync with 90-day tombstones, and device-local NSFW isolation.",
            },
          ].map((p) => (
            <div key={p.idx} className="border-t border-[var(--border)] pt-6">
              <div className="font-mono text-xs text-[var(--ink-muted)]">{p.idx}</div>
              <h2 className="mt-3 text-base font-semibold text-[var(--ink)]">
                {lang === "zh" ? p.zhTitle : p.enTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {lang === "zh" ? p.zhDesc : p.enDesc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Developer Code Split */}
      <section className="border-t border-[var(--border)] py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-5 lg:col-span-5">
            <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
              {lang === "zh" ? "扩展开发" : "Extensibility"}
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              {lang === "zh"
                ? "声明式清单与 QuickJS 沙盒"
                : "Declarative manifests & QuickJS sandbox"}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              {lang === "zh"
                ? "用 10 行 JSON 接入标准 CMS / T4 / 弹幕源，或在内置的 32 MB 内存隔离 QuickJS 沙盒中调用 Host.http、Host.html（支持 CSS/XPath/pdfh）和 Host.crypto 编写完整爬虫。"
                : "Connect standard CMS, T4, and danmaku APIs declaratively, or write rich JS scrapers powered by native Host.http, Host.html & Host.crypto."}
            </p>

            <div className="space-y-2 border-t border-[var(--border)] pt-5 text-sm">
              {[
                { href: "/docs/sources/", zh: "源协议与生态规范", en: "Manifest & source specs" },
                { href: "/docs/create-source/", zh: "交互式 Manifest 构建器", en: "Interactive manifest builder" },
                { href: "/docs/migration/", zh: "Python / drpy / CMS 迁移示例", en: "Migration guides & examples" },
                { href: "/docs/js-sdk/", zh: "QuickJS Host.* 函数全量参考", en: "QuickJS Host.* SDK reference" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group flex items-center justify-between rounded-lg py-1.5 text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                >
                  <span>{lang === "zh" ? link.zh : link.en}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <Tabs defaultValue="script_js">
              <TabsList>
                <TabsTrigger value="script_js">script_js</TabsTrigger>
                <TabsTrigger value="manifest">manifest.json</TabsTrigger>
                <TabsTrigger value="danmaku">http_api danmaku</TabsTrigger>
              </TabsList>
              <TabsContent value="script_js">
                <CodeBlock code={SAMPLE_SCRIPT_JS} language="js" filename="vod-plugin.js" />
              </TabsContent>
              <TabsContent value="manifest">
                <CodeBlock code={SAMPLE_MANIFEST} language="json" filename="manifest.json" />
              </TabsContent>
              <TabsContent value="danmaku">
                <CodeBlock code={SAMPLE_DANMAKU} language="json" filename="danmaku.json" />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </section>

      {/* 4. Swiss-Style Measured Benchmarks */}
      <section className="border-t border-[var(--border)] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Tabs defaultValue="windows">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
                  {lang === "zh" ? "实测性能" : "Benchmarks"}
                </div>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
                  {lang === "zh" ? "同机稳态资源占用对比" : "Measured steady-state footprint"}
                </h2>
                <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                  {lang === "zh"
                    ? "B 站直播间 8178490（1280×720 H.264 + AAC），关闭弹幕连续采样 30 秒均值。"
                    : "Bilibili 8178490 (1280×720 H.264 + AAC), 30s steady-state average with danmaku off."}
                </p>
              </div>
              <TabsList>
                <TabsTrigger value="windows">Windows 11 x64</TabsTrigger>
                <TabsTrigger value="android">Android</TabsTrigger>
              </TabsList>
            </div>

            {[
              { id: "windows", rows: WIN_BENCHMARKS, maxCpu: 12 },
              { id: "android", rows: ANDROID_BENCHMARKS, maxCpu: 11 },
            ].map((panel) => (
              <TabsContent key={panel.id} value={panel.id} className="mt-8">
                <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                        <th className="px-4 py-3 font-medium">
                          {lang === "zh" ? "客户端" : "Client"}
                        </th>
                        <th className="px-4 py-3 font-medium">CPU</th>
                        <th className="px-4 py-3 font-medium">
                          {panel.id === "windows" ? "GPU 3D" : lang === "zh" ? "丢帧" : "Dropped"}
                        </th>
                        <th className="px-4 py-3 font-medium">
                          {lang === "zh" ? "内存" : "Memory"}
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          {lang === "zh" ? "上下文切换" : "Ctx Switches"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] tabular-nums">
                      {panel.rows.map((r) => (
                        <tr
                          key={r.name}
                          className={r.highlight ? "bg-[var(--surface-subtle)]/50" : undefined}
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[var(--ink)]">{r.name}</div>
                            <div className="font-mono text-[11px] text-[var(--ink-muted)]">
                              {r.stack}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <span className="w-14 font-mono font-medium text-[var(--ink)]">
                                {r.cpu}
                              </span>
                              <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-[var(--surface-subtle)] sm:block">
                                <div
                                  className={`h-full rounded-full ${
                                    r.highlight
                                      ? "bg-[var(--accent)]"
                                      : "bg-zinc-300 dark:bg-zinc-700"
                                  }`}
                                  style={{ width: `${Math.min(100, (r.cpuVal / panel.maxCpu) * 100)}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[var(--ink-secondary)]">
                            {r.gpu}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[var(--ink-secondary)]">
                            {r.mem}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-[var(--ink-secondary)]">
                            {r.switches}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </section>

      {/* 5. Quiet Bottom CTA */}
      <section className="border-t border-[var(--border)] py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)] sm:text-2xl">
              {lang === "zh" ? "准备好开始了吗？" : "Ready to get started?"}
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              {lang === "zh"
                ? "下载对应平台客户端，或阅读开发文档接入自己的视频与弹幕源。"
                : "Download the native client for your OS or build your first manifest source."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/download/">
              <Button>{lang === "zh" ? "下载 LiveDeck" : "Download"}</Button>
            </Link>
            <Link href="/docs/create-source/">
              <Button variant="outline">
                {lang === "zh" ? "制作自己的源" : "Create a Source"}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
