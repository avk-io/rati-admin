"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { login, backendError, refreshMe } = useAuth();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await login(email.trim(), password);
      if (res.mustChangePassword) {
        router.replace("/change-password");
      } else {
        router.replace("/dashboard/overview");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Invalid email or password. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-sage-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-xl p-8 shadow-lg border border-sage-200 max-w-md w-full">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-11 w-11 rounded-lg bg-sage-950 text-white flex items-center justify-center mb-3">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-sage-950">Rati Super Admin</h1>
          <p className="text-sm text-sage-500 mt-1">
            Sign in with your administrator credentials
          </p>
        </div>

        {backendError && !errorMessage && (
          <Alert variant="warning" className="mb-5">
            <div className="flex items-center justify-between gap-3">
              <span>{backendError}</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void refreshMe()}
              >
                Retry
              </Button>
            </div>
          </Alert>
        )}

        {errorMessage && (
          <Alert variant="error" className="mb-5">
            {errorMessage}
          </Alert>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-sage-700 mb-1"
            >
              Email
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="admin@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-sage-700 mb-1"
            >
              Password
            </label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </div>
    </div>
  );
}
