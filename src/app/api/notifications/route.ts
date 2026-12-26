import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/apiAuth";

/** GET - the signed-in user's latest notifications. They are created only by server code. */
export async function GET() {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const { data, error } = await createAdminClient()
      .from("notifications")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return NextResponse.json({ success: true, notifications: data || [] });
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
