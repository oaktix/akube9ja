"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
    description: "SMS transaction alerts and email preferences",
    icon: Bell,
  },
];

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <DashboardLayout
      title="Account Settings"
      subtitle="Manage your personal profile, transaction security, and communication alerts"
      showRightRail={false}
    >
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        {/* Navigation Breadcrumb / Header */}
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-600 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>

        {/* Dedicated Page Navigation Tabs (Desktop & Mobile Links, NOT a sliding modal or bar) */}
        <nav aria-label="Settings sections" className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {SETTINGS_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all ${
                  isActive
                    ? "bg-brand-50/70 border-brand-300 text-brand-900 shadow-xs"
                    : "bg-white border-stone-200 text-stone-600 hover:border-stone-300 hover:bg-stone-50/60"
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    isActive
                      ? "bg-brand-600 text-white"
                      : "bg-stone-100 text-stone-500"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs ${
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

