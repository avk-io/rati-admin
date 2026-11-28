"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function DashboardIndexPage() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace("/dashboard/overview");
  }, [router]);

  return (
    <div className="flex items-center justify-center py-16 text-sage-600 text-sm">
      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
      Loading dashboard...
    </div>
  );
}
