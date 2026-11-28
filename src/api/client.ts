/**
 * Admin API client for rati-admin.
 * Communicates with the Rati backend /admin endpoints using cookie sessions
 * (rati_admin_session), X-Requested-With CSRF header, and Idempotency-Key.
 */

const PUBLIC_API_BASE = (process.env.NEXT_PUBLIC_ADMIN_API_URL || "").replace(
  /\/+$/,
  "",
);

export const ADMIN_API_PREFIX = `${PUBLIC_API_BASE}/admin`;

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export interface ApiError {
  code: string;
  message: string;
  status: number;
  requestId?: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: ApiError;
}

export function generateIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function buildQuery(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export function adminApiUrl(endpoint: string): string {
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${ADMIN_API_PREFIX}${path}`;
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export interface RequestOptions extends RequestInit {
  idempotencyKey?: string;
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const method = (options.method || "GET").toUpperCase();
  const isMutating = MUTATING_METHODS.has(method);

  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (isMutating) {
    if (!headers.has("X-Requested-With")) {
      headers.set("X-Requested-With", "XMLHttpRequest");
    }
    if (!headers.has("Idempotency-Key")) {
      headers.set(
        "Idempotency-Key",
        options.idempotencyKey || generateIdempotencyKey(),
      );
    }
  }

  let response: Response;
  try {
    response = await fetch(adminApiUrl(endpoint), {
      ...options,
      method,
      credentials: "include",
      headers,
    });
  } catch (err) {
    return {
      error: {
        code: "NETWORK_ERROR",
        message:
          err instanceof Error
            ? `Cannot reach admin backend: ${err.message}`
            : "Cannot reach admin backend",
        status: 0,
      },
    };
  }

  const requestId = response.headers.get("x-request-id") || undefined;
  const contentType = response.headers.get("content-type") || "";
  const normalizedPath = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

  if (contentType.includes("application/json")) {
    const rawText = await response.text();
    let payload: Record<string, unknown> = {};
    if (rawText.trim().length > 0) {
      try {
        payload = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return {
          error: {
            code: `HTTP_${response.status}`,
            message: response.statusText || "Invalid JSON response from server",
            status: response.status,
            requestId,
          },
        };
      }
    }

    if (!response.ok) {
      if (response.status === 401 && !normalizedPath.startsWith("/auth/")) {
        unauthorizedHandler?.();
      }
      const rawMessage = payload.message;
      const message = Array.isArray(rawMessage)
        ? rawMessage.join("; ")
        : typeof rawMessage === "string"
          ? rawMessage
          : response.statusText || "Request failed";

      return {
        error: {
          code:
            typeof payload.code === "string"
              ? payload.code
              : `HTTP_${response.status}`,
          message,
          status: response.status,
          requestId:
            typeof payload.requestId === "string" && payload.requestId
              ? payload.requestId
              : requestId,
        },
      };
    }

    return { data: payload as unknown as T };
  }

  if (!response.ok) {
    if (response.status === 401 && !normalizedPath.startsWith("/auth/")) {
      unauthorizedHandler?.();
    }
    const isProxyFailure = response.status >= 500;
    return {
      error: {
        code: isProxyFailure
          ? "BACKEND_UNREACHABLE"
          : `HTTP_${response.status}`,
        message: isProxyFailure
          ? `Cannot reach rati-backend (HTTP ${response.status}). Ensure rati-backend is running and RATI_BACKEND_URL is configured.`
          : response.statusText || "Unexpected response from server",
        status: response.status,
        requestId,
      },
    };
  }

  return { data: undefined as unknown as T };
}

export function get<T>(
  endpoint: string,
  options?: RequestOptions,
): Promise<ApiResponse<T>> {
  return request<T>(endpoint, { ...options, method: "GET" });
}

export function post<T>(
  endpoint: string,
  body?: unknown,
  options?: RequestOptions,
): Promise<ApiResponse<T>> {
  return request<T>(endpoint, {
    ...options,
    method: "POST",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export function patch<T>(
  endpoint: string,
  body: unknown,
  options?: RequestOptions,
): Promise<ApiResponse<T>> {
  return request<T>(endpoint, {
    ...options,
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function apiDelete<T>(
  endpoint: string,
  body?: unknown,
  options?: RequestOptions,
): Promise<ApiResponse<T>> {
  return request<T>(endpoint, {
    ...options,
    method: "DELETE",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}
