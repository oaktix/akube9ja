import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPhoneToE164 } from "@/lib/rimbra";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, code, newPassword } = body;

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

    if (!newPassword || newPassword.length < 8) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 8 characters." },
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

    // Find the user profile by phone number
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email, phone_number")
      .eq("phone_number", formattedPhone)
      .maybeSingle();

    if (!profile?.id) {
      return NextResponse.json(
        { success: false, error: "No account found with this phone number." },
        { status: 404 }
      );
    }

    // Update the user's password via Supabase Admin API
    const { error: updateErr } = await supabase.auth.admin.updateUserById(
      profile.id,
      { password: newPassword }
    );

    if (updateErr) {
      console.error("Supabase admin.updateUserById error:", updateErr.message);
      return NextResponse.json(
        { success: false, error: updateErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      phone: formattedPhone,
    });
  } catch (err: any) {
    console.error("POST /api/auth/reset-password error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
