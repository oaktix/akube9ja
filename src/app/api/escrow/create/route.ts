import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { listingId, buyerId, sellerId, amountKobo, walletPin } = body;

    if (!listingId || !buyerId || !sellerId || !amountKobo || !walletPin) {
      return NextResponse.json(
        { success: false, error: "Missing required escrow fields." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 1. Fetch buyer wallet and verify PIN
    const { data: buyerWallet, error: walletErr } = await supabase
      .from("wallets")
      .select("*")
      .eq("user_id", buyerId)
      .maybeSingle();

    if (walletErr || !buyerWallet) {
      return NextResponse.json(
        { success: false, error: "Buyer escrow wallet could not be retrieved." },
        { status: 400 }
      );
    }

    const expectedPin = buyerWallet.wallet_pin || "1234";
    if (String(walletPin).trim() !== expectedPin) {
      return NextResponse.json(
        { success: false, error: "Incorrect 4-digit Wallet PIN." },
        { status: 401 }
      );
    }

    // 2. Check sufficient funds
    const numericAmount = Number(amountKobo);
    const available = Number(buyerWallet.available_balance_kobo || 0);

    if (available < numericAmount) {
      return NextResponse.json(
        {
          success: false,
          error: `Insufficient balance. Available: ₦${(available / 100).toLocaleString()}, Required: ₦${(numericAmount / 100).toLocaleString()}. Please top up your wallet.`,
        },
        { status: 400 }
      );
    }

    // 3. Generate 6-digit OTP
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();

    // 4. Update buyer wallet balances
    const newAvailable = available - numericAmount;
    const newEscrowLocked = Number(buyerWallet.escrow_locked_kobo || 0) + numericAmount;

    await supabase
      .from("wallets")
      .update({
        available_balance_kobo: newAvailable,
        escrow_locked_kobo: newEscrowLocked,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", buyerId);

    // 5. Insert Offer
    const { data: offerData, error: offerErr } = await supabase
      .from("offers")
      .insert({
        listing_id: listingId,
        buyer_id: buyerId,
        seller_id: sellerId,
        amount_kobo: numericAmount,
        original_price_kobo: numericAmount,
        status: "in_collection",
        otp_code: generatedOtp,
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
        user_id: buyerId,
        account: "Buyer Funds Held in Escrow",
        debit_kobo: numericAmount,
        credit_kobo: 0,
        reference: `ESCROW-LOCK-TX-${offerData.id.slice(0, 6).toUpperCase()}`,
      },
    ]);

    // 7. Insert system audit chat message
    await supabase.from("offer_messages").insert({
      offer_id: offerData.id,
      sender_id: buyerId,
      sender_type: "system",
      sender_name: "Akube9ja Settlement Ledger",
      text: `🔒 Escrow payment of ₦${(numericAmount / 100).toLocaleString()} locked from buyer wallet. Seller physical address revealed. 6-Digit Handshake OTP [${generatedOtp}] issued to buyer.`,
      message_type: "escrow_lock",
      data: {
        amountKobo: numericAmount,
        otpCode: generatedOtp,
      },
    });

    return NextResponse.json({
      success: true,
      offerId: offerData.id,
      otpCode: generatedOtp,
    });
  } catch (err: any) {
    console.error("POST /api/escrow/create error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
