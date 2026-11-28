"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, RotateCcw, Search, Truck } from "lucide-react";
import { get } from "@/api/client";
import type {
  AdminBrandListItem,
  CursorPage,
  NdrCaseListItem,
  ReturnCaseListItem,
  ShipmentListItem,
} from "@/api/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCursorList } from "@/hooks/use-cursor-list";
import { formatDateTime, formatInrFromPaise } from "@/lib/utils";

type LogisticsTab = "shipments" | "ndr" | "returns";

export default function ShipmentsPage() {
  const [tab, setTab] = React.useState<LogisticsTab>("shipments");
  const [brands, setBrands] = React.useState<AdminBrandListItem[]>([]);
  const [brandFilter, setBrandFilter] = React.useState("");
  const [searchInput, setSearchInput] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    get<CursorPage<AdminBrandListItem>>("/brands?limit=100").then((res) => {
      if (!cancelled && res.data) setBrands(res.data.data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const shipments = useCursorList<ShipmentListItem>({
    endpoint: "/shipments",
    params: {
      q: tab === "shipments" ? searchQuery || undefined : undefined,
      brandId: tab === "shipments" ? brandFilter || undefined : undefined,
      status: tab === "shipments" ? statusFilter || undefined : undefined,
    },
  });

  const ndr = useCursorList<NdrCaseListItem>({
    endpoint: "/ndr",
    params: {
      q: tab === "ndr" ? searchQuery || undefined : undefined,
      brandId: tab === "ndr" ? brandFilter || undefined : undefined,
      status:
        tab === "ndr" && ["pending", "resolved", "returned"].includes(statusFilter)
          ? statusFilter
          : undefined,
    },
  });

  const returns = useCursorList<ReturnCaseListItem>({
    endpoint: "/returns",
    params: {
      q: tab === "returns" ? searchQuery || undefined : undefined,
      brandId: tab === "returns" ? brandFilter || undefined : undefined,
      status:
        tab === "returns" &&
        ["pending", "in_transit", "returned"].includes(statusFilter)
          ? statusFilter
          : undefined,
    },
  });

  const activeError =
    tab === "shipments"
      ? shipments.error
      : tab === "ndr"
        ? ndr.error
        : returns.error;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sage-950">
          Shipments, NDR &amp; RTO
        </h1>
        <p className="text-sm text-sage-500">
          Cross-brand Blue Dart / courier AWBs, non-delivery exceptions, and
          return shipments
        </p>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const next = searchInput.trim();
          if (next === searchQuery) {
            if (tab === "shipments") void shipments.reload();
            else if (tab === "ndr") void ndr.reload();
            else void returns.reload();
          } else {
            setSearchQuery(next);
          }
        }}
        className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-sage-200"
      >
        <div className="flex-1 min-w-[220px]">
          <Input
            placeholder="Search AWB, order ID (RATI-...), or phone..."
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

        {tab === "ndr" && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 text-sm border border-sage-300 rounded-md bg-white text-sage-950"
          >
            <option value="">All NDR statuses</option>
            <option value="pending">Pending</option>
            <option value="resolved">Resolved</option>
            <option value="returned">Returned</option>
          </select>
        )}

        {tab === "returns" && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 text-sm border border-sage-300 rounded-md bg-white text-sage-950"
          >
            <option value="">All RTO statuses</option>
            <option value="pending">Pending</option>
            <option value="in_transit">In Transit</option>
            <option value="returned">Returned</option>
          </select>
        )}

        <Button type="submit" variant="outline">
          <Search className="h-4 w-4" />
          Filter
        </Button>
      </form>

      {activeError && <Alert variant="error">{activeError}</Alert>}

      <div className="bg-white rounded-xl border border-sage-200 p-5 shadow-xs">
        <Tabs
          value={tab}
          onValueChange={(next) => {
            setStatusFilter("");
            setTab(next as LogisticsTab);
          }}
        >
          <TabsList>
            <TabsTrigger value="shipments">
              <Truck className="h-4 w-4" />
              Shipments &amp; AWBs
            </TabsTrigger>
            <TabsTrigger value="ndr">
              <AlertTriangle className="h-4 w-4" />
              NDR Cases
            </TabsTrigger>
            <TabsTrigger value="returns">
              <RotateCcw className="h-4 w-4" />
              RTO / Returns
            </TabsTrigger>
          </TabsList>

          <TabsContent value="shipments">
            {shipments.isLoading ? (
              <div className="flex items-center justify-center py-12 text-sage-600 text-sm">
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Loading shipments...
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>AWB</TableHead>
                      <TableHead>Order</TableHead>
                      <TableHead>Brand</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Courier / Service</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>ETA</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shipments.items.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="text-center text-sage-500 py-8"
                        >
                          No shipments recorded yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      shipments.items.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell className="font-mono text-xs font-semibold">
                            <div>{s.awb || "Pending"}</div>
                            {s.isDemo && (
                              <span className="text-[10px] font-sans text-amber-700">
                                Demo adapter
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {s.orderId}
                          </TableCell>
                          <TableCell>
                            {s.brandId ? (
                              <Link
                                href={`/brands/${s.brandId}`}
                                className="text-xs font-medium text-sage-700 hover:underline"
                              >
                                {s.brandName || s.brandId}
                              </Link>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="text-xs font-medium text-sage-900">
                              {s.customerName}
                            </div>
                            <div className="text-[11px] text-sage-500">
                              {s.destination}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-sage-700">
                            {s.courier} · {s.service}
                          </TableCell>
                          <TableCell>
                            <OrderStatusBadge status={s.status} />
                          </TableCell>
                          <TableCell className="text-xs text-sage-600">
                            {s.expectedDelivery}
                          </TableCell>
                          <TableCell className="text-xs text-sage-500">
                            {formatDateTime(s.createdAt)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                {shipments.nextCursor && (
                  <div className="mt-4 flex justify-center">
                    <Button
                      variant="outline"
                      disabled={shipments.loadingMore}
                      onClick={() => void shipments.loadMore()}
                    >
                      {shipments.loadingMore ? "Loading..." : "Load More"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="ndr">
            {ndr.isLoading ? (
              <div className="flex items-center justify-center py-12 text-sage-600 text-sm">
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Loading NDR cases...
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order / AWB</TableHead>
                      <TableHead>Brand</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Attempts</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Updated</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ndr.items.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="text-center text-sage-500 py-8"
                        >
                          No NDR cases found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      ndr.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-mono text-xs">
                            <div className="font-semibold text-sage-950">
                              {item.orderId}
                            </div>
                            <div className="text-sage-500">{item.awb}</div>
                          </TableCell>
                          <TableCell className="text-xs">
                            {item.brandName || "—"}
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="font-medium">{item.customerName}</div>
                            <div className="text-sage-500">
                              {item.customerPhone} · {item.destination}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-sage-700 max-w-xs">
                            {item.reason}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {item.attempts}
                          </TableCell>
                          <TableCell>
                            <PaymentModeBadge mode={item.paymentMode} />
                          </TableCell>
                          <TableCell>
                            <OrderStatusBadge status={item.status} />
                          </TableCell>
                          <TableCell className="text-xs text-sage-500">
                            {formatDateTime(item.updatedAt)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                {ndr.nextCursor && (
                  <div className="mt-4 flex justify-center">
                    <Button
                      variant="outline"
                      disabled={ndr.loadingMore}
                      onClick={() => void ndr.loadMore()}
                    >
                      {ndr.loadingMore ? "Loading..." : "Load More"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="returns">
            {returns.isLoading ? (
              <div className="flex items-center justify-center py-12 text-sage-600 text-sm">
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Loading RTO / return cases...
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order / AWB</TableHead>
                      <TableHead>Brand</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>RTO Charge</TableHead>
                      <TableHead>Expected Return</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {returns.items.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="text-center text-sage-500 py-8"
                        >
                          No RTO / return cases found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      returns.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-mono text-xs">
                            <div className="font-semibold text-sage-950">
                              {item.orderId}
                            </div>
                            <div className="text-sage-500">{item.awb}</div>
                          </TableCell>
                          <TableCell className="text-xs">
                            {item.brandName || "—"}
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="font-medium">{item.customerName}</div>
                            <div className="text-sage-500">
                              {item.destination}
                            </div>
                          </TableCell>
                          <TableCell>
                            <PaymentModeBadge mode={item.paymentMode} />
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {formatInrFromPaise(item.rtoChargePaise)}
                          </TableCell>
                          <TableCell className="text-xs">
                            {item.expectedReturnDate}
                          </TableCell>
                          <TableCell>
                            <OrderStatusBadge status={item.status} />
                          </TableCell>
                          <TableCell className="text-xs text-sage-500">
                            {formatDateTime(item.createdAt)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                {returns.nextCursor && (
                  <div className="mt-4 flex justify-center">
                    <Button
                      variant="outline"
                      disabled={returns.loadingMore}
                      onClick={() => void returns.loadMore()}
                    >
                      {returns.loadingMore ? "Loading..." : "Load More"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
