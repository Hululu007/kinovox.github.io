"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { DOCS_NAV_GROUPS, FLAT_DOC_PAGES } from "@/data/docsNav";
import type { DocHeading } from "@/lib/doc-types";
import { usePrefs } from "./Providers";

export function DocsShell({
  toc = [],
  children,
}: {
  toc?: DocHeading[];
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/docs/";
  const { lang } = usePrefs();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>(toc[0]?.id ?? "");

  const normalized = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const currentIdx = FLAT_DOC_PAGES.findIndex((item) => item.href === normalized);
  const prevPage = currentIdx > 0 ? FLAT_DOC_PAGES[currentIdx - 1] : null;
  const nextPage =
    currentIdx >= 0 && currentIdx < FLAT_DOC_PAGES.length - 1
      ? FLAT_DOC_PAGES[currentIdx + 1]
      : null;

  useEffect(() => {
    setActiveId(toc[0]?.id ?? "");
    if (toc.length === 0) return;

    const elements = toc
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-80px 0px -65% 0px", threshold: [0, 1] },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [toc]);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Mobile collapsible nav */}
      <div className="mb-6 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between rounded-2xl bg-[var(--surface-well)] px-4 py-3 text-[13px] font-medium text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <span>{lang === "zh" ? "文档目录" : "Documentation Menu"}</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${mobileNavOpen ? "rotate-180" : ""}`}
          />
        </button>
        {mobileNavOpen ? (
          <nav className="mt-2 space-y-4 rounded-2xl bg-[var(--surface-well)] p-4">
            {DOCS_NAV_GROUPS.map((group) => (
              <div key={group.labelEn} className="space-y-1">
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
                      className={`block rounded-xl px-3 py-2 text-[13.5px] ${
                        active
                          ? "bg-[var(--accent-soft)] font-medium text-[var(--accent-text)]"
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

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[236px_minmax(0,1fr)] xl:grid-cols-[252px_minmax(0,1fr)_200px] xl:gap-10">
        {/* Left Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-22 space-y-6 pr-2">
            {DOCS_NAV_GROUPS.map((group) => (
              <div key={group.labelEn} className="space-y-1.5">
                <div className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {lang === "zh" ? group.labelZh : group.labelEn}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = item.href === normalized;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                          active
                            ? "bg-[var(--accent-soft)] font-medium text-[var(--accent-text)]"
                            : "text-[var(--ink-secondary)] hover:bg-[var(--surface-well)] hover:text-[var(--ink)]"
                        }`}
                      >
                        <span className="truncate">{lang === "zh" ? item.titleZh : item.titleEn}</span>
                        {item.badge ? (
                          <span className="ml-2 shrink-0 rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                            {item.badge}
                          </span>
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="space-y-1.5 border-t border-[var(--border)] px-2.5 pt-5 text-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {lang === "zh" ? "规范与定义" : "Resources"}
              </div>
              <a
                href="/sdk/kinovox-sdk.d.ts"
                download
                className="flex items-center justify-between whitespace-nowrap font-mono text-[12px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                <span>kinovox-sdk.d.ts</span>
                <span>↓</span>
              </a>
              <a
                href="/schemas/kinovox.manifest.v1.schema.json"
                download
                className="flex items-center justify-between whitespace-nowrap font-mono text-[12px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                <span>manifest.v1.schema.json</span>
                <span>↓</span>
              </a>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <article className="min-w-0">
          <div className="mx-auto max-w-[760px]">
            {children}

            <div className="mt-14 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-8 sm:grid-cols-2">
              {prevPage ? (
                <Link
                  href={prevPage.href}
                  className="group rounded-2xl bg-[var(--surface-well)] p-5 transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                    <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                    <span>{lang === "zh" ? "上一篇" : "Previous"}</span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-[var(--ink)]">
                    {lang === "zh" ? prevPage.titleZh : prevPage.titleEn}
                  </div>
                </Link>
              ) : (
                <div />
              )}

              {nextPage ? (
                <Link
                  href={nextPage.href}
                  className="group rounded-2xl bg-[var(--surface-well)] p-5 text-right transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <div className="flex items-center justify-end gap-1.5 text-xs text-[var(--ink-muted)]">
                    <span>{lang === "zh" ? "下一篇" : "Next"}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-[var(--ink)]">
                    {lang === "zh" ? nextPage.titleZh : nextPage.titleEn}
                  </div>
                </Link>
              ) : (
                <div />
              )}
            </div>
          </div>
        </article>

        {/* Sticky Right TOC with Scroll-Spy */}
        <aside className="hidden xl:block">
          {toc.length > 0 ? (
            <div className="sticky top-22 space-y-2.5 pl-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {lang === "zh" ? "本页大纲" : "On this page"}
              </div>
              <ul className="space-y-1.5 border-l border-[var(--border)] text-[12px]">
                {toc.map((h) => {
                  const isActive = activeId === h.id;
                  return (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        className={`-ml-px block border-l-2 py-0.5 leading-snug transition-colors ${
                          h.level === 3 ? "pl-5" : "pl-3"
                        } ${
                          isActive
                            ? "border-[var(--accent-text)] font-medium text-[var(--ink)]"
                            : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {h.text}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
