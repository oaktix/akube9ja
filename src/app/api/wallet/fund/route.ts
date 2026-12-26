import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireActiveUser } from "@/lib/apiAuth";

export async function POST(request: NextRequest) {
  // TEST ONLY: credits the caller's own wallet with simulated money. Remove before launch.
  try {
    const auth = await requireActiveUser();
    if (auth.response) return auth.response;

    const userId = auth.user.id;
    const { amountKobo } = await request.json();

    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      return NextResponse.json(
        { success: false, error: "A positive amount is required." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Fetch existing wallet
    const { data: walletData, error: fetchErr } = await supabase
      .from("wallets")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    const existingBalance = walletData?.available_balance_kobo || 0;
    const newBalance = existingBalance + Number(amountKobo);

    const { error: upsertErr } = await supabase
      .from("wallets")
      .upsert({
        user_id: userId,
        available_balance_kobo: newBalance,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });

    if (upsertErr) {
      console.error("Wallet fund upsert error:", upsertErr);
      return NextResponse.json({ success: false, error: upsertErr.message }, { status: 500 });
    }

    // Record ledger transaction
    const ref = `DEP-${Date.now().toString().slice(-6)}`;
    try {
      await supabase.from("ledger_transactions").insert({
        user_id: userId,
        transaction_ref: ref,
        account: "Settlement Clearing Reserve",
        debit_kobo: 0,
        credit_kobo: amountKobo,
        reference: `Instant Wallet Funding via Dedicated Bank Transfer`,
      });
    } catch (lErr) {
      console.warn("Ledger insert non-fatal warning:", lErr);
    }

    return NextResponse.json({
      success: true,
      newBalanceKobo: newBalance,
    });
  } catch (err: any) {
    console.error("POST /api/wallet/fund error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
