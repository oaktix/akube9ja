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

    // Completed GMV by day from offers (status = completed)
    const { data: completedOffers, error: offErr } = await supabase
      .from("offers")
      .select("amount_kobo, created_at")
      .eq("status", "completed")
      .gte("created_at", start.toISOString())
      .lte("created_at", end.toISOString())
      .order("created_at", { ascending: true });

    if (offErr) console.warn("Revenue offers query:", offErr.message);

    // Platform commission (10% of completed GMV) by day from ledger
    const { data: commissionEntries, error: commErr } = await supabase
      .from("ledger_transactions")
      .select("credit_kobo, created_at")
      .ilike("account", "%commission%")
      .gte("created_at", start.toISOString())
      .lte("created_at", end.toISOString())
      .order("created_at", { ascending: true });

    if (commErr) console.warn("Revenue commission query:", commErr.message);

    // Bucket by day
    const bucket = (arr: any[], amountField: string) => {
      const map: Record<string, { gmv: number; count: number }> = {};
      for (let i = 0; i < days; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const key = d.toISOString().slice(0, 10);
        map[key] = { gmv: 0, count: 0 };
      }
      for (const row of arr || []) {
        const key = new Date(row.created_at).toISOString().slice(0, 10);
        if (!map[key]) map[key] = { gmv: 0, count: 0 };
        map[key].gmv += Number(row[amountField] || 0);
        map[key].count += 1;
      }
      return Object.entries(map).map(([date, v]) => ({
        date,
        gmvKobo: v.gmv,
        gmvNaira: Math.round(v.gmv / 100),
        count: v.count,
      }));
    };

    const gmvByDay = bucket(completedOffers || [], "amount_kobo");
    const commissionByDay = bucket(commissionEntries || [], "credit_kobo");

    // Totals
    const totalGmvKobo = gmvByDay.reduce((sum, d) => sum + d.gmvKobo, 0);
    const totalCommissionKobo = commissionByDay.reduce((sum, d) => sum + d.gmvKobo, 0);

    return NextResponse.json({
      success: true,
      range,
      days,
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
      totals: {
        gmvKobo: totalGmvKobo,
        gmvNaira: Math.round(totalGmvKobo / 100),
        commissionKobo: totalCommissionKobo,
        commissionNaira: Math.round(totalCommissionKobo / 100),
        transactionCount: gmvByDay.reduce((sum, d) => sum + d.count, 0),
      },
      gmvByDay,
      commissionByDay,
    });
  } catch (err: any) {
    console.error("GET /api/admin/analytics/revenue error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to compute revenue analytics" },
      { status: 500 }
    );
  }
}
