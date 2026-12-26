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

    // Listings created by day
    const { data: listings, error: listErr } = await supabase
      .from("listings")
      .select("id, category, status, views, saves, created_at, seller_id")
      .gte("created_at", start.toISOString())
      .lte("created_at", end.toISOString())
      .order("created_at", { ascending: true });

    if (listErr) console.warn("Marketplace listings query:", listErr.message);

    // Offers created by day (funnel: created -> accepted -> completed)
    const { data: offers, error: offErr } = await supabase
      .from("offers")
      .select("id, status, amount_kobo, created_at, updated_at")
      .gte("created_at", start.toISOString())
      .lte("created_at", end.toISOString())
      .order("created_at", { ascending: true });

    if (offErr) console.warn("Marketplace offers query:", offErr.message);

    // Bucket listings by day
    const bucketListings = (arr: any[]) => {
      const map: Record<string, { created: number; active: number; sold: number; views: number; saves: number }> = {};
      for (let i = 0; i < days; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const key = d.toISOString().slice(0, 10);
        map[key] = { created: 0, active: 0, sold: 0, views: 0, saves: 0 };
      }
      for (const row of arr || []) {
        const key = new Date(row.created_at).toISOString().slice(0, 10);
        if (!map[key]) map[key] = { created: 0, active: 0, sold: 0, views: 0, saves: 0 };
        map[key].created += 1;
        if (row.status === "active") map[key].active += 1;
        if (row.status === "sold") map[key].sold += 1;
        map[key].views += Number(row.views || 0);
        map[key].saves += Number(row.saves || 0);
      }
      return Object.entries(map).map(([date, v]) => ({
        date,
        created: v.created,
        active: v.active,
        sold: v.sold,
        views: v.views,
        saves: v.saves,
        conversionRate: v.created > 0 ? Math.round((v.sold / v.created) * 100) : 0,
      }));
    };

    const listingsByDay = bucketListings(listings || []);

    // Category breakdown (active listings)
    const categoryMap: Record<string, number> = {};
    for (const l of listings || []) {
      const cat = l.category?.toLowerCase() || "other";
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    }
    const categoryBreakdown = Object.entries(categoryMap)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    // Offer funnel
    const offerCounts: Record<string, number> = {};
    let completedGmv = 0;
    let totalCounterOffers = 0;
    for (const o of offers || []) {
      offerCounts[o.status] = (offerCounts[o.status] || 0) + 1;
      if (o.status === "completed") completedGmv += Number(o.amount_kobo || 0);
    }

    const totalOffers = offers?.length || 0;
    const acceptedOffers = offerCounts["accepted"] || 0;
    const completedOffers = offerCounts["completed"] || 0;

    const funnel = {
      offersCreated: totalOffers,
      offersAccepted: acceptedOffers,
      offersCompleted: completedOffers,
      acceptanceRate: totalOffers > 0 ? Math.round((acceptedOffers / totalOffers) * 100) : 0,
      completionRate: totalOffers > 0 ? Math.round((completedOffers / totalOffers) * 100) : 0,
      completedGmvKobo: completedGmv,
      completedGmvNaira: Math.round(completedGmv / 100),
    };

    // Time-to-sell: avg days from listing created to first completed offer
    let timeToSellDays = 0;
    let timeToSellCount = 0;
    for (const o of offers || []) {
      if (o.status === "completed" && o.updated_at && o.created_at) {
        const created = new Date(o.created_at).getTime();
        const updated = new Date(o.updated_at).getTime();
        const diffDays = (updated - created) / (1000 * 60 * 60 * 24);
        timeToSellDays += diffDays;
        timeToSellCount += 1;
      }
    }
    const avgTimeToSell = timeToSellCount > 0 ? Math.round(timeToSellDays / timeToSellCount * 10) / 10 : 0;

    return NextResponse.json({
      success: true,
      range,
      days,
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
      totals: {
        totalListings: listings?.length || 0,
        activeListings: listings?.filter((l) => l.status === "active").length || 0,
        soldListings: listings?.filter((l) => l.status === "sold").length || 0,
        totalViews: listings?.reduce((sum, l) => sum + Number(l.views || 0), 0) || 0,
        totalSaves: listings?.reduce((sum, l) => sum + Number(l.saves || 0), 0) || 0,
      },
      listingsByDay,
      categoryBreakdown,
      funnel,
      avgTimeToSellDays: avgTimeToSell,
    });
  } catch (err: any) {
    console.error("GET /api/admin/analytics/marketplace error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to compute marketplace analytics" },
      { status: 500 }
    );
  }
}
