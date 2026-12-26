"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { useAuth } from "@/context/AuthContext";
import { RequiredProfilePicture } from "@/components/ui/RequiredProfilePicture";
import { PageTransition } from "@/components/ui/PageTransition";

interface AppLayoutWrapperProps {
  children: React.ReactNode;
}

export function AppLayoutWrapper({ children }: AppLayoutWrapperProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  // Hide global Navbar and Footer on dashboard, admin, and authentication pages
  const isDashboardOrAuth =
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/admin") ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/onboarding";

  // Only show the required-profile-picture popup for authenticated users
  // without an avatar, and not on auth/onboarding pages.
  const shouldShowAvatarPopup = Boolean(user && !user.avatar && !isDashboardOrAuth);

  return (
    <>
      {!isDashboardOrAuth && <Navbar />}
      <main className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      {!isDashboardOrAuth && <Footer />}
      {shouldShowAvatarPopup && (
        <RequiredProfilePicture onComplete={() => {}} />
      )}
    </>
  );
}

export default AppLayoutWrapper;

