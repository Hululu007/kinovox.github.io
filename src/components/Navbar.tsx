"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  Globe,
  Menu,
  Monitor,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DocsSearchModal } from "./DocsSearchModal";
import { type Lang, type ThemePreference, usePrefs } from "./Providers";

export function Navbar() {
  const pathname = usePathname() || "/";
  const { lang, setLang, themePref, setThemePref, mounted } = usePrefs();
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

  const norm = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const docsActive = norm.startsWith("/docs/");
  const downloadActive = norm.startsWith("/download/");

  return (
    <>
      <header className="apple-glass sticky top-0 z-40 w-full border-b border-[var(--border)]">
        <div className="mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Minimal 3 links */}
          <div className="flex items-center gap-7">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-full py-1 pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <img
                src="/icon.png"
                alt="Kinovox"
                className="h-6 w-6 rounded-[6px] object-cover shadow-2xs"
              />
              <span className="text-[15px] font-semibold tracking-tight text-[var(--ink)]">
                Kinovox
              </span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              <Link
                href="/docs/"
                className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                  docsActive
                    ? "text-[var(--ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                {lang === "zh" ? "文档" : "Docs"}
              </Link>
              <Link
                href="/download/"
                className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                  downloadActive
                    ? "text-[var(--ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                {lang === "zh" ? "下载" : "Download"}
              </Link>
              <a
                href="https://github.com/kinovox/kinovox"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
              </a>
            </nav>
          </div>

          {/* Right: Borderless Apple utility triggers */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={lang === "zh" ? "搜索文档" : "Search documentation"}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-[13px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-well)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] md:h-9"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">
                {lang === "zh" ? "搜索" : "Search"}
              </span>
              <kbd className="hidden rounded-md bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)] md:inline">
                ⌘K
              </kbd>
            </button>

            {/* Language Select Dropdown */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={lang === "zh" ? "选择语言" : "Select language"}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-well)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] md:h-9"
                >
                  <Globe className="h-4 w-4 opacity-80" />
                  <span className="hidden sm:inline">
                    {lang === "zh" ? "简体中文" : "English"}
                  </span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup
                  value={lang}
                  onValueChange={(v) => setLang(v as Lang)}
                >
                  <DropdownMenuRadioItem value="zh">简体中文</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Theme Select Dropdown */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={lang === "zh" ? "切换外观" : "Select theme"}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-well)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] md:h-9 md:w-9"
                >
                  {!mounted ? (
                    <Monitor className="h-4 w-4" />
                  ) : themePref === "dark" ? (
                    <Moon className="h-4 w-4" />
                  ) : themePref === "light" ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Monitor className="h-4 w-4" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup
                  value={themePref}
                  onValueChange={(v) => setThemePref(v as ThemePreference)}
                >
                  <DropdownMenuRadioItem value="light">
                    <Sun className="h-3.5 w-3.5" />
                    <span>{lang === "zh" ? "浅色" : "Light"}</span>
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark">
                    <Moon className="h-3.5 w-3.5" />
                    <span>{lang === "zh" ? "深色" : "Dark"}</span>
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="system">
                    <Monitor className="h-3.5 w-3.5" />
                    <span>{lang === "zh" ? "跟随系统" : "System"}</span>
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              aria-label={lang === "zh" ? "开关菜单" : "Toggle mobile menu"}
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-well)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] md:hidden"
            >
              {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen ? (
          <div className="apple-glass border-t border-[var(--border)] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              <Link
                href="/docs/"
                onClick={() => setMobileOpen(false)}
                className="flex h-11 items-center rounded-xl px-3.5 text-[15px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-well)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {lang === "zh" ? "文档" : "Docs"}
              </Link>
              <Link
                href="/download/"
                onClick={() => setMobileOpen(false)}
                className="flex h-11 items-center rounded-xl px-3.5 text-[15px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-well)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {lang === "zh" ? "下载" : "Download"}
              </Link>
              <a
                href="https://github.com/kinovox/kinovox"
                target="_blank"
                rel="noreferrer"
                className="flex h-11 items-center justify-between rounded-xl px-3.5 text-[15px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-well)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-4 w-4 opacity-60" />
              </a>
            </div>
          </div>
        ) : null}
      </header>

      <DocsSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
