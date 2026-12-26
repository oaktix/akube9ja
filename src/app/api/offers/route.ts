import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/delivrie";
import { sendPushToUser } from "@/lib/pushServer";
import { PUBLIC_PROFILE_COLUMNS, requireActiveUser, requireUser } from "@/lib/apiAuth";
import { createLiveNotification } from "@/lib/supabase/data";
import {
  sendWhatsAppOfferCreated,
  sendWhatsAppCounterOffer,
  sendWhatsAppOfferAccepted,
  sendWhatsAppEscrowFunded,
  sendWhatsAppCompleted,
  sendWhatsAppCancelled,
  sendWhatsAppHigherBid,
  sendWhatsAppItemSold,
  sendWhatsAppCollectionOtp,
} from "@/lib/numa";
import { withHigherBids } from "@/lib/higherBids";
import { randomInt } from "crypto";

const FUNDED_STATUSES = ["escrow_funded", "in_collection"];
const OFFER_SELECT = `
  *,
  listing:listings(*),
  buyer:profiles!buyer_id(${PUBLIC_PROFILE_COLUMNS}),
  seller:profiles!seller_id(${PUBLIC_PROFILE_COLUMNS}),
  messages:offer_messages(id, sender_type, sender_name, text, message_type, data, created_at)
` as const;

export async function POST(request: NextRequest) {
  try {
    const auth = await requireActiveUser();
    if (auth.response) return auth.response;

    const body = await request.json();
    const listingId = body.listingId || body.listing_id;
    const buyerId = auth.user.id;
    const buyerName = auth.user.name;
    const amountKobo = Number(body.amountKobo ?? body.amount_kobo);

    if (!listingId || !Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      return NextResponse.json(
        { success: false, error: "Choose a listing and enter a valid offer amount." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Fetch the listing to derive the real seller and validate it exists
    const { data: listing, error: listingErr } = await supabase
      .from("listings")
      .select("id, title, seller_id, price_kobo, status")
      .eq("id", listingId)
      .maybeSingle();

    if (listingErr || !listing) {
      return NextResponse.json(
        { success: false, error: "Listing not found." },
        { status: 404 }
      );
    }

    // Block self-offers: a user cannot offer to buy their own product
    if (listing.seller_id === buyerId) {
      return NextResponse.json(
        { success: false, error: "You cannot make an offer on your own listing." },
        { status: 403 }
      );
    }

    // Block new offers on listings that are already sold or unavailable
    if (listing.status !== "active") {
      return NextResponse.json(
        { success: false, error: "This item is no longer available for offers." },
        { status: 400 }
      );
    }

    // Gate: buyer must have verified NIN and phone before making any offer. Admins are exempt.
    const { data: buyerProfile, error: buyerProfileErr } = await supabase
      .from("profiles")
      .select("is_nin_verified, phone_verified, full_name, city, state, area")
      .eq("id", buyerId)
      .maybeSingle();

    if (buyerProfileErr || !buyerProfile) {
      return NextResponse.json(
        { success: false, error: "Unable to verify buyer profile." },
        { status: 500 }
      );
    }

    if (!auth.user.isAdmin && (!buyerProfile.is_nin_verified || !buyerProfile.phone_verified)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Identity verification required before making offers. Please verify your NIN and phone number first.",
          code: "VERIFICATION_REQUIRED",
          required: {
            nin: !buyerProfile.is_nin_verified,
            phone: !buyerProfile.phone_verified,
          },
        },
        { status: 403 }
      );
    }

    // Gate: buyer must have a complete address on file before making an offer
    const buyerAddressIncomplete =
      !buyerProfile.city || !buyerProfile.state || !buyerProfile.area;

    if (buyerAddressIncomplete) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Address required before making offers. Please complete your address in your profile.",
          code: "ADDRESS_REQUIRED",
          required: {
            address: true,
          },
        },
        { status: 403 }
      );
    }

    // Block duplicate offers: one buyer, one active offer per listing
    const { data: existingBuyerOffers } = await supabase
      .from("offers")
      .select("id, status, amount_kobo")
      .eq("listing_id", listingId)
      .eq("buyer_id", buyerId)
      .in("status", ["pending", "countered", "accepted", "escrow_funded", "in_collection"]);

    if (existingBuyerOffers && existingBuyerOffers.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "You already have an active offer on this item. Please check your dashboard to review or update your existing offer.",
          code: "DUPLICATE_OFFER",
          existingOfferId: existingBuyerOffers[0].id,
        },
        { status: 400 }
      );
    }

    const validSellerUuid = listing.seller_id;

    const numericAmount = amountKobo;
    const listingTitle = listing.title || "Listing";

    const { data: offerData, error: offerErr } = await supabase
      .from("offers")
      .insert({
        listing_id: listingId,
        buyer_id: buyerId,
        seller_id: validSellerUuid,
        amount_kobo: numericAmount,
        original_price_kobo: listing.price_kobo,
        status: "pending",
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
    let buyerProfileData: any = null;
    try {
      const { data: bp } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", buyerId)
        .maybeSingle();
      buyerProfileData = bp;

      await supabase.from("offer_messages").insert({
        offer_id: offerData.id,
        sender_id: buyerId,
        sender_type: "buyer",
        sender_name: buyerName || buyerProfileData?.full_name || "Buyer",
        text: `Submitted structured offer of ₦${(numericAmount / 100).toLocaleString("en-NG")}`,
        message_type: "offer_counter",
        data: {
          amountKobo: numericAmount,
        },
      });
    } catch (msgErr) {
      console.warn("Could not insert initial offer message:", msgErr);
    }

    // Trigger role-aware push + email notification to the actual seller of the listing
    try {
      const { data: sellerProfile } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", validSellerUuid)
        .maybeSingle();

      const amountNairaFormatted = `₦${(numericAmount / 100).toLocaleString("en-NG")}`;
      const sellerEmail = sellerProfile?.email || "";

      // 1) Direct in-process Web Push Notification
      await sendPushToUser(validSellerUuid, {
        title: `📦 New Offer on ${listing.title || listingTitle}`,
        body: `${buyerName || buyerProfileData?.full_name || "A buyer"} offered ${amountNairaFormatted}. Tap to review, accept, or counter.`,
        url: "/dashboard/sell",
      });

      // 2) Also create in-app notification for seller
      await createLiveNotification({
        userId: validSellerUuid,
        type: "offer_made",
        title: `New Offer on "${listing.title || listingTitle}"`,
        body: `${buyerName || buyerProfileData?.full_name || "A buyer"} offered ${amountNairaFormatted}. Review offer in your dashboard.`,
        data: {
          listingId,
          offerId: offerData.id,
          amountKobo: numericAmount,
          buyerName: buyerName || buyerProfileData?.full_name || "Buyer",
        },
      });

      // 3) WhatsApp notification to seller via Numa
      try {
        await sendWhatsAppOfferCreated({
          sellerUserId: validSellerUuid,
          buyerName: buyerName || buyerProfileData?.full_name || "A buyer",
          listingTitle: listing.title || listingTitle,
          amountNaira: amountNairaFormatted,
        });
      } catch (waErr) {
        console.warn("[Numa] Failed to send WhatsApp new offer alert to seller:", waErr);
      }

      // 4) Email notification to seller
      if (sellerEmail) {
        try {
          await sendEmail({
              to: sellerEmail,
              alertUserId: validSellerUuid,
              subject: `New Offer on "${listing.title || listingTitle}" - ${amountNairaFormatted}`,
              text: `Hello ${sellerProfile?.full_name || "Seller"},\n\nYou have received a new structured offer of ${amountNairaFormatted} on "${listing.title || listingTitle}" from ${buyerName || "a buyer"}.\n\nLog in to your Akube9ja dashboard to review and accept or propose a counter-offer.\n\nAkube9ja Settlement Team`,
                });
        } catch (emailErr) {
          console.warn("Failed to send new-offer email:", emailErr);
        }
      }
    } catch (pushErr) {
      console.warn("Failed to trigger seller push notification:", pushErr);
    }

    // Notify other buyers with active offers on this listing about a higher bid (bidding alert)
    try {
      const { data: competingOffers } = await supabase
        .from("offers")
        .select("id, buyer_id, amount_kobo, buyer:profiles!buyer_id(full_name, email)")
        .eq("listing_id", listingId)
        .neq("buyer_id", buyerId)
        .in("status", ["pending", "countered", "accepted", "escrow_funded", "in_collection"]);

      if (competingOffers && competingOffers.length > 0) {
        const newAmountNaira = `₦${(numericAmount / 100).toLocaleString("en-NG")}`;

        await Promise.all(
          competingOffers.map(async (competingOffer: any) => {
            const isHigherBid = numericAmount > Number(competingOffer.amount_kobo || 0);
            const buyerProfile = competingOffer.buyer as any;

            if (isHigherBid && buyerProfile) {
              const buyerUserId = competingOffer.buyer_id;
              const buyerEmail = buyerProfile.email || "";

              // In-app notification
              await createLiveNotification({
                userId: buyerUserId,
                type: "higher_bid",
                title: "Higher Bid on Your Offer",
                body: `Another buyer has offered ${newAmountNaira} for "${listingTitle}", higher than your ₦${(Number(competingOffer.amount_kobo) / 100).toLocaleString("en-NG")}.`,
                data: {
                  listingId,
                  listingTitle,
                  newAmountKobo: numericAmount,
                  existingOfferId: competingOffer.id,
                  offerId: offerData.id,
                },
              });

              // Push notification
              try {
                await sendPushToUser(buyerUserId, {
                  title: "Higher Bid on Your Offer",
                  body: `Another buyer bid ${newAmountNaira} for "${listingTitle}". Check your dashboard to increase your offer.`,
                  url: "/dashboard/buy",
                });
              } catch (pushErr) {
                console.warn("Failed to send higher-bid push:", pushErr);
              }

              // WhatsApp notification
              try {
                await sendWhatsAppHigherBid({
                  buyerUserId,
                  listingTitle,
                  newAmountNaira,
                });
              } catch (waErr) {
                console.warn("[Numa] Failed to send higher-bid WhatsApp alert:", waErr);
              }

              // Email notification
              if (buyerEmail) {
                try {
                  await sendEmail({
                      to: buyerEmail,
                      alertUserId: buyerUserId,
                      subject: `Higher Bid on "${listingTitle}"`,
                      text: `Another buyer has offered ${newAmountNaira} for "${listingTitle}", higher than your offer. Log in to your dashboard to revise your bid.`,
                });
                } catch (emailErr) {
                  console.warn("Failed to send higher-bid email:", emailErr);
                }
              }
            }
          })
        );
      }
    } catch (bidErr) {
      console.warn("Failed to process higher-bid notifications:", bidErr);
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

const byTime = (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime();

// GET /api/offers?id= | ?role=buyer|seller|all - only the caller's own offers, unless admin
export async function GET(request: NextRequest) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const { id: userId, isAdmin } = auth.user;
    const supabase = createAdminClient();
    const role = request.nextUrl.searchParams.get("role") || "all";
    const id = request.nextUrl.searchParams.get("id");

    if (id) {
      const { data, error } = await supabase.from("offers").select(OFFER_SELECT).eq("id", id).maybeSingle();
      if (error) throw error;
      if (!data || (!isAdmin && data.buyer_id !== userId && data.seller_id !== userId)) {
        return NextResponse.json({ success: false, error: "Offer not found." }, { status: 404 });
      }

      // The exact handover address is private until the order is funded
      let seller: Record<string, any> = { ...(data.seller as any) };
      if (data.seller_id === userId || [...FUNDED_STATUSES, "completed"].includes(data.status)) {
        const { data: address } = await supabase
          .from("profiles").select("house_number, landmark").eq("id", data.seller_id).maybeSingle();
        seller = { ...seller, ...address };
      }

      const [offer] = await withHigherBids(supabase, [data], userId);
      return NextResponse.json({
        success: true,
        offer: { ...offer, seller, messages: [...(data.messages || [])].sort(byTime) },
      });
    }

    let query = supabase.from("offers").select(OFFER_SELECT).order("created_at", { ascending: false });
    if (role === "buyer") {
      query = query.eq("buyer_id", userId);
    } else if (role === "seller") {
      query = query.eq("seller_id", userId);
    } else if (!isAdmin || role !== "platform") {
      query = query.or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
    }

    const { data, error } = await query;
    if (error) throw error;
    const offers = await withHigherBids(supabase, data || [], userId);
    return NextResponse.json({
      success: true,
      offers: offers.map((o) => ({ ...o, messages: [...(o.messages || [])].sort(byTime) })),
    });
  } catch (err) {
    console.error("GET /api/offers error:", err);
    return NextResponse.json({ success: false, error: "Failed to fetch offers" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireActiveUser();
    if (auth.response) return auth.response;

    const userId = auth.user.id;
    const { id, status, messages, generateOtp, counterAmountKobo, isOtpVerified, cancellationReason } =
      await request.json();

    if (!id || !status) {
      return NextResponse.json(
        { success: false, error: "Offer ID and new status are required." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Verify the offer exists and the actor is a participant (buyer or seller)
    const { data: existingOffer, error: fetchErr } = await supabase
      .from("offers")
      .select("id, buyer_id, seller_id, status, listing_id, amount_kobo, listing:listings(title), buyer:profiles!buyer_id(full_name, phone_number), seller:profiles!seller_id(full_name)")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !existingOffer) {
      return NextResponse.json({ success: false, error: "Offer not found." }, { status: 404 });
    }

    if (existingOffer.buyer_id !== userId && existingOffer.seller_id !== userId) {
      return NextResponse.json(
        { success: false, error: "Forbidden: you are not a participant in this offer." },
        { status: 403 }
      );
    }

    // Map 'rejected' to valid enum 'cancelled'
    const targetStatus = status === "rejected" ? "cancelled" : status;

    // Block updates to offers already in a terminal state (completed/cancelled/expired/withdrawn)
    const TERMINAL_OFFER_STATUSES = ["completed", "cancelled", "expired", "withdrawn"];
    if (TERMINAL_OFFER_STATUSES.includes(existingOffer.status)) {
      return NextResponse.json(
        { success: false, error: "This offer has already been finalized and cannot be updated." },
        { status: 400 }
      );
    }

    const actorRole = existingOffer.buyer_id === userId ? "buyer" : "seller";
    const negotiating = ["pending", "countered"].includes(existingOffer.status);
    const newPriceKobo = targetStatus === "countered" && counterAmountKobo !== undefined ? Number(counterAmountKobo) : null;
    // Chat messages re-send the current status; only a real change may trigger side effects
    const statusChanged = targetStatus !== existingOffer.status || newPriceKobo !== null;

    // --- NEGOTIATION RULES ---
    if (statusChanged && !["countered", "accepted", "in_collection", "completed", "cancelled"].includes(targetStatus)) {
      return NextResponse.json({ success: false, error: "Invalid offer status." }, { status: 400 });
    }
    if (statusChanged && (targetStatus === "countered" || targetStatus === "accepted")) {
      if (!negotiating) {
        return NextResponse.json(
          { success: false, error: "This offer is no longer open for negotiation." },
          { status: 409 }
        );
      }

      // Nobody can answer their own latest proposal
      let lastProposer = "buyer";
      if (existingOffer.status === "countered") {
        const { data: lastCounter, error: counterErr } = await supabase
          .from("offer_messages")
          .select("sender_type")
          .eq("offer_id", id)
          .eq("message_type", "offer_counter")
          .in("sender_type", ["buyer", "seller"])
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (counterErr) throw counterErr;
        lastProposer = lastCounter?.sender_type || "seller";
      }
      if (lastProposer === actorRole) {
        return NextResponse.json(
          { success: false, error: "Please wait for the other person to respond to your offer." },
          { status: 409 }
        );
      }
    }
    if (targetStatus === "countered" && (!Number.isSafeInteger(newPriceKobo) || Number(newPriceKobo) <= 0)) {
      return NextResponse.json({ success: false, error: "Enter a valid counter-offer amount." }, { status: 400 });
    }

    // --- CANCELLATION VALIDATION & ESCROW REFUND ---
    let cancellationRefundedKobo = 0;
    const cancelReason = String(cancellationReason || "").trim().slice(0, 1000)
      || (negotiating ? (actorRole === "buyer" ? "Offer withdrawn by buyer" : "Offer declined by seller") : "");
    if (targetStatus === "cancelled") {
      // A reason is required once an offer has been accepted
      if (!cancelReason) {
        return NextResponse.json(
          { success: false, error: "A cancellation reason is required to cancel this offer." },
          { status: 400 }
        );
      }

      // Only the buyer can cancel at inspection stage; seller can decline during negotiation
      const isBuyer = existingOffer.buyer_id === userId;
      const isSeller = existingOffer.seller_id === userId;

      if (isBuyer) {
        // Buyer may cancel from accepted, escrow_funded, or in_collection (physical inspection)
        const allowedBuyerCancelStatuses = ["pending", "countered", "accepted", ...FUNDED_STATUSES];
        if (!allowedBuyerCancelStatuses.includes(existingOffer.status)) {
          return NextResponse.json(
            {
              success: false,
              error: "This offer can no longer be cancelled.",
              code: "CANCELLATION_NOT_ALLOWED",
            },
            { status: 400 }
          );
        }

        // Refunds and seller strikes apply only when the order was actually funded
        if (FUNDED_STATUSES.includes(existingOffer.status)) {
        // Refund escrow to buyer wallet
        const amountKobo = Number(existingOffer.amount_kobo || 0);
        try {
          const { data: buyerWallet } = await supabase
            .from("wallets")
            .select("available_balance_kobo, escrow_locked_kobo")
            .eq("user_id", existingOffer.buyer_id)
            .maybeSingle();

          if (buyerWallet) {
            const currentAvailable = Number(buyerWallet.available_balance_kobo || 0);
            const currentLocked = Number(buyerWallet.escrow_locked_kobo || 0);
            const refundAmount = Math.min(amountKobo, currentLocked);

            await supabase
              .from("wallets")
              .update({
                available_balance_kobo: currentAvailable + refundAmount,
                escrow_locked_kobo: Math.max(0, currentLocked - refundAmount),
                updated_at: new Date().toISOString(),
              })
              .eq("user_id", existingOffer.buyer_id);

            cancellationRefundedKobo = refundAmount;
          }
        } catch (refundErr) {
          console.warn("Failed to refund buyer escrow on cancellation:", refundErr);
        }

        // Record ledger reversal entries
        try {
          await supabase.from("ledger_transactions").insert([
            {
              transaction_ref: `TX-CANCEL-REFUND-${id.slice(0, 8).toUpperCase()}`,
              offer_id: id,
              user_id: existingOffer.buyer_id,
              account: "Buyer Escrow Refund (Cancellation)",
              debit_kobo: 0,
              credit_kobo: cancellationRefundedKobo,
              reference: `REFUND-CANCELLED-${id.slice(0, 6).toUpperCase()}`,
            },
            {
              transaction_ref: `TX-CANCEL-RELEASE-${id.slice(0, 8).toUpperCase()}`,
              offer_id: id,
              user_id: existingOffer.seller_id,
              account: "Seller Escrow Release (Cancelled)",
              debit_kobo: cancellationRefundedKobo,
              credit_kobo: 0,
              reference: `RELEASE-CANCELLED-${id.slice(0, 6).toUpperCase()}`,
            },
          ]);
        } catch (ledgerErr) {
          console.warn("Failed to record cancellation ledger entries:", ledgerErr);
        }

        // Increment seller strikes; ban at 3 strikes
        try {
          const { data: sellerProfile } = await supabase
            .from("profiles")
            .select("strikes, is_banned")
            .eq("id", existingOffer.seller_id)
            .maybeSingle();

          const currentStrikes = Number(sellerProfile?.strikes || 0);
          const newStrikes = currentStrikes + 1;
          const shouldBan = newStrikes >= 3;

          await supabase
            .from("profiles")
            .update({
              strikes: newStrikes,
              is_banned: shouldBan,
              banned_at: shouldBan ? new Date().toISOString() : null,
              ban_reason: shouldBan ? "Automatic ban: accumulated 3 strikes from buyer cancellations at inspection" : null,
            })
            .eq("id", existingOffer.seller_id);

          // Record the strike
          await supabase.from("strikes").insert({
            seller_id: existingOffer.seller_id,
            offer_id: id,
            reason: `Buyer cancelled at inspection: ${cancelReason}`,
          });
        } catch (strikeErr) {
          console.warn("Failed to increment seller strikes on cancellation:", strikeErr);
        }
        }
      } else if (isSeller) {
        // Seller can decline during negotiation (pending/countered) - no strike, no refund needed
        if (!["pending", "countered"].includes(existingOffer.status)) {
          return NextResponse.json(
            {
              success: false,
              error: "Sellers can only decline offers during negotiation (pending/countered).",
              code: "SELLER_CANCELLATION_NOT_ALLOWED",
            },
            { status: 400 }
          );
        }
      } else {
        return NextResponse.json(
          { success: false, error: "Forbidden: you are not a participant in this offer." },
          { status: 403 }
        );
      }
    }

    // Build update payload — only valid offers table columns; strip client-only fields
    const updatePayload: Record<string, any> = {
      status: targetStatus,
      updated_at: new Date().toISOString(),
    };

    if (targetStatus === "cancelled") {
      updatePayload.cancellation_reason = cancelReason;
    }

    // Accepting keeps the amount already on the offer; only a counter can change it
    if (newPriceKobo !== null) {
      updatePayload.amount_kobo = newPriceKobo;
    }
    if (isOtpVerified || targetStatus === "completed") {
      updatePayload.otp_verified_at = new Date().toISOString();
    }

    // Handle OTP generation when buyer confirms satisfaction
    let otpSent = false;
    if (generateOtp && targetStatus === "in_collection" && existingOffer.buyer_id === userId) {
      const generatedOtp = randomInt(100000, 1000000).toString();
      updatePayload.otp_code = generatedOtp;

      // Send collection OTP via WhatsApp to the buyer instead of displaying in-app
      try {
        const buyerProfile = (existingOffer.buyer as any) || {};
        const buyerPhone = buyerProfile.phone_number || "";
        const buyerName = buyerProfile.full_name || "Buyer";
        const listingTitle = (existingOffer.listing as any)?.title || "this item";
        const sellerName = (existingOffer.seller as any)?.full_name || "Seller";

        if (buyerPhone) {
          const sent = await sendWhatsAppCollectionOtp({
            to: buyerPhone,
            name: buyerName,
            otpCode: generatedOtp,
            listingTitle,
            sellerName,
          });
          otpSent = sent.success;
        }
      } catch (waErr) {
        console.warn("[Numa] Failed to send collection OTP via WhatsApp:", waErr);
      }
    }

    const { data, error } = await supabase
      .from("offers")
      .update(updatePayload)
      .eq("id", id)
      .eq("status", existingOffer.status)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json(
        { success: false, error: "This offer was just updated. Please refresh and try again." },
        { status: 409 }
      );
    }

    // Insert cancellation audit message when offer is cancelled
    if (targetStatus === "cancelled") {
      try {
        const actorProfile = (existingOffer.buyer_id === userId) ? (existingOffer.buyer as any) : (existingOffer.seller as any);
        const actorName = actorProfile?.full_name || "User";

        await supabase.from("offer_messages").insert({
          offer_id: id,
          sender_id: userId,
          sender_type: actorRole,
          sender_name: actorName,
          text: `❌ Offer cancelled by ${actorRole} ${actorName}. Reason: ${cancelReason}`,
          message_type: "cancellation",
          data: {
            cancelledByRole: actorRole,
            cancellationReason: cancelReason,
            refundedKobo: cancellationRefundedKobo,
          },
          created_at: new Date().toISOString(),
        });
      } catch (msgErr) {
        console.warn("Failed to insert cancellation audit message:", msgErr);
      }
    }

    // Put the item back on sale if nobody else has a live deal on it
    if (targetStatus === "cancelled") {
      const { data: otherDeals, error: dealsErr } = await supabase
        .from("offers").select("id").eq("listing_id", data.listing_id)
        .in("status", ["accepted", ...FUNDED_STATUSES, "completed"]).limit(1);
      if (!dealsErr && !otherDeals?.length) {
        const { error: relistErr } = await supabase
          .from("listings").update({ status: "active" })
          .eq("id", data.listing_id).in("status", ["reserved", "sold"]);
        if (relistErr) console.warn("Failed to relist item after cancellation:", relistErr.message);
      }
    }

    // When offer is completed, credit seller wallet minus platform commission
    if (status === "completed") {
      try {
        const amountKobo = Number(data.amount_kobo || existingOffer.amount_kobo);
        const commissionKobo = Math.round(amountKobo * 0.1);
        const sellerPayoutKobo = amountKobo - commissionKobo;

        // Credit seller wallet
        try {
          const { data: sellerWallet } = await supabase
            .from("wallets")
            .select("available_balance_kobo")
            .eq("user_id", data.seller_id)
            .maybeSingle();

          if (sellerWallet) {
            await supabase
              .from("wallets")
              .update({
                available_balance_kobo: Number(sellerWallet.available_balance_kobo || 0) + sellerPayoutKobo,
                updated_at: new Date().toISOString(),
              })
              .eq("user_id", data.seller_id);
          } else {
            await supabase
              .from("wallets")
              .insert({
                user_id: data.seller_id,
                available_balance_kobo: sellerPayoutKobo,
                escrow_locked_kobo: 0,
                updated_at: new Date().toISOString(),
              });
          }
        } catch (walletErr) {
          console.warn("Failed to credit seller wallet:", walletErr);
        }

        // Release buyer's escrow lock
        try {
          const { data: buyerWalletData } = await supabase
            .from("wallets")
            .select("escrow_locked_kobo")
            .eq("user_id", data.buyer_id)
            .maybeSingle();
          const currentLocked = Number(buyerWalletData?.escrow_locked_kobo || 0);
          await supabase
            .from("wallets")
            .update({
              escrow_locked_kobo: Math.max(0, currentLocked - amountKobo),
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", data.buyer_id);
        } catch (lockErr) {
          console.warn("Failed to release buyer escrow lock:", lockErr);
        }

        // Record ledger entries
        await supabase.from("ledger_transactions").insert([
          {
            transaction_ref: `TX-COMPLETED-${data.id.slice(0, 8).toUpperCase()}`,
            offer_id: data.id,
            user_id: data.seller_id,
            account: "Seller Payout (Net of Commission)",
            debit_kobo: 0,
            credit_kobo: sellerPayoutKobo,
            reference: `PAYOUT-COMPLETED-${data.id.slice(0, 6).toUpperCase()}`,
          },
          {
            transaction_ref: `TX-COMMISSION-${data.id.slice(0, 8).toUpperCase()}`,
            offer_id: data.id,
            user_id: data.seller_id,
            account: "Platform Commission (10%)",
            debit_kobo: commissionKobo,
            credit_kobo: 0,
            reference: `COMMISSION-COMPLETED-${data.id.slice(0, 6).toUpperCase()}`,
          },
        ]);

        // Insert completion message
        await supabase.from("offer_messages").insert({
          offer_id: data.id,
          sender_id: data.seller_id,
          sender_type: "system",
          sender_name: "Akube9ja Settlement Ledger",
          text: `✅ Transaction completed. Seller payout of ₦${(sellerPayoutKobo / 100).toLocaleString("en-NG")} credited (₦${(commissionKobo / 100).toLocaleString("en-NG")} platform commission deducted).`,
          message_type: "completed",
          data: {
            amountKobo: sellerPayoutKobo,
            commissionKobo,
          },
        });

      } catch (payoutErr) {
        console.warn("Failed to process seller payout on completion:", payoutErr);
      }
    }

    // Written by the server because it decides whose turn it is to respond
    if (newPriceKobo !== null) {
      const { error: counterMsgErr } = await supabase.from("offer_messages").insert({
        offer_id: id,
        sender_id: userId,
        sender_type: actorRole,
        sender_name: auth.user.name,
        text: `Counter-offer proposed: ₦${(newPriceKobo / 100).toLocaleString("en-NG")}. Let me know if this works for you.`,
        message_type: "offer_counter",
        data: { amountKobo: newPriceKobo },
      });
      if (counterMsgErr) throw counterMsgErr;
    }

    // Persist new (client-generated) audit messages to offer_messages
    // Cancellations already have a server-written message above
    if (Array.isArray(messages) && targetStatus !== "cancelled") {
      const messageTypeMap: Record<string, string> = {
        message: "text",
        text: "text",
        counter: "offer_counter",
        offer: "offer_counter",
        offer_counter: "offer_counter",
        accept: "accept",
        escrow_lock: "escrow_lock",
        otp_generated: "otp_handshake",
        otp_verified: "otp_handshake",
        otp_handshake: "otp_handshake",
        completed: "completed",
        dispute: "dispute",
      };
      for (const msg of messages.slice(0, 5)) {
        // Only persist client-generated pseudo-IDs; real UUIDs are already in the DB.
        // Omit the id so Postgres gen_random_uuid() assigns a valid UUID.
        if (typeof msg?.id !== "string" || !(msg.id.startsWith("sys-") || msg.id.startsWith("counter-") || msg.id.startsWith("msg-"))) {
          continue;
        }
        const text = String(msg.text || "").trim().slice(0, 2000);
        if (!text) continue;

        // Milestone messages are only believable when this request caused the milestone
        const requestedType = messageTypeMap[msg.type || "message"] || "text";
        if (requestedType === "offer_counter") continue;
        const dbType = statusChanged ? requestedType : "text";
        const isSystem = msg.sender === "system" && dbType !== "text";
        const { error: msgError } = await supabase.from("offer_messages").insert({
          offer_id: id,
          sender_id: userId,
          sender_type: isSystem ? "system" : actorRole,
          sender_name: isSystem ? "Akube9ja" : auth.user.name,
          text,
          message_type: dbType,
          data: dbType === "text" ? {} : { amountKobo: Number(data.amount_kobo), actedByRole: actorRole, acceptedByRole: actorRole },
          created_at: new Date().toISOString(),
        });
        if (msgError) console.warn("Could not insert message:", msgError);
      }
    }

    // Always mark the listing status when offer moves to a terminal/active state
    if (statusChanged && (status === "accepted" || status === "in_collection" || status === "completed")) {
      try {
        // When completed, always force listing to "sold" regardless of prior state
        const listingStatus = status === "completed" ? "sold" : (status === "accepted" ? "reserved" : "sold");

        await supabase
          .from("listings")
          .update({ status: listingStatus, updated_at: new Date().toISOString() })
          .eq("id", data.listing_id);
      } catch (listingErr) {
        console.warn("Failed to update listing status on offer status change:", listingErr);
      }
    }

    // Reject all other pending/countered offers on this listing when item is sold/reserved
    if (statusChanged && (status === "accepted" || status === "in_collection" || status === "completed")) {
      try {
        const { data: competingOffers } = await supabase
          .from("offers")
          .select("id, buyer_id, amount_kobo, buyer:profiles!buyer_id(full_name, email)")
          .eq("listing_id", data.listing_id)
          .neq("id", id)
          .in("status", ["pending", "countered"]);

        if (competingOffers && competingOffers.length > 0) {
          const competingIds = competingOffers.map((o) => o.id);

          await supabase
            .from("offers")
            .update({ status: "cancelled", updated_at: new Date().toISOString() })
            .in("id", competingIds);

          const listingTitle = (existingOffer.listing as any)?.title || "this item";
          const soldAmountNaira = `₦${(Number(data.amount_kobo || 0) / 100).toLocaleString("en-NG")}`;
          const itemSold = status === "completed";
          const statusText = itemSold ? "sold" : "reserved by another buyer";

          await Promise.all(
            competingOffers.map(async (o) => {
              const buyerId = o.buyer_id;
              const buyerProfile = (o as any).buyer as any;
              const buyerName = buyerProfile?.full_name || "Buyer";
              const buyerEmail = buyerProfile?.email || "";

              // 1) In-app notification (item-sold status report)
              try {
                await createLiveNotification({
                  userId: buyerId,
                  type: "item_sold",
                  title: "Item Sold - Offer Closed",
                  body: `The item "${listingTitle}" has been ${statusText} for ${soldAmountNaira}. Your offer (₦${(Number(o.amount_kobo || 0) / 100).toLocaleString("en-NG")}) has been cancelled.`,
                  data: {
                    listingId: data.listing_id,
                    listingTitle,
                    status,
                    soldAmountKobo: data.amount_kobo,
                    cancelledOfferId: o.id,
                    completedOfferId: id,
                  },
                });
              } catch (notifErr) {
                console.warn(`Failed to create in-app notification for buyer ${buyerId}:`, notifErr);
              }

              // 2) Push notification
              try {
                await sendPushToUser(buyerId, {
                  title: "Item Sold - Offer Closed",
                  body: `The item "${listingTitle}" has been ${statusText}. Your offer has been closed. Check your dashboard.`,
                  url: "/dashboard/buy",
                });
              } catch (pushErr) {
                console.warn(`Failed to send item-sold push to buyer ${buyerId}:`, pushErr);
              }

              // 3) WhatsApp notification
              try {
                await sendWhatsAppItemSold({
                  buyerUserId: buyerId,
                  listingTitle,
                  soldAmountNaira,
                });
              } catch (waErr) {
                console.warn(`[Numa] Failed to send item-sold WhatsApp alert to buyer ${buyerId}:`, waErr);
              }

              // 4) Email notification
              if (buyerEmail) {
                try {
                  await sendEmail({
                      to: buyerEmail,
                      alertUserId: buyerId,
                      subject: `Item Sold: "${listingTitle}"`,
                      text: `Hello ${buyerName},\n\nThe item "${listingTitle}" has been ${statusText} for ${soldAmountNaira}. Your offer of ₦${(Number(o.amount_kobo || 0) / 100).toLocaleString("en-NG")} has been cancelled.\n\nYou can view other available items on the marketplace.\n\nAkube9ja Team`,
                });
                } catch (emailErr) {
                  console.warn(`Failed to send item-sold email to buyer ${buyerId}:`, emailErr);
                }
              }
            })
          );
        }
      } catch (compErr) {
        console.warn("Failed to handle competing offers on status change:", compErr);
      }
    }

    // Send role-aware push notifications to participants on status change
    if (statusChanged) try {
      const amountNairaFormatted = `₦${(Number(data.amount_kobo || 0) / 100).toLocaleString("en-NG")}`;
      const counterAmount = amountNairaFormatted;

      // Dynamic routing: determine who acted vs who receives
      const actorIsSeller = userId === existingOffer.seller_id;
      const targetUserId = actorIsSeller ? existingOffer.buyer_id : existingOffer.seller_id;
      const actorName = actorIsSeller
        ? (existingOffer.seller as any)?.full_name || "Seller"
        : (existingOffer.buyer as any)?.full_name || "Buyer";
      const listingTitle = (existingOffer.listing as any)?.title || "Listing";

      if (targetStatus === "in_collection") {
        // Milestone: Escrow funded — notify BOTH seller and buyer with role-tailored notifications
        const buyerDisplayName = (existingOffer.buyer as any)?.full_name || (Array.isArray(existingOffer.buyer) ? (existingOffer.buyer[0] as any)?.full_name : null) || "Buyer";
        await Promise.allSettled([
          sendPushToUser(existingOffer.seller_id, {
            title: "🔒 Payment Locked in Escrow!",
            body: `${buyerDisplayName} locked ${counterAmount} in escrow for "${listingTitle}". Handover address unlocked — prepare item.`,
            url: "/dashboard/sell",
          }),
          sendPushToUser(existingOffer.buyer_id, {
            title: "🛡️ Payment Protected in Escrow",
            body: `Your payment of ${counterAmount} is locked in escrow custody for "${listingTitle}". Inspect item before sharing OTP.`,
            url: "/dashboard/buy",
          }),
          createLiveNotification({
            userId: existingOffer.seller_id,
            type: "in_collection",
            title: "Payment Locked in Escrow",
            body: `Buyer deposited ${counterAmount} into escrow custody for "${listingTitle}". Handover address revealed.`,
            data: { offerId: id, listingId: data.listing_id, amountKobo: data.amount_kobo },
          }),
          createLiveNotification({
            userId: existingOffer.buyer_id,
            type: "escrow_funded",
            title: "Payment Protected in Escrow",
            body: `Your payment of ${counterAmount} is secured in escrow. Collection terminal ready.`,
            data: { offerId: id, listingId: data.listing_id, amountKobo: data.amount_kobo },
          }),
          sendWhatsAppEscrowFunded({
            sellerUserId: existingOffer.seller_id,
            buyerUserId: existingOffer.buyer_id,
            buyerName: buyerDisplayName,
            listingTitle,
            amountNaira: counterAmount,
          }),
        ]);
      } else if (targetStatus === "completed") {
        // Milestone: Handshake completed — notify BOTH seller (wallet payout) and buyer (confirmation)
        const netPayoutNaira = `₦${(Math.round(Number(data.amount_kobo || 0) * 0.9) / 100).toLocaleString("en-NG")}`;
        await Promise.allSettled([
          sendPushToUser(existingOffer.seller_id, {
            title: "💰 Payout Released to Wallet!",
            body: `Handshake OTP verified for "${listingTitle}". Net payout of ${netPayoutNaira} credited to your wallet.`,
            url: "/dashboard/wallet",
          }),
          sendPushToUser(existingOffer.buyer_id, {
            title: "✅ Collection Handover Completed",
            body: `Handshake OTP verified for "${listingTitle}". Physical handover verified. Thank you for trading on Akube9ja!`,
            url: "/dashboard/buy",
          }),
          createLiveNotification({
            userId: existingOffer.seller_id,
            type: "transaction_completed",
            title: "Payout Released to Wallet",
            body: `Handshake verified. Net payout of ${netPayoutNaira} credited to your wallet balance.`,
            data: { offerId: id, listingId: data.listing_id, amountKobo: data.amount_kobo },
          }),
          createLiveNotification({
            userId: existingOffer.buyer_id,
            type: "transaction_completed",
            title: "Transaction Completed",
            body: `Physical handover for "${listingTitle}" verified and completed.`,
            data: { offerId: id, listingId: data.listing_id },
          }),
          sendWhatsAppCompleted({
            sellerUserId: existingOffer.seller_id,
            buyerUserId: existingOffer.buyer_id,
            listingTitle,
            netPayoutNaira,
          }),
        ]);
      } else {
        // Interactive negotiation status: notify the other party
        let title: string;
        let body: string;
        let targetUrl = actorIsSeller ? "/dashboard/buy" : "/dashboard/sell";
        let notifType: any = "system_message";

        if (targetStatus === "countered") {
          notifType = "offer_countered";
          if (actorIsSeller) {
            title = `🏷️ Counter-Offer from Seller`;
            body = `${actorName} counter-offered ${counterAmount} on "${listingTitle}". Tap to accept, counter back, or decline.`;
          } else {
            title = `🏷️ Buyer Proposed Counter-Offer`;
            body = `${actorName} proposed a counter-offer of ${counterAmount} on "${listingTitle}". Tap to review and respond.`;
          }
        } else if (targetStatus === "accepted") {
          notifType = "offer_accepted";
          if (actorIsSeller) {
            title = `🎉 Offer Accepted by Seller!`;
            body = `${actorName} accepted your offer of ${counterAmount} for "${listingTitle}". Tap to deposit funds in protected escrow.`;
          } else {
            title = `🤝 Counter-Offer Accepted by Buyer`;
            body = `${actorName} accepted your counter-offer of ${counterAmount} for "${listingTitle}". Awaiting escrow payment.`;
          }
        } else if (targetStatus === "cancelled") {
          notifType = "offer_cancelled";
          const isBuyerCancellation = existingOffer.buyer_id === userId;
          const cancellationReasonText = cancelReason ? ` Reason: ${cancelReason}` : "";

          if (actorIsSeller) {
            title = `❌ Offer Declined by Seller`;
            body = `${actorName} declined the negotiation for "${listingTitle}".`;
            targetUrl = "/marketplace";
          } else {
            title = `❌ Offer Cancelled by Buyer`;
            body = `${actorName} cancelled their offer on "${listingTitle}".${cancellationReasonText}`;
            targetUrl = "/dashboard/sell";
          }
        } else {
          title = `Transaction Status: ${targetStatus.replace("_", " ")}`;
          body = `Your transaction on "${listingTitle}" changed to ${targetStatus}.`;
        }

        const statusWhatsAppPromise = (async () => {
          try {
            if (targetStatus === "countered") {
              await sendWhatsAppCounterOffer({
                targetUserId,
                actorName,
                isActorSeller: actorIsSeller,
                listingTitle,
                counterAmountNaira: counterAmount,
              });
            } else if (targetStatus === "accepted") {
              await sendWhatsAppOfferAccepted({
                targetUserId,
                actorName,
                isActorSeller: actorIsSeller,
                listingTitle,
                acceptedAmountNaira: counterAmount,
              });
            } else if (targetStatus === "cancelled") {
              await sendWhatsAppCancelled({
                targetUserId,
                actorName,
                listingTitle,
                isActorSeller: actorIsSeller,
              });
            }
          } catch (waErr) {
            console.warn("[Numa] Failed to send status change WhatsApp alert:", waErr);
          }
        })();

        await Promise.allSettled([
          sendPushToUser(targetUserId, {
            title,
            body,
            url: targetUrl,
          }),
          createLiveNotification({
            userId: targetUserId,
            type: notifType,
            title,
            body,
            data: {
              offerId: id,
              listingId: data.listing_id,
              status: targetStatus,
              amountKobo: data.amount_kobo,
            },
          }),
          statusWhatsAppPromise,
        ]);
      }
    } catch (pushErr) {
      console.warn("Failed to send push notification on status change:", pushErr);
    }

    return NextResponse.json({
      success: true,
      otpSent,
      offer: {
        ...data,
        amountKobo: data.amount_kobo,
        originalPriceKobo: data.original_price_kobo,
        listingId: data.listing_id,
        buyerId: data.buyer_id,
        sellerId: data.seller_id,
      },
    });
  } catch (err: any) {
    console.error("PATCH /api/offers error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update offer" },
      { status: 500 }
    );
  }
}
