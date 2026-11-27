"use client";

import React, { useState } from "react";
import { Check, Copy, FileCode2 } from "lucide-react";

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  showLineNumbers?: boolean;
}

export function CodeBlock({
  code,
  language = "ts",
  filename,
  showLineNumbers = false,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code.trimEnd());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
  };

  const lines = code.trimEnd().split("\n");

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-[var(--code-border)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between border-b border-[var(--code-border)] bg-[var(--surface-subtle)] px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 text-[var(--ink-secondary)]">
          <FileCode2 className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="font-mono font-medium">{filename ?? language.toUpperCase()}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto px-4 py-3.5 text-[12.5px] leading-6">
        <pre className="m-0 font-mono text-[var(--ink)]">
          {showLineNumbers ? (
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx}>
                    <td className="w-8 select-none pr-4 text-right text-[11px] text-[var(--ink-muted)]">
                      {idx + 1}
                    </td>
                    <td className="whitespace-pre">{line || " "}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <code>{code.trimEnd()}</code>
          )}
        </pre>
      </div>
    </div>
  );
}
