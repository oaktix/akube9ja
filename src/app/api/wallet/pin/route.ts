import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/apiAuth";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const userId = auth.user.id;
    const { pin } = await request.json();

    if (!/^\d{4}$/.test(String(pin ?? "").trim())) {
      return NextResponse.json(
        { success: false, error: "PIN must be exactly 4 digits." },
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
