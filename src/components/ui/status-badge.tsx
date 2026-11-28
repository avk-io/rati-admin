import * as React from "react";
import { cn } from "@/lib/utils";

type Tone = "emerald" | "sky" | "amber" | "clay" | "sage";

const TONE_CLASSES: Record<Tone, string> = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  sky: "bg-sky-50 text-sky-700 border-sky-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  clay: "bg-clay-50 text-clay-700 border-clay-200",
  sage: "bg-sage-100 text-sage-800 border-sage-200",
};

const ORDER_STATUS_TONE: Record<string, Tone> = {
  Delivered: "emerald",
  resolved: "emerald",
  returned: "sage",
  "Out for Delivery": "sky",
  "In Transit": "sky",
  "Pickup Scheduled": "sky",
  in_transit: "sky",
  "Ready to Ship": "sage",
  New: "sage",
  NDR: "amber",
  pending: "amber",
  RTO: "clay",
  Cancelled: "clay",
};

export function StatusBadge({
  label,
  tone = "sage",
  className,
}: {
  label: string;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {label}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <StatusBadge
      label={status.replace(/_/g, " ")}
      tone={ORDER_STATUS_TONE[status] ?? "sage"}
    />
  );
}

export function PaymentModeBadge({ mode }: { mode: string }) {
  const isPrepaid = mode.toLowerCase() === "prepaid";
  return (
    <StatusBadge
      label={isPrepaid ? "Prepaid" : "COD"}
      tone={isPrepaid ? "emerald" : "amber"}
    />
  );
}

export function AccountStatusBadge({ status }: { status: string }) {
  const positive = status === "active" || status === "delivered" || status === "ok";
  return <StatusBadge label={status} tone={positive ? "emerald" : "clay"} />;
}
