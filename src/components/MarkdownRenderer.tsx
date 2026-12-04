"use client";

import React from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Callout } from "@/components/Callout";
import { CodeBlock } from "@/components/CodeBlock";
import { slugifyHeading } from "@/lib/doc-types";

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return "";
}

type CalloutKind = "info" | "tip" | "warning" | "danger";

function detectAlertPrefix(text: string): { kind: CalloutKind; marker: string } | null {
  const trimmed = text.trimStart();
  if (trimmed.startsWith("[!NOTE]")) return { kind: "info", marker: "[!NOTE]" };
  if (trimmed.startsWith("[!TIP]")) return { kind: "tip", marker: "[!TIP]" };
  if (trimmed.startsWith("[!WARNING]")) return { kind: "warning", marker: "[!WARNING]" };
  if (trimmed.startsWith("[!IMPORTANT]")) return { kind: "info", marker: "[!IMPORTANT]" };
  if (trimmed.startsWith("[!CAUTION]")) return { kind: "danger", marker: "[!CAUTION]" };
  return null;
}

function stripAlertMarker(children: React.ReactNode, marker: string): React.ReactNode {
  let stripped = false;
  const walk = (node: React.ReactNode): React.ReactNode => {
    if (stripped) return node;
    if (typeof node === "string") {
      const idx = node.indexOf(marker);
      if (idx !== -1) {
        stripped = true;
        return (node.slice(0, idx) + node.slice(idx + marker.length)).replace(/^\s*\n?/, "");
      }
      return node;
    }
    if (Array.isArray(node)) {
      return node.map((n) => walk(n));
    }
    if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
      return React.cloneElement(node, {
        ...node.props,
        children: walk(node.props.children),
      });
    }
    return node;
  };
  return walk(children);
}

export function MarkdownRenderer({ content }: { content: string }) {
  const seenHeadings = new Map<string, number>();

  const allocateId = (rawText: string) => {
    const base = slugifyHeading(rawText);
    const n = seenHeadings.get(base) ?? 0;
    seenHeadings.set(base, n + 1);
    return n === 0 ? base : `${base}-${n + 1}`;
  };

  return (
    <div className="space-y-5 text-[15.5px] leading-[1.75] text-[var(--ink-secondary)]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => {
            const text = extractNodeText(children);
            const id = allocateId(text);
            return (
              <h2
                id={id}
                className="group mt-12 scroll-mt-24 border-b border-[var(--border)] pb-2.5 text-[21px] font-semibold tracking-tight text-[var(--ink)] first:mt-0"
              >
                <a href={`#${id}`} className="inline-flex items-center gap-2 hover:text-[var(--ink)]">
                  <span>{children}</span>
                  <span className="font-mono text-sm font-normal text-[var(--ink-muted)] opacity-0 transition-opacity group-hover:opacity-100">
                    #
                  </span>
                </a>
              </h2>
            );
          },
          h3: ({ children }) => {
            const text = extractNodeText(children);
            const id = allocateId(text);
            return (
              <h3
                id={id}
                className="group mt-8 scroll-mt-24 text-[16.5px] font-semibold tracking-tight text-[var(--ink)]"
              >
                <a href={`#${id}`} className="inline-flex items-center gap-1.5">
                  <span>{children}</span>
                  <span className="font-mono text-xs font-normal text-[var(--ink-muted)] opacity-0 transition-opacity group-hover:opacity-100">
                    #
                  </span>
                </a>
              </h3>
            );
          },
          p: ({ children }) => <p className="leading-[1.75]">{children}</p>,
          ul: ({ children }) => (
            <ul className="my-3 list-disc space-y-2 pl-5 marker:text-[var(--ink-muted)]">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-3 list-decimal space-y-2 pl-5 marker:font-mono marker:text-xs marker:text-[var(--ink-muted)]">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-[1.7]">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-[var(--ink)]">{children}</strong>
          ),
          a: ({ href = "", children }) => {
            const isInternal = href.startsWith("/") && !href.startsWith("/sdk/") && !href.startsWith("/schemas/");
            if (isInternal) {
              return (
                <Link
                  href={href}
                  className="font-medium text-[var(--accent-text)] underline decoration-[var(--accent-text)]/30 underline-offset-4 transition-colors hover:decoration-[var(--accent-text)]"
                >
                  {children}
                </Link>
              );
            }
            const isDownload = href.startsWith("/sdk/") || href.startsWith("/schemas/");
            return (
              <a
                href={href}
                download={isDownload || undefined}
                target={isDownload ? undefined : "_blank"}
                rel={isDownload ? undefined : "noreferrer"}
                className="font-medium text-[var(--accent-text)] underline decoration-[var(--accent-text)]/30 underline-offset-4 transition-colors hover:decoration-[var(--accent-text)]"
              >
                {children}
              </a>
            );
          },
          blockquote: ({ children }) => {
            const rawText = extractNodeText(children);
            const alert = detectAlertPrefix(rawText);
            if (alert) {
              return (
                <Callout variant={alert.kind}>
                  <div className="space-y-1.5 [&>p]:m-0">{stripAlertMarker(children, alert.marker)}</div>
                </Callout>
              );
            }
            return (
              <blockquote className="my-4 border-l-2 border-[var(--border-strong)] pl-4 text-sm italic text-[var(--ink-secondary)]">
                {children}
              </blockquote>
            );
          },
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }) => {
            const match = /language-([^\s]+)/.exec(className || "");
            const raw = String(children).replace(/\n$/, "");
            if (match || raw.includes("\n")) {
              const lang = match ? match[1] : "text";
              return <CodeBlock code={raw} language={lang} />;
            }
            return (
              <code className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[12.5px] font-medium text-[var(--ink)]">
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="my-5 overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <table className="w-full border-collapse text-left text-[13px]">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/70 text-xs font-medium text-[var(--ink)]">
              {children}
            </thead>
          ),
          tbody: ({ children }) => <tbody className="divide-y divide-[var(--border)]">{children}</tbody>,
          th: ({ children }) => <th className="px-4 py-2.5 font-semibold">{children}</th>,
          td: ({ children }) => <td className="px-4 py-2.5 align-top leading-relaxed">{children}</td>,
          hr: () => <hr className="my-8 border-[var(--border)]" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
