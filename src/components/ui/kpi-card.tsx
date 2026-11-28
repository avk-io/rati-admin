import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  title: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  linkLabel?: string;
  accent?: "default" | "emerald" | "amber" | "clay";
}

const ACCENT_CLASSES: Record<NonNullable<KpiCardProps["accent"]>, string> = {
  default: "bg-sage-100 text-sage-700",
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  clay: "bg-clay-50 text-clay-700",
};

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  href,
  linkLabel,
  accent = "default",
}: KpiCardProps) {
  return (
    <div className="bg-white rounded-xl border border-sage-200 p-5 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-sage-500">
            {title}
          </span>
          <span
            className={cn(
              "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
              ACCENT_CLASSES[accent],
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2.5 text-2xl font-bold tracking-tight text-sage-950">
          {value}
        </div>
        {subtitle && (
          <div className="mt-1 text-xs text-sage-600">{subtitle}</div>
        )}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="mt-3 inline-block text-xs font-semibold text-sage-700 hover:underline"
        >
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}
