import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin, requireUser } from "@/lib/apiAuth";
import { createLiveNotification } from "@/lib/supabase/data";

const DISPUTABLE = ["escrow_funded", "in_collection", "disputed", "completed"];

/** GET - every dispute for admins, otherwise disputes on the caller's own orders. */
export async function GET() {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;
    const { id: userId, isAdmin } = auth.user;

    let query = createAdminClient()
      .from("disputes")
      .select(`
        id, offer_id, opened_by, reason, status, admin_note, created_at,
        offer:offers!inner(
          buyer_id, seller_id, amount_kobo,
          listing:listings(title),
          buyer:profiles!buyer_id(full_name),
          seller:profiles!seller_id(full_name)
        )
      `)
      .order("created_at", { ascending: false });
    if (!isAdmin) {
      query = query.or(`buyer_id.eq.${userId},seller_id.eq.${userId}`, { referencedTable: "offers" });
    }

    const { data, error } = await query;
    if (error) throw error;

    const disputes = (data || []).map((d: any) => ({
      id: d.id,
      transactionId: d.offer_id,
      buyerName: d.offer?.buyer?.full_name || "Buyer",
      sellerName: d.offer?.seller?.full_name || "Seller",
      listingTitle: d.offer?.listing?.title || "Listing",
      amountKobo: Number(d.offer?.amount_kobo || 0),
      openedByRole: d.opened_by === d.offer?.buyer_id ? "buyer" : "seller",
      reason: d.reason,
      status: d.status,
      adminNote: d.admin_note,
      openedAt: d.created_at,
    }));
    return NextResponse.json({ success: true, disputes });
  } catch (err) {
    console.error("GET /api/disputes error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}


/** POST { offerId, reason } - opens a dispute on one of the caller's funded orders. */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;
    const userId = auth.user.id;
    const { offerId, reason } = await request.json();
    const cleanReason = typeof reason === "string" ? reason.trim().slice(0, 2000) : "";
    if (!offerId || cleanReason.length < 10) {
      return NextResponse.json(
        { success: false, error: "Please describe the problem in at least 10 characters." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: offer, error: offerErr } = await supabase
      .from("offers").select("id, buyer_id, seller_id, status").eq("id", offerId).maybeSingle();
    if (offerErr) throw offerErr;
    if (!offer || (offer.buyer_id !== userId && offer.seller_id !== userId)) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }
    if (!DISPUTABLE.includes(offer.status)) {
      return NextResponse.json(
        { success: false, error: "Disputes can only be opened on funded orders." },
        { status: 400 }
      );
    }

    const { data: dispute, error } = await supabase
      .from("disputes")
      .insert({ offer_id: offerId, opened_by: userId, reason: cleanReason })
      .select("id, status")
      .single();
    if (error?.code === "23505") {
      return NextResponse.json(
        { success: false, error: "A dispute is already open on this order." },
        { status: 409 }
      );
    }
    if (error) throw error;

    await createLiveNotification({
      userId: offer.buyer_id === userId ? offer.seller_id : offer.buyer_id,
      type: "system_message",
      title: "Dispute Opened",
      body: "A dispute was opened on one of your orders. Our team will review it.",
      data: { offerId, disputeId: dispute.id },
    });
    return NextResponse.json({ success: true, dispute });
  } catch (err) {
    console.error("POST /api/disputes error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}


/**
 * PATCH { id, status, note } - admin records a decision.
 * This does not move money: refunds and payouts depend on the escrow work still to be built.
 */
export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;
    const { id, status, note } = await request.json();
    if (!id || !["resolved_buyer", "resolved_seller"].includes(status)) {
      return NextResponse.json({ success: false, error: "Choose a valid decision." }, { status: 400 });
    }

    const { data, error } = await createAdminClient()
      .from("disputes")
      .update({
        status,
        admin_note: typeof note === "string" ? note.trim().slice(0, 2000) || null : null,
        resolved_by: auth.user.id,
        resolved_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("status", "under_review")
      .select("id, status, offer:offers(buyer_id, seller_id)")
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      return NextResponse.json({ success: false, error: "This dispute is already resolved." }, { status: 409 });
    }

    const offer = data.offer as any;
    await Promise.all(
      [offer.buyer_id, offer.seller_id].map((userId: string) =>
        createLiveNotification({
          userId,
          type: "system_message",
          title: "Dispute Resolved",
          body: `Our team decided in favour of the ${status === "resolved_buyer" ? "buyer" : "seller"}.`,
          data: { disputeId: id },
        })
      )
    );
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/disputes error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
