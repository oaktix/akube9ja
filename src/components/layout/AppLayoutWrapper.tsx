"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { useAuth } from "@/context/AuthContext";
import { RequiredProfilePicture } from "@/components/ui/RequiredProfilePicture";
import { PageTransition } from "@/components/ui/PageTransition";

/** Where to send an admin who opens a member-only page, or null if the page is fine for them. */
function adminRedirect(pathname: string): string | null {
  if (pathname.startsWith("/dashboard/settings")) {
    const allowed = ["/dashboard/settings/security", "/dashboard/settings/notifications"];
    return allowed.includes(pathname) ? null : "/dashboard/settings/security";
  }
  const memberOnly = ["/dashboard", "/checkout", "/collection", "/onboarding"];
  return memberOnly.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ? "/admin" : null;
}

interface AppLayoutWrapperProps {
  children: React.ReactNode;
}

export function AppLayoutWrapper({ children }: AppLayoutWrapperProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  const redirectTo = isMounted && isAdmin ? adminRedirect(pathname || "/") : null;
  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  // Hide global Navbar and Footer on dashboard, admin, and authentication pages
  const isDashboardOrAuth =
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/admin") ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/onboarding";

  // Only show the required-profile-picture popup for authenticated users
  // without an avatar, and not on auth/onboarding pages.
  const shouldShowAvatarPopup = Boolean(user && !isAdmin && !user.avatar && !isDashboardOrAuth);

  return (
    <>
      {!isDashboardOrAuth && <Navbar />}
      <main className="flex-1">
        {!redirectTo && <PageTransition>{children}</PageTransition>}
      </main>
      {!isDashboardOrAuth && <Footer />}
      {shouldShowAvatarPopup && (
        <RequiredProfilePicture onComplete={() => {}} />
      )}
    </>
  );
}

export default AppLayoutWrapper;

