"use client";

import React from "react";
import Link from "next/link";
import { usePrefs } from "./Providers";

export function Footer() {
  const { lang } = usePrefs();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-xs text-[var(--ink-muted)] sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[var(--ink)]">
            <img
              src="/icon.png"
              alt="LiveDeck"
              className="h-4.5 w-4.5 rounded-sm border border-[var(--border)] object-cover"
            />
            <span className="font-semibold">LiveDeck</span>
            <span className="text-[var(--ink-muted)]">· GPL-3.0</span>
          </div>
          <p className="max-w-lg text-[var(--ink-muted)]">
            {lang === "zh"
              ? "纯开源客户端与扩展宿主，本体不内置任何直播或影视源地址。"
              : "Open-source native player & extension host. Ships with zero built-in streams or media sources."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-[var(--ink-secondary)]">
          <Link href="/docs/" className="hover:text-[var(--ink)]">
            {lang === "zh" ? "文档" : "Docs"}
          </Link>
          <Link href="/docs/sources/" className="hover:text-[var(--ink)]">
            {lang === "zh" ? "源规范" : "Sources"}
          </Link>
          <Link href="/docs/create-source/" className="hover:text-[var(--ink)]">
            {lang === "zh" ? "制作源" : "Builder"}
          </Link>
          <Link href="/docs/migration/" className="hover:text-[var(--ink)]">
            {lang === "zh" ? "迁移" : "Migration"}
          </Link>
          <Link href="/docs/js-sdk/" className="hover:text-[var(--ink)]">
            JS SDK
          </Link>
          <Link href="/download/" className="hover:text-[var(--ink)]">
            {lang === "zh" ? "下载" : "Download"}
          </Link>
          <a href="/sdk/livedeck-sdk.d.ts" download className="hover:text-[var(--ink)]">
            livedeck-sdk.d.ts
          </a>
        </div>
      </div>
    </footer>
  );
}
