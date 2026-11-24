import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId is required" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { error } = await supabase
      .from("notifications")
      .update({
        read: true,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("read", false);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("POST /api/notifications/mark-all-read error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to mark notifications as read" },
      { status: 500 }
    );
  }
}
