"use client";

import * as React from "react";
import type { AnalyticsResponse } from "@/api/types";
import { formatInrFromPaise } from "@/lib/utils";

function shortDay(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function DailyOrdersChart({
  series,
  windowDays,
}: {
  series: AnalyticsResponse["dailySeries"];
  windowDays: number;
}) {
  const maxOrders = Math.max(1, ...series.map((d) => d.orders));
  const totalWindowOrders = series.reduce((sum, d) => sum + d.orders, 0);
  const totalWindowGmv = series.reduce((sum, d) => sum + d.gmvPaise, 0);

  return (
    <div className="bg-white rounded-xl border border-sage-200 p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-sage-950">
            Daily Order Volume ({windowDays}d)
          </h2>
          <p className="text-xs text-sage-500 mt-0.5">
            {totalWindowOrders.toLocaleString("en-IN")} orders ·{" "}
            {formatInrFromPaise(totalWindowGmv)} GMV
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-sage-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            Prepaid
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
            COD
          </span>
        </div>
      </div>

      {series.length === 0 ? (
        <div className="py-12 text-center text-xs text-sage-500">
          No order activity in this window.
        </div>
      ) : (
        <div className="flex items-end gap-1.5 h-44 pt-4">
          {series.map((day) => {
            const totalPct = (day.orders / maxOrders) * 100;
            const prepaidPct =
              day.orders > 0 ? (day.prepaidOrders / day.orders) * 100 : 0;
            const codPct = 100 - prepaidPct;

            return (
              <div
                key={day.date}
                className="group relative flex-1 flex flex-col items-center h-full justify-end min-w-0"
              >
                <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-12 z-10 whitespace-nowrap rounded-md bg-sage-950 px-2.5 py-1.5 text-[11px] text-white shadow-lg">
                  <div className="font-semibold">{day.date}</div>
                  <div>
                    {day.orders} orders ({day.prepaidOrders} prepaid ·{" "}
                    {day.codOrders} COD)
                  </div>
                  <div className="font-mono">{formatInrFromPaise(day.gmvPaise)}</div>
                </div>

                <div
                  className="w-full max-w-[26px] rounded-t-sm overflow-hidden flex flex-col justify-end bg-sage-100 transition-all"
                  style={{
                    height: day.orders > 0 ? `${Math.max(8, totalPct)}%` : "4px",
                  }}
                >
                  {day.orders > 0 && (
                    <>
                      {day.codOrders > 0 && (
                        <div
                          className="w-full bg-amber-400"
                          style={{ height: `${codPct}%` }}
                        />
                      )}
                      {day.prepaidOrders > 0 && (
                        <div
                          className="w-full bg-emerald-600"
                          style={{ height: `${prepaidPct}%` }}
                        />
                      )}
                    </>
                  )}
                </div>
                <span className="mt-1.5 text-[10px] text-sage-500 truncate w-full text-center">
                  {windowDays <= 14 || series.indexOf(day) % 3 === 0
                    ? shortDay(day.date)
                    : ""}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PaymentMixCard({
  summary,
}: {
  summary: AnalyticsResponse["summary"];
}) {
  const total = summary.totalOrders;
  const prepaidPct = summary.prepaidSharePct;
  const codPct = total > 0 ? Math.round((100 - prepaidPct) * 10) / 10 : 0;

  return (
    <div className="bg-white rounded-xl border border-sage-200 p-5 shadow-xs space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-sage-950">
          Prepaid vs. COD Split
        </h2>
        <p className="text-xs text-sage-500 mt-0.5">
          Prepaid adoption drives lower RTO across brands
        </p>
      </div>

      <div className="h-3.5 w-full rounded-full overflow-hidden bg-sage-100 flex">
        {total > 0 ? (
          <>
            <div
              className="bg-emerald-600 h-full transition-all"
              style={{ width: `${prepaidPct}%` }}
            />
            <div
              className="bg-amber-400 h-full transition-all"
              style={{ width: `${codPct}%` }}
            />
          </>
        ) : (
          <div className="bg-sage-200 h-full w-full" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3">
          <div className="flex items-center justify-between text-emerald-800 font-semibold">
            <span>Prepaid</span>
            <span>{prepaidPct}%</span>
          </div>
          <div className="mt-1 text-base font-bold text-sage-950">
            {summary.prepaidOrders.toLocaleString("en-IN")} orders
          </div>
          <div className="text-[11px] font-mono text-sage-600">
            {formatInrFromPaise(summary.prepaidGmvPaise)}
          </div>
        </div>

        <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-3">
          <div className="flex items-center justify-between text-amber-800 font-semibold">
            <span>Cash on Delivery</span>
            <span>{codPct}%</span>
          </div>
          <div className="mt-1 text-base font-bold text-sage-950">
            {summary.codOrders.toLocaleString("en-IN")} orders
          </div>
          <div className="text-[11px] font-mono text-sage-600">
            {formatInrFromPaise(summary.codGmvPaise)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CheckoutFunnelCard({
  funnel,
}: {
  funnel: AnalyticsResponse["funnel"];
}) {
  const max = Math.max(1, funnel.sessionsCreated, funnel.otpRequested);
  const steps = [
    {
      label: "Checkout Sessions Opened",
      value: funnel.sessionsCreated,
      pct: funnel.sessionsCreated > 0 ? 100 : 0,
      color: "bg-sage-700",
    },
    {
      label: "OTP Verified",
      value: funnel.otpVerified,
      pct: Math.round((funnel.otpVerified / max) * 100),
      extra: `${funnel.otpVerificationRatePct}% OTP pass`,
      color: "bg-sky-600",
    },
    {
      label: "Orders Completed",
      value: funnel.sessionsCompleted,
      pct: Math.round((funnel.sessionsCompleted / max) * 100),
      extra: `${funnel.conversionRatePct}% conversion`,
      color: "bg-emerald-600",
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-sage-200 p-5 shadow-xs space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-sage-950">
          Checkout Conversion Funnel
        </h2>
        <p className="text-xs text-sage-500 mt-0.5">
          {funnel.sessionsActive} active · {funnel.sessionsExpired} expired
          sessions
        </p>
      </div>

      <div className="space-y-3">
        {steps.map((step) => (
          <div key={step.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-sage-800">{step.label}</span>
              <span className="font-mono text-sage-700">
                {step.value.toLocaleString("en-IN")}
                {step.extra ? ` (${step.extra})` : ""}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-sage-100 overflow-hidden">
              <div
                className={`h-full rounded-full ${step.color}`}
                style={{ width: `${Math.min(100, Math.max(0, step.pct))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
