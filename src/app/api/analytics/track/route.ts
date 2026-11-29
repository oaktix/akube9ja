import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordAnalyticsEvent } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { eventType, entityType, entityId, userId, metadata } = body;

    if (!eventType || !entityType) {
      return NextResponse.json(
        { success: false, error: "eventType and entityType are required" },
        { status: 400 }
      );
    }

    await recordAnalyticsEvent({ eventType, entityType, entityId, userId, metadata });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("POST /api/analytics/track error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to record analytics event" },
      { status: 500 }
    );
  }
}
