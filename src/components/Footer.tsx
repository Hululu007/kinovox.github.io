"use client";

import React from "react";
import Link from "next/link";
import { Github, ShieldCheck } from "lucide-react";
import { usePrefs } from "./Providers";

export function Footer() {
  const { lang } = usePrefs();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <img
                src="/icon.png"
                alt="LiveDeck"
                className="h-7 w-7 rounded-lg border border-[var(--border)] object-cover"
              />
              <span className="text-sm font-semibold text-[var(--ink)]">LiveDeck</span>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-[var(--ink-secondary)]">
              {lang === "zh"
                ? "高性能全平台原生直播与影视聚合客户端，基于 Rust 与 nsh 构建，无浏览器套壳。"
                : "High-performance native cross-platform live-streaming and VOD client built with Rust and nsh, not WebView."}
            </p>
            <div className="inline-flex items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-[11.5px] text-[var(--ink-secondary)]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                {lang === "zh"
                  ? "纯净开源播放器与扩展宿主：本体不内置或分发任何直播、影视或 IPTV 源地址。"
                  : "Clean open-source player & host: zero built-in streams, media URLs, or preinstalled third-party plugins."}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div className="space-y-2.5 text-xs">
              <div className="font-semibold text-[var(--ink)]">
                {lang === "zh" ? "产品" : "Product"}
              </div>
              <ul className="space-y-2 text-[var(--ink-secondary)]">
                <li>
                  <Link href="/" className="hover:text-[var(--ink)]">
                    {lang === "zh" ? "首页" : "Overview"}
                  </Link>
                </li>
                <li>
                  <Link href="/download/" className="hover:text-[var(--ink)]">
                    {lang === "zh" ? "客户端下载" : "Downloads"}
                  </Link>
                </li>
                <li>
                  <Link href="/docs/guide/" className="hover:text-[var(--ink)]">
                    {lang === "zh" ? "使用指南" : "User Guide"}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="font-semibold text-[var(--ink)]">
                {lang === "zh" ? "开发者文档" : "Developers"}
              </div>
              <ul className="space-y-2 text-[var(--ink-secondary)]">
                <li>
                  <Link href="/docs/sources/" className="hover:text-[var(--ink)]">
                    {lang === "zh" ? "源协议介绍" : "Sources Spec"}
                  </Link>
                </li>
                <li>
                  <Link href="/docs/create-source/" className="hover:text-[var(--ink)]">
                    {lang === "zh" ? "制作自己的源" : "Create a Source"}
                  </Link>
                </li>
                <li>
                  <Link href="/docs/migration/" className="hover:text-[var(--ink)]">
                    {lang === "zh" ? "迁移指南" : "Migration Guides"}
                  </Link>
                </li>
                <li>
                  <Link href="/docs/js-sdk/" className="hover:text-[var(--ink)]">
                    {lang === "zh" ? "QuickJS SDK" : "JS SDK Reference"}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="font-semibold text-[var(--ink)]">
                {lang === "zh" ? "规范与资源" : "Resources"}
              </div>
              <ul className="space-y-2 text-[var(--ink-secondary)]">
                <li>
                  <a href="/sdk/livedeck-sdk.d.ts" download className="hover:text-[var(--ink)]">
                    livedeck-sdk.d.ts
                  </a>
                </li>
                <li>
                  <a
                    href="/schemas/livedeck.manifest.v1.schema.json"
                    download
                    className="hover:text-[var(--ink)]"
                  >
                    manifest.v1.schema.json
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/livedeck-app/LiveDeck"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[var(--ink)]"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>GitHub</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[var(--border)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <span>GNU General Public License v3.0 (GPL-3.0)</span>
          <span>LiveDeck · livedeck-app.github.io</span>
        </div>
      </div>
    </footer>
  );
}
