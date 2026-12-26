import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/apiAuth";
import { createLiveNotification } from "@/lib/supabase/data";
import { sendPushToUser } from "@/lib/pushServer";

export const dynamic = "force-dynamic";

// GET /api/reviews?userId= &limit=&offset=  -> reviews received by a user (reviewee)
// GET /api/reviews?offerId=               -> reviews for a specific offer
export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId"); // reviewee
    const reviewerId = searchParams.get("reviewerId");
    const offerId = searchParams.get("offerId");
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 20));
    const offset = Math.max(0, Number(searchParams.get("offset")) || 0);

    let query = supabase
      .from("reviews")
      .select(`
        *,
        reviewer:profiles!reviewer_id(full_name, avatar_url, role),
        reviewee:profiles!reviewee_id(full_name, avatar_url)
      `, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (userId) {
      query = query.eq("reviewee_id", userId);
    }
    if (reviewerId) {
      query = query.eq("reviewer_id", reviewerId);
    }
    if (offerId) {
      query = query.eq("offer_id", offerId);
    }

    const { data, error, count } = await query;
    if (error) throw error;

    return NextResponse.json({
      success: true,
      reviews: data || [],
      count: count ?? 0,
    });
  } catch (err: any) {
    console.error("GET /api/reviews error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

// POST /api/reviews  -> submit a review for a transaction
// Body: { offerId, revieweeId, rating (1-5), comment? }
export async function POST(request: NextRequest) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const { offerId, revieweeId, rating, comment } = await request.json();
    const reviewerId = auth.user.id;

    if (!offerId || !revieweeId || rating === undefined || rating === null) {
      return NextResponse.json(
        { success: false, error: "offerId, revieweeId, and rating are required." },
        { status: 400 }
      );
    }

    const numericRating = Number(rating);
    if (numericRating < 1 || numericRating > 5 || !Number.isInteger(numericRating)) {
      return NextResponse.json(
        { success: false, error: "Rating must be an integer between 1 and 5." },
        { status: 400 }
      );
    }

    if (!reviewerId || reviewerId === revieweeId) {
      return NextResponse.json(
        { success: false, error: "Invalid reviewer or reviewee." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Verify the offer exists and both parties are involved
    const { data: offer, error: offerErr } = await supabase
      .from("offers")
      .select("id, status, buyer_id, seller_id, amount_kobo, updated_at")
      .eq("id", offerId)
      .maybeSingle();

    if (offerErr || !offer) {
      return NextResponse.json({ success: false, error: "Offer not found." }, { status: 404 });
    }

    const isBuyer = offer.buyer_id === reviewerId;
    const isSeller = offer.seller_id === reviewerId;
    const isOtherParty = offer.buyer_id === revieweeId || offer.seller_id === revieweeId;

    if (!(isBuyer || isSeller)) {
      return NextResponse.json(
        { success: false, error: "You are not a party to this transaction." },
        { status: 403 }
      );
    }

    if (!isOtherParty) {
      return NextResponse.json(
        { success: false, error: "The reviewee is not a party to this transaction." },
        { status: 400 }
      );
    }

    // Only completed or cancelled offers can be reviewed
    if (!["completed", "cancelled"].includes(offer.status)) {
      return NextResponse.json(
        { success: false, error: "Reviews can only be submitted for completed or cancelled transactions." },
        { status: 400 }
      );
    }

    // Prevent duplicate reviews: one review per reviewer per offer
    const { data: existingReview } = await supabase
      .from("reviews")
      .select("id")
      .eq("offer_id", offerId)
      .eq("reviewer_id", reviewerId)
      .maybeSingle();

    if (existingReview) {
      return NextResponse.json(
        { success: false, error: "You have already submitted a review for this transaction." },
        { status: 409 }
      );
    }

    // Insert the review
    const { data: review, error: insertErr } = await supabase
      .from("reviews")
      .insert({
        offer_id: offerId,
        reviewer_id: reviewerId,
        reviewee_id: revieweeId,
        rating: numericRating,
        comment: typeof comment === "string" ? comment.trim().slice(0, 1000) || null : null,
      })
      .select()
      .single();

    if (insertErr) throw insertErr;

    // Update reviewee's rating (running average) and review_count
    try {
      const { data: revieweeProfile } = await supabase
        .from("profiles")
        .select("rating, review_count")
        .eq("id", revieweeId)
        .maybeSingle();

      const currentRating = Number(revieweeProfile?.rating || 0);
      const currentCount = Number(revieweeProfile?.review_count || 0);
      const newCount = currentCount + 1;
      const newRating = Math.round(((currentRating * currentCount) + numericRating) / newCount * 100) / 100;

      await supabase
        .from("profiles")
        .update({
          rating: newRating,
          review_count: newCount,
          updated_at: new Date().toISOString(),
        })
        .eq("id", revieweeId);
    } catch (ratingErr) {
      console.warn("Failed to update reviewee rating:", ratingErr);
    }

    // Notify the reviewee that they received a new review (in-app + push)
    try {
      const revieweeProfile = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", revieweeId)
        .maybeSingle();

      const reviewerProfile = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", reviewerId)
        .maybeSingle();

      const reviewerName = reviewerProfile?.data?.full_name || "A user";
      const revieweeName = revieweeProfile?.data?.full_name || "User";

      await createLiveNotification({
        userId: revieweeId,
        type: "review_requested",
        title: "New Review Received",
        body: `${reviewerName} left you a ${numericRating}-star review.`,
        data: {
          offerId,
          reviewId: review.id,
          rating: numericRating,
          reviewerId,
          reviewerName,
        },
      });

      await sendPushToUser(revieweeId, {
        title: "New Review Received",
        body: `${reviewerName} left you a ${numericRating}-star review on Akube9ja.`,
        url: "/dashboard",
      });
    } catch (notifErr) {
      console.warn("Failed to send review notification:", notifErr);
    }

    return NextResponse.json({ success: true, review });
  } catch (err: any) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to submit review" },
      { status: 500 }
    );
  }
}
