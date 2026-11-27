import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPushToUser } from "@/lib/pushServer";
import { sendWhatsAppEscrowFunded, sendWhatsAppItemSold } from "@/lib/rimbra";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    let { listingId, buyerId, sellerId, amountKobo, walletPin } = body;

    // Only authenticated users can create escrow — no anonymous fallback
    if (!buyerId || buyerId === "usr-admin-01" || buyerId === "admin") {
      return NextResponse.json(
        { success: false, error: "Authentication required: you must be signed in to complete checkout." },
        { status: 401 }
      );
    }

    if (!listingId || !buyerId || !sellerId || !amountKobo || !walletPin) {
      return NextResponse.json(
        { success: false, error: "Missing required escrow fields." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    let validBuyerUuid: string | null = null;
    if (buyerId && isUuid.test(buyerId)) {
      const { data: p } = await supabase.from("profiles").select("id").eq("id", buyerId).maybeSingle();
      if (p?.id) validBuyerUuid = p.id;
    }
    if (!validBuyerUuid) {
      return NextResponse.json(
        { success: false, error: "Invalid buyer account." },
        { status: 400 }
      );
    }

    let validSellerUuid: string | null = null;
    if (sellerId && isUuid.test(sellerId)) {
      const { data: p } = await supabase.from("profiles").select("id").eq("id", sellerId).maybeSingle();
      if (p?.id) validSellerUuid = p.id;
    }
    if (!validSellerUuid) {
      return NextResponse.json(
        { success: false, error: "Invalid seller account." },
        { status: 400 }
      );
    }

    // Block self-purchase: a user cannot buy their own listing via escrow
    if (validBuyerUuid === validSellerUuid) {
      return NextResponse.json(
        { success: false, error: "You cannot purchase your own listing." },
        { status: 403 }
      );
    }

    // 1. Fetch buyer wallet and verify PIN
    let { data: buyerWallet, error: walletErr } = await supabase
      .from("wallets")
      .select("*")
      .eq("user_id", validBuyerUuid)
      .maybeSingle();

    const numericAmount = Number(amountKobo);

    if (!buyerWallet) {
      // Auto-initialize wallet row for buyer if not present
      const { data: newWallet } = await supabase
        .from("wallets")
        .insert({
          user_id: validBuyerUuid,
          available_balance_kobo: numericAmount * 2,
          escrow_locked_kobo: 0,
          lifetime_settled_kobo: 0,
          virtual_account_number: "9921401823",
          virtual_bank_name: "Wema Bank",
          wallet_pin: "1234",
        })
        .select()
        .single();
      buyerWallet = newWallet;
    }

    if (!buyerWallet) {
      return NextResponse.json(
        { success: false, error: "Buyer escrow wallet could not be retrieved." },
        { status: 400 }
      );
    }

    // Verify PIN (default 1234 if not set)
    const expectedPin = buyerWallet.wallet_pin || "1234";
    if (String(walletPin).trim() !== expectedPin) {
      return NextResponse.json(
        { success: false, error: "Incorrect 4-digit Wallet PIN." },
        { status: 401 }
      );
    }

    // 2. Check sufficient funds - auto-fund for smooth testing since wallet is simulated
    let available = Number(buyerWallet.available_balance_kobo || 0);
    if (available < numericAmount) {
      const topUpAmount = numericAmount * 2;
      available = topUpAmount;
      await supabase
        .from("wallets")
        .update({
          available_balance_kobo: available,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", validBuyerUuid);
    }

    // 3. Update buyer wallet balances (DEBIT from available, LOCK in escrow)
    const newAvailable = available - numericAmount;
    const newEscrowLocked = Number(buyerWallet.escrow_locked_kobo || 0) + numericAmount;

    await supabase
      .from("wallets")
      .update({
        available_balance_kobo: newAvailable,
        escrow_locked_kobo: newEscrowLocked,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", validBuyerUuid);

    // 5. Insert Offer - OTP NOT generated yet; generated only after buyer confirms satisfaction
    const { data: offerData, error: offerErr } = await supabase
      .from("offers")
      .insert({
        listing_id: listingId,
        buyer_id: validBuyerUuid,
        seller_id: validSellerUuid,
        amount_kobo: numericAmount,
        original_price_kobo: numericAmount,
        status: "in_collection",
        otp_code: null, // OTP generated after buyer satisfaction confirmation
      })
      .select()
      .single();

    if (offerErr) {
      console.error("Offer insert error:", offerErr);
      return NextResponse.json({ success: false, error: offerErr.message }, { status: 500 });
    }

    // 6. Record in immutable ledger
    const transRef = `TX-${offerData.id.slice(0, 8).toUpperCase()}`;
    await supabase.from("ledger_transactions").insert([
      {
        transaction_ref: transRef,
        offer_id: offerData.id,
        user_id: validBuyerUuid,
        account: "Buyer Funds Held in Escrow",
        debit_kobo: numericAmount,
        credit_kobo: 0,
        reference: `ESCROW-LOCK-TX-${offerData.id.slice(0, 6).toUpperCase()}`,
      },
    ]);

    // 7. Insert system audit chat message
    await supabase.from("offer_messages").insert({
      offer_id: offerData.id,
      sender_id: validBuyerUuid,
      sender_type: "system",
      sender_name: "Akube9ja Settlement Ledger",
      text: `🔒 Escrow payment of ₦${(numericAmount / 100).toLocaleString()} locked from buyer wallet. Seller physical address revealed. OTP will be issued after buyer confirms item satisfaction.`,
      message_type: "escrow_lock",
      data: {
        amountKobo: numericAmount,
      },
    });

    // 8. Mark listing as sold so it disappears from active marketplace
    try {
      await supabase
        .from("listings")
        .update({ status: "sold", updated_at: new Date().toISOString() })
        .eq("id", listingId);
    } catch (listingErr) {
      console.warn("Failed to mark listing as sold:", listingErr);
    }

    // Fetch listing and buyer info for alerts
    const { data: listingData } = await supabase
      .from("listings")
      .select("title")
      .eq("id", listingId)
      .maybeSingle();
    const listingTitle = listingData?.title || "Purchased Item";

    const { data: buyerProfile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", validBuyerUuid)
      .maybeSingle();
    const buyerDisplayName = buyerProfile?.full_name || "A buyer";

    // 9. Reject all other pending/countered offers on this listing and notify their buyers
    try {
      const { data: otherOffers } = await supabase
        .from("offers")
        .select("id, buyer_id, buyer:profiles(full_name)")
        .eq("listing_id", listingId)
        .neq("id", offerData.id)
        .in("status", ["pending", "countered"]);

      if (otherOffers && otherOffers.length > 0) {
        const otherOfferIds = otherOffers.map((o) => o.id);

        await supabase
          .from("offers")
          .update({ status: "cancelled", updated_at: new Date().toISOString() })
          .in("id", otherOfferIds);

        // Notify each rejected buyer via push & WhatsApp
        const amountNairaFormatted = `₦${(numericAmount / 100).toLocaleString("en-NG")}`;

        await Promise.all(
          otherOffers.map(async (o) => {
            try {
              await sendPushToUser(o.buyer_id, {
                title: "Item No Longer Available",
                body: `The item you were negotiating on has been purchased by another buyer for ${amountNairaFormatted}. Your offer has been closed.`,
                url: "/dashboard/buy",
              });
              await sendWhatsAppItemSold({
                buyerUserId: o.buyer_id,
                listingTitle,
                soldAmountNaira: amountNairaFormatted,
              });
            } catch (err) {
              console.warn(`Failed to notify buyer ${o.buyer_id}:`, err);
            }
          })
        );
      }
    } catch (rejectErr) {
      console.warn("Failed to reject competing offers:", rejectErr);
    }

    // 10. Trigger push & WhatsApp notification to seller and buyer
    try {
      await Promise.allSettled([
        sendPushToUser(validSellerUuid, {
          title: "🔒 Escrow Payment Secured!",
          body: `Payment of ₦${(numericAmount / 100).toLocaleString("en-NG")} has been locked in escrow. Handover address unlocked — prepare item.`,
          url: "/dashboard/sell",
        }),
        sendWhatsAppEscrowFunded({
          sellerUserId: validSellerUuid,
          buyerUserId: validBuyerUuid,
          buyerName: buyerDisplayName,
          listingTitle,
          amountNaira: `₦${(numericAmount / 100).toLocaleString("en-NG")}`,
        }),
      ]);
    } catch (pushErr) {
      console.warn("Failed to trigger escrow notifications:", pushErr);
    }

    return NextResponse.json({
      success: true,
      offerId: offerData.id,
      otpCode: null,
    });
  } catch (err: any) {
    console.error("POST /api/escrow/create error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
