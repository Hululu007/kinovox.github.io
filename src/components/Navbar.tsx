"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Download,
  Github,
  Languages,
  Menu,
  Monitor,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import { usePrefs } from "./Providers";
import { DocsSearchModal } from "./DocsSearchModal";

export function Navbar() {
  const pathname = usePathname() || "/";
  const { lang, toggleLang, themePref, cycleTheme } = usePrefs();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navLinks = [
    { href: "/", zh: "首页", en: "Home", exact: true },
    { href: "/docs/", zh: "文档", en: "Docs", exact: true },
    { href: "/docs/sources/", zh: "源生态", en: "Sources" },
    { href: "/docs/create-source/", zh: "制作源", en: "Create" },
    { href: "/docs/migration/", zh: "迁移", en: "Migrate" },
    { href: "/docs/js-sdk/", zh: "JS SDK", en: "JS SDK" },
    { href: "/download/", zh: "下载", en: "Download" },
  ];

  const isActive = (href: string, exact?: boolean) => {
    const norm = pathname.endsWith("/") ? pathname : `${pathname}/`;
    if (exact) return norm === href;
    return norm.startsWith(href);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--bg)]/82 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <div className="flex items-center gap-6">
            <Link href="/" className="group flex items-center gap-2.5">
              <img
                src="/icon.png"
                alt="LiveDeck"
                className="h-8 w-8 rounded-lg border border-[var(--border)] object-cover shadow-xs"
              />
              <div className="flex items-baseline gap-2">
                <span className="text-[15px] font-semibold tracking-tight text-[var(--ink)]">
                  LiveDeck
                </span>
                <span className="hidden rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-secondary)] sm:inline-block">
                  v0.0.1
                </span>
              </div>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden items-center gap-1 lg:flex">
              {navLinks.map((item) => {
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-lg px-3 py-1.5 text-[13.5px] font-medium transition ${
                      active
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {lang === "zh" ? item.zh : item.en}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink)] sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{lang === "zh" ? "搜索文档..." : "Search docs..."}</span>
              <kbd className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              aria-label="Search docs"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] transition hover:text-[var(--ink)] sm:hidden"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleLang}
              title={lang === "zh" ? "Switch to English" : "切换为简体中文"}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{lang === "zh" ? "EN" : "中"}</span>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              title={`Theme: ${themePref}`}
              aria-label="Toggle theme"
              className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              {themePref === "dark" ? (
                <Moon className="h-4 w-4" />
              ) : themePref === "light" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Monitor className="h-4 w-4" />
              )}
            </button>

            <a
              href="https://github.com/livedeck-app/LiveDeck"
              target="_blank"
              rel="noreferrer"
              aria-label="LiveDeck on GitHub"
              className="hidden h-8.5 w-8.5 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink)] sm:inline-flex"
            >
              <Github className="h-4 w-4" />
            </a>

            <Link
              href="/download/"
              className="hidden items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bg)] transition hover:opacity-90 md:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{lang === "zh" ? "获取客户端" : "Get App"}</span>
            </Link>

            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen ? (
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {navLinks.map((item) => {
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                      active
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5 opacity-70" />
                    <span>{lang === "zh" ? item.zh : item.en}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}
      </header>

      <DocsSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
