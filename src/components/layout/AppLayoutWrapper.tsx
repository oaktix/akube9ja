"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";

interface AppLayoutWrapperProps {
  children: React.ReactNode;
}

export function AppLayoutWrapper({ children }: AppLayoutWrapperProps) {
  const pathname = usePathname();

  // Hide global Navbar and Footer on dashboard, admin, and authentication pages
  const isDashboardOrAuth =
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/admin") ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/onboarding";

  return (
    <>
      {!isDashboardOrAuth && <Navbar />}
      <main className="flex-1">{children}</main>
      {!isDashboardOrAuth && <Footer />}
    </>
  );
}

export default AppLayoutWrapper;

