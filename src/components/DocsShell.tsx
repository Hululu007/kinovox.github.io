"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronDown, List } from "lucide-react";
import { DOCS_NAV_GROUPS, FLAT_DOC_PAGES } from "@/data/docsNav";
import { usePrefs } from "./Providers";

export interface TocHeading {
  id: string;
  titleZh: string;
  titleEn: string;
}

export function DocsShell({
  toc = [],
  children,
}: {
  toc?: TocHeading[];
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/docs/";
  const { lang } = usePrefs();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const normalized = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const currentIdx = FLAT_DOC_PAGES.findIndex((item) => item.href === normalized);
  const prevPage = currentIdx > 0 ? FLAT_DOC_PAGES[currentIdx - 1] : null;
  const nextPage =
    currentIdx >= 0 && currentIdx < FLAT_DOC_PAGES.length - 1
      ? FLAT_DOC_PAGES[currentIdx + 1]
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Mobile collapsible docs nav */}
      <div className="mb-6 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)]"
        >
          <span>{lang === "zh" ? "文档目录" : "Documentation Menu"}</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${mobileNavOpen ? "rotate-180" : ""}`}
          />
        </button>
        {mobileNavOpen ? (
          <nav className="mt-2 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            {DOCS_NAV_GROUPS.map((group) => (
              <div key={group.labelEn} className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {lang === "zh" ? group.labelZh : group.labelEn}
                </div>
                {group.items.map((item) => {
                  const active = item.href === normalized;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileNavOpen(false)}
                      className={`block rounded-lg px-3 py-1.5 text-sm ${
                        active
                          ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {lang === "zh" ? item.titleZh : item.titleEn}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 space-y-6 pr-4">
            {DOCS_NAV_GROUPS.map((group) => (
              <div key={group.labelEn} className="space-y-1.5">
                <div className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {lang === "zh" ? group.labelZh : group.labelEn}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = item.href === normalized;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                          active
                            ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                            : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                        }`}
                      >
                        <span>{lang === "zh" ? item.titleZh : item.titleEn}</span>
                        {item.badge ? (
                          <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-muted)]">
                            {item.badge}
                          </span>
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs">
              <div className="font-semibold text-[var(--ink)]">
                {lang === "zh" ? "规范与类型文件" : "Specs & Types"}
              </div>
              <div className="mt-2 space-y-1.5 text-[var(--ink-secondary)]">
                <a href="/sdk/livedeck-sdk.d.ts" download className="block font-mono hover:text-[var(--accent)]">
                  livedeck-sdk.d.ts ↓
                </a>
                <a
                  href="/schemas/livedeck.manifest.v1.schema.json"
                  download
                  className="block font-mono hover:text-[var(--accent)]"
                >
                  manifest.v1.schema.json ↓
                </a>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <article className="min-w-0 lg:col-span-7">
          <div className="space-y-10 text-[15px] leading-7 text-[var(--ink-secondary)]">
            {children}
          </div>

          {/* Prev / Next pager */}
          <div className="mt-14 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-8 sm:grid-cols-2">
            {prevPage ? (
              <Link
                href={prevPage.href}
                className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
              >
                <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                  <span>{lang === "zh" ? "上一篇" : "Previous"}</span>
                </div>
                <div className="mt-1 font-semibold text-[var(--ink)]">
                  {lang === "zh" ? prevPage.titleZh : prevPage.titleEn}
                </div>
              </Link>
            ) : (
              <div />
            )}

            {nextPage ? (
              <Link
                href={nextPage.href}
                className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-right transition hover:border-[var(--border-strong)]"
              >
                <div className="flex items-center justify-end gap-1.5 text-xs text-[var(--ink-muted)]">
                  <span>{lang === "zh" ? "下一篇" : "Next"}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
                <div className="mt-1 font-semibold text-[var(--ink)]">
                  {lang === "zh" ? nextPage.titleZh : nextPage.titleEn}
                </div>
              </Link>
            ) : (
              <div />
            )}
          </div>
        </article>

        {/* Right TOC */}
        <aside className="hidden lg:col-span-2 lg:block">
          {toc.length > 0 ? (
            <div className="sticky top-24 space-y-3 border-l border-[var(--border)] pl-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                <List className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <span>{lang === "zh" ? "本页目录" : "On this page"}</span>
              </div>
              <ul className="space-y-2 text-xs text-[var(--ink-secondary)]">
                {toc.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="block leading-snug transition hover:text-[var(--accent)]"
                    >
                      {lang === "zh" ? h.titleZh : h.titleEn}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
