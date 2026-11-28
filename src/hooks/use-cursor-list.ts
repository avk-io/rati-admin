"use client";

import * as React from "react";
import { buildQuery, get } from "@/api/client";

export interface CursorListPage<T> {
  data: T[];
  nextCursor: string | null;
}

interface UseCursorListOptions<TResponse extends CursorListPage<unknown>> {
  endpoint: string;
  params?: Record<string, string | number | boolean | undefined | null>;
  limit?: number;
  onResponse?: (data: TResponse) => void;
}

/**
 * Shared cursor-paginated data hook for admin tables.
 * Handles initial fetch, filter changes, Load More, and race-safe reloads.
 */
export function useCursorList<
  TItem,
  TResponse extends CursorListPage<TItem> = CursorListPage<TItem>,
>({
  endpoint,
  params = {},
  limit = 25,
  onResponse,
}: UseCursorListOptions<TResponse>) {
  const [items, setItems] = React.useState<TItem[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const paramsKey = JSON.stringify(params);
  const requestCounter = React.useRef(0);
  const onResponseRef = React.useRef(onResponse);
  onResponseRef.current = onResponse;

  const fetchPage = React.useCallback(
    async (cursor?: string) => {
      const reqId = ++requestCounter.current;
      if (cursor) {
        setLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      const parsedParams = JSON.parse(paramsKey) as Record<
        string,
        string | number | boolean | undefined | null
      >;
      const qs = buildQuery({
        ...parsedParams,
        cursor,
        limit,
      });

      const res = await get<TResponse>(`${endpoint}${qs}`);
      if (reqId !== requestCounter.current) return;

      if (res.error || !res.data) {
        setError(res.error?.message || "Failed to load data");
      } else {
        const data = res.data;
        setItems((prev) => (cursor ? [...prev, ...data.data] : data.data));
        setNextCursor(data.nextCursor);
        onResponseRef.current?.(data);
      }
      setIsLoading(false);
      setLoadingMore(false);
    },
    [endpoint, paramsKey, limit],
  );

  React.useEffect(() => {
    void fetchPage();
  }, [fetchPage]);

  const reload = React.useCallback(() => fetchPage(), [fetchPage]);
  const loadMore = React.useCallback(() => {
    if (!nextCursor || loadingMore) return Promise.resolve();
    return fetchPage(nextCursor);
  }, [fetchPage, nextCursor, loadingMore]);

  return {
    items,
    setItems,
    nextCursor,
    isLoading,
    loadingMore,
    error,
    setError,
    reload,
    loadMore,
  };
}
