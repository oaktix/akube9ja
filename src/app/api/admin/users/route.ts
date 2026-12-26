import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/apiAuth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");
    const search = searchParams.get("search");
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "20");
    const offset = (page - 1) * limit;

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
        wallets (
          available_balance_kobo,
          escrow_locked_kobo,
          lifetime_settled_kobo
        )
      `, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (role && role !== "all") {
      query = query.eq("role", role);
    }

    if (search) {
      // Strip characters that have meaning in PostgREST filters
      const term = search.replace(/[%,()"\\]/g, " ").trim();
      if (term) query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    const users = (data || []).map((p: any) => {
      const wallet = (Array.isArray(p.wallets) ? p.wallets[0] : p.wallets) || {};
      return {
        id: p.id,
        email: p.email,
        name: p.full_name || "Unknown",
        role: p.role,
        phone: p.phone_number,
        isNinVerified: p.is_nin_verified,
        isBvnVerified: p.is_bvn_verified,
        avatar: p.avatar_url,
        availableBalanceKobo: Number(wallet.available_balance_kobo || 0),
        escrowLockedKobo: Number(wallet.escrow_locked_kobo || 0),
        lifetimeSettledKobo: Number(wallet.lifetime_settled_kobo || 0),
        createdAt: p.created_at,
      };
    });

    return NextResponse.json({
      success: true,
      users,
      total: count || 0,
      page,
      limit,
    });
  } catch (err: any) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch users" },
      { status: 500 }
    );
  }
}
