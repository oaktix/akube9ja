import { createAdminClient } from "@/lib/supabase/admin";

export interface AnalyticsEventInput {
  eventType: string;
  entityType: string;
  entityId?: string;
  userId?: string;
  metadata?: Record<string, any>;
}

/**
 * Records an analytics event. Safe to call from server API routes / actions.
 * Uses the admin client (bypasses RLS) so events can be recorded for any entity.
 */
export async function recordAnalyticsEvent(input: AnalyticsEventInput) {
  const supabase = createAdminClient();
  const { error } = await supabase.from("analytics_events").insert({
    event_type: input.eventType,
    entity_type: input.entityType,
    entity_id: input.entityId || null,
    user_id: input.userId || null,
    metadata: input.metadata || {},
  });
  if (error) {
    console.error("recordAnalyticsEvent error:", error.message);
  }
  return { error };
}
