"use client";

import Link from "next/link";
import Image from "next/image";
import { 
  Heart, 
  Star, 
  ShieldCheck, 
  MapPin, 
  ArrowUpRight 
} from "@phosphor-icons/react";
import { Listing } from "@/lib/types";
import { formatNaira } from "@/lib/utils";
import { useSavedItems } from "@/context/SavedItemsContext";
import { SpotlightCard } from "@/components/ui/SpotlightCard";

interface ProductCardProps {
  listing: Listing;
  layout?: "grid" | "list";
}

export function ProductCard({ listing, layout = "grid" }: ProductCardProps) {
  const savedItems = useSavedItems();
  const isSaved = savedItems.isSaved(listing.id);

  const discountPercent = listing.originalPriceKobo
    ? Math.round(
        ((listing.originalPriceKobo - listing.priceKobo) /
          listing.originalPriceKobo) *
          100
      )
    : 0;

  if (layout === "list") {
    return (
      <div className="group relative flex flex-col sm:flex-row gap-4 rounded-[18px] border border-[#e0e0e0] bg-white p-4 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] hover:shadow-md hover:border-brand-400/60 transition-all">
        {/* Thumbnail Frame */}
        <div className="relative h-48 sm:h-36 sm:w-44 shrink-0 overflow-hidden rounded-[14px] bg-[#f5f5f7] border border-stone-200/50">
          <Image
            src={listing.images[0]}
            alt={listing.title}
            fill
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, 176px"
          />
          {discountPercent > 0 && (
            <span className="absolute top-2.5 left-2.5 rounded-full bg-brand-500 px-2.5 py-0.5 text-[10px] font-medium text-white shadow-xs">
              -{discountPercent}%
            </span>
          )}
          {listing.isNewArrival && (
            <span className="absolute top-2.5 left-2.5 rounded-full bg-stone-900 px-2.5 py-0.5 text-[10px] font-medium text-white shadow-xs">
              NEW
            </span>
          )}
        </div>

        {/* Content Details */}
        <div className="flex flex-1 flex-col justify-between py-0.5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-normal text-stone-500">
                {listing.brand || listing.category} &bull; {listing.condition}
              </span>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  savedItems.toggleSaved(listing.id);
                }}
                aria-pressed={isSaved}
                className={`rounded-full p-2 transition-colors ${
                  isSaved
                    ? "bg-rose-50 text-rose-500"
                    : "text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                }`}
                aria-label="Save to favorites"
              >
                <Heart weight={isSaved ? "fill" : "regular"} className="h-4 w-4" />
              </button>
            </div>

            <Link href={`/item/${listing.id}`}>
              <h3 className="mt-1.5 text-sm sm:text-base font-semibold text-stone-900 line-clamp-2 hover:text-brand-600 transition-colors leading-snug tracking-tight">
                {listing.title}
              </h3>
            </Link>

            <div className="mt-2.5 flex items-center gap-3 text-xs text-stone-500 font-normal">
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-stone-400" />
                {listing.neighborhood}, {listing.state}
              </span>
              {listing.seller.isNinVerified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-700">
                  <ShieldCheck weight="fill" className="h-3.5 w-3.5" /> NIN Verified
                </span>
              )}
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between pt-2.5 border-t border-stone-100">
            <div className="flex items-baseline gap-2">
              <span className="text-base sm:text-lg font-semibold text-stone-900 tracking-tight">
                {formatNaira(listing.priceKobo)}
              </span>
              {listing.originalPriceKobo && (
                <span className="text-xs text-stone-400 line-through">
                  {formatNaira(listing.originalPriceKobo)}
                </span>
              )}
            </div>
            <Link
              href={`/item/${listing.id}`}
              className="rounded-full bg-brand-500 hover:bg-brand-600 px-4 py-1.5 text-xs font-medium text-white shadow-xs active:scale-[0.96] transition-all flex items-center gap-1"
            >
              <span>View Details</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Grid layout (Apple store-utility-card with 18px radius)
  return (
    <SpotlightCard className="group h-full p-3.5 sm:p-4 rounded-[18px] border-[#e0e0e0]">
      {/* Photo Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-[#f5f5f7] border border-stone-200/50 shadow-inner">
        <Image
          src={listing.images[0]}
          alt={listing.title}
          fill
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10">
          {discountPercent > 0 && (
            <span className="rounded-full bg-brand-500 px-2.5 py-0.5 text-[10px] font-medium text-white shadow-xs">
              -{discountPercent}%
            </span>
          )}
          {listing.isNewArrival && (
            <span className="rounded-full bg-stone-900 px-2.5 py-0.5 text-[10px] font-medium text-white shadow-xs">
              NEW
            </span>
          )}
          <span className="rounded-full bg-white/90 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-medium text-stone-800 shadow-2xs border border-stone-200/80">
            {listing.condition}
          </span>
        </div>

        {/* Favorite Button: Apple circular control chip */}
        <button
          onClick={(e) => {
            e.preventDefault();
            savedItems.toggleSaved(listing.id);
          }}
          aria-pressed={isSaved}
          className={`absolute top-2.5 right-2.5 z-10 rounded-full p-2 backdrop-blur-md shadow-xs transition-all ${
            isSaved
              ? "bg-white text-rose-500 scale-105"
              : "bg-white/85 text-stone-600 hover:bg-white hover:text-stone-900 active:scale-95"
          }`}
          title="Save to favorites"
          aria-label="Save to favorites"
        >
          <Heart weight={isSaved ? "fill" : "regular"} className="h-4 w-4" />
        </button>
      </div>

      {/* Card Info */}
      <div className="mt-3.5 flex flex-1 flex-col justify-between px-0.5">
        <div>
          {/* Rating & Brand */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-normal tracking-tight text-stone-400">
              {listing.brand || "Fairly Used"}
            </span>
            <div className="flex items-center gap-1 font-medium text-stone-700">
              <Star weight="fill" className="h-3 w-3 text-amber-400" />
              <span>{listing.seller.rating.toFixed(1)}</span>
              <span className="text-stone-400 font-normal">({listing.seller.reviewCount})</span>
            </div>
          </div>

          {/* Title */}
          <Link href={`/item/${listing.id}`} className="mt-1.5 block">
            <h3 className="text-sm font-semibold text-stone-900 line-clamp-2 leading-snug hover:text-brand-600 transition-colors tracking-tight">
              {listing.title}
            </h3>
          </Link>

          {/* Location & NIN Badge */}
          <div className="mt-2.5 flex items-center justify-between text-xs text-stone-500 font-normal">
            <span className="flex items-center gap-1 truncate max-w-[155px]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-stone-400" />
              <span className="truncate">{listing.neighborhood}</span>
            </span>
            {listing.seller.isNinVerified && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-700 shrink-0">
                <ShieldCheck weight="fill" className="h-3.5 w-3.5" />
                Verified
              </span>
            )}
          </div>
        </div>

        {/* Price & Action Row */}
        <div className="mt-3.5 flex items-center justify-between pt-3 border-t border-stone-100">
          <div>
            <div className="text-base font-semibold text-stone-900 tracking-tight">
              {formatNaira(listing.priceKobo)}
            </div>
            {listing.originalPriceKobo && (
              <div className="text-[11px] text-stone-400 line-through font-normal">
                {formatNaira(listing.originalPriceKobo)}
              </div>
            )}
          </div>

          <Link
            href={`/item/${listing.id}`}
            className="rounded-full bg-brand-500 hover:bg-brand-600 px-4 py-1.5 text-xs font-medium text-white shadow-xs active:scale-[0.96] transition-all"
          >
            Details
          </Link>
        </div>
      </div>
    </SpotlightCard>
  );
}
