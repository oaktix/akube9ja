import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, phone, password } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: "Name, email, and password are required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const supabase = createAdminClient();

    // 1. Create user in Supabase Auth via Admin API (bypasses rate limits and auto-confirms email)
    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
      email: cleanEmail,
      password: password,
      email_confirm: true,
      user_metadata: {
        full_name: name.trim(),
        phone: phone ? phone.trim() : "",
      },
    });

    let userId: string;

    if (authErr) {
      // If user already exists in auth.users, fetch their profile or return clear error
      if (authErr.message.toLowerCase().includes("already registered") || authErr.message.toLowerCase().includes("unique")) {
        // Find existing profile
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("id")
          .eq("email", cleanEmail)
          .maybeSingle();

        if (existingProfile?.id) {
          return NextResponse.json(
            { success: false, error: "An account with this email already exists. Please sign in instead." },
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

    // 2. Upsert Profile into public.profiles
    const { error: profileErr } = await supabase
      .from("profiles")
      .upsert({
        id: userId,
        email: cleanEmail,
        full_name: name.trim(),
        phone_number: phone ? phone.trim() : "",
        role: "buyer",
        is_nin_verified: false,
        is_bvn_verified: false,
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
      user: {
        id: userId,
        email: cleanEmail,
        name: name.trim(),
        phone: phone ? phone.trim() : "",
        role: "user",
        isNinVerified: false,
        isBvnVerified: false,
        avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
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
