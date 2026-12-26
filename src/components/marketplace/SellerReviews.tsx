"use client";

import { useCallback, useEffect, useState } from "react";
import { Star } from "@phosphor-icons/react";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";

const PAGE_SIZE = 6;

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer: { full_name: string | null } | null;
}

/** "Tunde Bakare" becomes "Tunde B." */
function shortName(fullName?: string | null): string {
  const [first, ...rest] = (fullName || "Akube9ja member").trim().split(/\s+/);
  const last = rest[rest.length - 1];
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
}

export function SellerReviews({ sellerId, rating }: { sellerId: string; rating: number }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  const fetchPage = useCallback(
    async (offset: number): Promise<{ reviews: Review[]; count: number }> => {
      const res = await fetch(
        `/api/reviews?userId=${encodeURIComponent(sellerId)}&limit=${PAGE_SIZE}&offset=${offset}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to load reviews");
      return json;
    },
    [sellerId]
  );

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    fetchPage(0)
      .then((page) => {
        if (cancelled) return;
        setReviews(page.reviews);
        setCount(page.count);
        setStatus("ready");
      })
      .catch((err) => {
        console.error("Failed to load seller reviews:", err);
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [fetchPage]);

  const loadMore = async () => {
    try {
      const page = await fetchPage(reviews.length);
      setReviews((prev) => [...prev, ...page.reviews.filter((r) => !prev.some((p) => p.id === r.id))]);
      setCount(page.count);
    } catch (err) {
      console.error("Failed to load more reviews:", err);
    }
  };

  return (
    <div className="border-t border-[#e0e0e0] pt-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-xl font-semibold text-[#1d1d1f] tracking-tight">
            Seller Reviews{status === "ready" ? ` (${count})` : ""}
          </h3>
          <p className="text-xs text-stone-500">Left by members who had a transaction with this seller</p>
        </div>
        {count > 0 && (
          <div className="flex items-center gap-1 font-semibold text-sm text-[#1d1d1f]">
            <Star weight="fill" className="h-4 w-4 text-amber-400" />
            <span>{rating.toFixed(1)} out of 5</span>
          </div>
        )}
      </div>

      {status !== "ready" || reviews.length === 0 ? (
        <p className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 text-[13px] text-stone-500">
          {status === "loading"
            ? "Loading reviews..."
            : status === "error"
              ? "Reviews could not be loaded. Please refresh the page."
              : "This seller has no reviews yet."}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((review) => {
            const name = shortName(review.reviewer?.full_name);
            return (
              <div key={review.id} className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <InitialsAvatar name={name} size="sm" className="h-8 w-8" />
                    <div>
                      <div className="text-xs font-semibold text-[#1d1d1f]">{name}</div>
                      <div className="text-[10px] text-stone-400">
                        {new Date(review.created_at).toLocaleDateString("en-NG", { month: "short", year: "numeric" })}
                      </div>
                    </div>
                  </div>
                  <div className="flex text-amber-400" role="img" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} weight={star <= review.rating ? "fill" : "regular"} className="h-3.5 w-3.5" />
                    ))}
                  </div>
                </div>
                {review.comment && (
                  <p className="text-[13px] text-stone-600 leading-relaxed break-words">{review.comment}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {status === "ready" && reviews.length < count && (
        <button
          onClick={loadMore}
          className="rounded-full border border-[#d2d2d7] bg-white px-5 py-2 text-xs font-medium text-[#1d1d1f] hover:border-stone-400 active:scale-[0.95] transition-all"
        >
          Show more reviews
        </button>
      )}
    </div>
  );
}
