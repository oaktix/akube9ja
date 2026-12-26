// Client-side Web Push Notification Utility

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeUserToPush(
  metadata?: { userId?: string; email?: string; role?: string }
): Promise<{ success: boolean; subscription?: PushSubscription; error?: string }> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { success: false, error: "Push notifications are not supported on this browser." };
  }

  try {
    let registration = await navigator.serviceWorker.getRegistration();
    if (!registration) {
      registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    }
    await navigator.serviceWorker.ready;
    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) return { success: false, error: "Push notifications are not configured." };
    const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);

    let subscription = await registration.pushManager.getSubscription();

    // A subscription made with an older VAPID key can no longer receive messages
    const currentKey = subscription?.options.applicationServerKey;
    if (subscription && currentKey) {
      const bytes = new Uint8Array(currentKey);
      const sameKey = bytes.length === convertedVapidKey.length && bytes.every((b, i) => b === convertedVapidKey[i]);
      if (!sameKey) {
        await subscription.unsubscribe();
        subscription = null;
      }
    }
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey as BufferSource,
      });
    }

    // Send subscription to server with metadata
    const body: any = { subscription };
    if (metadata?.userId) body.userId = metadata.userId;
    if (metadata?.email) body.email = metadata.email;
    if (metadata?.role) body.role = metadata.role;

    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || "Subscription failed");
    }

    return { success: true, subscription };
  } catch (err: any) {
    console.error("Failed to subscribe user to push notifications:", err);
    return { success: false, error: err?.message || "Subscription failed" };
  }
}
