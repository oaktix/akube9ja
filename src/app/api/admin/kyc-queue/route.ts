import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/apiAuth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "pending";
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "20");
    const offset = (page - 1) * limit;

    // KYC queue: profiles where NIN or BVN verification is incomplete
    let query = supabase
      .from("profiles")
      .select(`
        id,
        email,
        full_name,
        role,
        phone_number,
        is_nin_verified,
        is_bvn_verified,
        avatar_url,
        created_at,
        updated_at
      `, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status === "pending") {
      query = query.or(`is_nin_verified.is.false,is_bvn_verified.is.false`);
    } else if (status === "approved") {
      query = query.eq("is_nin_verified", true).eq("is_bvn_verified", true);
    } else if (status === "rejected") {
      // Could add a rejected flag if needed; for now return empty
      query = query.is("id", null);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    const queue = (data || []).map((p: any) => {
      const ninStatus = p.is_nin_verified ? "verified" : "pending";
      const bvnStatus = p.is_bvn_verified ? "verified" : "pending";
      const overall = ninStatus === "verified" && bvnStatus === "verified" ? "approved" : "pending";

      return {
        id: p.id,
        email: p.email,
        name: p.full_name || "Unknown",
        role: p.role,
        phone: p.phone_number,
        ninVerified: p.is_nin_verified,
        bvnVerified: p.is_bvn_verified,
        ninStatus,
        bvnStatus,
        overallStatus: overall,
        avatar: p.avatar_url,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      };
    });

    return NextResponse.json({
      success: true,
      kycQueue: queue,
      total: count || 0,
      page,
      limit,
    });
  } catch (err: any) {
    console.error("GET /api/admin/kyc-queue error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch KYC queue" },
      { status: 500 }
    );
  }
}
