import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const IS_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function resolveTargetUserId(rawUserId: string): string {
  if (rawUserId === "usr-admin-01" || rawUserId === "admin") {
    return "e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01";
  }
  return rawUserId;
}

/**
 * GET /api/profile/update?userId=...
 * Fetches the authoritative user profile directly from Supabase (bypassing client RLS/localStorage cache).
 */
export async function GET(request: NextRequest) {
  try {
    const rawUserId =
      request.nextUrl.searchParams.get("userId") ||
      request.nextUrl.searchParams.get("id");

    if (!rawUserId) {
      return NextResponse.json(
        { success: false, error: "User ID is required" },
        { status: 400 }
      );
    }

    const targetId = resolveTargetUserId(rawUserId);
    if (!IS_UUID.test(targetId)) {
      return NextResponse.json(
        { success: false, error: `Invalid user UUID: ${targetId}` },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", targetId)
      .maybeSingle();

    if (error) {
      console.error("GET /api/profile/update Supabase error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    if (!profile) {
      return NextResponse.json(
        { success: false, error: "Profile not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, profile },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (err: any) {
    console.error("GET /api/profile/update error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawUserId = body.userId || body.id;

    if (!rawUserId) {
      return NextResponse.json(
        { success: false, error: "User ID is required" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const targetId = resolveTargetUserId(rawUserId);

    if (!IS_UUID.test(targetId)) {
      return NextResponse.json(
        { success: false, error: `Invalid user UUID: ${targetId}` },
        { status: 400 }
      );
    }

    // Fetch existing profile for existence & name-immutability check
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id, email, full_name, is_nin_verified, is_bvn_verified")
      .eq("id", targetId)
      .maybeSingle();

    // Name immutability: once NIN or BVN is verified, the full name cannot be changed manually.
    // Exception: syncing the authoritative legal name directly from NIMC during initial NIN verification.
    const isInitialNinSync =
      Boolean(body.fromNinVerification) && existingProfile?.is_nin_verified !== true;

    const nameLocked =
      !isInitialNinSync &&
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
      const nextName = String(body.name ?? body.fullName).trim();
      if (nextName) profileUpdates.full_name = nextName;
    }
    if (body.email !== undefined && String(body.email).trim()) {
      profileUpdates.email = String(body.email).toLowerCase().trim();
    }
    if (body.phone !== undefined || body.phoneNumber !== undefined) {
      profileUpdates.phone_number = String(body.phone ?? body.phoneNumber).trim();
    }
    if (body.avatar !== undefined || body.avatarUrl !== undefined) {
      profileUpdates.avatar_url = body.avatar ?? body.avatarUrl;
    }

    const dobValue = body.dateOfBirth ?? body.date_of_birth;
    if (dobValue !== undefined) {
      profileUpdates.date_of_birth = String(dobValue).trim() || null;
    }

    const ninVerifiedValue = body.isNinVerified ?? body.is_nin_verified;
    if (ninVerifiedValue !== undefined) {
      profileUpdates.is_nin_verified = Boolean(ninVerifiedValue);
    }

    const bvnVerifiedValue = body.isBvnVerified ?? body.is_bvn_verified;
    if (bvnVerifiedValue !== undefined) {
      profileUpdates.is_bvn_verified = Boolean(bvnVerifiedValue);
    }

    if (body.role !== undefined) {
      // Valid enum values in schema: 'buyer', 'seller', 'admin'
      const mappedRole =
        body.role === "admin"
          ? "admin"
          : body.role === "verified_seller" || body.role === "seller"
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

    let profileData: any = null;
    let profileErr: any = null;

    if (existingProfile) {
      // Update existing row directly (avoids NOT NULL constraint errors on omitted required columns like email/full_name)
      const res = await supabase
        .from("profiles")
        .update(profileUpdates)
        .eq("id", targetId)
        .select()
        .single();
      profileData = res.data;
      profileErr = res.error;
    } else {
      const res = await supabase
        .from("profiles")
        .insert({
          id: targetId,
          full_name: profileUpdates.full_name || "Akube9ja Member",
          email: profileUpdates.email || `user_${targetId.slice(0, 8)}@akube9ja.com`,
          ...profileUpdates,
        })
        .select()
        .single();
      profileData = res.data;
      profileErr = res.error;
    }

    if (profileErr) {
      console.error("Profile update error in Supabase:", profileErr);
      return NextResponse.json(
        { success: false, error: profileErr.message },
        { status: 500 }
      );
    }

    // If wallet PIN is provided, persist it directly to public.wallets
    const walletPinValue = body.walletPin ?? body.wallet_pin;
    if (walletPinValue) {
      const pinStr = String(walletPinValue).trim();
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
