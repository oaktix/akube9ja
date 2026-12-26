// Server-side Web Push Notification Manager
import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { getOptedOutUserIds, wantsNotification } from "@/lib/notificationPrefs";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || "";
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
  role?: string;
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
          role: metadata?.role || null,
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
      .select("id, endpoint, p256dh, auth, user_id, role, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (
      data?.map((row) => ({
        id: row.id,
        endpoint: row.endpoint,
        p256dh: row.p256dh,
        auth: row.auth,
        userId: row.user_id,
        role: row.role || undefined,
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
      .select("id, endpoint, p256dh, auth, user_id, role, created_at")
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
      role: data.role || undefined,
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
      .select("id, endpoint, p256dh, auth, user_id, role, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    return data.map((d) => ({
      id: d.id,
      endpoint: d.endpoint,
      p256dh: d.p256dh,
      auth: d.auth,
      userId: d.user_id,
      role: d.role || undefined,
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
  if (!(await wantsNotification(userId, "push"))) return { total: 0, sent: 0, failed: 0 };

  const userSubs = await getSubscriptionsByUserId(userId);
  if (!userSubs || userSubs.length === 0) {
    console.info(`[PushServer] No active push subscription found for user: ${userId}`);
    return { total: 0, sent: 0, failed: 0 };
  }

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

  const sent = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;
  console.info(`[PushServer] Sent push to user ${userId} (${userSubs.length} device(s)): "${payload.title}" -> ${sent} delivered, ${failed} failed`);

  return {
    total: userSubs.length,
    sent,
    failed,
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
  const optedOut = await getOptedOutUserIds("push");
  const subscriptions = (await getAllSubscriptions()).filter((s) => !s.userId || !optedOut.has(s.userId));

  let targets = subscriptions;

  if (payload.filter) {
    const { target, email, userId } = payload.filter;

    if (target === "user" && userId) {
      targets = subscriptions.filter((s) => s.userId === userId);
    } else if (target === "user" && email) {
      try {
        const supabase = createAdminClient();
        const { data: userProfile } = await supabase
          .from("profiles")
          .select("id")
          .eq("email", email)
          .maybeSingle();
        if (userProfile?.id) {
          targets = subscriptions.filter((s) => s.userId === userProfile.id);
        } else {
          targets = [];
        }
      } catch (err) {
        console.warn("Failed to filter user by email for push broadcast:", err);
        targets = [];
      }
    } else if (target === "sellers") {
      try {
        const supabase = createAdminClient();
        const [{ data: listings }, { data: sellerProfiles }] = await Promise.all([
          supabase.from("listings").select("seller_id"),
          supabase.from("profiles").select("id").in("role", ["seller", "verified_seller"]),
        ]);
        const sellerIds = new Set([
          ...(listings?.map((l) => l.seller_id) || []),
          ...(sellerProfiles?.map((p) => p.id) || []),
        ].filter(Boolean));
        targets = subscriptions.filter(
          (s) => (s.userId && sellerIds.has(s.userId)) || s.role === "seller" || s.role === "verified_seller"
        );
      } catch (err) {
        console.warn("Failed to filter sellers for push broadcast:", err);
        targets = [];
      }
    } else if (target === "buyers") {
      try {
        const supabase = createAdminClient();
        const [{ data: offers }, { data: buyerProfiles }] = await Promise.all([
          supabase.from("offers").select("buyer_id"),
          supabase.from("profiles").select("id").in("role", ["buyer", "user", "verified_user"]),
        ]);
        const buyerIds = new Set([
          ...(offers?.map((o) => o.buyer_id) || []),
          ...(buyerProfiles?.map((p) => p.id) || []),
        ].filter(Boolean));
        targets = subscriptions.filter(
          (s) => (s.userId && buyerIds.has(s.userId)) || s.role === "buyer" || s.role === "user" || s.role === "verified_user"
        );
      } catch (err) {
        console.warn("Failed to filter buyers for push broadcast:", err);
        targets = [];
      }
    }
  }

  // CRITICAL FIX: If a specific filter (user, sellers, buyers) was requested, ONLY send to targets! NEVER fallback to all subscriptions!
  const listToNotify = (payload.filter && (payload.filter.target === "user" || payload.filter.target === "sellers" || payload.filter.target === "buyers"))
    ? targets
    : (targets.length > 0 ? targets : subscriptions);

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
