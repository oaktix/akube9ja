import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ADMIN_FALLBACK_ID = "e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01";

// GET /api/listings - Fetch all listings
export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const sellerId = searchParams.get("sellerId");
    const id = searchParams.get("id");

    let query = supabase
      .from("listings")
      .select("*, seller:profiles(*)")
      .order("created_at", { ascending: false });

    if (id) {
      query = query.eq("id", id);
      const { data, error } = await query.maybeSingle();
      if (error) throw error;
      return NextResponse.json({ success: true, listing: data });
    }

    if (category && category !== "all") {
      query = query.eq("category", category);
    }

    if (sellerId) {
      query = query.eq("seller_id", sellerId);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ success: true, listings: data || [] });
  } catch (err: any) {
    console.error("GET /api/listings error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch listings" },
      { status: 500 }
    );
  }
}

// POST /api/listings - Create listing with reliable server-side persistence
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      description,
      priceKobo,
      price_kobo,
      category,
      subcategory,
      condition,
      state,
      lga,
      neighborhood,
      images,
      status,
      sellerId,
      seller_id,
      seller,
    } = body;

    const finalPriceKobo = Number(priceKobo ?? price_kobo);
    if (!title || !finalPriceKobo || finalPriceKobo <= 0) {
      return NextResponse.json(
        { success: false, error: "Title and a valid positive price are required." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Resolve seller UUID
    let targetSellerId = sellerId || seller_id || seller?.id;

    // Map legacy admin id if encountered
    if (targetSellerId === "usr-admin-01" || targetSellerId === "admin") {
      targetSellerId = ADMIN_FALLBACK_ID;
    }

    // UUID validator regex
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    let validSellerUuid: string | null = null;

    if (targetSellerId && isUuid.test(targetSellerId)) {
      // Check if profile exists
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", targetSellerId)
        .maybeSingle();

      if (existingProfile?.id) {
        validSellerUuid = existingProfile.id;
      }
    }

    // If no existing profile found by UUID, try matching by email
    if (!validSellerUuid && seller?.email) {
      const { data: profileByEmail } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", seller.email.toLowerCase().trim())
        .maybeSingle();

      if (profileByEmail?.id) {
        validSellerUuid = profileByEmail.id;
      }
    }

    // If still no profile, create one for this seller
    if (!validSellerUuid) {
      const newSellerId = (targetSellerId && isUuid.test(targetSellerId)) ? targetSellerId : undefined;
      const { data: newProfile, error: profileErr } = await supabase
        .from("profiles")
        .insert({
          ...(newSellerId ? { id: newSellerId } : {}),
          full_name: seller?.name || "Verified Seller",
          email: seller?.email || `seller_${Date.now()}@akube9ja.com`,
          phone_number: seller?.phone || "08012345678",
          role: "buyer",
          is_nin_verified: Boolean(seller?.isNinVerified),
          avatar_url: seller?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
          state: state || "Lagos",
          city: lga || "Ikeja",
          area: neighborhood || "Ikeja",
        })
        .select()
        .single();

      if (profileErr) {
        console.warn("Could not create seller profile, falling back to admin profile:", profileErr.message);
        validSellerUuid = ADMIN_FALLBACK_ID;
      } else {
        validSellerUuid = newProfile.id;
      }
    }

    const payload = {
      seller_id: validSellerUuid,
      title: title.trim(),
      description: description ? description.trim() : "Verified authentic pre-loved item.",
      price_kobo: finalPriceKobo,
      original_price_kobo: body.originalPriceKobo || body.original_price_kobo || null,
      category: category || "electronics",
      subcategory: subcategory || "General",
      condition: condition || "Like new",
      state: state || "Lagos",
      lga: lga || "Ikeja",
      neighborhood: neighborhood || "Ikeja",
      images: Array.isArray(images) ? images : [],
      status: status || "active",
      views: 1,
      saves: 0,
    };

    const { data: listingData, error: listingErr } = await supabase
      .from("listings")
      .insert(payload)
      .select("*, seller:profiles(*)")
      .single();

    if (listingErr) {
      console.error("Listing insert error in Supabase:", listingErr);
      return NextResponse.json(
        { success: false, error: listingErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      listing: listingData,
    });
  } catch (err: any) {
    console.error("POST /api/listings unexpected error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT /api/listings - Update listing
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Listing ID is required" }, { status: 400 });
    }

    const supabase = createAdminClient();

    const updatePayload: Record<string, any> = {};
    if (body.title !== undefined) updatePayload.title = body.title.trim();
    if (body.description !== undefined) updatePayload.description = body.description.trim();
    if (body.priceKobo !== undefined || body.price_kobo !== undefined) {
      updatePayload.price_kobo = Number(body.priceKobo ?? body.price_kobo);
    }
    if (body.category !== undefined) updatePayload.category = body.category;
    if (body.subcategory !== undefined) updatePayload.subcategory = body.subcategory;
    if (body.condition !== undefined) updatePayload.condition = body.condition;
    if (body.images !== undefined) updatePayload.images = Array.isArray(body.images) ? body.images : [];
    if (body.state !== undefined) updatePayload.state = body.state;
    if (body.lga !== undefined) updatePayload.lga = body.lga;
    if (body.neighborhood !== undefined) updatePayload.neighborhood = body.neighborhood;
    if (body.status !== undefined) updatePayload.status = body.status;
    if (body.views !== undefined) updatePayload.views = Number(body.views);
    if (body.saves !== undefined) updatePayload.saves = Number(body.saves);
    if (body.deletion_reason !== undefined) updatePayload.deletion_reason = body.deletion_reason;
    updatePayload.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("listings")
      .update(updatePayload)
      .eq("id", id)
      .select("*, seller:profiles(*)")
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, listing: data });
  } catch (err: any) {
    console.error("PUT /api/listings error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update listing" },
      { status: 500 }
    );
  }
}

// DELETE /api/listings - Remove a listing
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const reason = searchParams.get("reason");

    if (!id) {
      return NextResponse.json({ success: false, error: "ID is required" }, { status: 400 });
    }

    if (reason) {
      console.log(`[Listing Telemetry] Listing ${id} deletion reason: "${reason}"`);
    }

    const supabase = createAdminClient();

    // 1. Fetch any offers associated with this listing
    const { data: offers } = await supabase
      .from("offers")
      .select("id")
      .eq("listing_id", id);

    if (offers && offers.length > 0) {
      const offerIds = offers.map((o) => o.id);

      // 2. Unlink foreign key in ledger_transactions to preserve accounting audit records without constraint blocks
      const { error: unlinkErr } = await supabase
        .from("ledger_transactions")
        .update({ offer_id: null })
        .in("offer_id", offerIds);

      if (unlinkErr) {
        console.warn("Ledger transaction unlink notice, purging reference:", unlinkErr.message);
        await supabase
          .from("ledger_transactions")
          .delete()
          .in("offer_id", offerIds);
      }

      // 3. Purge conversation logs for these offers
      await supabase
        .from("offer_messages")
        .delete()
        .in("offer_id", offerIds);

      // 4. Purge disputes tied to these offers if any
      await supabase
        .from("disputes")
        .delete()
        .in("offer_id", offerIds);

      // 5. Delete the offers themselves
      const { error: offErr } = await supabase
        .from("offers")
        .delete()
        .in("id", offerIds);

      if (offErr) {
        console.error("Failed to delete offers:", offErr);
        throw offErr;
      }
    }

    // 6. Delete the listing
    const { error } = await supabase.from("listings").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/listings error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete listing" },
      { status: 500 }
    );
  }
}
