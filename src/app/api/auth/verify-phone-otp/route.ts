import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPhoneToE164 } from "@/lib/rimbra";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, code } = body;

    if (!phone || typeof phone !== "string") {
      return NextResponse.json(
        { success: false, error: "A valid phone number is required." },
        { status: 400 }
      );
    }

    if (!code || typeof code !== "string" || !/^\d{6}$/.test(code.trim())) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 6-digit verification code." },
        { status: 400 }
      );
    }

    const formattedPhone = formatPhoneToE164(phone.trim());
    if (!formattedPhone) {
      return NextResponse.json(
        { success: false, error: "Invalid phone number." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Find the most recent unverified, unexpired code for this phone
    const { data: records, error: fetchErr } = await supabase
      .from("phone_verifications")
      .select("id, code, expires_at, verified, attempts")
      .eq("phone", formattedPhone)
      .eq("verified", false)
      .order("created_at", { ascending: false })
      .limit(5);

    if (fetchErr) {
      console.error("Error fetching phone verification records:", fetchErr.message);
      return NextResponse.json(
        { success: false, error: "Verification lookup failed." },
        { status: 500 }
      );
    }

    const now = new Date().toISOString();
    const record = records?.find(
      (r) => !r.verified && new Date(r.expires_at) > new Date(now) && (r.attempts || 0) < 5
    );

    if (!record) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired verification code. Request a new one." },
        { status: 400 }
      );
    }

    // Increment attempt counter
    await supabase
      .from("phone_verifications")
      .update({ attempts: (record.attempts || 0) + 1 })
      .eq("id", record.id);

    // Check code match
    if (record.code !== code.trim()) {
      return NextResponse.json(
        { success: false, error: "Incorrect verification code. Please try again." },
        { status: 400 }
      );
    }

    // Mark code as verified
    await supabase
      .from("phone_verifications")
      .update({ verified: true })
      .eq("id", record.id);

    // Mark the matching profile as phone-verified (if one exists for this phone)
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("phone_number", formattedPhone)
      .maybeSingle();

    if (profile?.id) {
      await supabase
        .from("profiles")
        .update({ phone_verified: true, phone_verified_at: now })
        .eq("id", profile.id);
    }

    return NextResponse.json({
      success: true,
      phone: formattedPhone,
      phoneVerified: true,
    });
  } catch (err: any) {
    console.error("POST /api/auth/verify-phone-otp error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
