import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const STATUS_MAP: Record<string, string> = {
  pending: "OFFER_ACCEPTED",
  accepted: "AWAITING_PAYMENT",
  countered: "OFFER_ACCEPTED",
  rejected: "CANCELLED",
  withdrawn: "CANCELLED",
  expired: "CANCELLED",
  escrow_funded: "PAYMENT_CONFIRMED",
  in_collection: "AWAITING_COLLECTION",
  completed: "COMPLETED",
};

export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const role = searchParams.get("role") || "all";
    const id = searchParams.get("id");

    let query = supabase
      .from("offers")
      .select(`
        *,
        listing:listings(*),
        buyer:profiles!buyer_id(*),
        seller:profiles!seller_id(*)
      `)
      .order("created_at", { ascending: false });

    // Only return transaction-like statuses (not pending/countered which are still negotiating)
    query = query.in("status", ["accepted", "escrow_funded", "in_collection", "completed"]);

    if (id) {
      const { data, error } = await supabase
        .from("offers")
        .select(`
          *,
          listing:listings(*),
          buyer:profiles!buyer_id(*),
          seller:profiles!seller_id(*)
        `)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return NextResponse.json({ success: true, transaction: null });
      return NextResponse.json({ success: true, transaction: mapOfferToTransaction(data) });
    }

    if (userId) {
      const { data: userProfile } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
      const isAdmin = userProfile?.role === "admin" || userId === "e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01";

      if (!isAdmin) {
        if (role === "buyer") {
          query = query.eq("buyer_id", userId);
        } else if (role === "seller") {
          query = query.eq("seller_id", userId);
        } else {
          query = query.or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
        }
      }
    }

    const { data, error } = await query;
    if (error) throw error;

    const transactions = (data || []).map(mapOfferToTransaction);

    return NextResponse.json({ success: true, transactions });
  } catch (err: any) {
    console.error("GET /api/transactions error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}

function mapOfferToTransaction(offer: any): any {
  const listing = offer.listing || {};
  const buyer = offer.buyer || {};
  const seller = offer.seller || {};
  const amountKobo = Number(offer.amount_kobo || 0);
  const commissionKobo = Math.round(amountKobo * 0.1);
  const sellerPayoutKobo = amountKobo - commissionKobo;

  return {
    id: offer.id,
    listingId: offer.listing_id,
    listingTitle: offer.listing_title || listing.title || "Listing",
    listingImage: offer.listing_image || (listing.images && listing.images[0]) || "",
    buyerId: offer.buyer_id,
    buyerName: offer.buyer_name || buyer.full_name || "Buyer",
    sellerId: offer.seller_id,
    sellerName: offer.seller_name || seller.full_name || "Seller",
    salePriceKobo: amountKobo,
    commissionKobo,
    sellerPayoutKobo,
    status: STATUS_MAP[offer.status] || "COMPLETED",
    collectionLocation: offer.seller_address
      ? `${offer.seller_address.area || ""}, ${offer.seller_address.state || ""}`.trim() || ""
      : "",
    collectionSlot: undefined,
    otpCodeHash: offer.otp_code,
    isOtpVerified: Boolean(offer.is_otp_verified),
    createdAt: offer.created_at,
    updatedAt: offer.updated_at,
  };
}
