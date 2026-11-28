"use client";

import * as React from "react";
import { Check, Copy, Loader2, Search } from "lucide-react";
import { buildQuery, get } from "@/api/client";
import type { AuditLogEntry, CursorPage } from "@/api/types";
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
import { formatDateTime } from "@/lib/utils";

export default function AuditLogPage() {
  const [entries, setEntries] = React.useState<AuditLogEntry[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [actionInput, setActionInput] = React.useState("");
  const [actionFilter, setActionFilter] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const applyAuditResponse = React.useCallback(
    (
      res: Awaited<ReturnType<typeof get<CursorPage<AuditLogEntry>>>>,
      cursor?: string,
    ) => {
      if (res.error || !res.data) {
        setError(res.error?.message || "Failed to load audit logs");
      } else {
        setEntries((prev) =>
          cursor ? [...prev, ...res.data!.data] : res.data!.data,
        );
        setNextCursor(res.data.nextCursor);
      }
      setIsLoading(false);
      setLoadingMore(false);
    },
    [],
  );

  const loadAuditLog = React.useCallback(
    async (cursor?: string) => {
      if (cursor) {
        setLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      const qs = buildQuery({
        action: actionFilter || undefined,
        cursor,
        limit: 25,
      });

      const res = await get<CursorPage<AuditLogEntry>>(`/audit-logs${qs}`);
      applyAuditResponse(res, cursor);
    },
    [actionFilter, applyAuditResponse],
  );

  React.useEffect(() => {
    let cancelled = false;
    const qs = buildQuery({
      action: actionFilter || undefined,
      limit: 25,
    });
    get<CursorPage<AuditLogEntry>>(`/audit-logs${qs}`).then((res) => {
      if (!cancelled) {
        applyAuditResponse(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [actionFilter, applyAuditResponse]);

  const copyRequestId = async (requestId: string) => {
    try {
      await navigator.clipboard.writeText(requestId);
      setCopiedId(requestId);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sage-950">Audit Log</h1>
        <p className="text-sm text-sage-500">
          Append-only record of administrative actions
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const nextAction = actionInput.trim();
          if (nextAction === actionFilter) {
            void loadAuditLog();
          } else {
            setIsLoading(true);
            setError(null);
            setActionFilter(nextAction);
          }
        }}
        className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-lg border border-sage-200"
      >
        <div className="flex-1 min-w-[220px]">
          <Input
            placeholder="Filter by action (e.g. wallet.adjust, brand.create)..."
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value)}
          />
        </div>
        <Button type="submit" variant="outline">
          <Search className="h-4 w-4" />
          Filter
        </Button>
      </form>

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-sage-600 text-sm">
          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
          Loading audit log...
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Request ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-sage-500 py-8"
                  >
                    No audit log entries found.
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-mono text-xs font-semibold text-sage-950">
                      {entry.action}
                    </TableCell>
                    <TableCell className="text-xs">
                      {entry.adminEmail || entry.adminId || "Anonymous / System"}
                    </TableCell>
                    <TableCell className="text-xs text-sage-600">
                      {entry.targetType || entry.targetId ? (
                        <span className="font-mono">
                          {[entry.targetType, entry.targetId]
                            .filter(Boolean)
                            .join(": ")}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-sage-500">
                      {entry.ip || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-sage-500">
                      {formatDateTime(entry.createdAt)}
                    </TableCell>
                    <TableCell>
                      {entry.requestId ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="font-mono text-[11px]"
                          onClick={() => void copyRequestId(entry.requestId!)}
                        >
                          {copiedId === entry.requestId ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              {entry.requestId.slice(0, 12)}
                            </>
                          )}
                        </Button>
                      ) : (
                        "—"
                      )}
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
                onClick={() => void loadAuditLog(nextCursor)}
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
