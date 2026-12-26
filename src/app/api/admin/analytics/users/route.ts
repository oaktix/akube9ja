import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/apiAuth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function parseRange(searchParams: URLSearchParams) {
  const range = searchParams.get("range") || "30d";
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date(end);
  start.setDate(start.getDate() - days + 1);
  start.setHours(0, 0, 0, 0);
  return { start, end, days, range };
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const { start, end, days, range } = parseRange(searchParams);

    // New sign-ups by day
    const { data: profiles, error: profErr } = await supabase
      .from("profiles")
      .select("id, role, created_at, is_nin_verified")
      .gte("created_at", start.toISOString())
      .lte("created_at", end.toISOString())
      .order("created_at", { ascending: true });

    if (profErr) console.warn("Users profiles query:", profErr.message);

    // Bucket by day
    const bucketByDay = (arr: any[]) => {
      const map: Record<string, { total: number; verified: number; buyers: number; sellers: number }> = {};
      for (let i = 0; i < days; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const key = d.toISOString().slice(0, 10);
        map[key] = { total: 0, verified: 0, buyers: 0, sellers: 0 };
      }
      for (const row of arr || []) {
        const key = new Date(row.created_at).toISOString().slice(0, 10);
        if (!map[key]) map[key] = { total: 0, verified: 0, buyers: 0, sellers: 0 };
        map[key].total += 1;
        if (row.is_nin_verified) map[key].verified += 1;
        if (row.role === "buyer") map[key].buyers += 1;
        if (row.role === "seller") map[key].sellers += 1;
      }
      return Object.entries(map).map(([date, v]) => ({
        date,
        total: v.total,
        verified: v.verified,
        buyers: v.buyers,
        sellers: v.sellers,
      }));
    };

    const signupsByDay = bucketByDay(profiles || []);

    // Totals
    const totalUsers = profiles?.length || 0;
    const verifiedUsers = profiles?.filter((p) => p.is_nin_verified).length || 0;
    const buyerCount = profiles?.filter((p) => p.role === "buyer").length || 0;
    const sellerCount = profiles?.filter((p) => p.role === "seller").length || 0;

    // All-time registered users for context
    const { count: allUsers } = await supabase.from("profiles").select("id", { count: "exact", head: true });

    return NextResponse.json({
      success: true,
      range,
      days,
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
      totals: {
        totalUsers,
        verifiedUsers,
        buyerCount,
        sellerCount,
        allTimeUsers: allUsers ?? 0,
      },
      signupsByDay,
    });
  } catch (err: any) {
    console.error("GET /api/admin/analytics/users error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to compute user analytics" },
      { status: 500 }
    );
  }
}
