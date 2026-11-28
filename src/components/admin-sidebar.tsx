"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Building2,
  ClipboardList,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Package,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { AdminRole } from "@/api/types";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  href: string;
  roles: AdminRole[];
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Operations",
    items: [
      {
        title: "Control Tower",
        href: "/dashboard/overview",
        roles: ["admin", "finance"],
        icon: LayoutDashboard,
      },
      {
        title: "Brands",
        href: "/brands",
        roles: ["admin", "finance"],
        icon: Building2,
      },
      {
        title: "Orders",
        href: "/orders",
        roles: ["admin", "finance"],
        icon: Package,
      },
      {
        title: "Shipments & NDR",
        href: "/shipments",
        roles: ["admin", "finance"],
        icon: Truck,
      },
    ],
  },
  {
    label: "Finance",
    items: [
      {
        title: "Wallets & Ledger",
        href: "/wallets",
        roles: ["admin", "finance"],
        icon: Wallet,
      },
    ],
  },
  {
    label: "Platform",
    items: [
      {
        title: "Webhook Deliveries",
        href: "/webhook-deliveries",
        roles: ["admin", "finance"],
        icon: Activity,
      },
      {
        title: "Audit Log",
        href: "/audit-log",
        roles: ["admin", "finance"],
        icon: ClipboardList,
      },
      {
        title: "Admin Users",
        href: "/admin-users",
        roles: ["admin", "finance"],
        icon: Users,
      },
    ],
  },
];

export function AdminSidebar({
  mobileOpen = false,
  onCloseMobile,
}: {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}) {
  const { admin, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = React.useState(false);

  if (!admin) return null;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  const content = (
    <div className="w-64 h-full bg-sage-950 border-r border-sage-800 flex flex-col text-white">
      <div className="p-5 border-b border-sage-800 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-base font-bold tracking-tight text-white">
            Rati Super Admin
          </div>
          <div className="mt-1 text-xs text-sage-300 truncate" title={admin.email}>
            {admin.email}
          </div>
          <span className="mt-2 inline-block rounded bg-sage-800 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-sage-100">
            {admin.role}
          </span>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="md:hidden rounded p-1 text-sage-300 hover:bg-sage-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-5 overflow-y-auto">
        {NAV_GROUPS.map((group) => {
          const visible = group.items.filter((item) =>
            item.roles.includes(admin.role),
          );
          if (visible.length === 0) return null;
          return (
            <div key={group.label}>
              <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-sage-400">
                {group.label}
              </div>
              <div className="space-y-1">
                {visible.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    (item.href !== "/dashboard/overview" &&
                      pathname.startsWith(`${item.href}/`));

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onCloseMobile}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-sage-800 text-white"
                          : "text-sage-200 hover:bg-sage-900 hover:text-white",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sage-800 space-y-1">
        <Link
          href="/change-password"
          onClick={onCloseMobile}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            pathname === "/change-password"
              ? "bg-sage-800 text-white"
              : "text-sage-200 hover:bg-sage-900 hover:text-white",
          )}
        >
          <KeyRound className="h-4 w-4 shrink-0" />
          <span>Change Password</span>
        </Link>
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => void handleLogout()}
          className="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-clay-200 hover:bg-sage-900 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:block shrink-0 min-h-screen">{content}</aside>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden bg-black/50"
          onClick={onCloseMobile}
        >
          <div onClick={(e) => e.stopPropagation()} className="h-full">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
