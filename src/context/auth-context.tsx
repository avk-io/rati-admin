"use client";

import * as React from "react";
import {
  fetchCurrentAdmin,
  loginAdmin,
  logoutAdmin,
} from "@/api/auth";
import { setUnauthorizedHandler } from "@/api/client";
import type { LoginResponse, PublicAdmin } from "@/api/types";

interface AuthContextValue {
  admin: PublicAdmin | null;
  isLoading: boolean;
  backendError: string | null;
  login: (email: string, password: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<PublicAdmin | null>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(
  undefined,
);

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = React.useState<PublicAdmin | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [backendError, setBackendError] = React.useState<string | null>(null);

  const refreshMe = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const me = await fetchCurrentAdmin();
      setAdmin(me.admin);
      setBackendError(me.error ? me.error.message : null);
      return me.admin;
    } catch {
      setAdmin(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    setUnauthorizedHandler(() => {
      setAdmin(null);
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    fetchCurrentAdmin()
      .then((me) => {
        if (cancelled) return;
        setAdmin(me.admin);
        setBackendError(me.error ? me.error.message : null);
      })
      .catch(() => {
        if (cancelled) return;
        setAdmin(null);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = React.useCallback(async (email: string, password: string) => {
    const res = await loginAdmin(email, password);
    setAdmin(res.admin);
    setBackendError(null);
    setIsLoading(false);
    return res;
  }, []);

  const logout = React.useCallback(async () => {
    try {
      await logoutAdmin();
    } finally {
      setAdmin(null);
    }
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      admin,
      isLoading,
      backendError,
      login,
      logout,
      refreshMe,
    }),
    [admin, isLoading, backendError, login, logout, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
