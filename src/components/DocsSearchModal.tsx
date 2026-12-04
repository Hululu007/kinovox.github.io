"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SEARCH_ENTRIES } from "@/data/docsNav";
import { usePrefs } from "./Providers";

export function DocsSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { lang } = usePrefs();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCH_ENTRIES;
    return SEARCH_ENTRIES.filter((entry) =>
      [entry.titleZh, entry.titleEn, entry.sectionZh, entry.sectionEn, entry.keywords]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [query]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogTitle>
          {lang === "zh" ? "搜索文档" : "Search Documentation"}
        </DialogTitle>
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === "zh"
                ? "搜索文档、Manifest 字段、迁移指南或 Host.* API..."
                : "Search docs, manifest fields, migrations, or Host.* APIs..."
            }
            className="w-full bg-transparent text-[15px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === "zh" ? "关闭搜索" : "Close search"}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-12 text-center text-[13px] text-[var(--ink-muted)]">
              {lang === "zh" ? "未找到匹配的文档条目" : "No matching documentation found"}
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => {
                  onClose();
                  router.push(item.href);
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-medium text-[var(--ink)]">
                      {lang === "zh" ? item.titleZh : item.titleEn}
                    </div>
                    <div className="truncate text-[12px] text-[var(--ink-muted)]">
                      {lang === "zh" ? item.sectionZh : item.sectionEn}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
