"use client";

import { useEffect, useState } from "react";
import { Bell, X, ShieldCheck, CheckCircle } from "@phosphor-icons/react";
import { subscribeUserToPush } from "@/lib/pushClient";
import { useAuth } from "@/context/AuthContext";

interface PushNotificationPromptProps {
  isActive: boolean;
  onClose: () => void;
}

export function PushNotificationPrompt({ isActive, onClose }: PushNotificationPromptProps) {
  const { user } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isOpen, setIsOpen] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
      if (Notification.permission === "granted") {
        setIsOpen(false);
        // Ensure subscription is synced with Supabase for the current user
        if (user?.id) {
          subscribeUserToPush({
            userId: user.id,
            email: user.email,
            role: user.role,
          }).catch((e) => console.warn("Background push sync warning:", e));
        }
        return;
      }
    }

    if (isActive) {
      setIsOpen(true);
    }
  }, [isActive]);

  const handleRequestPermission = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      try {
        setIsSubscribing(true);
        const result = await Notification.requestPermission();
        setPermission(result);
        if (result === "granted") {
          // Subscribe to push via PushManager and VAPID key
          await subscribeUserToPush({
            userId: user?.id,
            email: user?.email,
            role: user?.role,
          });
          setIsOpen(false);
          onClose();
          return;
        }
      } catch (err) {
        console.error("Error requesting push notification permission:", err);
      } finally {
        setIsSubscribing(false);
      }
    }
    setIsOpen(false);
    onClose();
  };

  const handleDismiss = () => {
    setIsOpen(false);
    onClose();
  };

  // If notifications already granted, do not show
  if (!isOpen || permission === "granted") return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Push Notifications Request"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-[9990] animate-in fade-in slide-in-from-bottom-6 duration-300"
    >
      <div className="relative overflow-hidden rounded-[22px] border-2 border-brand-500/30 bg-white/95 backdrop-blur-xl p-5 sm:p-6 shadow-[0_20px_50px_-10px_rgba(250,109,16,0.3)] space-y-4">
        {/* Close Button */}
        <button
          onClick={handleDismiss}
          aria-label="Close notification prompt"
          className="absolute top-4 right-4 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
        >
          <X weight="bold" className="h-4 w-4" />
        </button>

        {/* Bell Icon & Title */}
        <div className="flex items-start gap-3.5 pr-6">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 border border-brand-200 shadow-sm">
            <Bell weight="fill" className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-stone-900 leading-tight">
              Enable Push Notifications
            </h3>
            <p className="text-xs text-stone-600 mt-1 leading-relaxed">
              Don&apos;t miss vital alerts! Get instant notifications when buyers make offers, payments are deposited into escrow, and collection OTPs are issued.
            </p>
          </div>
        </div>

        {/* Security Assurance */}
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-[11px] text-stone-500 flex items-center gap-2">
          <ShieldCheck weight="fill" className="h-4 w-4 text-brand-700 shrink-0" />
          <span>Zero spam. Only transactional alerts for your active listings &amp; purchases.</span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={handleRequestPermission}
            disabled={isSubscribing}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3 px-4 text-xs font-bold text-white shadow-md hover:bg-brand-800 transition-colors disabled:opacity-60"
          >
            <Bell weight="bold" className="h-4 w-4" />
            <span>{isSubscribing ? "Enabling Alerts..." : "Allow Push Alerts"}</span>
          </button>
          <button
            onClick={handleDismiss}
            className="rounded-xl border border-stone-200 bg-stone-50 py-3 px-4 text-xs font-bold text-stone-700 hover:bg-stone-100 transition-colors"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}


