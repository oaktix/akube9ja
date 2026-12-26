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

    // KYC verification status breakdown
    const { data: profiles, error: profErr } = await supabase
      .from("profiles")
      .select("id, is_nin_verified, is_bvn_verified, role, created_at")
      .order("created_at", { ascending: true });

    if (profErr) console.warn("Compliance profiles query:", profErr.message);

    const totalUsers = profiles?.length || 0;
    const ninVerified = profiles?.filter((p) => p.is_nin_verified).length || 0;
    const bvnVerified = profiles?.filter((p) => p.is_bvn_verified).length || 0;
    const bothVerified = profiles?.filter((p) => p.is_nin_verified && p.is_bvn_verified).length || 0;
    const ninPending = totalUsers - ninVerified;
    const bvnPending = totalUsers - bvnVerified;

    // KYC queue (new sign-ups in range not yet verified)
    const newSignups = profiles?.filter((p) => {
      const d = new Date(p.created_at);
      return d >= start && d <= end;
    }).length || 0;

    const newNinVerified = profiles?.filter((p) => {
      const d = new Date(p.created_at);
      return p.is_nin_verified && d >= start && d <= end;
    }).length || 0;

    const newBvnVerified = profiles?.filter((p) => {
      const d = new Date(p.created_at);
      return p.is_bvn_verified && d >= start && d <= end;
    }).length || 0;

    // Moderation violations from analytics_events (if table exists / events recorded)
    let violationCounts: Record<string, number> = {};
    try {
      const { data: violationEvents } = await supabase
        .from("analytics_events")
        .select("metadata, created_at")
        .eq("event_type", "moderation_violation")
        .gte("created_at", start.toISOString())
        .lte("created_at", end.toISOString());

      for (const ev of violationEvents || []) {
        const vtype = ev.metadata?.violation_type || "unknown";
        violationCounts[vtype] = (violationCounts[vtype] || 0) + 1;
      }
    } catch {
      // analytics_events may not exist yet; gracefully skip
    }

    const violationsByType = Object.entries(violationCounts)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);

    const totalViolations = violationsByType.reduce((sum, v) => sum + v.count, 0);

    // Role breakdown
    const buyers = profiles?.filter((p) => p.role === "buyer").length || 0;
    const sellers = profiles?.filter((p) => p.role === "seller").length || 0;
    const admins = profiles?.filter((p) => p.role === "admin").length || 0;

    return NextResponse.json({
      success: true,
      range,
      days,
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
      kyc: {
        totalUsers,
        ninVerified,
        bvnVerified,
        bothVerified,
        ninPending,
        bvnPending,
        verificationRate: totalUsers > 0 ? Math.round((bothVerified / totalUsers) * 100) : 0,
        newSignups,
        newNinVerified,
        newBvnVerified,
      },
      roles: { buyers, sellers, admins },
      violations: {
        total: totalViolations,
        byType: violationsByType,
      },
    });
  } catch (err: any) {
    console.error("GET /api/admin/analytics/compliance error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to compute compliance analytics" },
      { status: 500 }
    );
  }
}
