import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/apiAuth";

export const dynamic = "force-dynamic";

// GET /api/strikes?sellerId= -> strike count and remaining before ban (3 strikes = banned)
export async function GET(request: NextRequest) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    // Only admins can look at someone else's strikes
    const sellerId = (auth.user.isAdmin && searchParams.get("sellerId")) || auth.user.id;

    // Get profile strike count
    const { data: profile, error: profErr } = await supabase
      .from("profiles")
      .select("strikes, is_banned, banned_at, ban_reason, full_name")
      .eq("id", sellerId)
      .maybeSingle();

    if (profErr || !profile) {
      return NextResponse.json({ success: false, error: "Profile not found." }, { status: 404 });
    }

    // Get recent strikes list
    const { data: strikes, error: strikesErr } = await supabase
      .from("strikes")
      .select("id, reason, created_at, offer_id")
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false });

    const currentStrikes = Number(profile.strikes || 0);
    const remainingBeforeBan = Math.max(0, 3 - currentStrikes);
    const isBanned = Boolean(profile.is_banned);

    return NextResponse.json({
      success: true,
      sellerId,
      strikes: currentStrikes,
      remainingBeforeBan,
      isBanned,
      bannedAt: profile.banned_at,
      banReason: profile.ban_reason,
      fullName: profile.full_name,
      strikeList: strikes || [],
    });
  } catch (err: any) {
    console.error("GET /api/strikes error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch strikes" },
      { status: 500 }
    );
  }
}
