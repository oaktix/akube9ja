import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/apiAuth";

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function toOwnProfile(row: Record<string, any>) {
  const { nin, bvn, ...profile } = row;
  return profile;
}

/** GET - the signed-in user's own profile. */
export async function GET() {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const { data, error } = await createAdminClient()
      .from("profiles")
      .select("*")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });

    return NextResponse.json({ success: true, profile: toOwnProfile(data) }, { headers: PRIVATE_HEADERS });
  } catch (err) {
    console.error("GET /api/profile/update error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}


const text = (value: unknown, max = 160) =>
  typeof value === "string" ? value.trim().slice(0, max) : undefined;

/**
 * POST - updates the signed-in user's own name, photo, address, alert preferences and wallet PIN.
 * Phone, NIN/BVN status, email and admin role are changed only by their own routes.
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;
    const { id, isAdmin } = auth.user;
    const body = await request.json();
    const supabase = createAdminClient();

    const { data: existing, error: existingErr } = await supabase
      .from("profiles")
      .select("full_name, is_nin_verified, is_bvn_verified")
      .eq("id", id)
      .maybeSingle();
    if (existingErr) throw existingErr;
    if (!existing) return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });

    const updates: Record<string, any> = {};

    const name = text(body.name ?? body.fullName, 120);
    if (name && name !== existing.full_name) {
      if (existing.is_nin_verified || existing.is_bvn_verified) {
        return NextResponse.json(
          {
            success: false,
            error: "Your name is locked because your identity has been verified.",
            code: "NAME_LOCKED",
          },
          { status: 403 }
        );
      }
      updates.full_name = name;
    }

    const avatar = text(body.avatar ?? body.avatarUrl, 1000);
    if (avatar) {
      if (!avatar.startsWith("https://")) {
        return NextResponse.json(
          { success: false, error: "Please wait for your photo to finish uploading, then save again." },
          { status: 400 }
        );
      }
      updates.avatar_url = avatar;
    }

    if (!isAdmin && (body.role === "buyer" || body.role === "seller")) updates.role = body.role;

    const address = body.address ?? body;
    for (const [field, column] of [
      ["houseNumber", "house_number"],
      ["landmark", "landmark"],
      ["area", "area"],
      ["city", "city"],
      ["state", "state"],
    ] as const) {
      const value = text(address[field]);
      if (value !== undefined) updates[column] = value;
    }

    for (const [field, column] of [
      ["push", "notify_push"],
      ["whatsapp", "notify_whatsapp"],
      ["email", "notify_email"],
    ] as const) {
      const value = body.notifications?.[field];
      if (typeof value === "boolean") updates[column] = value;
    }

    const pin = body.walletPin ?? body.wallet_pin;
    if (pin !== undefined) {
      if (!/^\d{4}$/.test(String(pin))) {
        return NextResponse.json({ success: false, error: "Wallet PIN must be 4 digits." }, { status: 400 });
      }
      const { error } = await supabase
        .from("wallets")
        .upsert({ user_id: id, wallet_pin: String(pin) }, { onConflict: "user_id" });
      if (error) throw error;
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;

    return NextResponse.json({ success: true, profile: toOwnProfile(data) }, { headers: PRIVATE_HEADERS });
  } catch (err) {
    console.error("POST /api/profile/update error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
