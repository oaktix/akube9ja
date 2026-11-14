import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const status = searchParams.get("status");

    let query = supabase
      .from("offers")
      .select(`
        *,
        listing:listings(*),
        buyer:profiles!buyer_id(*),
        seller:profiles!seller_id(*)
      `)
      .order("created_at", { ascending: false });

    // Filter to potentially disputed offers (rejected/withdrawn could indicate disputes)
    if (status) {
      query = query.eq("status", status);
    } else {
      query = query.in("status", ["rejected", "withdrawn", "expired"]);
    }

    if (userId) {
      query = query.or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
    }

    const { data, error } = await query;
    if (error) throw error;

    const disputes = (data || []).map((offer: any) => ({
      id: `DISP-${offer.id}`,
      transactionId: offer.id,
      buyerName: offer.buyer_name || "Buyer",
      sellerName: offer.seller_name || "Seller",
      listingTitle: offer.listing_title || "Listing",
      amountKobo: Number(offer.amount_kobo || 0),
      reason: offer.message || "Transaction dispute",
      status: "under_review",
      openedAt: offer.created_at,
    }));

    return NextResponse.json({ success: true, disputes });
  } catch (err: any) {
    console.error("GET /api/disputes error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch disputes" },
      { status: 500 }
    );
  }
}
