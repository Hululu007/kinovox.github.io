"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Download, ExternalLink, Laptop, Monitor, Smartphone, Terminal } from "lucide-react";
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
      artifacts: ["Kinovox-<ver>-windows-x64-setup.exe", "Kinovox-<ver>-windows-x86_64.zip"],
      noteZh: "内置 libmpv-2.dll，安装版与绿色便携版开箱即用；默认 D3D11 + DirectComposition 零拷贝渲染。",
      noteEn: "Bundles libmpv-2.dll out of the box with D3D11 + DirectComposition zero-copy presentation.",
    },
    {
      name: "macOS",
      Icon: Laptop,
      reqZh: "macOS 15.0 (Sequoia)+ · Apple Silicon (arm64)",
      reqEn: "macOS 15.0 (Sequoia)+ · Apple Silicon (arm64)",
      artifacts: ["Kinovox-<ver>-macos-arm64.dmg", "Kinovox-<ver>-macos-arm64.app.tar.gz"],
      noteZh: "内置 libmpv，支持原生 AirPlay 投屏与多窗口播放。",
      noteEn: "Bundles libmpv with native AirPlay casting and multi-window support.",
    },
    {
      name: "Linux",
      Icon: Terminal,
      reqZh: "Ubuntu 24.04+ 或同等现代 64 位发行版",
      reqEn: "Ubuntu 24.04+ or modern x86_64 Linux (glibc 2.39+)",
      artifacts: ["Kinovox-<ver>-linux-x86_64.tar.gz"],
      noteZh: "需系统预装 GTK 4、WebKitGTK 6.0 与 libmpv2。",
      noteEn: "Requires system GTK 4, WebKitGTK 6.0, and libmpv2.",
    },
    {
      name: "Android",
      Icon: Smartphone,
      reqZh: "Android 8.0 (API 26)+ · 16 KB 页对齐",
      reqEn: "Android 8.0 (API 26)+ · 16 KB page-size aligned",
      artifacts: ["Kinovox-<ver>-android-arm64-v8a.apk", "Kinovox-<ver>-android-armeabi-v7a.apk"],
      noteZh: "常规直播直走 NDK AMediaCodec + AAudio 硬解，冷门编码自动回退 libmpv。",
      noteEn: "Direct NDK AMediaCodec + AAudio pipeline for live streams with libmpv fallback.",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-[13px] font-semibold tracking-wide text-[var(--ink-muted)]">
          {lang === "zh" ? "下载" : "Downloads"}
        </p>
        <h1 className="mt-2.5 text-4xl font-semibold tracking-[-0.035em] text-[var(--ink)] sm:text-[48px] sm:leading-[1.08]">
          {lang === "zh" ? "获取全平台客户端" : "Download Kinovox"}
        </h1>
        <p className="mt-4 text-[16px] leading-relaxed text-[var(--ink-secondary)] sm:text-[18px]">
          {lang === "zh"
            ? "所有发布包均通过 GitHub Actions CI 自动构建并发布至 Releases。"
            : "Official builds are compiled via GitHub Actions CI and published to GitHub Releases."}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-6">
          <a href="https://github.com/kinovox/kinovox/releases" target="_blank" rel="noreferrer">
            <Button size="lg">
              <Download className="h-4 w-4" />
              <span>{lang === "zh" ? "前往 GitHub Releases" : "GitHub Releases"}</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </Button>
          </a>
          <Link
            href="/docs/quickstart/"
            className="group inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-[15px] font-medium text-[var(--accent-text)] transition-colors hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span>{lang === "zh" ? "使用指南" : "User Guide"}</span>
            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      <div className="mt-10">
        <Callout variant="info" title={lang === "zh" ? "无内置源声明" : "Zero Built-in Sources"}>
          {lang === "zh"
            ? "Kinovox 安装包内不预装任何直播或点播源。启动后请在「扩展与源 → 添加订阅」导入你自己的 manifest.json、插件仓库或播放列表。"
            : "Kinovox ships without pre-configured streams or plugins. Import your manifest, plugin repo, or playlist after launch."}
        </Callout>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
        {platforms.map((p) => {
          const Icon = p.Icon;
          return (
            <div
              key={p.name}
              className="flex flex-col justify-between rounded-[24px] bg-[var(--surface-well)] p-7"
            >
              <div>
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface)] text-[var(--ink)] shadow-2xs">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-[18px] font-semibold tracking-tight text-[var(--ink)]">
                      {p.name}
                    </h2>
                    <div className="text-[12.5px] text-[var(--ink-muted)]">
                      {lang === "zh" ? p.reqZh : p.reqEn}
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
                  {lang === "zh" ? p.noteZh : p.noteEn}
                </p>
              </div>

              <div className="mt-6 space-y-1.5 border-t border-[var(--border)] pt-4">
                {p.artifacts.map((art) => (
                  <div key={art} className="font-mono text-[12.5px] text-[var(--ink)]">
                    {art}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-16 space-y-8">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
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
          <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
            {lang === "zh" ? "源码编译（Rust + nsh 0.8）" : "Build From Source"}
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
