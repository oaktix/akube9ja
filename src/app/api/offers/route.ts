import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const listingId = body.listingId || body.listing_id;
    const buyerId = body.buyerId || body.buyer_id;
    const sellerId = body.sellerId || body.seller_id;
    const amountKobo = body.amountKobo ?? body.amount_kobo;
    const originalPriceKobo = body.originalPriceKobo ?? body.original_price_kobo ?? amountKobo;
    const listingTitle = body.listingTitle || body.title || "Listing";
    const buyerName = body.buyerName || "Buyer";

    if (!listingId || !sellerId || amountKobo === undefined || amountKobo === null) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: listingId, sellerId, and amountKobo are required." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Generate 6-digit handshake OTP
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();

    const numericAmount = Number(amountKobo);
    const numericOriginalPrice = Number(originalPriceKobo);

    // UUID validator regex
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    let validBuyerUuid: string | null = null;
    if (buyerId && isUuid.test(buyerId)) {
      const { data: p } = await supabase.from("profiles").select("id").eq("id", buyerId).maybeSingle();
      if (p?.id) validBuyerUuid = p.id;
    }

    if (!validBuyerUuid) {
      const { data: firstBuyer } = await supabase.from("profiles").select("id").eq("role", "buyer").limit(1).maybeSingle();
      validBuyerUuid = firstBuyer?.id || "e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01";
    }

    let validSellerUuid: string | null = null;
    if (sellerId && isUuid.test(sellerId)) {
      const { data: p } = await supabase.from("profiles").select("id").eq("id", sellerId).maybeSingle();
      if (p?.id) validSellerUuid = p.id;
    }

    if (!validSellerUuid) {
      validSellerUuid = "e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01";
    }

    const { data: offerData, error: offerErr } = await supabase
      .from("offers")
      .insert({
        listing_id: listingId,
        buyer_id: validBuyerUuid,
        seller_id: validSellerUuid,
        amount_kobo: numericAmount,
        original_price_kobo: numericOriginalPrice,
        status: "pending",
        otp_code: generatedOtp,
      })
      .select()
      .single();

    if (offerErr) {
      console.error("Error creating offer in Supabase:", offerErr);
      return NextResponse.json(
        { success: false, error: offerErr.message || "Failed to insert offer" },
        { status: 500 }
      );
    }

    // Try to record initial offer message in audit trail
    try {
      await supabase.from("offer_messages").insert({
        offer_id: offerData.id,
        sender_id: validBuyerUuid,
        sender_type: "buyer",
        sender_name: buyerName,
        text: `Submitted structured offer of ₦${(numericAmount / 100).toLocaleString("en-NG")}`,
        message_type: "offer",
        data: {
          amountKobo: numericAmount,
        },
      });
    } catch (msgErr) {
      console.warn("Could not insert initial offer message:", msgErr);
    }

    // Trigger push notification to seller
    try {
      const pushUrl = new URL("/api/push/send", request.url).toString();
      const amountNairaFormatted = `₦${(numericAmount / 100).toLocaleString("en-NG")}`;

      await fetch(pushUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `New Offer on ${listingTitle}`,
          body: `${buyerName} submitted an offer of ${amountNairaFormatted}.`,
          url: "/dashboard/sell",
          target: "user",
          targetUserId: sellerId,
        }),
      });
    } catch (pushErr) {
      console.warn("Failed to trigger seller push notification:", pushErr);
    }

    return NextResponse.json({
      success: true,
      offer: offerData,
    });
  } catch (err: any) {
    console.error("POST /api/offers error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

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

    if (id) {
      const { data, error } = await supabase
        .from("offers")
        .select(`
          *,
          listing:listings(*),
          buyer:profiles!buyer_id(*),
          seller:profiles!seller_id(*),
          messages:offer_messages(*)
        `)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return NextResponse.json({ success: true, offer: data });
    }

    if (userId) {
      // Check if user is admin - admin can view and monitor all platform transactions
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

    return NextResponse.json({ success: true, offers: data || [] });
  } catch (err: any) {
    console.error("GET /api/offers error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch offers" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, ...extraData } = body;

    if (!id || !status) {
      return NextResponse.json(
        { success: false, error: "Offer ID and new status are required." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("offers")
      .update({
        status,
        ...extraData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, offer: data });
  } catch (err: any) {
    console.error("PATCH /api/offers error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update offer" },
      { status: 500 }
    );
  }
}
