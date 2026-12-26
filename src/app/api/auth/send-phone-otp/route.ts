import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/apiAuth";
import { sendVerificationOtpWhatsApp } from "@/lib/numa";
import { checkOtpRateLimit, issueOtp, type OtpPurpose } from "@/lib/otp";
import { formatPhoneToE164, isNigerianMobile } from "@/lib/phone";

/**
 * POST { phone, purpose? }
 * Default: verifies a phone for the signed-in user.
 * purpose "reset_password": no session needed; never reveals whether an account exists.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const phone = typeof body.phone === "string" && isNigerianMobile(body.phone) ? formatPhoneToE164(body.phone) : null;
    if (!phone) {
      return NextResponse.json(
        { success: false, error: "Enter a valid Nigerian mobile number (e.g. 08012345678)." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: owner, error: ownerErr } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("phone_number", phone)
      .eq("phone_verified", true)
      .limit(1)
      .maybeSingle();
    if (ownerErr) throw ownerErr;

    let purpose: OtpPurpose;
    let name: string;

    if (body.purpose === "reset_password") {
      if (!owner) return NextResponse.json({ success: true, phone });
      purpose = { type: "reset_password" };
      name = owner.full_name;
    } else {
      const auth = await requireUser();
      if (auth.response) return auth.response;
      if (owner && owner.id !== auth.user.id) {
        return NextResponse.json(
          { success: false, error: "This phone number is already verified on another account." },
          { status: 409 }
        );
      }
      purpose = { type: "verify_phone", userId: auth.user.id };
      name = auth.user.name;
    }

    const limited = await checkOtpRateLimit(phone);
    if (limited) {
      return NextResponse.json({ success: false, error: limited.error }, { status: limited.status });
    }

    const otpCode = await issueOtp(phone, purpose);
    const result = await sendVerificationOtpWhatsApp({ to: phone, name, otpCode });
    if (!result.success) {
      console.error("OTP dispatch failed:", result.error);
      return NextResponse.json(
        { success: false, error: "We could not send your WhatsApp code. Please try again shortly." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true, phone, mocked: result.mocked || undefined });
  } catch (err) {
    console.error("POST /api/auth/send-phone-otp error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
