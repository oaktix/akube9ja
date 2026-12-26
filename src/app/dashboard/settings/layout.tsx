"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useAuth } from "@/context/AuthContext";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { User, Key, Bell, ArrowLeft } from "@phosphor-icons/react";

const SETTINGS_NAV = [
  {
    href: "/dashboard/settings/profile",
    label: "Profile & Identity",
    description: "Personal details, address, and NIN verification",
    icon: User,
  },
  {
    href: "/dashboard/settings/security",
    label: "Security & PIN",
    description: "Password, 4-digit Wallet PIN, and session security",
    icon: Key,
  },
  {
    href: "/dashboard/settings/notifications",
    label: "Notifications",
    description: "Push, WhatsApp and email alerts",
    icon: Bell,
  },
];

// Admins have no profile to trade with and no wallet
const ADMIN_SETTINGS_NAV = SETTINGS_NAV.slice(1).map((item) =>
  item.href.endsWith("/security")
    ? { ...item, label: "Password", description: "Change your admin password" }
    : item
);

let lastSettingsTabIndex: number | null = null;

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { isAdmin } = useAuth();
  const settingsNav = isAdmin ? ADMIN_SETTINGS_NAV : SETTINGS_NAV;
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const activeIndex = settingsNav.findIndex((item) =>
    pathname.startsWith(item.href)
  );

  useEffect(() => {
    const navEl = navRef.current;
    const indicatorEl = indicatorRef.current;
    if (!navEl || !indicatorEl) return;

    const getBox = (index: number) => {
      const el = itemRefs.current[index];
      if (!el) return null;
      const navRect = navEl.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      return {
        x: elRect.left - navRect.left,
        y: elRect.top - navRect.top,
        width: elRect.width,
        height: elRect.height,
      };
    };

    if (activeIndex === -1) {
      gsap.set(indicatorEl, { opacity: 0 });
      return;
    }

    const toBox = getBox(activeIndex);
    if (!toBox) return;

    const fromIndex =
      lastSettingsTabIndex !== null &&
      lastSettingsTabIndex !== activeIndex &&
      lastSettingsTabIndex >= 0
        ? lastSettingsTabIndex
        : null;
    const fromBox = fromIndex !== null ? getBox(fromIndex) : null;

    const ctx = gsap.context(() => {
      if (fromBox) {
        gsap.fromTo(
          indicatorEl,
          {
            x: fromBox.x,
            y: fromBox.y,
            width: fromBox.width,
            height: fromBox.height,
            opacity: 1,
          },
          {
            x: toBox.x,
            y: toBox.y,
            width: toBox.width,
            height: toBox.height,
            duration: 0.42,
            ease: "back.out(1.25)",
          }
        );
      } else {
        gsap.set(indicatorEl, {
          x: toBox.x,
          y: toBox.y,
          width: toBox.width,
          height: toBox.height,
          opacity: 1,
        });
      }
    }, navEl);

    lastSettingsTabIndex = activeIndex;

    const handleResize = () => {
      const updated = getBox(activeIndex);
      if (updated && indicatorRef.current) {
        gsap.set(indicatorRef.current, updated);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      ctx.revert();
    };
  }, [activeIndex]);

  return (
    <DashboardLayout
      title="Account Settings"
      subtitle={isAdmin ? "Manage your admin password and alerts" : "Manage your personal profile, transaction security, and communication alerts"}
      isAdmin={isAdmin}
      showRightRail={false}
    >
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        {/* Navigation Breadcrumb / Header */}
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <Link
            href={isAdmin ? "/admin" : "/dashboard"}
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-600 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>

        {/* Settings Section Tabs with Fluid Sliding Active Highlight */}
        <nav
          ref={navRef}
          aria-label="Settings sections"
          className="relative grid grid-cols-1 sm:grid-cols-3 gap-2.5"
        >
          {/* Sliding active card backdrop */}
          <div
            ref={indicatorRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 rounded-2xl bg-brand-50/80 border border-brand-300 shadow-xs opacity-0 z-0"
          />

          {settingsNav.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeIndex;
            return (
              <Link
                key={item.href}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                href={item.href}
                onClick={() => {
                  if (activeIndex !== -1) {
                    lastSettingsTabIndex = activeIndex;
                  }
                }}
                className={`relative z-10 flex items-center gap-3 p-3.5 rounded-2xl border transition-colors active:scale-[0.98] ${
                  isActive
                    ? "border-transparent text-brand-900"
                    : "bg-white/90 border-stone-200 text-stone-600 hover:border-stone-300 hover:bg-stone-50/60"
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${
                    isActive
                      ? "bg-brand-600 text-white scale-105 shadow-xs"
                      : "bg-stone-100 text-stone-500 scale-100"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs transition-colors ${
                      isActive ? "font-semibold text-brand-950" : "font-medium text-stone-900"
                    }`}
                  >
                    {item.label}
                  </div>
                  <div className="text-[11px] text-stone-400 truncate">
                    {item.description}
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Content Area */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-8 shadow-xs">
          {children}
        </div>
      </div>
    </DashboardLayout>
  );
}

