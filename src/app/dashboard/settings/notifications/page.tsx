"use client";

import { useEffect, useState } from "react";
import {
  DeviceMobile,
  WhatsappLogo,
  EnvelopeSimple,
  CheckCircle,
  WarningCircle,
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { updateLiveProfile } from "@/lib/supabase/data";
import { NotificationPreferences } from "@/lib/users";

const CHANNELS = [
  {
    key: "push",
    icon: DeviceMobile,
    title: "Push Notifications",
    description: "Real-time browser notifications for offers, counter-offers, and order updates.",
  },
  {
    key: "whatsapp",
    icon: WhatsappLogo,
    title: "WhatsApp Alerts",
    description:
      "Messages about offers, escrow deposits, and payouts. Verification and collection codes are always sent.",
  },
  {
    key: "email",
    icon: EnvelopeSimple,
    title: "Email Alerts",
    description: "Emails about new offers, higher bids, and sold items, sent to your registered email.",
  },
] as const;

export default function NotificationsSettingsPage() {
  const { user, updateProfile } = useAuth();
  const { push = true, whatsapp = true, email = true } = user?.notifications ?? {};

  const [prefs, setPrefs] = useState<NotificationPreferences>({ push, whatsapp, email });
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  // The cached profile may be older than the server's, which arrives after the first paint
  useEffect(() => {
    setPrefs({ push, whatsapp, email });
  }, [push, whatsapp, email]);

  const handleSave = async () => {
    if (!user?.id) return;
    setError("");
    setSaveStatus("saving");
    const result = await updateLiveProfile(user.id, { notifications: prefs });
    if (!result.success) {
      setSaveStatus("idle");
      setError(result.error || "Could not save your preferences. Please try again.");
      return;
    }
    updateProfile({ notifications: prefs });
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
          Control how you receive alerts about offers, escrow deposits, and payouts
        </p>
      </div>

      <div className="space-y-6 divide-y divide-stone-100">
        {CHANNELS.map(({ key, icon: Icon, title, description }) => (
          <div key={key} className="flex items-center justify-between pt-5 first:pt-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-700">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-stone-900">{title}</div>
                <p className="text-[11px] text-stone-500 max-w-md">{description}</p>
              </div>
            </div>
            <label className="relative inline-flex shrink-0 items-center cursor-pointer">
              <input
                type="checkbox"
                aria-label={title}
                checked={prefs[key]}
                onChange={(e) => setPrefs((prev) => ({ ...prev, [key]: e.target.checked }))}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-700"></div>
            </label>
          </div>
        ))}
      </div>

      {saveStatus === "saved" && (
        <div className="flex items-center gap-2 rounded-[12px] bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium">
          <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
          <span>Notification preferences updated</span>
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-[12px] bg-rose-50 p-3 text-xs text-rose-800 border border-rose-200 font-medium">
          <WarningCircle weight="fill" className="h-4 w-4 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <div className="pt-4 border-t border-stone-200 flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={saveStatus === "saving"}
          className="rounded-full bg-brand-500 px-6 py-2.5 text-xs font-medium text-white hover:bg-brand-600 shadow-xs transition-all active:scale-[0.96] disabled:opacity-50"
        >
          {saveStatus === "saving" ? "Saving..." : "Save Preferences"}
        </button>
      </div>
    </div>
  );
}
