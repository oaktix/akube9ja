import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, phone, password } = body;

    if (!name || !phone || !password) {
      return NextResponse.json(
        { success: false, error: "Name, phone number, and password are required." },
        { status: 400 }
      );
    }

    // Validate Nigerian phone format (10-11 digits)
    const phoneDigits = phone.replace(/\s/g, "");
    if (!/^[0-9]{10,11}$/.test(phoneDigits)) {
      return NextResponse.json(
        { success: false, error: "Enter a valid Nigerian phone number (10–11 digits)." },
        { status: 400 }
      );
    }

    const cleanEmail = email ? email.toLowerCase().trim() : "";
    const formattedPhone = phoneDigits.startsWith("0")
      ? `+234${phoneDigits.slice(1)}`
      : phoneDigits.startsWith("+234")
        ? phoneDigits
        : `+234${phoneDigits}`;

    const supabase = createAdminClient();

    // 1. Create user in Supabase Auth via Admin API
    const authPayload: Record<string, any> = {
      email: cleanEmail || undefined,
      password: password,
      email_confirm: true,
      user_metadata: {
        full_name: name.trim(),
        phone: formattedPhone,
      },
    };

    // Omit email entirely when not provided (phone becomes the primary identifier)
    if (!cleanEmail) {
      delete authPayload.email;
    }

    const { data: authData, error: authErr } = await supabase.auth.admin.createUser(authPayload);

    let userId: string;

    if (authErr) {
      // If user already exists in auth.users, fetch their profile or return clear error
      if (authErr.message.toLowerCase().includes("already registered") || authErr.message.toLowerCase().includes("unique")) {
        // Find existing profile by email or phone
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("id, email, phone_number")
          .or(`email.eq.${cleanEmail},phone_number.eq.${formattedPhone}`)
          .maybeSingle();

        if (existingProfile?.id) {
          return NextResponse.json(
            { success: false, error: "An account with this email or phone already exists. Please sign in instead." },
            { status: 409 }
          );
        }
      }

      console.error("Supabase admin.createUser error:", authErr.message);
      return NextResponse.json(
        { success: false, error: authErr.message },
        { status: 400 }
      );
    } else {
      userId = authData.user.id;
    }

    // 2. Upsert Profile into public.profiles (phone unverified until OTP is confirmed)
    const { error: profileErr } = await supabase
      .from("profiles")
      .upsert({
        id: userId,
        email: cleanEmail || null,
        full_name: name.trim(),
        phone_number: formattedPhone,
        role: "buyer",
        is_nin_verified: false,
        is_bvn_verified: false,
        phone_verified: false,
        area: "Ikeja",
        city: "Ikeja",
        state: "Lagos",
      }, { onConflict: "id" });

    if (profileErr) {
      console.warn("Error creating profile record:", profileErr.message);
    }

    // 3. Upsert Wallet with a unique virtual account number
    const acctNum = "9" + Math.floor(100000000 + Math.random() * 900000000).toString();
    const { error: walletErr } = await supabase
      .from("wallets")
      .upsert({
        user_id: userId,
        available_balance_kobo: 0,
        escrow_locked_kobo: 0,
        lifetime_settled_kobo: 0,
        virtual_account_number: acctNum,
        virtual_bank_name: "Providus Bank",
        wallet_pin: "1234",
      }, { onConflict: "user_id" });

    if (walletErr) {
      console.warn("Error creating wallet record:", walletErr.message);
    }

    return NextResponse.json({
      success: true,
      phoneVerified: false,
      user: {
        id: userId,
        email: cleanEmail || null,
        name: name.trim(),
        phone: formattedPhone,
        role: "user",
        isNinVerified: false,
        isBvnVerified: false,
        phoneVerified: false,
        avatar: null,
        address: {
          houseNumber: "",
          landmark: "",
          area: "Ikeja",
          city: "Lagos",
          state: "Lagos",
        },
      },
    });
  } catch (err: any) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal registration error" },
      { status: 500 }
    );
  }
}
