import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { consumeOtp } from "@/lib/otp";
import { formatPhoneToE164 } from "@/lib/phone";

/** POST { phone, code, newPassword } - the code is checked and used here, in one step. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const phone = formatPhoneToE164(body.phone);
    const code = String(body.code ?? "").trim();
    const newPassword = body.newPassword;

    if (!phone || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { success: false, error: "Enter the 6-digit code sent to your phone.", code: "INVALID_CODE" },
        { status: 400 }
      );
    }
    if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 72) {
      return NextResponse.json(
        { success: false, error: "Password must be 8 to 72 characters." },
        { status: 400 }
      );
    }

    const result = await consumeOtp(phone, { type: "reset_password" }, code);
    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error, code: "INVALID_CODE" },
        { status: result.status }
      );
    }

    const supabase = createAdminClient();
    const { data: profiles, error: profileErr } = await supabase
      .from("profiles")
      .select("id")
      .eq("phone_number", phone)
      .eq("phone_verified", true)
      .limit(2);
    if (profileErr) throw profileErr;
    if (profiles?.length !== 1) {
      return NextResponse.json(
        { success: false, error: "We could not match this number to one account. Please contact support." },
        { status: 409 }
      );
    }

    const { error } = await supabase.auth.admin.updateUserById(profiles[0].id, { password: newPassword });
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/auth/reset-password error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
