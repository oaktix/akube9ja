"use client";

import { useEffect, useRef } from "react";
import { subscribeUserToPush } from "@/lib/pushClient";
import { SeededAccount } from "@/lib/users";

/**
 * usePushSync ensures that whenever an authenticated user is active
 * and notification permission is granted, their push subscription
 * is reliably saved and linked to their user_id in the Supabase push_subscriptions table.
 */
export function usePushSync(user: SeededAccount | null) {
  const lastSyncedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
      return;
    }

    // Only sync if permission is granted and we have a valid authenticated user
    if (Notification.permission !== "granted" || !user?.id) {
      return;
    }

    // Prevent redundant sync calls within the same session for the same user
    if (lastSyncedUserRef.current === user.id) {
      return;
    }

    const syncSubscription = async () => {
      try {
        const result = await subscribeUserToPush({
          userId: user.id,
          email: user.email,
          role: user.role,
        });
        if (result.success) {
          lastSyncedUserRef.current = user.id;
        }
      } catch (err) {
        console.warn("Background push subscription sync to Supabase failed:", err);
      }
    };

    // Ensure service worker is registered and active before running sync
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => syncSubscription())
      .catch((err) => {
        console.warn("ServiceWorker registration or push sync failed:", err);
      });
  }, [user?.id, user?.email, user?.role]);
}
