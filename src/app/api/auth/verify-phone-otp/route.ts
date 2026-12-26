import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/apiAuth";
import { consumeOtp } from "@/lib/otp";
import { formatPhoneToE164 } from "@/lib/phone";

/** POST { phone, code } - confirms the phone and saves it on the signed-in user's profile. */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const body = await request.json();
    const phone = formatPhoneToE164(body.phone);
    const code = String(body.code ?? "").trim();
    if (!phone || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { success: false, error: "Enter the 6-digit code sent to your phone." },
        { status: 400 }
      );
    }

    const result = await consumeOtp(phone, { type: "verify_phone", userId: auth.user.id }, code);
    if (!result.ok) {
      return NextResponse.json({ success: false, error: result.error }, { status: result.status });
    }

    const supabase = createAdminClient();
    const { data: taken, error: takenErr } = await supabase
      .from("profiles")
      .select("id")
      .eq("phone_number", phone)
      .eq("phone_verified", true)
      .neq("id", auth.user.id)
      .limit(1);
    if (takenErr) throw takenErr;
    if (taken?.length) {
      return NextResponse.json(
        { success: false, error: "This phone number is already verified on another account." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from("profiles")
      .update({
        phone_number: phone,
        phone_verified: true,
        phone_verified_at: now,
        pending_phone_number: null,
        updated_at: now,
      })
      .eq("id", auth.user.id);
    if (error) throw error;

    return NextResponse.json({ success: true, phone, phoneVerified: true });
  } catch (err) {
    console.error("POST /api/auth/verify-phone-otp error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
