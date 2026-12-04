"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Highlight, themes, type Language } from "prism-react-renderer";
import { usePrefs } from "./Providers";

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  showLineNumbers?: boolean;
}

function mapPrismLanguage(lang: string): Language {
  const lower = lang.toLowerCase();
  if (lower === "js") return "javascript";
  if (lower === "ts") return "typescript";
  if (lower === "sh" || lower === "shell") return "bash";
  if (lower === "py") return "python";
  if (lower === "m3u" || lower === "text" || lower === "plaintext" || lower === "xml" || lower === "html") {
    return "markup";
  }
  return lower as Language;
}

export function CodeBlock({
  code,
  language = "ts",
  filename,
  showLineNumbers = false,
}: CodeBlockProps) {
  const { resolvedTheme, mounted } = usePrefs();
  const [copied, setCopied] = useState(false);

  const trimmed = code.trimEnd();
  const prismTheme =
    mounted && resolvedTheme === "dark" ? themes.oneDark : themes.github;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trimmed);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-2xl border border-[var(--code-border)] bg-[var(--code-bg)]">
      <div className="flex h-10 items-center justify-between border-b border-[var(--code-border)] bg-[var(--code-header)] px-4 text-xs">
        <span className="font-mono text-[12px] font-medium text-[var(--ink-muted)]">
          {filename ?? language.toLowerCase()}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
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

      <Highlight theme={prismTheme} code={trimmed} language={mapPrismLanguage(language)}>
        {({ style, tokens, getLineProps, getTokenProps }) => (
          <pre
            className="m-0 overflow-x-auto px-4 py-3.5 font-mono text-[12.5px] leading-6"
            style={{ ...style, backgroundColor: "transparent" }}
          >
            {showLineNumbers ? (
              <div className="table w-full">
                {tokens.map((line, i) => (
                  <div key={i} {...getLineProps({ line })} className="table-row">
                    <span className="table-cell select-none pr-4 text-right text-[11px] text-[var(--ink-muted)]/60">
                      {i + 1}
                    </span>
                    <span className="table-cell">
                      {line.map((token, key) => (
                        <span key={key} {...getTokenProps({ token })} />
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })}>
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </div>
              ))
            )}
          </pre>
        )}
      </Highlight>
    </div>
  );
}
