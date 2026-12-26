import { createAdminClient } from "@/lib/supabase/admin";

const CHANNEL_COLUMNS = {
  push: "notify_push",
  whatsapp: "notify_whatsapp",
  email: "notify_email",
} as const;

export type NotificationChannel = keyof typeof CHANNEL_COLUMNS;

/**
 * Users who switched this channel off, optionally limited to one user. Server only.
 * If the lookup fails, alerts are still sent: a missed order alert is worse than an extra one.
 */
export async function getOptedOutUserIds(channel: NotificationChannel, userId?: string): Promise<Set<string>> {
  let query = createAdminClient().from("profiles").select("id").eq(CHANNEL_COLUMNS[channel], false);
  if (userId) query = query.eq("id", userId);
  const { data, error } = await query;
  if (error) {
    console.warn(`Could not check ${channel} preferences:`, error.message);
    return new Set();
  }
  return new Set((data || []).map((row) => row.id as string));
}

export async function wantsNotification(userId: string, channel: NotificationChannel): Promise<boolean> {
  return !(await getOptedOutUserIds(channel, userId)).has(userId);
}
