import type { createAdminClient } from "@/lib/supabase/admin";

const OPEN_STATUSES = ["pending", "countered"];

/**
 * The latest amount the buyer proposed. offers.amount_kobo is not enough on its own,
 * because a seller's counter-offer overwrites it.
 */
function latestBuyerBid(offer: any): number {
  const buyerBids = (offer.messages || []).filter(
    (m: any) => m.sender_type === "buyer" && m.message_type === "offer_counter" && Number(m.data?.amountKobo) > 0
  );
  if (buyerBids.length > 0) {
    const latest = buyerBids.reduce((a: any, b: any) => (new Date(b.created_at) > new Date(a.created_at) ? b : a));
    return Number(latest.data.amountKobo);
  }
  return offer.status === "pending" ? Number(offer.amount_kobo || 0) : 0;
}

/**
 * Adds higher_bid_kobo to the buyer's own open offers when another buyer has bid more.
 * Only the amount is exposed, never who made the bid.
 */
export async function withHigherBids<T extends Record<string, any>>(
  supabase: ReturnType<typeof createAdminClient>,
  offers: T[],
  buyerId: string
): Promise<(T & { higher_bid_kobo?: number })[]> {
  const isOwnOpenOffer = (o: T) => o.buyer_id === buyerId && OPEN_STATUSES.includes(o.status);
  const listingIds = [...new Set(offers.filter(isOwnOpenOffer).map((o) => o.listing_id))];
  if (listingIds.length === 0) return offers;

  const { data, error } = await supabase
    .from("offers")
    .select("listing_id, status, amount_kobo, messages:offer_messages(sender_type, message_type, data, created_at)")
    .in("listing_id", listingIds)
    .neq("buyer_id", buyerId)
    .in("status", OPEN_STATUSES);
  if (error) {
    console.warn("Could not check for higher bids:", error.message);
    return offers;
  }

  const highest = new Map<string, number>();
  for (const rival of data || []) {
    highest.set(rival.listing_id, Math.max(highest.get(rival.listing_id) || 0, latestBuyerBid(rival)));
  }

  return offers.map((offer) => {
    if (!isOwnOpenOffer(offer)) return offer;
    const rivalBid = highest.get(offer.listing_id) || 0;
    const ownBid = latestBuyerBid(offer);
    return ownBid > 0 && rivalBid > ownBid ? { ...offer, higher_bid_kobo: rivalBid } : offer;
  });
}
