import { get, post, type ApiError } from "./client";
import type { LoginResponse, MeResponse, PublicAdmin } from "./types";

export interface FetchCurrentAdminResult {
  admin: PublicAdmin | null;
  error?: ApiError;
}

export async function loginAdmin(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const result = await post<LoginResponse>("/auth/login", { email, password });
  if (result.error || !result.data) {
    throw new Error(result.error?.message || "Invalid email or password");
  }
  return result.data;
}

export async function logoutAdmin(): Promise<void> {
  await post<{ loggedOut: boolean }>("/auth/logout", {});
}

export async function fetchCurrentAdmin(): Promise<FetchCurrentAdminResult> {
  const result = await get<MeResponse>("/auth/me");
  if (result.error) {
    if (result.error.status === 401 || result.error.status === 403) {
      return { admin: null };
    }
    return { admin: null, error: result.error };
  }
  return { admin: result.data?.admin ?? null };
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const result = await post<{ changed: boolean }>("/auth/change-password", {
    currentPassword,
    newPassword,
  });
  if (result.error) {
    throw new Error(result.error.message);
  }
}
