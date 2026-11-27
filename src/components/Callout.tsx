"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";

type CalloutVariant = "info" | "tip" | "warning" | "danger";

const STYLES: Record<
  CalloutVariant,
  { border: string; bg: string; iconColor: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  info: {
    border: "border-l-[var(--accent)] border-[var(--border)]",
    bg: "bg-[var(--accent-soft)]",
    iconColor: "text-[var(--accent)]",
    Icon: Info,
  },
  tip: {
    border: "border-l-emerald-500 border-[var(--border)]",
    bg: "bg-emerald-500/8 dark:bg-emerald-500/10",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    Icon: CheckCircle2,
  },
  warning: {
    border: "border-l-amber-500 border-[var(--border)]",
    bg: "bg-amber-500/8 dark:bg-amber-500/10",
    iconColor: "text-amber-600 dark:text-amber-400",
    Icon: AlertTriangle,
  },
  danger: {
    border: "border-l-rose-500 border-[var(--border)]",
    bg: "bg-rose-500/8 dark:bg-rose-500/10",
    iconColor: "text-rose-600 dark:text-rose-400",
    Icon: ShieldAlert,
  },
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
    <div
      className={`my-5 rounded-xl border border-l-4 px-4 py-3.5 text-sm leading-relaxed ${s.border} ${s.bg}`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-4.5 w-4.5 shrink-0 ${s.iconColor}`} />
        <div className="min-w-0 flex-1 space-y-1">
          {title ? <div className="font-semibold text-[var(--ink)]">{title}</div> : null}
          <div className="text-[var(--ink-secondary)]">{children}</div>
        </div>
      </div>
    </div>
  );
}
