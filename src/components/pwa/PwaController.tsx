"use client";

import { useState } from "react";
import { PwaSplashScreen } from "./PwaSplashScreen";
import { PwaInstallPrompt } from "./PwaInstallPrompt";
import { PushNotificationPrompt } from "./PushNotificationPrompt";

export function PwaController() {
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);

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

