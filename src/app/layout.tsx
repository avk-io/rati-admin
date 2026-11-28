import * as React from "react";
import type { Metadata } from "next";
import "./globals.css";
import { AdminShell } from "@/components/admin-shell";
import { AuthProvider } from "@/context/auth-context";

export const metadata: Metadata = {
  title: "Rati Super Admin",
  description: "Rati platform administration dashboard",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-sage-50 text-sage-950 antialiased">
        <AuthProvider>
          <React.Suspense
            fallback={
              <div className="min-h-screen w-full flex items-center justify-center bg-sage-50 text-sage-700 text-sm">
                Loading Rati Super Admin...
              </div>
            }
          >
            <AdminShell>{children}</AdminShell>
          </React.Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
