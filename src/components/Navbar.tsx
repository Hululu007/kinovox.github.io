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
      <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Minimal 3 links */}
          <div className="flex items-center gap-7">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src="/icon.png"
                alt="KinoDeck"
                className="h-6 w-6 rounded-md border border-[var(--border)] object-cover"
              />
              <span className="text-[14.5px] font-semibold tracking-tight text-[var(--ink)]">
                KinoDeck
              </span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              <Link
                href="/docs/"
                className={`rounded-md px-2.5 py-1.5 text-[13.5px] font-medium transition-colors ${
                  docsActive
                    ? "text-[var(--ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                {lang === "zh" ? "文档" : "Docs"}
              </Link>
              <Link
                href="/download/"
                className={`rounded-md px-2.5 py-1.5 text-[13.5px] font-medium transition-colors ${
                  downloadActive
                    ? "text-[var(--ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                {lang === "zh" ? "下载" : "Download"}
              </Link>
              <a
                href="https://github.com/kinodeck/kinodeck"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 rounded-md px-2.5 py-1.5 text-[13.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
              </a>
            </nav>
          </div>

          {/* Right: Search + Language Dropdown + Theme Dropdown */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search documentation"
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {lang === "zh" ? "搜索" : "Search"}
              </span>
              <kbd className="hidden rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1 font-mono text-[10px] text-[var(--ink-muted)] md:inline">
                ⌘K
              </kbd>
            </button>

            {/* Language Select Dropdown */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Select language"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] focus:outline-none"
                >
                  <Globe className="h-3.5 w-3.5 opacity-80" />
                  <span>{lang === "zh" ? "简体中文" : "English"}</span>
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
                  aria-label="Select theme"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] focus:outline-none"
                >
                  {!mounted ? (
                    <Monitor className="h-3.5 w-3.5" />
                  ) : themePref === "dark" ? (
                    <Moon className="h-3.5 w-3.5" />
                  ) : themePref === "light" ? (
                    <Sun className="h-3.5 w-3.5" />
                  ) : (
                    <Monitor className="h-3.5 w-3.5" />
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
              aria-label="Toggle mobile menu"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen ? (
          <div className="border-t border-[var(--border)] bg-[var(--bg)] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              <Link
                href="/docs/"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                {lang === "zh" ? "文档" : "Docs"}
              </Link>
              <Link
                href="/download/"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                {lang === "zh" ? "下载" : "Download"}
              </Link>
              <a
                href="https://github.com/kinodeck/kinodeck"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
              </a>
            </div>
          </div>
        ) : null}
      </header>

      <DocsSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
