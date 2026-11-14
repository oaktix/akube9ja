import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, pin } = body;

    if (!userId || !pin || String(pin).trim().length !== 4) {
      return NextResponse.json(
        { success: false, error: "Valid userId and 4-digit PIN are required." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const cleanPin = String(pin).trim();

    const { error } = await supabase
      .from("wallets")
      .upsert(
        {
          user_id: userId,
          wallet_pin: cleanPin,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    if (error) {
      console.error("Wallet PIN update error:", error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("POST /api/wallet/pin error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
