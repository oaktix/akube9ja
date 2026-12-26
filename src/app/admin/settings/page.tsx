"use client";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import SecuritySettingsPage from "@/app/dashboard/settings/security/page";
import NotificationsSettingsPage from "@/app/dashboard/settings/notifications/page";

const CARD = "rounded-2xl border border-stone-200 bg-white p-5 sm:p-8 shadow-xs";

/** Admin password and alerts. The shared security page hides its wallet and identity sections for admins. */
export default function AdminSettingsPage() {
  return (
    <DashboardLayout
      title="Admin Settings"
      subtitle="Manage your admin password and alerts"
      isAdmin={true}
      showRightRail={false}
    >
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div className={CARD}>
          <SecuritySettingsPage />
        </div>
        <div id="alerts" className={CARD}>
          <NotificationsSettingsPage />
        </div>
      </div>
    </DashboardLayout>
  );
}
