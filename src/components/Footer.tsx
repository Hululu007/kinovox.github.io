"use client";

import React from "react";
import Link from "next/link";
import { usePrefs } from "./Providers";

export function Footer() {
  const { lang } = usePrefs();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface-well)]">
      <div className="mx-auto max-w-6xl px-4 py-12 text-[12.5px] text-[var(--ink-muted)] sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[var(--ink)]">
              <img
                src="/icon.png"
                alt="Kinovox"
                className="h-5 w-5 rounded-[5px] object-cover"
              />
              <span className="font-semibold tracking-tight">Kinovox</span>
              <span className="text-[var(--ink-muted)]">· GPL-3.0</span>
            </div>
            <p className="max-w-lg leading-relaxed text-[var(--ink-muted)]">
              {lang === "zh"
                ? "纯开源客户端与扩展宿主，本体不内置任何直播或影视源地址。"
                : "Open-source native player & extension host. Ships with zero built-in streams or media sources."}
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2.5 text-[var(--ink-secondary)] sm:gap-x-6">
            <Link href="/docs/" className="transition-colors hover:text-[var(--ink)]">
              {lang === "zh" ? "文档" : "Docs"}
            </Link>
            <Link href="/docs/ai-skill/" className="transition-colors hover:text-[var(--ink)]">
              AI Skill
            </Link>
            <Link href="/docs/manifest-v1/" className="transition-colors hover:text-[var(--ink)]">
              Manifest v1
            </Link>
            <Link href="/docs/vod-scripting/" className="transition-colors hover:text-[var(--ink)]">
              {lang === "zh" ? "制作源" : "Authoring"}
            </Link>
            <Link href="/docs/migration/" className="transition-colors hover:text-[var(--ink)]">
              {lang === "zh" ? "迁移" : "Migration"}
            </Link>
            <Link href="/docs/js-sdk/" className="transition-colors hover:text-[var(--ink)]">
              JS SDK
            </Link>
            <Link href="/download/" className="transition-colors hover:text-[var(--ink)]">
              {lang === "zh" ? "下载" : "Download"}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
