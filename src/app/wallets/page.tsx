"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { get } from "@/api/client";
import type {
  ReconcileWalletsResponse,
  WalletListItem,
  WalletListResponse,
} from "@/api/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AccountStatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { WalletAdjustmentModal } from "@/components/wallet-adjustment-modal";
import { useCursorList } from "@/hooks/use-cursor-list";
import { formatDateTime, formatInrFromPaise } from "@/lib/utils";

export default function WalletsPage() {
  const [totalBalancePaise, setTotalBalancePaise] = React.useState(0);
  const [lowBalanceCount, setLowBalanceCount] = React.useState(0);
  const [searchInput, setSearchInput] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [lowBalanceOnly, setLowBalanceOnly] = React.useState(false);

  const [adjusting, setAdjusting] = React.useState<WalletListItem | null>(null);
  const [reconciling, setReconciling] = React.useState(false);
  const [reconcileResult, setReconcileResult] =
    React.useState<ReconcileWalletsResponse | null>(null);

  const {
    items: wallets,
    nextCursor,
    isLoading,
    loadingMore,
    error,
    setError,
    reload,
    loadMore,
  } = useCursorList<WalletListItem, WalletListResponse>({
    endpoint: "/wallets",
    params: {
      q: searchQuery || undefined,
      lowBalanceOnly: lowBalanceOnly ? "true" : undefined,
    },
    onResponse: (data) => {
      setTotalBalancePaise(data.totalBalancePaise);
      setLowBalanceCount(data.lowBalanceCount ?? 0);
    },
  });

  const handleReconcile = async () => {
    setReconciling(true);
    setError(null);
    const res = await get<ReconcileWalletsResponse>("/wallets/reconcile");
    setReconciling(false);
    if (res.error || !res.data) {
      setError(res.error?.message || "Failed to run wallet reconciliation");
      return;
    }
    setReconcileResult(res.data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-sage-950">Wallets &amp; Ledger</h1>
          <p className="text-sm text-sage-500">
            Brand wallet balances, low-balance flags, ledger verification, and
            manual adjustments
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            disabled={reconciling}
            onClick={() => void handleReconcile()}
          >
            {reconciling ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            Verify Ledger Integrity
          </Button>

          <div className="flex items-center gap-3 rounded-lg bg-white border border-sage-200 px-4 py-2 shadow-xs">
            <Wallet className="h-5 w-5 text-sage-600" />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-sage-500 font-medium">
                Platform Total
              </div>
              <div className="font-mono text-base font-bold text-sage-950">
                {formatInrFromPaise(totalBalancePaise)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {reconcileResult && (
        <Alert
          variant={reconcileResult.mismatches.length === 0 ? "success" : "error"}
        >
          <div className="flex items-center gap-2">
            {reconcileResult.mismatches.length === 0 ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Ledger reconciliation passed for all {reconcileResult.checked}{" "}
                  wallets (cached balances match signed ledger sums).
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Found {reconcileResult.mismatches.length} mismatch(es) across{" "}
                  {reconcileResult.checked} wallets:{" "}
                  {reconcileResult.mismatches
                    .map(
                      (m) =>
                        `${m.id} (cached ${m.cached} vs ledger ${m.ledger})`,
                    )
                    .join(", ")}
                </span>
              </>
            )}
          </div>
        </Alert>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const nextSearch = searchInput.trim();
          if (nextSearch === searchQuery) {
            void reload();
          } else {
            setSearchQuery(nextSearch);
          }
        }}
        className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-sage-200"
      >
        <div className="flex-1 min-w-[220px]">
          <Input
            placeholder="Filter by brand name..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Button
          type="button"
          variant={lowBalanceOnly ? "default" : "outline"}
          onClick={() => setLowBalanceOnly((v) => !v)}
        >
          Low Balance (&lt; ₹500)
          {lowBalanceCount > 0 ? ` (${lowBalanceCount})` : ""}
        </Button>
        <Button type="submit" variant="outline">
          <Search className="h-4 w-4" />
          Search
        </Button>
      </form>

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-sage-600 text-sm">
          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
          Loading wallets...
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Brand</TableHead>
                <TableHead>Brand Status</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wallets.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center text-sage-500 py-8"
                  >
                    No wallets found.
                  </TableCell>
                </TableRow>
              ) : (
                wallets.map((w) => {
                  const isLow = w.balancePaise < 50_000;
                  return (
                    <TableRow key={w.id}>
                      <TableCell>
                        <Link
                          href={`/brands/${w.brandId}?tab=wallet`}
                          className="font-medium text-sage-950 hover:underline"
                        >
                          {w.brandName || w.brandId}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <AccountStatusBadge status={w.brandStatus || "unknown"} />
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold">
                        <span className={isLow ? "text-clay-700" : "text-sage-950"}>
                          {formatInrFromPaise(w.balancePaise)}
                        </span>
                        {isLow && (
                          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-amber-800">
                            Low
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-sage-500">
                        {formatDateTime(w.updatedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link href={`/brands/${w.brandId}?tab=wallet`}>
                            <Button size="sm" variant="outline">
                              Ledger
                            </Button>
                          </Link>
                          <Button size="sm" onClick={() => setAdjusting(w)}>
                            Adjust
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {nextCursor && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                disabled={loadingMore}
                onClick={() => void loadMore()}
              >
                {loadingMore ? "Loading..." : "Load More"}
              </Button>
            </div>
          )}
        </>
      )}

      {adjusting && (
        <WalletAdjustmentModal
          open={true}
          onClose={() => setAdjusting(null)}
          brandId={adjusting.brandId}
          brandName={adjusting.brandName || adjusting.brandId}
          currentBalancePaise={adjusting.balancePaise}
          onSuccess={() => {
            void reload();
          }}
        />
      )}
    </div>
  );
}
