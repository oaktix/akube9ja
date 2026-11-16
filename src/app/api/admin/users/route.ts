import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  try {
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
        phone,
        is_nin_verified,
        is_bvn_verified,
        avatar_url,
        created_at,
        wallets (
          available_balance_kobo,
          escrow_locked_kobo,
          lifetime_settled_kobo
        )
      `)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (role && role !== "all") {
      query = query.eq("role", role);
    }

    if (search) {
      query = query.ilike("full_name", `%${search}%`).or(`email.ilike.%${search}%,full_name.ilike.%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    const users = (data || []).map((p: any) => {
      const wallet = p.wallets?.[0] || {};
      return {
        id: p.id,
        email: p.email,
        name: p.full_name || "Unknown",
        role: p.role,
        phone: p.phone,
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
