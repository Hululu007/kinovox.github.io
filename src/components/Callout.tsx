"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";

type CalloutVariant = "info" | "tip" | "warning" | "danger";

const STYLES: Record<
  CalloutVariant,
  { accent: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  info: { accent: "text-[var(--accent)]", Icon: Info },
  tip: { accent: "text-emerald-600 dark:text-emerald-400", Icon: CheckCircle2 },
  warning: { accent: "text-amber-600 dark:text-amber-400", Icon: AlertTriangle },
  danger: { accent: "text-rose-600 dark:text-rose-400", Icon: ShieldAlert },
};

export function Callout({
  variant = "info",
  title,
  children,
}: {
  variant?: CalloutVariant;
  title?: string;
  children: React.ReactNode;
}) {
  const s = STYLES[variant];
  const Icon = s.Icon;
  return (
    <div className="my-5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/55 px-4 py-3.5 text-sm leading-relaxed">
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${s.accent}`} />
        <div className="min-w-0 flex-1 space-y-1">
          {title ? <div className="text-[13.5px] font-semibold text-[var(--ink)]">{title}</div> : null}
          <div className="text-[13.5px] text-[var(--ink-secondary)]">{children}</div>
        </div>
      </div>
    </div>
  );
}
