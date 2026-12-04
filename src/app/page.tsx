"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, ChevronRight, Copy, Terminal } from "lucide-react";
import { CodeBlock } from "@/components/CodeBlock";
import { usePrefs } from "@/components/Providers";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const WIN_BENCHMARKS = [
  {
    name: "Kinovox",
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
    name: "Kinovox",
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

const SAMPLE_SCRIPT_JS = `/// <reference path="./kinovox-sdk.d.ts" />
globalThis.KinovoxVod = {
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
      danmakuTracks: [
        {
          label: "弹幕",
          format: "bilibili_xml",
          url: "https://dm.example/1.xml"
        }
      ]
    };
  }
};`;

const SAMPLE_MANIFEST = `{
  "$schema": "https://kinovox.github.io/schemas/kinovox.manifest.v1.schema.json",
  "schema": "kinovox.manifest/v1",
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

  const skillCmd = "npx skills add kinovox/kinovox.github.io";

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
      {/* 1. Apple Editorial Hero & Cinema Window Stage */}
      <section className="hero-radial mx-auto max-w-6xl px-4 pb-24 pt-20 sm:px-6 sm:pb-32 sm:pt-28 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-4xl text-center"
        >
          <h1 className="text-balance text-[38px] font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink)] sm:text-[56px] lg:text-[68px]">
            {lang === "zh" ? "轻快原生的直播与影视体验" : "Native live & VOD. Zero bloat."}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-pretty text-[17px] leading-[1.48] text-[var(--ink-secondary)] sm:text-[21px]">
            {lang === "zh"
              ? "直接调用各系统原生渲染管线构建，拒绝浏览器套壳。内置 QuickJS 插件沙盒、双轨弹幕与开放的 kinovox.manifest/v1 协议。"
              : "Pure native rendering across Windows, macOS, Linux, and Android — zero WebView overhead. Sandboxed QuickJS plugins, dual danmaku engines & kinovox.manifest/v1."}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-6">
            <Link href="/download/">
              <Button size="lg">{lang === "zh" ? "下载客户端" : "Download"}</Button>
            </Link>
            <Link
              href="/docs/"
              className="group inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-[16px] font-medium text-[var(--accent-text)] transition-colors hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <span>{lang === "zh" ? "阅读文档" : "Documentation"}</span>
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <p className="mt-7 text-[13px] text-[var(--ink-muted)]">
            {lang === "zh"
              ? "支持 Windows、macOS、Linux 与 Android · GPL-3.0 开源 · 本体不内置任何源"
              : "Windows, macOS, Linux & Android · GPL-3.0 Open Source · Zero built-in sources"}
          </p>
        </motion.div>

        {/* Floating Cinema Window Showcase (single clean frame, no nested borders) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-16 max-w-5xl sm:mt-20"
        >
          <div className="overflow-hidden rounded-[20px] shadow-[var(--stage-shadow)]">
            <img
              src="/images/home.png"
              alt={lang === "zh" ? "Kinovox 桌面端主界面预览" : "Kinovox desktop application preview"}
              className="block w-full object-cover"
            />
          </div>
        </motion.div>
      </section>

      {/* 2. Apple Bento Architecture & Ecosystem Grid */}
      <section className="py-24 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-[13px] font-semibold tracking-wide text-[var(--ink-muted)]">
              {lang === "zh" ? "原生架构与生态" : "Architecture & Ecosystem"}
            </p>
            <h2 className="mt-2.5 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.028em] text-[var(--ink)] sm:text-[44px]">
              {lang === "zh" ? "为流畅而生，为扩展而设计。" : "Built for speed. Open by design."}
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Bento 1 (7 cols): Native Hardware Pipeline */}
            <div className="flex flex-col justify-between rounded-[28px] bg-[var(--surface-well)] p-8 sm:p-10 lg:col-span-7">
              <div>
                <p className="text-[13px] font-medium text-[var(--ink-muted)]">
                  {lang === "zh" ? "硬件直通管线" : "Native Pipeline"}
                </p>
                <h3 className="mt-2 text-balance text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-[28px]">
                  {lang === "zh"
                    ? "原生管线直出，告别 DOM 与 Dart 开销"
                    : "Direct hardware decoding without WebView bloat"}
                </h3>
                <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh"
                    ? "Windows 采用 Direct3D 11 + DirectComposition 独立图层；Android 常规直播直通异步 NDK AMediaCodec + AAudio，稳态播放下 UI 零帧重绘。"
                    : "D3D11 + DirectComposition on Windows and async NDK AMediaCodec + AAudio on Android achieve zero UI repaints during steady playback."}
                </p>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[var(--border)] pt-7 sm:grid-cols-3">
                {[
                  {
                    metric: "3.64%",
                    label: "Windows CPU",
                    detail: "D3D11 + d3d11va",
                  },
                  {
                    metric: "168 MB",
                    label: "Android PSS",
                    detail: "AMediaCodec + AAudio",
                  },
                  {
                    metric: "0",
                    label: lang === "zh" ? "稳态 UI 重绘" : "Steady UI repaints",
                    detail: "Rust nsh Native Layer",
                  },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="tabular-nums text-[30px] font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-[34px]">
                      {stat.metric}
                    </div>
                    <div className="mt-1 text-[13px] font-medium text-[var(--ink-secondary)]">
                      {stat.label}
                    </div>
                    <div className="mt-0.5 font-mono text-[12px] text-[var(--ink-muted)]">
                      {stat.detail}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bento 2 (5 cols): Orthogonal Protocol */}
            <div className="flex flex-col justify-between rounded-[28px] bg-[var(--surface-well)] p-8 sm:p-10 lg:col-span-5">
              <div>
                <p className="text-[13px] font-medium text-[var(--ink-muted)]">
                  kinovox.manifest/v1
                </p>
                <h3 className="mt-2 font-mono text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-[26px]">
                  driver × capabilities
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh"
                    ? "一套正交清单同时协调零代码 CMS / T4 / 弹幕源与 QuickJS 扩展，支持向前兼容与多镜像容灾。"
                    : "Unify zero-code CMS/T4/danmaku endpoints alongside sandboxed JS plugins with mirror failover."}
                </p>
              </div>

              <div className="mt-10 rounded-2xl bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] font-mono text-[12.5px]">
                <div className="grid grid-cols-4 border-b border-[var(--border)] pb-3 text-[12px] font-medium text-[var(--ink-muted)]">
                  <span>driver</span>
                  <span className="text-center">vod</span>
                  <span className="text-center">live</span>
                  <span className="text-center">danmaku</span>
                </div>
                {[
                  { d: "cms / t4", vod: true, live: false, dm: false },
                  { d: "script_js", vod: true, live: true, dm: true },
                  { d: "http_api", vod: false, live: false, dm: true },
                ].map((row) => (
                  <div
                    key={row.d}
                    className="grid grid-cols-4 items-center border-b border-[var(--border)] py-3 last:border-b-0"
                  >
                    <span className="font-medium text-[var(--ink)]">{row.d}</span>
                    {[row.vod, row.live, row.dm].map((supported, idx) => (
                      <span key={idx} className="flex justify-center">
                        {supported ? (
                          <Check
                            aria-label="Supported"
                            className="h-4 w-4 text-[var(--accent-text)]"
                          />
                        ) : (
                          <span aria-label="Not supported" className="text-[var(--ink-muted)]">
                            —
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Bento 3 (12 cols): Official Agent Skill */}
            <div className="flex flex-col justify-between gap-6 rounded-[28px] bg-[var(--surface-well)] p-8 sm:p-10 md:flex-row md:items-center lg:col-span-12">
              <div className="max-w-xl">
                <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--ink-muted)]">
                  <Terminal className="h-4 w-4" />
                  <span>Official Agent Skill</span>
                </div>
                <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-2xl">
                  {lang === "zh"
                    ? "用官方 Skill 让 AI 助手直接编写和迁移订阅源"
                    : "Author & port sources accurately with the official Agent Skill"}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh"
                    ? "内置完整 Manifest 规范、Host.* 沙盒参考与 Python / drpy 迁移对照，兼容 Claude Code、Codex、Antigravity 与 Cursor。"
                    : "Includes Manifest v1 contracts, Host.* signatures, and migration tables for Claude Code, Codex, Antigravity & Cursor."}
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-4 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={copySkillCmd}
                  className="inline-flex h-11 cursor-pointer items-center gap-3 whitespace-nowrap rounded-full bg-[var(--surface)] px-5 font-mono text-[13px] text-[var(--ink)] shadow-[var(--card-shadow)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <span>{skillCmd}</span>
                  {copiedSkill ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                  )}
                </button>
                <Link
                  href="/docs/ai-skill/"
                  className="group inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[14px] font-medium text-[var(--accent-text)] transition-colors hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <span>{lang === "zh" ? "Skill 安装教程" : "Install Guide"}</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Measured Benchmarks on Apple Well Surface */}
      <section className="bg-[var(--surface-well)] py-24 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Tabs defaultValue="windows">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-[13px] font-semibold tracking-wide text-[var(--ink-muted)]">
                  {lang === "zh" ? "实测基准" : "Benchmarks"}
                </p>
                <h2 className="mt-2 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.028em] text-[var(--ink)] sm:text-[40px]">
                  {lang === "zh" ? "同机稳态资源占用对比" : "Measured steady-state footprint"}
                </h2>
                <p className="mt-2.5 text-[14px] text-[var(--ink-muted)]">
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
              <TabsContent key={panel.id} value={panel.id} className="mt-10">
                <div className="overflow-x-auto rounded-[24px] bg-[var(--surface)] shadow-[var(--card-shadow)]">
                  <table className="w-full min-w-[560px] border-collapse text-left text-[13px] sm:text-[14px]">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                        <th className="px-4 py-4 font-medium sm:px-6">
                          {lang === "zh" ? "客户端" : "Client"}
                        </th>
                        <th className="whitespace-nowrap px-4 py-4 font-medium sm:px-6">CPU</th>
                        <th className="whitespace-nowrap px-4 py-4 font-medium sm:px-6">
                          {panel.id === "windows" ? "GPU 3D" : lang === "zh" ? "丢帧" : "Dropped"}
                        </th>
                        <th className="whitespace-nowrap px-4 py-4 font-medium sm:px-6">
                          {lang === "zh" ? "内存" : "Memory"}
                        </th>
                        <th className="whitespace-nowrap px-4 py-4 text-right font-medium sm:px-6">
                          {lang === "zh" ? "上下文切换" : "Ctx Switches"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] tabular-nums">
                      {panel.rows.map((r) => (
                        <tr
                          key={r.name}
                          className={r.highlight ? "bg-[var(--accent-soft)]" : undefined}
                        >
                          <td className="px-4 py-4 sm:px-6 sm:py-4.5">
                            <div className="font-semibold text-[var(--ink)]">{r.name}</div>
                            <div className="mt-0.5 font-mono text-[12px] text-[var(--ink-muted)]">
                              {r.stack}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 sm:px-6 sm:py-4.5">
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-14 font-mono font-semibold ${
                                  r.highlight ? "text-[var(--accent-text)]" : "text-[var(--ink)]"
                                }`}
                              >
                                {r.cpu}
                              </span>
                              <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-[var(--surface-subtle)] sm:block">
                                <div
                                  className={`h-full rounded-full ${
                                    r.highlight
                                      ? "bg-[var(--accent)]"
                                      : "bg-[var(--ink-muted)]/35"
                                  }`}
                                  style={{ width: `${Math.min(100, (r.cpuVal / panel.maxCpu) * 100)}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 font-mono text-[var(--ink-secondary)] sm:px-6 sm:py-4.5">
                            {r.gpu}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 font-mono text-[var(--ink-secondary)] sm:px-6 sm:py-4.5">
                            {r.mem}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-right font-mono text-[var(--ink-secondary)] sm:px-6 sm:py-4.5">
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

      {/* 4. Developer Platform & QuickJS SDK */}
      <section className="bg-[var(--bg)] py-24 sm:py-28">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-5 lg:col-span-5">
            <p className="text-[13px] font-semibold tracking-wide text-[var(--ink-muted)]">
              {lang === "zh" ? "开发者文档" : "Developer Platform"}
            </p>
            <h2 className="text-balance text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)] sm:text-[36px]">
              {lang === "zh"
                ? "清晰规范与完备沙盒 API"
                : "Clean schemas, native QuickJS SDK"}
            </h2>
            <p className="text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              {lang === "zh"
                ? "以统一的增强 QuickJS 源为核心，避免传统 TVBox 多格式兼容不一带来的困惑；可用 JSON 声明 CMS / T4 / 弹幕，也能轻松从 Python / .jar / drpy 移植并调用原生 Host.* 能力。"
                : "Built around a unified, enhanced QuickJS source model to avoid inconsistent legacy TVBox dialect quirks — declare CMS/T4/danmaku in JSON or port Python/.jar/drpy sources cleanly onto native Host.* APIs."}
            </p>

            <div className="divide-y divide-[var(--border)] border-t border-[var(--border)] pt-2 text-[14.5px]">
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
                  className="group flex items-center justify-between py-3.5 font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <span>{lang === "zh" ? link.zh : link.en}</span>
                  <ChevronRight className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-text)]" />
                </Link>
              ))}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <Tabs defaultValue="script_js">
              <TabsList>
                <TabsTrigger value="script_js">script_js</TabsTrigger>
                <TabsTrigger value="manifest">manifest.json</TabsTrigger>
                <TabsTrigger value="danmaku">http_api danmaku</TabsTrigger>
              </TabsList>
              <TabsContent value="script_js" className="mt-4">
                <CodeBlock code={SAMPLE_SCRIPT_JS} language="js" filename="vod-plugin.js" />
              </TabsContent>
              <TabsContent value="manifest" className="mt-4">
                <CodeBlock code={SAMPLE_MANIFEST} language="json" filename="manifest.json" />
              </TabsContent>
              <TabsContent value="danmaku" className="mt-4">
                <CodeBlock code={SAMPLE_DANMAKU} language="json" filename="danmaku.json" />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </section>

      {/* 5. Quiet Apple Closing CTA */}
      <section className="bg-[var(--surface-well)] py-24 sm:py-28">
        <div className="mx-auto max-w-2xl px-4 text-center sm:px-6 lg:px-8">
          <img
            src="/icon.png"
            alt="Kinovox"
            className="mx-auto h-14 w-14 rounded-[14px] object-cover shadow-md"
          />
          <h2 className="mt-6 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.028em] text-[var(--ink)] sm:text-[42px]">
            {lang === "zh" ? "准备好开始了吗？" : "Ready to get started?"}
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
            {lang === "zh"
              ? "下载对应平台客户端，或者使用官方 AI Skill 开始定制你的源清单。"
              : "Download Kinovox for your OS or install the official Skill to craft your own sources."}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
            <Link href="/download/">
              <Button size="lg">{lang === "zh" ? "下载 Kinovox" : "Download Kinovox"}</Button>
            </Link>
            <Link
              href="/docs/ai-skill/"
              className="group inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-[15px] font-medium text-[var(--accent-text)] transition-colors hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <span>{lang === "zh" ? "安装 AI Skill" : "Install AI Skill"}</span>
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
