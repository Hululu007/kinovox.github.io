"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check, Copy, Terminal } from "lucide-react";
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

const SAMPLE_MANIFEST = `{
  "$schema": "https://livedeck-app.github.io/schemas/livedeck.manifest.v1.schema.json",
  "schema": "livedeck.manifest/v1",
  "id": "demo-pack",
  "name": "Demo Collection",
  "items": [
    {
      "id": "example-vod",
      "name": "Example VOD",
      "driver": "script_js",
      "capabilities": ["vod"],
      "source": { "url": "https://example.com/vod.js", "version": "1.0.0", "apiVersion": 1 },
      "vod": { "searchable": true, "danmakuIds": ["dandanplay"] },
      "playback": { "headers": { "Referer": "https://example.com/" }, "relay": "auto" }
    }
  ]
}`;

const SAMPLE_DANMAKU = `{
  "id": "dandanplay",
  "name": "弹弹Play 弹幕库",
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
  const [copiedSkill, setCopiedSkill] = useState(false);

  const skillCmd = "npx skills add livedeck-app/livedeck-app.github.io";

  const copySkillCmd = async () => {
    try {
      await navigator.clipboard.writeText(skillCmd);
      setCopiedSkill(true);
      setTimeout(() => setCopiedSkill(false), 1800);
    } catch {
      // Ignore clipboard failure.
    }
  };

  return (
    <div className="bg-[var(--bg)] text-[var(--ink)]">
      {/* 1. Calm Studio Hero */}
      <section className="hero-radial mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            RUST · NSH · LIBMPV · QUICKJS
          </div>

          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em] leading-[1.06] text-[var(--ink)] sm:text-5xl lg:text-[62px]">
            {lang === "zh" ? "轻快原生的直播与影视体验" : "Native live & VOD, without the bloat."}
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-[var(--ink-secondary)] sm:text-[17px]">
            {lang === "zh"
              ? "直接调用各系统原生渲染管线构建，拒绝浏览器套壳。内置 QuickJS 插件沙盒、双轨时间轴/实时弹幕与开放的 livedeck.manifest/v1 协议。"
              : "Pure native rendering across Windows, macOS, Linux, and Android — zero WebView overhead. Sandboxed QuickJS plugins, dual danmaku engines & livedeck.manifest/v1."}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/download/">
              <Button size="lg">{lang === "zh" ? "下载客户端" : "Download"}</Button>
            </Link>
            <Link href="/docs/">
              <Button variant="outline" size="lg">
                <span>{lang === "zh" ? "阅读文档" : "Documentation"}</span>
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

        {/* Product Window Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-14 max-w-5xl"
        >
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.16)] dark:shadow-[0_28px_80px_-24px_rgba(0,0,0,0.75)]">
            <img
              src="/images/home.png"
              alt="LiveDeck Application Preview"
              className="w-full rounded-[11px] border border-[var(--border)] object-cover"
            />
          </div>
        </motion.div>
      </section>

      {/* 2. Asymmetric 2+1 Architectural Showcase Well */}
      <section className="border-y border-[var(--border)] bg-[var(--surface-well)] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Card: Native Architecture */}
            <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--card-shadow)] lg:col-span-7">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  01 / Native Pipeline
                </div>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--ink)]">
                  {lang === "zh" ? "硬件管线直出，告别 DOM / Dart 开销" : "Hardware pipeline without WebView bloat"}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh"
                    ? "Windows 采用 Direct3D 11 + DirectComposition 独立图层；Android 常规直播直通异步 NDK AMediaCodec + AAudio，稳态下 UI 零帧重绘。"
                    : "D3D11 + DirectComposition on Windows and async NDK AMediaCodec + AAudio on Android achieve zero UI repaints at steady state."}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { label: "Windows x64", value: "D3D11 + d3d11va", metric: "3.64% CPU" },
                  { label: "Android", value: "AMediaCodec + AAudio", metric: "168 MB PSS" },
                  { label: "UI Render", value: "nsh Native Layer", metric: "0 repaints" },
                ].map((box) => (
                  <div
                    key={box.label}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-well)] p-3.5"
                  >
                    <div className="text-[11px] text-[var(--ink-muted)]">{box.label}</div>
                    <div className="mt-1 font-mono text-xs font-medium text-[var(--ink)]">
                      {box.value}
                    </div>
                    <div className="mt-1.5 font-mono text-[11px] text-[var(--accent)]">
                      {box.metric}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Card: Orthogonal Protocol */}
            <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--card-shadow)] lg:col-span-5">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  02 / Orthogonal Schema
                </div>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--ink)]">
                  driver × capabilities
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh"
                    ? "一套清单同时协调零代码 CMS/T4/弹幕源与 QuickJS 扩展，支持 Must-Ignore 向前兼容与多镜像容灾。"
                    : "Unify zero-code CMS/T4/danmaku endpoints alongside sandboxed JS plugins with mirror failover."}
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface-well)] p-3.5 font-mono text-[11.5px]">
                <div className="grid grid-cols-4 border-b border-[var(--border)] pb-2 text-[var(--ink-muted)]">
                  <span>driver</span>
                  <span className="text-center">vod</span>
                  <span className="text-center">live</span>
                  <span className="text-center">danmaku</span>
                </div>
                {[
                  ["cms / t4", "✓", "—", "—"],
                  ["script_js", "✓", "✓", "✓"],
                  ["http_api", "—", "—", "✓"],
                ].map(([d, v, l, dm]) => (
                  <div
                    key={d}
                    className="grid grid-cols-4 border-b border-[var(--border)] py-2 last:border-b-0"
                  >
                    <span className="font-medium text-[var(--ink)]">{d}</span>
                    <span className="text-center text-[var(--ink-secondary)]">{v}</span>
                    <span className="text-center text-[var(--ink-muted)]">{l}</span>
                    <span className="text-center text-[var(--ink-secondary)]">{dm}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Strip: Official AI Skill */}
            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--card-shadow)] md:flex-row md:items-center lg:col-span-12">
              <div className="max-w-xl">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  <Terminal className="h-3.5 w-3.5" />
                  <span>03 / Official Agent Skill</span>
                </div>
                <h3 className="mt-1.5 text-lg font-semibold text-[var(--ink)]">
                  {lang === "zh"
                    ? "用官方 Skill 让 AI 助手直接编写和迁移订阅源"
                    : "Author & port sources accurately with the official Agent Skill"}
                </h3>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  {lang === "zh"
                    ? "内置完整 Manifest 规范、Host.* 沙盒参考与 Python/drpy 迁移对照，兼容 Claude Code、Codex、Antigravity 与 Cursor。"
                    : "Includes Manifest v1 contracts, Host.* signatures, and migration tables for Claude Code, Codex, Antigravity & Cursor."}
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={copySkillCmd}
                  className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-well)] px-3.5 py-2.5 font-mono text-xs text-[var(--ink)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <span>{skillCmd}</span>
                  {copiedSkill ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  )}
                </button>
                <Link href="/docs/ai-skill/">
                  <Button variant="outline" size="md">
                    {lang === "zh" ? "Skill 安装教程" : "Install Guide"}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Developer Code Split */}
      <section className="py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-5 lg:col-span-5">
            <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
              {lang === "zh" ? "开发者文档" : "Developer Platform"}
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              {lang === "zh"
                ? "清晰规范与完备沙盒 API"
                : "Clean schemas, native QuickJS SDK"}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              {lang === "zh"
                ? "以统一的增强 QuickJS 源为核心，避免传统 TVBox 多格式兼容不一带来的困惑；可用 JSON 声明 CMS / T4 / 弹幕，也能轻松从 Python / .jar / drpy 移植并调用原生 Host.* 能力。"
                : "Built around a unified, enhanced QuickJS source model to avoid inconsistent legacy TVBox dialect quirks — declare CMS/T4/danmaku in JSON or port Python/.jar/drpy sources cleanly onto native Host.* APIs."}
            </p>

            <div className="space-y-1.5 border-t border-[var(--border)] pt-5 text-sm">
              {[
                { href: "/docs/manifest-v1/", zh: "Manifest v1 协议规范", en: "Manifest v1 Schema Spec" },
                { href: "/docs/vod-scripting/", zh: "点播源开发实战（9 大范式）", en: "VOD Authoring Cookbook" },
                { href: "/docs/cloud-drive/", zh: "网盘源开发指南（夸克 / UC / 网盘站）", en: "Cloud-Drive Sources Guide" },
                { href: "/docs/migration/", zh: "Python / JAR / drpy / CMS 迁移教程", en: "Migration Playbooks" },
                { href: "/docs/js-sdk/", zh: "QuickJS Host.* 函数详册", en: "QuickJS Host.* Reference" },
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

      {/* 4. Measured Benchmarks */}
      <section className="border-t border-[var(--border)] bg-[var(--surface-well)] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Tabs defaultValue="windows">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
                  {lang === "zh" ? "实测基准" : "Benchmarks"}
                </div>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
                  {lang === "zh" ? "同机稳态资源占用对比" : "Measured steady-state footprint"}
                </h2>
                <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                  {lang === "zh"
                    ? "B 站直播间 8178490（1280×720 H.264 + AAC），关闭弹幕连续采样 30 秒均值。"
                    : "Bilibili room 8178490 (1280×720 H.264 + AAC), 30s steady-state average with danmaku off."}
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
                <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)]">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                        <th className="px-4 py-3 font-medium">{lang === "zh" ? "客户端" : "Client"}</th>
                        <th className="px-4 py-3 font-medium">CPU</th>
                        <th className="px-4 py-3 font-medium">
                          {panel.id === "windows" ? "GPU 3D" : lang === "zh" ? "丢帧" : "Dropped"}
                        </th>
                        <th className="px-4 py-3 font-medium">{lang === "zh" ? "内存" : "Memory"}</th>
                        <th className="px-4 py-3 text-right font-medium">
                          {lang === "zh" ? "上下文切换" : "Ctx Switches"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] tabular-nums">
                      {panel.rows.map((r) => (
                        <tr
                          key={r.name}
                          className={r.highlight ? "bg-[var(--surface-well)]/70" : undefined}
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
                                    r.highlight ? "bg-[var(--accent)]" : "bg-zinc-300 dark:bg-zinc-700"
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
                ? "下载对应平台客户端，或者使用官方 AI Skill 开始定制你的源清单。"
                : "Download LiveDeck for your OS or install the official Skill to craft your own sources."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/download/">
              <Button>{lang === "zh" ? "下载 LiveDeck" : "Download"}</Button>
            </Link>
            <Link href="/docs/ai-skill/">
              <Button variant="outline">
                {lang === "zh" ? "安装 AI Skill" : "AI Skill"}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
