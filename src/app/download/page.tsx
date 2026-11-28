"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Download, ExternalLink, Laptop, Monitor, Smartphone, Terminal } from "lucide-react";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { usePrefs } from "@/components/Providers";
import { Button } from "@/components/ui/button";

export default function DownloadPage() {
  const { lang } = usePrefs();

  const platforms = [
    {
      name: "Windows",
      Icon: Monitor,
      reqZh: "Windows 10 (1903+) / Windows 11（64 位）",
      reqEn: "Windows 10 (1903+) / Windows 11 (x64)",
      artifacts: ["KinoDeck-<ver>-windows-x64-setup.exe", "KinoDeck-<ver>-windows-x86_64.zip"],
      noteZh: "内置 libmpv-2.dll，安装版与绿色便携版开箱即用；默认 D3D11 + DirectComposition 零拷贝渲染。",
      noteEn: "Bundles libmpv-2.dll out of the box with D3D11 + DirectComposition zero-copy presentation.",
    },
    {
      name: "macOS",
      Icon: Laptop,
      reqZh: "macOS 15.0 (Sequoia)+ · Apple Silicon (arm64)",
      reqEn: "macOS 15.0 (Sequoia)+ · Apple Silicon (arm64)",
      artifacts: ["KinoDeck-<ver>-macos-arm64.dmg", "KinoDeck-<ver>-macos-arm64.app.tar.gz"],
      noteZh: "内置 libmpv，支持原生 AirPlay 投屏与多窗口播放。",
      noteEn: "Bundles libmpv with native AirPlay casting and multi-window support.",
    },
    {
      name: "Linux",
      Icon: Terminal,
      reqZh: "Ubuntu 24.04+ 或同等现代 64 位发行版",
      reqEn: "Ubuntu 24.04+ or modern x86_64 Linux (glibc 2.39+)",
      artifacts: ["KinoDeck-<ver>-linux-x86_64.tar.gz"],
      noteZh: "需系统预装 GTK 4、WebKitGTK 6.0 与 libmpv2。",
      noteEn: "Requires system GTK 4, WebKitGTK 6.0, and libmpv2.",
    },
    {
      name: "Android",
      Icon: Smartphone,
      reqZh: "Android 8.0 (API 26)+ · 16 KB 页对齐",
      reqEn: "Android 8.0 (API 26)+ · 16 KB page-size aligned",
      artifacts: ["KinoDeck-<ver>-android-arm64-v8a.apk", "KinoDeck-<ver>-android-armeabi-v7a.apk"],
      noteZh: "常规直播直走 NDK AMediaCodec + AAudio 硬解，冷门编码自动回退 libmpv。",
      noteEn: "Direct NDK AMediaCodec + AAudio pipeline for live streams with libmpv fallback.",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          {lang === "zh" ? "下载" : "Downloads"}
        </div>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
          {lang === "zh" ? "获取全平台客户端" : "Download KinoDeck"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
          {lang === "zh"
            ? "所有发布包均通过 GitHub Actions CI 自动构建并发布至 Releases。"
            : "Official builds are compiled via GitHub Actions CI and published to GitHub Releases."}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a href="https://github.com/kinodeck/kinodeck/releases" target="_blank" rel="noreferrer">
            <Button>
              <Download className="h-4 w-4" />
              <span>{lang === "zh" ? "前往 GitHub Releases" : "GitHub Releases"}</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-70" />
            </Button>
          </a>
          <Link href="/docs/quickstart/">
            <Button variant="outline">
              <span>{lang === "zh" ? "使用指南" : "User Guide"}</span>
              <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" />
            </Button>
          </Link>
        </div>
      </div>

      <Callout variant="info" title={lang === "zh" ? "无内置源声明" : "Zero Built-in Sources"}>
        {lang === "zh"
          ? "KinoDeck 安装包内不预装任何直播或点播源。启动后请在「扩展与源 → 添加订阅」导入你自己的 manifest.json、插件仓库或播放列表。"
          : "KinoDeck ships without pre-configured streams or plugins. Import your manifest, plugin repo, or playlist after launch."}
      </Callout>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {platforms.map((p) => {
          const Icon = p.Icon;
          return (
            <div
              key={p.name}
              className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[var(--ink)]">{p.name}</h2>
                    <div className="text-xs text-[var(--ink-muted)]">
                      {lang === "zh" ? p.reqZh : p.reqEn}
                    </div>
                  </div>
                </div>
                <p className="mt-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh" ? p.noteZh : p.noteEn}
                </p>
              </div>

              <div className="mt-4 space-y-1 border-t border-[var(--border)] pt-3.5">
                {p.artifacts.map((art) => (
                  <div key={art} className="font-mono text-xs text-[var(--ink)]">
                    {art}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-12 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink)]">
            {lang === "zh" ? "Linux 运行依赖（Ubuntu / Debian）" : "Linux Dependencies"}
          </h2>
          <CodeBlock
            language="bash"
            filename="ubuntu-deps.sh"
            code={`sudo apt-get update
sudo apt-get install -y libgtk-4-1 libwebkitgtk-6.0-4 libmpv2`}
          />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-[var(--ink)]">
            {lang === "zh" ? "源码编译（Rust + nsh 0.7）" : "Build From Source"}
          </h2>
          <CodeBlock
            language="bash"
            filename="build.sh"
            code={`nsh check -v
cargo test --lib && nsh test
nsh package --target windows -o .nsh/out`}
          />
        </div>
      </div>
    </div>
  );
}
