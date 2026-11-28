"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Loader2,
  MapPin,
  Package,
  Search,
  Truck,
} from "lucide-react";
import { get } from "@/api/client";
import type {
  AdminBrandListItem,
  CursorPage,
  OrderDetail,
  OrderItemLine,
  OrderListItem,
} from "@/api/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import {
  OrderStatusBadge,
  PaymentModeBadge,
} from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCursorList } from "@/hooks/use-cursor-list";
import { formatDateTime, formatInrFromPaise } from "@/lib/utils";

const ORDER_STATUSES = [
  "New",
  "Ready to Ship",
  "Pickup Scheduled",
  "In Transit",
  "Out for Delivery",
  "Delivered",
  "NDR",
  "RTO",
  "Cancelled",
];

function normalizeItems(raw: unknown): OrderItemLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((it): it is OrderItemLine => Boolean(it && typeof it === "object"));
}

export default function OrdersPage() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "";

  const [brands, setBrands] = React.useState<AdminBrandListItem[]>([]);
  const [searchInput, setSearchInput] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState(initialStatus);
  const [brandFilter, setBrandFilter] = React.useState("");
  const [paymentFilter, setPaymentFilter] = React.useState<"" | "prepaid" | "cod">("");
  const [fromDate, setFromDate] = React.useState("");
  const [toDate, setToDate] = React.useState("");

  const [selectedOrder, setSelectedOrder] = React.useState<OrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [showRawJson, setShowRawJson] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    get<CursorPage<AdminBrandListItem>>("/brands?limit=100").then((res) => {
      if (!cancelled && res.data) {
        setBrands(res.data.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const {
    items: orders,
    nextCursor,
    isLoading,
    loadingMore,
    error,
    setError,
    reload,
    loadMore,
  } = useCursorList<OrderListItem>({
    endpoint: "/orders",
    params: {
      q: searchQuery || undefined,
      status: statusFilter || undefined,
      brandId: brandFilter || undefined,
      paymentMode: paymentFilter || undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
    },
  });

  const openOrderDetail = async (id: string) => {
    setDetailLoading(true);
    setShowRawJson(false);
    const res = await get<OrderDetail>(`/orders/${id}`);
    setDetailLoading(false);
    if (res.error || !res.data) {
      setError(res.error?.message || "Failed to load order details");
      return;
    }
    setSelectedOrder(res.data);
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setStatusFilter("");
    setBrandFilter("");
    setPaymentFilter("");
    setFromDate("");
    setToDate("");
  };

  const hasFilters =
    Boolean(searchQuery) ||
    Boolean(statusFilter) ||
    Boolean(brandFilter) ||
    Boolean(paymentFilter) ||
    Boolean(fromDate) ||
    Boolean(toDate);

  const items = selectedOrder ? normalizeItems(selectedOrder.items) : [];
  const scans = selectedOrder?.shipment?.scans ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sage-950">Orders</h1>
        <p className="text-sm text-sage-500">
          Cross-brand order pipeline, payment mix, and fulfillment timeline
        </p>
      </div>

      {/* Filters */}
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
        className="bg-white p-4 rounded-xl border border-sage-200 space-y-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[220px]">
            <Input
              placeholder="Search order ID (RATI-...), customer, phone, or AWB..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="h-9 px-3 text-sm border border-sage-300 rounded-md bg-white text-sage-950"
          >
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 text-sm border border-sage-300 rounded-md bg-white text-sage-950"
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={paymentFilter}
            onChange={(e) =>
              setPaymentFilter(e.target.value as "" | "prepaid" | "cod")
            }
            className="h-9 px-3 text-sm border border-sage-300 rounded-md bg-white text-sage-950"
          >
            <option value="">All payments</option>
            <option value="prepaid">Prepaid</option>
            <option value="cod">Cash on Delivery</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-sage-600">
            <span>Date range:</span>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-36 h-8 text-xs"
              aria-label="From date"
            />
            <span>to</span>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-36 h-8 text-xs"
              aria-label="To date"
            />
          </div>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={resetFilters}
              >
                Reset filters
              </Button>
            )}
            <Button type="submit" size="sm" variant="outline">
              <Search className="h-4 w-4" />
              Apply
            </Button>
          </div>
        </div>
      </form>

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-sage-600 text-sm">
          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
          Loading orders...
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Courier / AWB</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="text-center text-sage-500 py-8"
                  >
                    No orders match your filters.
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs font-semibold text-sage-950">
                      <div>{order.orderId}</div>
                      <div className="text-[10px] font-sans font-normal text-sage-500">
                        {order.source}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/brands/${order.brandId}`}
                        className="text-xs font-medium text-sage-700 hover:underline"
                      >
                        {order.brandName || order.brandId}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium text-sage-900">
                        {order.customerName}
                      </div>
                      <div className="text-xs text-sage-500">
                        {order.customerPhone} · {order.city} {order.pincode}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold">
                      {formatInrFromPaise(order.amountPaise)}
                    </TableCell>
                    <TableCell>
                      <PaymentModeBadge mode={order.paymentMode} />
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-sage-600">
                      <div className="font-sans">{order.courier || "—"}</div>
                      <div>{order.awb || "Unassigned"}</div>
                    </TableCell>
                    <TableCell className="text-xs text-sage-500 whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={detailLoading}
                        onClick={() => void openOrderDetail(order.id)}
                      >
                        Inspect
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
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

      {/* Order Detail Slide-Over Drawer */}
      <Drawer
        open={selectedOrder !== null}
        onClose={() => setSelectedOrder(null)}
        title={
          selectedOrder ? (
            <span className="font-mono">Order {selectedOrder.orderId}</span>
          ) : null
        }
        subtitle={
          selectedOrder
            ? `${selectedOrder.brand?.name || "Unknown brand"} · ${selectedOrder.source} · ${formatDateTime(selectedOrder.createdAt)}`
            : undefined
        }
        footer={
          <Button onClick={() => setSelectedOrder(null)}>Close</Button>
        }
      >
        {selectedOrder && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={selectedOrder.status} />
              <PaymentModeBadge mode={selectedOrder.paymentMode} />
              {selectedOrder.isOnHold && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  On Hold
                </span>
              )}
              {selectedOrder.incompleteAddress && (
                <span className="rounded-full bg-clay-100 px-2.5 py-0.5 text-[11px] font-semibold text-clay-700">
                  Incomplete Address
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-lg bg-sage-50 p-4 border border-sage-200 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sage-500">
                  <MapPin className="h-3.5 w-3.5" />
                  Customer &amp; Delivery
                </div>
                <div className="font-semibold text-sage-950">
                  {selectedOrder.customerName}
                </div>
                <div className="text-xs text-sage-600">
                  +91 {selectedOrder.customerPhone}
                  {selectedOrder.customerEmail
                    ? ` · ${selectedOrder.customerEmail}`
                    : ""}
                </div>
                <div className="text-xs text-sage-700 pt-1">
                  {[
                    selectedOrder.addressHouse,
                    selectedOrder.addressLandmark,
                    selectedOrder.city,
                    selectedOrder.state,
                    selectedOrder.pincode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </div>
                {selectedOrder.addressType && (
                  <div className="text-[11px] text-sage-500 capitalize">
                    Address type: {selectedOrder.addressType}
                  </div>
                )}
              </div>

              <div className="rounded-lg bg-sage-50 p-4 border border-sage-200 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sage-500">
                  <Truck className="h-3.5 w-3.5" />
                  Payment &amp; Fulfillment
                </div>
                <div className="font-mono text-base font-bold text-sage-950">
                  {formatInrFromPaise(selectedOrder.amountPaise)}
                </div>
                {selectedOrder.codAmountPaise !== null && (
                  <div className="text-xs text-amber-800">
                    COD collectable:{" "}
                    <span className="font-mono font-semibold">
                      {formatInrFromPaise(selectedOrder.codAmountPaise)}
                    </span>
                  </div>
                )}
                <div className="text-xs text-sage-600 pt-1">
                  Courier: {selectedOrder.courier || "Unassigned"}
                  {selectedOrder.shipment?.service
                    ? ` (${selectedOrder.shipment.service})`
                    : ""}
                </div>
                <div className="text-xs text-sage-700 font-mono">
                  AWB: {selectedOrder.awb || selectedOrder.shipment?.awb || "—"}
                </div>
                {selectedOrder.expectedDelivery && (
                  <div className="text-xs text-sage-600">
                    Expected delivery: {selectedOrder.expectedDelivery}
                  </div>
                )}
              </div>
            </div>

            {/* Exception banners */}
            {(selectedOrder.ndrCase || selectedOrder.returnCase) && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Exception History
                </div>
                {selectedOrder.ndrCase && (
                  <div className="text-amber-800">
                    NDR ({selectedOrder.ndrCase.status}):{" "}
                    {selectedOrder.ndrCase.reason} ·{" "}
                    {selectedOrder.ndrCase.attempts} attempt(s)
                  </div>
                )}
                {selectedOrder.returnCase && (
                  <div className="text-clay-800">
                    RTO ({selectedOrder.returnCase.status}): Expected return{" "}
                    {selectedOrder.returnCase.expectedReturnDate} · Charge ₹
                    {selectedOrder.returnCase.rtoCharge}
                  </div>
                )}
              </div>
            )}

            {/* Line Items Table */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sage-500">
                <Package className="h-3.5 w-3.5" />
                Order Line Items ({items.length})
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-xs text-sage-500">
                        No structured line items recorded.
                      </TableCell>
                    </TableRow>
                  ) : (
                    items.map((it, idx) => {
                      const unitPaise =
                        typeof it.unitPricePaise === "number"
                          ? it.unitPricePaise
                          : Math.round(Number(it.price ?? 0) * 100);
                      return (
                        <TableRow key={idx}>
                          <TableCell className="text-xs font-medium text-sage-950">
                            {it.name || "Item"}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-sage-500">
                            {it.sku || "—"}
                          </TableCell>
                          <TableCell className="text-xs">
                            ×{it.quantity ?? 1}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {formatInrFromPaise(unitPaise)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Shipment Scan Timeline */}
            {scans.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-sage-500">
                  Shipment Tracking Timeline
                </div>
                <div className="rounded-lg border border-sage-200 divide-y divide-sage-100">
                  {scans.map((scan, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-sage-900">
                          {scan.status}
                        </div>
                        <div className="text-sage-500">{scan.location}</div>
                      </div>
                      <div className="font-mono text-[11px] text-sage-500">
                        {formatDateTime(scan.time)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Collapsible Raw JSON */}
            <div className="pt-2 border-t border-sage-200">
              <button
                type="button"
                onClick={() => setShowRawJson((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-600 hover:text-sage-950 cursor-pointer"
              >
                {showRawJson ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
                Raw Shipment &amp; Items Payload (Debug)
              </button>
              {showRawJson && (
                <pre className="mt-2 max-h-60 overflow-auto rounded-md bg-sage-950 text-sage-100 p-3 text-xs font-mono">
                  {JSON.stringify(
                    {
                      items: selectedOrder.items,
                      shipment: selectedOrder.shipment,
                      ndrCase: selectedOrder.ndrCase,
                      returnCase: selectedOrder.returnCase,
                    },
                    null,
                    2,
                  )}
                </pre>
              )}
            </div>
          </>
        )}
      </Drawer>
    </div>
  );
}
