import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = createAdminClient();

    const [
      { data: profiles, error: profErr },
      { data: wallets, error: walErr },
      { data: offers, error: offErr },
      { data: listings, error: listErr },
    ] = await Promise.all([
      supabase.from("profiles").select("id, is_nin_verified, role"),
      supabase.from("wallets").select("available_balance_kobo, escrow_locked_kobo, lifetime_settled_kobo"),
      supabase.from("offers").select("amount_kobo, status"),
      supabase.from("listings").select("id, category, status"),
    ]);

    if (profErr) console.warn("Stats profiles query notice:", profErr.message);
    if (walErr) console.warn("Stats wallets query notice:", walErr.message);
    if (offErr) console.warn("Stats offers query notice:", offErr.message);
    if (listErr) console.warn("Stats listings query notice:", listErr.message);

    const totalUsers = profiles?.length || 0;
    const verifiedUsers = profiles?.filter((p) => p.is_nin_verified)?.length || 0;

    // Active Escrow Funds (locked awaiting delivery / handshake OTP)
    const offersEscrowKobo = offers
      ?.filter((o) => o.status === "in_collection" || o.status === "escrow_funded")
      ?.reduce((sum, o) => sum + Number(o.amount_kobo || 0), 0) || 0;

    const walletsEscrowKobo = wallets?.reduce((sum, w) => sum + Number(w.escrow_locked_kobo || 0), 0) || 0;
    const activeEscrowKobo = Math.max(offersEscrowKobo, walletsEscrowKobo);

    // Completed GMV / Settled Volume
    const completedOffersKobo = offers
      ?.filter((o) => o.status === "completed")
      ?.reduce((sum, o) => sum + Number(o.amount_kobo || 0), 0) || 0;

    const walletsSettledKobo = wallets?.reduce((sum, w) => sum + Number(w.lifetime_settled_kobo || 0), 0) || 0;
    const completedGmvKobo = Math.max(completedOffersKobo, walletsSettledKobo);

    // Total Escrow Volume protected by platform
    const totalEscrowVolumeKobo = activeEscrowKobo + completedGmvKobo;

    // Platform Revenue (10% of settled GMV)
    const platformRevenueKobo = Math.round(completedGmvKobo * 0.10);

    // Live active listings categorized
    const activeListings = listings?.filter((l) => l.status === "active") || [];
    const categoryCounts: Record<string, number> = {
      electronics: 0,
      computers: 0,
      fashion: 0,
      home: 0,
      appliances: 0,
      beauty: 0,
      sports: 0,
    };

    activeListings.forEach((item) => {
      const cat = item.category?.toLowerCase() || "electronics";
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers,
        verifiedUsers,
        // If no user has completed NIN yet, use total registered users
        displayVerifiedCount: verifiedUsers > 0 ? verifiedUsers : totalUsers,
        activeEscrowKobo,
        activeEscrowNaira: Math.round(activeEscrowKobo / 100),
        completedGmvKobo,
        completedGmvNaira: Math.round(completedGmvKobo / 100),
        totalEscrowVolumeKobo,
        totalEscrowVolumeNaira: Math.round(totalEscrowVolumeKobo / 100),
        platformRevenueKobo,
        platformRevenueNaira: Math.round(platformRevenueKobo / 100),
        categoryCounts,
        totalActiveListings: activeListings.length,
      },
    });
  } catch (err: any) {
    console.error("GET /api/stats error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to compute platform stats" },
      { status: 500 }
    );
  }
}

