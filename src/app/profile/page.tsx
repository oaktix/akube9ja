"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardPageSkeleton } from "@/components/ui/Skeleton";

export default function ProfileRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/settings/profile");
  }, [router]);

  return <DashboardPageSkeleton />;
}
