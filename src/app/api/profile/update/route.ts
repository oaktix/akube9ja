import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const userId = body.userId || body.id;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "User ID is required" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Map admin id
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const targetId = (userId === "usr-admin-01" || userId === "admin")
      ? "e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01"
      : userId;

    if (!isUuid.test(targetId)) {
      return NextResponse.json(
        { success: false, error: `Invalid user UUID: ${targetId}` },
        { status: 400 }
      );
    }

    // Name immutability: once NIN or BVN is verified, the full name cannot be changed
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("full_name, is_nin_verified, is_bvn_verified")
      .eq("id", targetId)
      .maybeSingle();

    const nameLocked =
      existingProfile &&
      (existingProfile.is_nin_verified === true || existingProfile.is_bvn_verified === true);

    if ((body.name !== undefined || body.fullName !== undefined) && nameLocked) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Your full name is locked because your identity (NIN or BVN) has been verified. It can no longer be changed.",
          code: "NAME_LOCKED",
        },
        { status: 403 }
      );
    }

    // Build profile updates
    const profileUpdates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (body.name !== undefined || body.fullName !== undefined) {
      profileUpdates.full_name = (body.name ?? body.fullName).trim();
    }
    if (body.phone !== undefined || body.phoneNumber !== undefined) {
      profileUpdates.phone_number = (body.phone ?? body.phoneNumber).trim();
    }
    if (body.avatar !== undefined || body.avatarUrl !== undefined) {
      profileUpdates.avatar_url = body.avatar ?? body.avatarUrl;
    }
    if (body.nin !== undefined) {
      profileUpdates.nin = body.nin.trim();
    }
    if (body.isNinVerified !== undefined) {
      profileUpdates.is_nin_verified = Boolean(body.isNinVerified);
    }
    if (body.bvn !== undefined) {
      profileUpdates.bvn = body.bvn.trim();
    }
    if (body.isBvnVerified !== undefined) {
      profileUpdates.is_bvn_verified = Boolean(body.isBvnVerified);
    }
    if (body.role !== undefined) {
      // Valid enum values in schema: 'buyer', 'seller', 'admin'
      const mappedRole = body.role === "admin"
        ? "admin"
        : (body.role === "verified_seller" || body.role === "seller")
        ? "seller"
        : "buyer";
      profileUpdates.role = mappedRole;
    }

    // Address breakdown
    if (body.address) {
      if (body.address.houseNumber !== undefined) profileUpdates.house_number = body.address.houseNumber.trim();
      if (body.address.landmark !== undefined) profileUpdates.landmark = body.address.landmark.trim();
      if (body.address.area !== undefined) profileUpdates.area = body.address.area.trim();
      if (body.address.city !== undefined) profileUpdates.city = body.address.city.trim();
      if (body.address.state !== undefined) profileUpdates.state = body.address.state.trim();
    } else {
      if (body.houseNumber !== undefined) profileUpdates.house_number = body.houseNumber.trim();
      if (body.landmark !== undefined) profileUpdates.landmark = body.landmark.trim();
      if (body.area !== undefined) profileUpdates.area = body.area.trim();
      if (body.city !== undefined) profileUpdates.city = body.city.trim();
      if (body.state !== undefined) profileUpdates.state = body.state.trim();
    }

    // Upsert into profiles
    const { data: profileData, error: profileErr } = await supabase
      .from("profiles")
      .upsert({
        id: targetId,
        email: body.email || undefined,
        ...profileUpdates,
      }, { onConflict: "id" })
      .select()
      .single();

    if (profileErr) {
      console.error("Profile update error in Supabase:", profileErr);
      return NextResponse.json(
        { success: false, error: profileErr.message },
        { status: 500 }
      );
    }

    // If wallet PIN is provided, persist it directly to public.wallets
    if (body.walletPin) {
      const pinStr = String(body.walletPin).trim();
      const { error: walletErr } = await supabase
        .from("wallets")
        .upsert(
          {
            user_id: targetId,
            wallet_pin: pinStr,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (walletErr) {
        console.warn("Wallet PIN update error in Supabase:", walletErr.message);
      }
    }

    return NextResponse.json({
      success: true,
      profile: profileData,
    });
  } catch (err: any) {
    console.error("POST /api/profile/update error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
