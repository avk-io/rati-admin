"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Building2,
  CreditCard,
  IndianRupee,
  Loader2,
  Package,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Truck,
  Wallet,
} from "lucide-react";
import { get } from "@/api/client";
import type { AnalyticsResponse, OverviewResponse } from "@/api/types";
import {
  CheckoutFunnelCard,
  DailyOrdersChart,
  PaymentMixCard,
} from "@/components/charts/analytics-charts";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { KpiCard } from "@/components/ui/kpi-card";
import { AccountStatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatInrFromPaise } from "@/lib/utils";

export default function OverviewPage() {
  const [windowDays, setWindowDays] = React.useState<7 | 14 | 30>(14);
  const [overview, setOverview] = React.useState<OverviewResponse | null>(null);
  const [analytics, setAnalytics] = React.useState<AnalyticsResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async (days: 7 | 14 | 30) => {
    setIsLoading(true);
    setError(null);
    const [overviewRes, analyticsRes] = await Promise.all([
      get<OverviewResponse>("/overview"),
      get<AnalyticsResponse>(`/analytics?windowDays=${days}`),
    ]);

    if (overviewRes.error) {
      setError(overviewRes.error.message);
    } else if (overviewRes.data) {
      setOverview(overviewRes.data);
    }

    if (analyticsRes.error) {
      setError((prev) => prev || analyticsRes.error!.message);
    } else if (analyticsRes.data) {
      setAnalytics(analyticsRes.data);
    }

    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([
      get<OverviewResponse>("/overview"),
      get<AnalyticsResponse>(`/analytics?windowDays=${windowDays}`),
    ]).then(([overviewRes, analyticsRes]) => {
      if (cancelled) return;
      if (overviewRes.error) {
        setError(overviewRes.error.message);
      } else if (overviewRes.data) {
        setOverview(overviewRes.data);
      }
      if (analyticsRes.error) {
        setError((prev) => prev || analyticsRes.error!.message);
      } else if (analyticsRes.data) {
        setAnalytics(analyticsRes.data);
      }
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [windowDays]);

  if (isLoading && !analytics) {
    return (
      <div className="flex items-center justify-center py-16 text-sage-600 text-sm">
        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
        Loading control tower...
      </div>
    );
  }

  if (error && !overview && !analytics) {
    return (
      <Alert variant="error">
        <div className="flex items-center justify-between gap-4">
          <span>{error}</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadData(windowDays)}
          >
            Retry
          </Button>
        </div>
      </Alert>
    );
  }

  if (!overview || !analytics) return null;

  const { summary, funnel, dailySeries, topBrands, alerts } = analytics;
  const hasAlerts =
    alerts.lowWalletBrands.length > 0 ||
    alerts.pendingNdrCount > 0 ||
    alerts.activeReturnCount > 0 ||
    alerts.failedWebhooks24h > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-sage-950">Control Tower</h1>
          <p className="text-xs text-sage-500 mt-0.5">
            Aggregator GMV, prepaid share, logistics exceptions, and tenant
            health · Updated {formatDateTime(analytics.generatedAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-sage-200 bg-white p-0.5">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setWindowDays(days)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  windowDays === days
                    ? "bg-sage-900 text-white"
                    : "text-sage-600 hover:text-sage-950"
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => void loadData(windowDays)}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Executive KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <KpiCard
          title="Platform GMV"
          value={formatInrFromPaise(summary.totalGmvPaise)}
          subtitle={`AOV ${formatInrFromPaise(summary.avgOrderValuePaise)} · ${summary.deliveredOrders} delivered`}
          icon={IndianRupee}
          href="/orders"
          linkLabel="Inspect orders"
        />

        <KpiCard
          title="Total Orders"
          value={summary.totalOrders.toLocaleString("en-IN")}
          subtitle={`${overview.orders.today} today · ${overview.orders.last7Days} last 7 days`}
          icon={Package}
          href="/orders"
          linkLabel="Filter all orders"
        />

        <KpiCard
          title="Prepaid Share"
          value={`${summary.prepaidSharePct}%`}
          subtitle={`${summary.prepaidOrders} prepaid · ${summary.codOrders} COD`}
          icon={CreditCard}
          accent="emerald"
        />

        <KpiCard
          title="NDR & RTO Rate"
          value={`${summary.rtoRatePct}% RTO`}
          subtitle={`${summary.ndrCount} active NDR (${summary.ndrRatePct}%) · ${summary.rtoCount} RTO`}
          icon={Truck}
          href="/shipments"
          linkLabel="View shipments & NDR"
          accent={summary.ndrCount > 0 || summary.rtoCount > 0 ? "amber" : "default"}
        />

        <KpiCard
          title="Checkout Conversion"
          value={`${funnel.conversionRatePct}%`}
          subtitle={`${funnel.sessionsCompleted} / ${funnel.sessionsCreated} sessions · ${funnel.otpVerificationRatePct}% OTP pass`}
          icon={TrendingUp}
        />

        <KpiCard
          title="Total Wallet Float"
          value={formatInrFromPaise(overview.wallets.totalBalancePaise)}
          subtitle={`${overview.brands.active} active brands · ${overview.brands.suspended} suspended`}
          icon={Wallet}
          href="/wallets"
          linkLabel="Manage wallets"
        />
      </div>

      {/* Actionable Exceptions & Alerts */}
      {hasAlerts && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>Operational Attention Required</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {alerts.lowWalletBrands.length > 0 && (
              <div className="rounded-lg bg-white border border-amber-200 p-3">
                <div className="font-semibold text-sage-950">
                  Low Wallet Balance (&lt; ₹500)
                </div>
                <div className="mt-1.5 space-y-1">
                  {alerts.lowWalletBrands.slice(0, 3).map((b) => (
                    <div key={b.id} className="flex justify-between gap-2">
                      <Link
                        href={`/brands/${b.id}?tab=wallet`}
                        className="text-sage-800 hover:underline truncate"
                      >
                        {b.name}
                      </Link>
                      <span className="font-mono font-semibold text-clay-700">
                        {formatInrFromPaise(b.balancePaise)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(alerts.pendingNdrCount > 0 || alerts.activeReturnCount > 0) && (
              <div className="rounded-lg bg-white border border-amber-200 p-3 flex flex-col justify-between">
                <div>
                  <div className="font-semibold text-sage-950">
                    Delivery Exceptions
                  </div>
                  <p className="mt-1 text-sage-600">
                    {alerts.pendingNdrCount} pending NDR case(s) ·{" "}
                    {alerts.activeReturnCount} active RTO/return(s)
                  </p>
                </div>
                <Link
                  href="/shipments"
                  className="mt-2 font-semibold text-sage-800 hover:underline"
                >
                  Open Shipments &amp; NDR →
                </Link>
              </div>
            )}

            {alerts.failedWebhooks24h > 0 && (
              <div className="rounded-lg bg-white border border-amber-200 p-3 flex flex-col justify-between">
                <div>
                  <div className="font-semibold text-sage-950 flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5 text-clay-600" />
                    Failed Webhooks (24h)
                  </div>
                  <p className="mt-1 text-sage-600">
                    {alerts.failedWebhooks24h} outbound webhook delivery
                    failure(s)
                  </p>
                </div>
                <Link
                  href="/webhook-deliveries"
                  className="mt-2 font-semibold text-sage-800 hover:underline"
                >
                  Retry failed deliveries →
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Charts & Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <DailyOrdersChart series={dailySeries} windowDays={windowDays} />
        </div>
        <div className="space-y-4">
          <PaymentMixCard summary={summary} />
          <CheckoutFunnelCard funnel={funnel} />
        </div>
      </div>

      {/* Order Status Breakdown */}
      {overview.orders.byStatus.length > 0 && (
        <div className="bg-white rounded-xl border border-sage-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-sage-950">
              Order Pipeline Breakdown
            </h2>
            <span className="text-xs text-sage-500 flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5" />
              {overview.admins.active} active admins ·{" "}
              {overview.auditLogs.last24Hours} audit events (24h)
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {overview.orders.byStatus.map((item) => (
              <Link
                key={item.status}
                href={`/orders?status=${encodeURIComponent(item.status)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 hover:bg-sage-200 px-3 py-1 text-xs font-medium text-sage-800 transition-colors"
              >
                <span>{item.status}</span>
                <span className="font-bold text-sage-950">{item.count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Top Brands Leaderboard */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-sage-950">
              Top Brands by GMV
            </h2>
            <p className="text-xs text-sage-500">
              Volume, prepaid adoption, RTO count, and wallet balance per tenant
            </p>
          </div>
          <Link
            href="/brands"
            className="text-sm font-medium text-sage-700 hover:underline flex items-center gap-1"
          >
            <Building2 className="h-4 w-4" />
            All brands →
          </Link>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Brand</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Orders</TableHead>
              <TableHead>Prepaid / COD</TableHead>
              <TableHead>RTO</TableHead>
              <TableHead>GMV</TableHead>
              <TableHead>Wallet</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {topBrands.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-sage-500 py-8">
                  No brands onboarded yet.
                </TableCell>
              </TableRow>
            ) : (
              topBrands.map((brand) => {
                const lowWallet = brand.walletBalancePaise < 50_000;
                return (
                  <TableRow key={brand.id}>
                    <TableCell>
                      <div className="font-medium text-sage-950">{brand.name}</div>
                      <div className="text-xs text-sage-500">
                        {brand.city}, {brand.state}
                      </div>
                    </TableCell>
                    <TableCell>
                      <AccountStatusBadge status={brand.status} />
                    </TableCell>
                    <TableCell className="font-medium">
                      {brand.ordersCount}
                    </TableCell>
                    <TableCell className="text-xs text-sage-600">
                      <span className="text-emerald-700 font-semibold">
                        {brand.prepaidCount}
                      </span>{" "}
                      /{" "}
                      <span className="text-amber-700 font-semibold">
                        {brand.codCount}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      {brand.rtoCount > 0 ? (
                        <span className="text-clay-700 font-semibold">
                          {brand.rtoCount}
                        </span>
                      ) : (
                        "0"
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold">
                      {formatInrFromPaise(brand.gmvPaise)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      <span className={lowWallet ? "text-clay-700 font-semibold" : ""}>
                        {formatInrFromPaise(brand.walletBalancePaise)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/brands/${brand.id}`}
                        className="text-xs font-semibold text-sage-700 hover:underline"
                      >
                        Manage
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
