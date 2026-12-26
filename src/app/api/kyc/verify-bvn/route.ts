import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireActiveUser } from "@/lib/apiAuth";
import { keyedHash } from "@/lib/secureTokens";
import { verifyBvnBasicIgree, namesMatch } from "@/lib/zeeh";

/** POST { bvn } - checks the BVN against the user's NIN-verified name and saves the result. */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireActiveUser();
    if (auth.response) return auth.response;
    const userId = auth.user.id;

    const bvn = String((await request.json()).bvn ?? "").trim();
    if (!/^\d{11}$/.test(bvn)) {
      return NextResponse.json({ success: false, error: "BVN must be exactly 11 digits." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("full_name, date_of_birth, is_nin_verified, is_bvn_verified")
      .eq("id", userId)
      .maybeSingle();
    if (profileErr) throw profileErr;

    if (profile?.is_bvn_verified) return NextResponse.json({ success: true, verified: true });
    if (!profile?.is_nin_verified || !profile.date_of_birth) {
      return NextResponse.json(
        { success: false, error: "Please verify your NIN before your BVN.", code: "NIN_REQUIRED" },
        { status: 400 }
      );
    }

    const taken = () =>
      NextResponse.json({ success: false, error: "This BVN is already linked to another account." }, { status: 409 });
    const bvnHash = keyedHash("bvn", bvn);
    const { data: other, error: otherErr } = await supabase
      .from("profiles").select("id").eq("bvn", bvnHash).neq("id", userId).limit(1);
    if (otherErr) throw otherErr;
    if (other?.length) return taken();

    const result = await verifyBvnBasicIgree(bvn, profile.date_of_birth);
    if (!result.success || !result.verified || !result.data) {
      return NextResponse.json(
        { success: false, error: result.error || "BVN verification failed." },
        { status: 400 }
      );
    }

    const d = result.data as any;
    if (!result.mocked && !namesMatch(profile.full_name, d.firstName, d.lastName, d.middleName)) {
      return NextResponse.json(
        { success: false, error: "The name on this BVN does not match your verified name." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("profiles")
      .update({ is_bvn_verified: true, bvn: bvnHash, updated_at: new Date().toISOString() })
      .eq("id", userId);
    if (error?.code === "23505") return taken();
    if (error) throw error;

    return NextResponse.json({ success: true, verified: true, mocked: result.mocked || undefined });
  } catch (err) {
    console.error("POST /api/kyc/verify-bvn error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
