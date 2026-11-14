"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardPageSkeleton } from "@/components/ui/Skeleton";

export default function SettingsIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/settings/profile");
  }, [router]);

  return <DashboardPageSkeleton />;
}

