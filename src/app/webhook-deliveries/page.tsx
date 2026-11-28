"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, RefreshCw, Search } from "lucide-react";
import { buildQuery, get, post } from "@/api/client";
import type { CursorPage, WebhookDeliveryItem } from "@/api/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/auth-context";
import { formatDateTime } from "@/lib/utils";

export default function WebhookDeliveriesPage() {
  const { admin } = useAuth();
  const isAdmin = admin?.role === "admin";

  const [items, setItems] = React.useState<WebhookDeliveryItem[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [statusFilter, setStatusFilter] = React.useState<
    "" | "delivered" | "failed"
  >("");
  const [eventInput, setEventInput] = React.useState("");
  const [eventFilter, setEventFilter] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const applyDeliveriesResponse = React.useCallback(
    (
      res: Awaited<ReturnType<typeof get<CursorPage<WebhookDeliveryItem>>>>,
      cursor?: string,
    ) => {
      if (res.error || !res.data) {
        setError(res.error?.message || "Failed to load webhook deliveries");
      } else {
        setItems((prev) =>
          cursor ? [...prev, ...res.data!.data] : res.data!.data,
        );
        setNextCursor(res.data.nextCursor);
      }
      setIsLoading(false);
      setLoadingMore(false);
    },
    [],
  );

  const loadDeliveries = React.useCallback(
    async (cursor?: string) => {
      if (cursor) {
        setLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      const qs = buildQuery({
        status: statusFilter || undefined,
        eventType: eventFilter || undefined,
        cursor,
        limit: 25,
      });

      const res = await get<CursorPage<WebhookDeliveryItem>>(
        `/webhook-deliveries${qs}`,
      );
      applyDeliveriesResponse(res, cursor);
    },
    [statusFilter, eventFilter, applyDeliveriesResponse],
  );

  React.useEffect(() => {
    let cancelled = false;
    const qs = buildQuery({
      status: statusFilter || undefined,
      eventType: eventFilter || undefined,
      limit: 25,
    });
    get<CursorPage<WebhookDeliveryItem>>(`/webhook-deliveries${qs}`).then(
      (res) => {
        if (!cancelled) {
          applyDeliveriesResponse(res);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [statusFilter, eventFilter, applyDeliveriesResponse]);

  const handleRetry = async (id: string) => {
    setRetryingId(id);
    setError(null);
    const res = await post(`/webhook-deliveries/${id}/retry`, {});
    setRetryingId(null);
    if (res.error) {
      setError(res.error.message);
      return;
    }
    await loadDeliveries();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sage-950">Webhook Deliveries</h1>
        <p className="text-sm text-sage-500">
          Inspect outbound brand webhook attempts and retry failed deliveries
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const nextEvent = eventInput.trim();
          if (nextEvent === eventFilter) {
            void loadDeliveries();
          } else {
            setIsLoading(true);
            setError(null);
            setEventFilter(nextEvent);
          }
        }}
        className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-lg border border-sage-200"
      >
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Event type (e.g. order.created)..."
            value={eventInput}
            onChange={(e) => setEventInput(e.target.value)}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setIsLoading(true);
            setError(null);
            setStatusFilter(e.target.value as "" | "delivered" | "failed");
          }}
          className="px-3 py-2 text-sm border border-sage-300 rounded-md bg-white text-sage-950"
        >
          <option value="">All deliveries</option>
          <option value="delivered">Delivered</option>
          <option value="failed">Failed</option>
        </select>
        <Button type="submit" variant="outline">
          <Search className="h-4 w-4" />
          Filter
        </Button>
      </form>

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-sage-600 text-sm">
          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
          Loading webhook deliveries...
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Brand</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Target URL</TableHead>
                <TableHead>Attempt</TableHead>
                <TableHead>HTTP</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead>Created</TableHead>
                {isAdmin && <TableHead className="text-right">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={isAdmin ? 8 : 7}
                    className="text-center text-sage-500 py-8"
                  >
                    No webhook deliveries found.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link
                        href={`/brands/${item.brandId}?tab=webhooks`}
                        className="text-xs font-medium text-sage-700 hover:underline"
                      >
                        {item.brandName || item.brandId}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-medium">
                      {item.eventType}
                    </TableCell>
                    <TableCell
                      className="text-xs max-w-xs truncate text-sage-600"
                      title={item.url}
                    >
                      {item.url}
                    </TableCell>
                    <TableCell>#{item.attemptNumber}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {item.httpStatus ?? "—"}
                    </TableCell>
                    <TableCell>
                      {item.deliveredAt ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Delivered
                        </span>
                      ) : (
                        <div>
                          <span className="rounded-full bg-clay-100 px-2.5 py-0.5 text-xs font-medium text-clay-700">
                            Failed
                          </span>
                          {item.errorMessage && (
                            <div
                              className="text-[11px] text-clay-600 max-w-xs truncate mt-1"
                              title={item.errorMessage}
                            >
                              {item.errorMessage}
                            </div>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-sage-500">
                      {formatDateTime(item.createdAt)}
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={retryingId === item.id}
                          onClick={() => void handleRetry(item.id)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {retryingId === item.id ? "Retrying..." : "Retry"}
                        </Button>
                      </TableCell>
                    )}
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
                onClick={() => void loadDeliveries(nextCursor)}
              >
                {loadingMore ? "Loading..." : "Load More"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
