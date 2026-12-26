import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPushToUser } from "@/lib/pushServer";
import { PUBLIC_PROFILE_COLUMNS, requireActiveUser, requireUser } from "@/lib/apiAuth";
import { analyzeListingTextForContacts } from "@/lib/openrouter";

const LISTING_SELECT = `*, seller:profiles!seller_id(${PUBLIC_PROFILE_COLUMNS})` as const;
const ACTIVE_DEAL_STATUSES = ["accepted", "escrow_funded", "in_collection", "disputed"];
const SELLER_SETTABLE_STATUSES = ["draft", "active", "sold", "removed"];

/** Returns a 422 response if the text contains off-platform contact details. */
async function rejectContactDetails(title: string, description: string) {
  const check = await analyzeListingTextForContacts(title, description);
  if (check.allowed) return null;
  return NextResponse.json(
    {
      success: false,
      error: check.instructions || "Remove phone numbers and social handles from your listing.",
      code: "CONTACT_DETAILS",
    },
    { status: 422 }
  );
}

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
      .select(LISTING_SELECT)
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

    const { data, error } = await query.neq("status", "removed");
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
    const auth = await requireActiveUser();
    if (auth.response) return auth.response;
    const sellerId = auth.user.id;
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
    } = body;

    const finalPriceKobo = Number(priceKobo ?? price_kobo);
    if (typeof title !== "string" || !title.trim() || !Number.isSafeInteger(finalPriceKobo) || finalPriceKobo <= 0) {
      return NextResponse.json(
        { success: false, error: "Title and a valid positive price are required." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Gate: seller must have verified NIN and phone before creating listings. Admins are exempt.
    const { data: sellerProfile, error: sellerProfileErr } = await supabase
      .from("profiles")
      .select("is_nin_verified, phone_verified, full_name, city, state, area")
      .eq("id", sellerId)
      .maybeSingle();

    if (sellerProfileErr || !sellerProfile) {
      return NextResponse.json(
        { success: false, error: "Unable to verify seller profile." },
        { status: 500 }
      );
    }

    if (!auth.user.isAdmin && (!sellerProfile.is_nin_verified || !sellerProfile.phone_verified)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Identity verification required before listing items. Please verify your NIN and phone number first.",
          code: "VERIFICATION_REQUIRED",
          required: {
            nin: !sellerProfile.is_nin_verified,
            phone: !sellerProfile.phone_verified,
          },
        },
        { status: 403 }
      );
    }

    // Gate: seller must have a complete address on file before creating a listing
    const sellerAddressIncomplete =
      !sellerProfile.city || !sellerProfile.state || !sellerProfile.area;

    if (sellerAddressIncomplete) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Address required before listing items. Please complete your address in your profile.",
          code: "ADDRESS_REQUIRED",
          required: {
            address: true,
          },
        },
        { status: 403 }
      );
    }

    const rejected = await rejectContactDetails(title, String(description || ""));
    if (rejected) return rejected;

    const payload = {
      seller_id: sellerId,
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
      status: "active",
      views: 0,
      saves: 0,
    };

    const { data: listingData, error: listingErr } = await supabase
      .from("listings")
      .insert(payload)
      .select(LISTING_SELECT)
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

    // Item page visits: anyone may add one view, and nothing else
    if (body.incrementView === true) {
      const { data: viewed } = await supabase.from("listings").select("views").eq("id", id).maybeSingle();
      if (viewed) await supabase.from("listings").update({ views: (viewed.views || 0) + 1 }).eq("id", id);
      return NextResponse.json({ success: true });
    }

    const auth = await requireActiveUser();
    if (auth.response) return auth.response;
    const userId = auth.user.id;

    // Verify the listing exists and belongs to the authenticated actor
    const { data: existingListing, error: fetchErr } = await supabase
      .from("listings")
      .select("id, seller_id, status, title, description")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !existingListing) {
      return NextResponse.json({ success: false, error: "Listing not found." }, { status: 404 });
    }

    if (existingListing.seller_id !== userId) {
      return NextResponse.json({ success: false, error: "Forbidden: you do not own this listing." }, { status: 403 });
    }

    // Fetch current status before updating to detect "back to market" transitions
    let previousStatus: string | null = existingListing.status || null;

    if (body.title !== undefined && !String(body.title).trim()) {
      return NextResponse.json({ success: false, error: "Title cannot be empty." }, { status: 400 });
    }
    const newPrice = body.priceKobo ?? body.price_kobo;
    if (newPrice !== undefined && (!Number.isSafeInteger(Number(newPrice)) || Number(newPrice) <= 0)) {
      return NextResponse.json({ success: false, error: "Enter a valid positive price." }, { status: 400 });
    }

    const nextTitle = body.title !== undefined ? String(body.title).trim() : existingListing.title;
    const nextDescription =
      body.description !== undefined ? String(body.description).trim() : existingListing.description;
    if (nextTitle !== existingListing.title || nextDescription !== existingListing.description) {
      const rejected = await rejectContactDetails(nextTitle, nextDescription);
      if (rejected) return rejected;
    }

    // A deal in progress controls the listing status, not the seller
    let statusChange: string | undefined;
    if (body.status !== undefined && body.status !== existingListing.status) {
      if (!SELLER_SETTABLE_STATUSES.includes(body.status)) {
        return NextResponse.json({ success: false, error: "Invalid listing status." }, { status: 400 });
      }
      const { data: deals, error: dealsErr } = await supabase
        .from("offers").select("id").eq("listing_id", id).in("status", ACTIVE_DEAL_STATUSES).limit(1);
      if (dealsErr) throw dealsErr;
      if (!deals?.length) statusChange = body.status;
    }

    const updatePayload: Record<string, any> = {};
    if (body.title !== undefined) updatePayload.title = nextTitle;
    if (body.description !== undefined) updatePayload.description = nextDescription;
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
    if (statusChange) updatePayload.status = statusChange;
    updatePayload.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("listings")
      .update(updatePayload)
      .eq("id", id)
      .select(LISTING_SELECT)
      .single();

    if (error) throw error;

    // Back-to-market notification: when a sold/reserved listing returns to active,
    // notify buyers who previously made offers on it
    if (
      statusChange === "active" &&
      previousStatus &&
      ["sold", "reserved"].includes(previousStatus)
    ) {
      try {
        const { data: pastOffers } = await supabase
          .from("offers")
          .select("id, buyer_id")
          .eq("listing_id", id)
          .in("status", ["pending", "countered", "cancelled"]);

        if (pastOffers && pastOffers.length > 0) {
          const uniqueBuyerIds = [...new Set(pastOffers.map((o) => o.buyer_id))];
          const listingTitle = data.title || "this item";

          await Promise.all(
            uniqueBuyerIds.map(async (buyerId) => {
              try {
                await sendPushToUser(buyerId, {
                  title: "Item Is Back on the Market",
                  body: `Good news! "${listingTitle}" is back on the market and available for purchase or negotiation again.`,
                  url: `/item/${id}`,
                });
              } catch (err) {
                console.warn(`Failed to notify buyer ${buyerId}:`, err);
              }
            })
          );
        }
      } catch (backErr) {
        console.warn("Failed to send back-to-market notifications:", backErr);
      }
    }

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
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "ID is required" }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: listing, error: fetchErr } = await supabase
      .from("listings").select("id, seller_id").eq("id", id).maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!listing) {
      return NextResponse.json({ success: false, error: "Listing not found." }, { status: 404 });
    }
    if (listing.seller_id !== auth.user.id && !auth.user.isAdmin) {
      return NextResponse.json({ success: false, error: "Forbidden: you do not own this listing." }, { status: 403 });
    }

    const { data: offers, error: offersErr } = await supabase
      .from("offers").select("id, status").eq("listing_id", id);
    if (offersErr) throw offersErr;

    if (offers?.some((o) => ACTIVE_DEAL_STATUSES.includes(o.status))) {
      return NextResponse.json(
        { success: false, error: "This listing has an active order. Complete or cancel it first." },
        { status: 409 }
      );
    }

    if (!offers?.length) {
      const { error } = await supabase.from("listings").delete().eq("id", id);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    // Keep the row so past orders, chats and ledger entries stay intact
    const { error: cancelErr } = await supabase
      .from("offers")
      .update({ status: "cancelled", cancellation_reason: "Listing removed by seller" })
      .eq("listing_id", id)
      .in("status", ["pending", "countered"]);
    if (cancelErr) throw cancelErr;

    const { error } = await supabase.from("listings").update({ status: "removed" }).eq("id", id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/listings error:", err);
    return NextResponse.json({ success: false, error: "Failed to delete listing" }, { status: 500 });
  }
}
