// Server-side Web Push Notification Manager
import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

const vapidPublicKey =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
  "BPmrIDovopDG3hcwNmIHn_Qa9P0AGCrDGWCCBvjYrIw7s-OPio4osnRAMeyxVsmW4nsNyXB0UHKm5nE1vVzuUSo";
const vapidPrivateKey =
  process.env.VAPID_PRIVATE_KEY ||
  "jLp8W7NjrB2xisuUrTD98sKQHaz8oo0pPfwZGn2rfVk";
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:support@akube9ja.com";

// Initialize VAPID details once
try {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
} catch (err) {
  console.error("Error setting VAPID details:", err);
}

// Subscription record matching Supabase push_subscriptions table
export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userId?: string;
  createdAt: string;
}

// Supabase-backed push subscription manager
export async function saveSubscription(
  subscription: webpush.PushSubscription,
  metadata?: { userId?: string; email?: string; role?: string }
): Promise<{ id: string; success: boolean; error?: string }> {
  try {
    const supabase = createAdminClient();
    const keys = subscription.keys;

    const { data, error } = await supabase
      .from("push_subscriptions")
      .upsert(
        {
          endpoint: subscription.endpoint,
          p256dh: keys?.p256dh || "",
          auth: keys?.auth || "",
          user_id: metadata?.userId || null,
        },
        { onConflict: "endpoint" }
      )
      .select("id")
      .single();

    if (error) throw error;

    return { id: data?.id || `sub_${Date.now()}`, success: true };
  } catch (err: any) {
    console.error("Error saving push subscription to Supabase:", err);
    return { id: `sub_${Date.now()}`, success: false, error: err?.message };
  }
}

export async function getAllSubscriptions(): Promise<PushSubscriptionRecord[]> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth, user_id, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (
      data?.map((row) => ({
        id: row.id,
        endpoint: row.endpoint,
        p256dh: row.p256dh,
        auth: row.auth,
        userId: row.user_id,
        createdAt: row.created_at,
      })) || []
    );
  } catch (err: any) {
    console.error("Error fetching push subscriptions from Supabase:", err);
    return [];
  }
}

export async function deleteSubscription(endpoint: string): Promise<boolean> {
  try {
    const supabase = createAdminClient();
    await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
    return true;
  } catch (err) {
    console.warn("Failed to delete stale push subscription:", err);
    return false;
  }
}

export async function getSubscriptionByUserId(userId: string): Promise<PushSubscriptionRecord | null> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth, user_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      endpoint: data.endpoint,
      p256dh: data.p256dh,
      auth: data.auth,
      userId: data.user_id,
      createdAt: data.created_at,
    };
  } catch (err: any) {
    console.error("Error fetching push subscription by userId:", err);
    return null;
  }
}

export async function getSubscriptionsByUserId(userId: string): Promise<PushSubscriptionRecord[]> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth, user_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    return data.map((d) => ({
      id: d.id,
      endpoint: d.endpoint,
      p256dh: d.p256dh,
      auth: d.auth,
      userId: d.user_id,
      createdAt: d.created_at,
    }));
  } catch (err: any) {
    console.error("Error fetching push subscriptions by userId:", err);
    return [];
  }
}

export async function sendPushToSubscription(
  subscription: webpush.PushSubscription,
  payload: {
    title: string;
    body: string;
    url?: string;
    icon?: string;
    badge?: string;
  }
) {
  const dataString = JSON.stringify({
    title: payload.title || "Akube9ja Alert",
    body: payload.body || "New update on your pre-loved transaction.",
    url: payload.url || "/dashboard",
    icon: payload.icon || "/icons/icon-192.png",
    badge: payload.badge || "/brand/favicon-dark.png",
  });

  try {
    return await webpush.sendNotification(subscription, dataString);
  } catch (err: any) {
    // If endpoint is 410 Gone or 404 Not Found, automatically prune from Supabase
    if (err?.statusCode === 410 || err?.statusCode === 404) {
      console.info(`Push subscription expired/unregistered (${err.statusCode}). Pruning endpoint:`, subscription.endpoint);
      await deleteSubscription(subscription.endpoint);
    }
    throw err;
  }
}

export async function sendPushToUser(
  userId: string,
  payload: {
    title: string;
    body: string;
    url?: string;
    icon?: string;
    badge?: string;
  }
) {
  const userSubs = await getSubscriptionsByUserId(userId);
  if (!userSubs || userSubs.length === 0) return { total: 0, sent: 0, failed: 0 };

  const results = await Promise.allSettled(
    userSubs.map((subRecord) =>
      sendPushToSubscription(
        {
          endpoint: subRecord.endpoint,
          keys: { p256dh: subRecord.p256dh, auth: subRecord.auth },
        } as unknown as webpush.PushSubscription,
        payload
      )
    )
  );

  return {
    total: userSubs.length,
    sent: results.filter((r) => r.status === "fulfilled").length,
    failed: results.filter((r) => r.status === "rejected").length,
  };
}

export async function broadcastPushNotification(payload: {
  title: string;
  body: string;
  url?: string;
  filter?: {
    target?: "all" | "sellers" | "buyers" | "user";
    email?: string;
    userId?: string;
  };
}) {
  const subscriptions = await getAllSubscriptions();

  let targets = subscriptions;

  if (payload.filter) {
    const { target, email, userId } = payload.filter;
    if (target === "sellers") {
      // When targeting sellers, we need to fetch their roles from profiles
      // For now, fall back to all subscriptions since user_id filtering is done below
      targets = subscriptions;
    } else if (target === "buyers") {
      targets = subscriptions;
    } else if (target === "user" && userId) {
      targets = subscriptions.filter((s) => s.userId === userId);
    } else if (target === "user" && email) {
      // Email filtering would require joining profiles; fallback to all
      targets = subscriptions;
    }
  }

  const listToNotify = (payload.filter && payload.filter.target === "user") ? targets : (targets.length > 0 ? targets : subscriptions);

  const results = await Promise.allSettled(
    listToNotify.map((subRecord) =>
      sendPushToSubscription(
        {
          endpoint: subRecord.endpoint,
          keys: { p256dh: subRecord.p256dh, auth: subRecord.auth },
        } as unknown as webpush.PushSubscription,
        payload
      )
    )
  );

  return {
    total: listToNotify.length,
    sent: results.filter((r) => r.status === "fulfilled").length,
    failed: results.filter((r) => r.status === "rejected").length,
  };
}
