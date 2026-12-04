"use client";

import React, { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { findNavGroupForSlug } from "@/data/docsNav";
import type { DocPair } from "@/lib/doc-types";
import { DocsShell } from "./DocsShell";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { usePrefs } from "./Providers";

export function DocPageClient({ data }: { data: DocPair }) {
  const { lang } = usePrefs();
  const [copiedMd, setCopiedMd] = useState(false);

  const doc = lang === "zh" ? data.zh : data.en;
  const group = findNavGroupForSlug(data.slug);
  const githubSourceUrl = `https://github.com/kinovox/kinovox.github.io/blob/main/content/docs/${lang}/${data.slug}.md`;

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(`# ${doc.title}\n\n${doc.content}\n`);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // Ignore clipboard error in restricted contexts.
    }
  };

  return (
    <DocsShell toc={doc.toc}>
      <header className="mb-8 border-b border-[var(--border)] pb-6">
        {group ? (
          <div className="mb-2 text-[12px] font-semibold tracking-wide text-[var(--ink-muted)]">
            {lang === "zh" ? `文档 / ${group.labelZh}` : `Docs / ${group.labelEn}`}
          </div>
        ) : null}

        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-[38px]">
          {doc.title}
        </h1>

        {doc.description ? (
          <p className="mt-3 text-[16px] leading-relaxed text-[var(--ink-secondary)]">
            {doc.description}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--surface-well)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {copiedMd ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span>{lang === "zh" ? "已复制 Markdown" : "Copied Markdown"}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{lang === "zh" ? "复制 Markdown" : "Copy Markdown"}</span>
              </>
            )}
          </button>

          <a
            href={githubSourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-well)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span>{lang === "zh" ? "查看源文件" : "View Source"}</span>
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>
        </div>
      </header>

      <MarkdownRenderer content={doc.content} />
    </DocsShell>
  );
}
