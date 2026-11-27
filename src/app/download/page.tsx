"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Laptop,
  Monitor,
  Smartphone,
  Terminal,
} from "lucide-react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { usePrefs } from "@/components/Providers";

export default function DownloadPage() {
  const { lang } = usePrefs();

  const platforms = [
    {
      name: "Windows",
      Icon: Monitor,
      reqZh: "Windows 10 (1903+) / Windows 11（64 位）",
      reqEn: "Windows 10 (1903+) / Windows 11 (x64)",
      artifacts: ["LiveDeck-<ver>-windows-x64-setup.exe", "LiveDeck-<ver>-windows-x86_64.zip"],
      noteZh: "已内置 libmpv-2.dll，安装版与绿色便携版开箱即用；默认 D3D11 + DirectComposition 零拷贝渲染。",
      noteEn: "Bundles libmpv-2.dll out of the box with D3D11 + DirectComposition zero-copy presentation.",
    },
    {
      name: "macOS",
      Icon: Laptop,
      reqZh: "macOS 15.0 (Sequoia) 及以上 · Apple Silicon (arm64)",
      reqEn: "macOS 15.0 (Sequoia)+ · Apple Silicon (arm64)",
      artifacts: ["LiveDeck-<ver>-macos-arm64.dmg", "LiveDeck-<ver>-macos-arm64.app.tar.gz"],
      noteZh: "已签名打包内置 libmpv，支持原生 AirPlay 投屏与多窗口播放。",
      noteEn: "Universal .dmg and updater bundle with embedded libmpv, AirPlay casting & multi-window.",
    },
    {
      name: "Linux",
      Icon: Terminal,
      reqZh: "Ubuntu 24.04+ 或同等现代 64 位发行版（glibc 2.39+）",
      reqEn: "Ubuntu 24.04+ or modern x86_64 Linux (glibc 2.39+)",
      artifacts: ["LiveDeck-<ver>-linux-x86_64.tar.gz"],
      noteZh: "运行需系统预装 GTK 4、WebKitGTK 6.0 与 libmpv2（见下方安装命令）。",
      noteEn: "Requires system GTK 4, WebKitGTK 6.0, and libmpv2 installed via your package manager.",
    },
    {
      name: "Android",
      Icon: Smartphone,
      reqZh: "Android 8.0 (API 26) 及以上（支持 16 KB 页对齐）",
      reqEn: "Android 8.0 (API 26)+ · 16 KB page-size aligned",
      artifacts: ["LiveDeck-<ver>-android-arm64-v8a.apk", "LiveDeck-<ver>-android-armeabi-v7a.apk"],
      noteZh: "常规直播直走 NDK AMediaCodec + AAudio 原生硬解（零加载 libmpv），并内置 libmpv 兜底冷门编码。",
      noteEn: "Direct NDK AMediaCodec + AAudio hardware pipeline for live streams with libmpv fallback.",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <div className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          {lang === "zh" ? "下载中心" : "Downloads"}
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "获取全平台 LiveDeck 客户端" : "Download LiveDeck for every platform"}
        </h1>
        <p className="mt-3 text-base text-[var(--ink-secondary)]">
          {lang === "zh"
            ? "所有平台二进制均由 GitHub Actions CI 自动构建签名并发布至 Releases，当前最新版本为 v0.0.1。"
            : "All official binaries are built via GitHub Actions CI and published on GitHub Releases."}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="https://github.com/livedeck-app/LiveDeck/releases"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
          >
            <Download className="h-4 w-4" />
            <span>{lang === "zh" ? "前往 GitHub Releases 下载" : "Open GitHub Releases"}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <Link
            href="/docs/guide/"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-hover)]"
          >
            <span>{lang === "zh" ? "安装后使用指南" : "Post-install Guide"}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <Callout variant="info" title={lang === "zh" ? "开源与无内置源声明" : "Open-Source Notice"}>
        {lang === "zh"
          ? "LiveDeck 安装包内不包含任何预设视频源或插件仓库。安装完成后，请在侧边栏打开「扩展与源」→「添加订阅」导入你自己的 manifest.json、插件仓库或 M3U/TXT 列表。"
          : "LiveDeck ships with zero pre-installed streams or third-party repositories. After launch, open Extensions → Add Subscription to import your manifest, plugin repo, or playlist."}
      </Callout>

      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
        {platforms.map((p) => {
          const Icon = p.Icon;
          return (
            <div
              key={p.name}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-[var(--ink)]">{p.name}</h2>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {lang === "zh" ? p.reqZh : p.reqEn}
                      </div>
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh" ? p.noteZh : p.noteEn}
                </p>
              </div>

              <div className="mt-5 space-y-1.5 border-t border-[var(--border)] pt-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {lang === "zh" ? "发布产物" : "Artifacts"}
                </div>
                {p.artifacts.map((art) => (
                  <div
                    key={art}
                    className="flex items-center gap-2 font-mono text-xs text-[var(--ink)]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>{art}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-12 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-[var(--ink)]">
            {lang === "zh" ? "Linux 运行依赖安装（Ubuntu / Debian）" : "Linux Runtime Dependencies"}
          </h2>
          <CodeBlock
            language="bash"
            filename="ubuntu-24.04-deps.sh"
            code={`sudo apt-get update
sudo apt-get install -y libgtk-4-1 libwebkitgtk-6.0-4 libmpv2`}
          />
        </div>

        <div>
          <h2 className="text-xl font-bold text-[var(--ink)]">
            {lang === "zh" ? "从源码自行编译（需 Rust + nsh 0.7）" : "Build From Source"}
          </h2>
          <CodeBlock
            language="bash"
            filename="build-from-source.sh"
            code={`# 1. 类型与 Rust 静态检查
nsh check -v

# 2. 运行全部 Rust 单元测试 + UI 无头集成测试
cargo test --lib && nsh test

# 3. 打包当前平台产物（Windows 另可用 scripts/release-windows.ps1）
nsh package --target windows -o .nsh/out`}
          />
        </div>
      </div>
    </div>
  );
}
