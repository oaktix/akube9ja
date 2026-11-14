"use client";

import { useState } from "react";
import {
  DeviceMobile,
  Bell,
  EnvelopeSimple,
  CheckCircle,
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { updateLiveProfile } from "@/lib/supabase/data";

export default function NotificationsSettingsPage() {
  const { user, updateProfile } = useAuth();

  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(user?.notificationsEnabled ?? true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved">("idle");

  const handleSave = async () => {
    updateProfile({ notificationsEnabled: emailEnabled });
    if (user?.id) {
      try {
        await updateLiveProfile(user.id, { notificationsEnabled: emailEnabled });
      } catch (e) {
        console.error("Failed to sync notification settings:", e);
      }
    }
    setSaveStatus("saved");
    setTimeout(() => setSaveStatus("idle"), 2500);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Notification Preferences
        </h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Control how you receive alerts about offers, escrow deposits, and OTP handshakes
        </p>
      </div>

      <div className="space-y-6 divide-y divide-stone-100">
        {/* Push Notifications */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-700">
              <DeviceMobile className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-stone-900">
                Push Notifications
              </div>
              <p className="text-[11px] text-stone-500 max-w-md">
                Real-time browser notifications for incoming inspection chats, buyer offers, and status updates.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={pushEnabled}
              onChange={(e) => setPushEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-700"></div>
          </label>
        </div>

        {/* SMS Transaction Alerts */}
        <div className="flex items-center justify-between pt-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-700">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-stone-900">
                SMS Transaction Alerts
              </div>
              <p className="text-[11px] text-stone-500 max-w-md">
                Direct SMS delivery when a buyer funds escrow for your item, or when your 6-digit collection OTP is ready.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={smsEnabled}
              onChange={(e) => setSmsEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-700"></div>
          </label>
        </div>

        {/* Email Statements */}
        <div className="flex items-center justify-between pt-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-700">
              <EnvelopeSimple className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-stone-900">
                Email Receipts & Ledger Summaries
              </div>
              <p className="text-[11px] text-stone-500 max-w-md">
                Receive escrow deposit receipts and payout confirmation summaries sent to your registered email.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-700"></div>
          </label>
        </div>
      </div>

      {saveStatus === "saved" && (
        <div className="flex items-center gap-2 rounded-[12px] bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium">
          <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
          <span>Notification preferences updated</span>
        </div>
      )}

      <div className="pt-4 border-t border-stone-200 flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          className="rounded-full bg-brand-500 px-6 py-2.5 text-xs font-medium text-white hover:bg-brand-600 shadow-xs transition-all active:scale-[0.96]"
        >
          Save Preferences
        </button>
      </div>
    </div>
  );
}


