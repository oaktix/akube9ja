import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "20");
    const offset = (page - 1) * limit;

    let query = supabase
      .from("listings")
      .select(`
        id,
        title,
        description,
        price_kobo,
        category,
        condition,
        state,
        status,
        images,
        views,
        saves,
        created_at,
        seller:profiles (
          id,
          full_name,
          email,
          avatar_url
        )
      `)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    if (category && category !== "all") {
      query = query.eq("category", category);
    }

    if (search) {
      query = query.ilike("title", `%${search}%`).or(`description.ilike.%${search}%,category.ilike.%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    const listings = (data || []).map((l: any) => ({
      id: l.id,
      title: l.title,
      description: l.description,
      priceKobo: Number(l.price_kobo || 0),
      category: l.category,
      condition: l.condition,
      state: l.state,
      status: l.status,
      images: l.images || [],
      views: l.views || 0,
      saves: l.saves || 0,
      createdAt: l.created_at,
      seller: l.seller?.[0] || null,
    }));

    return NextResponse.json({
      success: true,
      listings,
      total: count || 0,
      page,
      limit,
    });
  } catch (err: any) {
    console.error("GET /api/admin/listings error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch listings" },
      { status: 500 }
    );
  }
}
