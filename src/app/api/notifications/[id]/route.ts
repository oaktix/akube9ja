import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { read, userId } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Notification ID is required" },
        { status: 400 }
      );
    }

    if (read === undefined && userId === undefined) {
      return NextResponse.json(
        { success: false, error: "No fields to update" },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (read !== undefined) updatePayload.read = read;

    const supabase = createAdminClient();
    let query = supabase.from("notifications").update(updatePayload).eq("id", id);
    if (userId) {
      query = query.eq("user_id", userId);
    }

    const { error } = await query;

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("PATCH /api/notifications/[id] error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update notification" },
      { status: 500 }
    );
  }
}
