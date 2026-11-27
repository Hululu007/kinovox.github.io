"use client";

import React, { useState } from "react";
import { CodeBlock } from "./CodeBlock";

export interface CodeTabItem {
  label: string;
  language?: string;
  filename?: string;
  code: string;
  showLineNumbers?: boolean;
}

export function CodeTabs({ tabs }: { tabs: CodeTabItem[] }) {
  const [active, setActive] = useState(0);
  const current = tabs[active] ?? tabs[0];
  if (!current) return null;

  return (
    <div className="my-5">
      <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
        {tabs.map((tab, i) => {
          const isActive = i === active;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => setActive(i)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition ${
                isActive
                  ? "bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <CodeBlock
        code={current.code}
        language={current.language}
        filename={current.filename}
        showLineNumbers={current.showLineNumbers}
      />
    </div>
  );
}
