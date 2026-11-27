import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPhoneToE164, sendVerificationOtpWhatsApp, isRimbraConfigured } from "@/lib/rimbra";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, name } = body;

    if (!phone || typeof phone !== "string") {
      return NextResponse.json(
        { success: false, error: "A valid phone number is required." },
        { status: 400 }
      );
    }

    const formattedPhone = formatPhoneToE164(phone.trim());
    if (!formattedPhone) {
      return NextResponse.json(
        { success: false, error: "Invalid phone number. Use a Nigerian mobile number (e.g. 08012345678)." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Invalidate any previous unverified codes for this phone
    await supabase
      .from("phone_verifications")
      .update({ verified: true })
      .eq("phone", formattedPhone)
      .eq("verified", false);

    // Generate a secure 6-digit code
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

    const { error: insertErr } = await supabase
      .from("phone_verifications")
      .insert({
        phone: formattedPhone,
        code: otpCode,
        expires_at: expiresAt,
        verified: false,
        attempts: 0,
      });

    if (insertErr) {
      console.error("Error storing phone verification code:", insertErr.message);
      return NextResponse.json(
        { success: false, error: "Failed to generate verification code." },
        { status: 500 }
      );
    }

    // Dispatch via WhatsApp
    const senderName = name?.trim() || "Akube9ja Member";
    const result = await sendVerificationOtpWhatsApp({
      to: formattedPhone,
      name: senderName,
      otpCode,
    });

    if (!result.success) {
      // Code is stored even if WhatsApp fails; surface the error but keep code valid for retry
      return NextResponse.json(
        { success: false, error: result.error || "Failed to send WhatsApp verification code." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      phone: formattedPhone,
      mocked: !isRimbraConfigured(),
      // In mock mode without live keys, provide the code so the UI can be tested end-to-end
      mockCode: !isRimbraConfigured() ? otpCode : undefined,
    });
  } catch (err: any) {
    console.error("POST /api/auth/send-phone-otp error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
