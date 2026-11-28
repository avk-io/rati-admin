"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Menu } from "lucide-react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { useAuth } from "@/context/auth-context";

const PUBLIC_PATHS = new Set(["/login"]);

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { admin, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  const isPublic = PUBLIC_PATHS.has(pathname);
  const isChangePassword = pathname === "/change-password";

  React.useEffect(() => {
    if (isLoading) return;

    if (!admin && !isPublic) {
      router.replace("/login");
      return;
    }

    if (admin && admin.mustChangePassword && !isChangePassword) {
      router.replace("/change-password");
      return;
    }

    if (admin && !admin.mustChangePassword && isPublic) {
      router.replace("/dashboard/overview");
    }
  }, [admin, isLoading, isPublic, isChangePassword, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-sage-50 text-sage-700">
        <div className="flex items-center gap-3 text-sm font-medium">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Checking admin session...</span>
        </div>
      </div>
    );
  }

  if (isPublic) {
    if (admin) return null;
    return <div className="min-h-screen w-full">{children}</div>;
  }

  if (!admin) {
    return null;
  }

  if (admin.mustChangePassword && !isChangePassword) {
    return null;
  }

  if (isChangePassword && admin.mustChangePassword) {
    return <div className="min-h-screen w-full">{children}</div>;
  }

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-sage-50">
      <header className="md:hidden flex items-center justify-between bg-sage-950 text-white px-4 py-3 border-b border-sage-800">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation"
          className="rounded p-1.5 text-sage-200 hover:bg-sage-800 hover:text-white"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-sm font-bold tracking-tight">Rati Super Admin</span>
        <span className="rounded bg-sage-800 px-2 py-0.5 text-[10px] font-medium uppercase">
          {admin.role}
        </span>
      </header>

      <AdminSidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 overflow-auto">
        <React.Suspense
          fallback={
            <div className="flex items-center justify-center py-16 text-sage-600 text-sm">
              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
              Loading...
            </div>
          }
        >
          {children}
        </React.Suspense>
      </main>
    </div>
  );
}
