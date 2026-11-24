"use client";

import { useState, useEffect } from "react";
import { PwaSplashScreen } from "./PwaSplashScreen";
import { PwaInstallPrompt } from "./PwaInstallPrompt";
import { PushNotificationPrompt } from "./PushNotificationPrompt";
import { playNotificationSound } from "@/lib/sound";

export function PwaController() {
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      // Register service worker immediately on app mount
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((err) => {
        console.warn("ServiceWorker registration error in PwaController:", err);
      });

      const handler = (event: MessageEvent) => {
        if (event.data?.type === "PUSH_NOTIFICATION_RECEIVED") {
          playNotificationSound();
        }
      };
      navigator.serviceWorker.addEventListener("message", handler);
      return () => navigator.serviceWorker.removeEventListener("message", handler);
    }
  }, []);

  return (
    <>
      {/* 1. Full-screen Splash on orange bg when in PWA */}
      <PwaSplashScreen />

      {/* 2. Install prompt for non-PWA users (Android + iOS step-by-step) */}
      <PwaInstallPrompt
        onDismiss={() => {
          // Immediately after install prompt is closed, prompt for notifications!
          setShowNotificationPrompt(true);
        }}
      />

      {/* 3. Push notifications prompt (comes immediately after install prompt or persistent on reload) */}
      <PushNotificationPrompt
        isActive={showNotificationPrompt}
        onClose={() => setShowNotificationPrompt(false)}
      />
    </>
  );
}

