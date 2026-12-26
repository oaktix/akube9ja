import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/apiAuth";

/** GET - ids of the listings the signed-in user has saved, newest first. */
export async function GET() {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const { data, error } = await createAdminClient()
      .from("saved_items")
      .select("listing_id")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;

    return NextResponse.json(
      { success: true, listingIds: (data || []).map((row) => row.listing_id) },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("GET /api/saved error:", err);
    return NextResponse.json({ success: false, error: "Could not load your saved items." }, { status: 500 });
  }
}

/** POST { listingId, saved } - saves or unsaves a listing for the signed-in user. */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const { listingId, saved } = await request.json();
    if (typeof listingId !== "string" || !listingId || typeof saved !== "boolean") {
      return NextResponse.json({ success: false, error: "listingId and saved are required." }, { status: 400 });
    }

    const table = createAdminClient().from("saved_items");
    const row = { user_id: auth.user.id, listing_id: listingId };
    const { error } = saved
      ? await table.upsert(row, { onConflict: "user_id,listing_id", ignoreDuplicates: true })
      : await table.delete().match(row);

    // Unknown listing, or an id that is not a UUID
    if (error?.code === "23503" || error?.code === "22P02") {
      return NextResponse.json({ success: false, error: "Listing not found." }, { status: 404 });
    }
    if (error) throw error;

    return NextResponse.json({ success: true, saved });
  } catch (err) {
    console.error("POST /api/saved error:", err);
    return NextResponse.json({ success: false, error: "Could not update your saved items." }, { status: 500 });
  }
}
