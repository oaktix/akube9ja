// Server-side Web Push Notification Manager
import * as webpush from "web-push";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "BPmrIDovopDG3hcwNmIHn_Qa9P0AGCrDGWCCBvjYrIw7s-OPio4osnRAMeyxVsmW4nsNyXB0UHKm5nE1vVzuUSo";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || "jLp8W7NjrB2xisuUrTD98sKQHaz8oo0pPfwZGn2rfVk";
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:support@akube9ja.com";

// Initialize VAPID details once
try {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
} catch (err) {
  console.error("Error setting VAPID details:", err);
}

// In-memory subscription store (for demonstration and local persistence)
export interface PushSubscriptionRecord {
  id: string;
  subscription: webpush.PushSubscription;
  createdAt: string;
}

// Global declaration to prevent clearing on hot module reload in Next.js development
declare global {
  var __pushSubscriptions: PushSubscriptionRecord[] | undefined;
}

const subscriptions: PushSubscriptionRecord[] = global.__pushSubscriptions || [];
global.__pushSubscriptions = subscriptions;

export function saveSubscription(subscription: webpush.PushSubscription): PushSubscriptionRecord {
  const existing = subscriptions.find(s => s.subscription.endpoint === subscription.endpoint);
  if (existing) {
    existing.subscription = subscription;
    return existing;
  }
  const record: PushSubscriptionRecord = {
    id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    subscription,
    createdAt: new Date().toISOString(),
  };
  subscriptions.push(record);
  return record;
}

export function getAllSubscriptions(): PushSubscriptionRecord[] {
  return [...subscriptions];
}

export async function sendPushToSubscription(
  subscription: webpush.PushSubscription,
  payload: { title: string; body: string; url?: string; icon?: string; badge?: string }
) {
  const dataString = JSON.stringify({
    title: payload.title || "Akube9ja Alert",
    body: payload.body || "New update on your pre-loved transaction.",
    url: payload.url || "/dashboard",
    icon: payload.icon || "/icons/icon-192.png",
    badge: payload.badge || "/brand/favicon-dark.png",
  });

  return webpush.sendNotification(subscription, dataString);
}

export async function broadcastPushNotification(payload: {
  title: string;
  body: string;
  url?: string;
}) {
  const results = await Promise.allSettled(
    subscriptions.map((subRecord) => sendPushToSubscription(subRecord.subscription, payload))
  );

  return {
    total: subscriptions.length,
    sent: results.filter((r) => r.status === "fulfilled").length,
    failed: results.filter((r) => r.status === "rejected").length,
  };
}

