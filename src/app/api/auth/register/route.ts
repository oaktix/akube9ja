import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPhoneToE164, isNigerianMobile } from "@/lib/phone";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.toLowerCase().trim() : "";
    const password = body.password;
    const phone = typeof body.phone === "string" && isNigerianMobile(body.phone) ? formatPhoneToE164(body.phone) : null;

    const invalid =
      name.length < 2 || name.length > 120
        ? "Please enter your full name."
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          ? "Enter a valid email address."
          : !phone
            ? "Enter a valid Nigerian mobile number (e.g. 08012345678)."
            : typeof password !== "string" || password.length < 8 || password.length > 72
              ? "Password must be 8 to 72 characters."
              : null;
    if (invalid) return NextResponse.json({ success: false, error: invalid }, { status: 400 });

    const supabase = createAdminClient();
    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name, phone },
    });

    if (authErr) {
      const exists = authErr.code === "email_exists" || /already|exists|registered/i.test(authErr.message);
      if (!exists) console.error("createUser error:", authErr.message);
      return NextResponse.json(
        {
          success: false,
          error: exists
            ? "An account with this email already exists. Please sign in instead."
            : "We could not create your account. Please check your details and try again.",
        },
        { status: exists ? 409 : 400 }
      );
    }

    const userId = authData.user.id;
    const { error: profileErr } = await supabase.from("profiles").upsert(
      {
        id: userId,
        email,
        full_name: name,
        phone_number: phone,
        role: "buyer",
        is_nin_verified: false,
        is_bvn_verified: false,
        phone_verified: false,
      },
      { onConflict: "id" }
    );

    // A database trigger normally creates the wallet; this only fills the gap if it did not
    const { error: walletErr } = profileErr
      ? { error: null }
      : await supabase.from("wallets").upsert(
          {
            user_id: userId,
            virtual_account_number: "9" + Math.floor(100000000 + Math.random() * 900000000),
            virtual_bank_name: "Providus Bank",
          },
          { onConflict: "user_id", ignoreDuplicates: true }
        );

    if (profileErr || walletErr) {
      console.error("Registration rolled back:", (profileErr || walletErr)?.message);
      await supabase.from("profiles").delete().eq("id", userId);
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { success: false, error: "We could not finish creating your account. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, user: { id: userId, email, name, phone } });
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
