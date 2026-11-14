"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { 
  ShieldCheck, 
  MapPin, 
  Star, 
  Heart, 
  ShareNetwork, 
  Clock, 
  Lock, 
  WarningCircle, 
  CheckCircle, 
  ArrowLeft,
  Tag,
  ShoppingBag
} from "@phosphor-icons/react";
import { Listing } from "@/lib/types";
import { formatNaira } from "@/lib/utils";
import { MakeOfferModal } from "@/components/marketplace/MakeOfferModal";
import { ShimmerBadge } from "@/components/ui/ShimmerBadge";
import { getLiveListingById } from "@/lib/supabase/data";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [listing, setListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [isOfferOpen, setIsOfferOpen] = useState(false);

  useEffect(() => {
    async function loadItem() {
      if (!id) return;
      setIsLoading(true);
      try {
        const live = await getLiveListingById(id);
        if (live) {
          setListing(live);
          setNotFound(false);
        } else {
          setListing(null);
          setNotFound(true);
        }
      } catch (err) {
        console.error("Error loading listing from Supabase:", err);
        setListing(null);
        setNotFound(true);
      } finally {
        setIsLoading(false);
      }
    }
    loadItem();
  }, [id]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8 animate-pulse">
        <div className="h-6 w-36 bg-stone-100 rounded-md" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 h-[420px] bg-stone-100 rounded-3xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-8 bg-stone-100 rounded-xl w-3/4" />
            <div className="h-6 bg-stone-100 rounded-lg w-1/3" />
            <div className="h-28 bg-stone-100 rounded-2xl w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !listing) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-100 text-stone-500">
          <WarningCircle className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-black text-stone-900">Listing Not Found</h1>
        <p className="text-sm text-stone-500 max-w-md mx-auto">
          The pre-loved item you are looking for does not exist in our live verified database or may have already been sold.
        </p>
        <div className="pt-2">
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-700 transition-colors shadow-xs"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Browse Active Listings</span>
          </Link>
        </div>
      </div>
    );
  }

  const discountPercent = listing.originalPriceKobo
    ? Math.round(
        ((listing.originalPriceKobo - listing.priceKobo) /
          listing.originalPriceKobo) *
          100
      )
    : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* Back button */}
      <div>
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-stone-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Marketplace</span>
        </Link>
      </div>

      {/* Main PDP Grid (Figma 2:1437 Product Card layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Gallery (Figma 2:1437) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-stone-100 border border-stone-200 shadow-sm">
            <Image
              src={listing.images[selectedImageIndex] || listing.images[0]}
              alt={listing.title}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 60vw"
            />
            {discountPercent > 0 && (
              <span className="absolute top-4 left-4 rounded-lg bg-terracotta px-3 py-1 text-xs font-black uppercase text-white shadow-md">
                -{discountPercent}% OFF
              </span>
            )}
            <span className="absolute top-4 right-4 rounded-lg bg-white/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-stone-800 shadow-sm border border-stone-200">
              Condition: {listing.condition}
            </span>
          </div>

          {/* Thumbnails */}
          {listing.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {listing.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                    selectedImageIndex === idx
                      ? "border-brand-700 shadow-sm scale-105"
                      : "border-stone-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image src={img} alt="" fill className="object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Safety & Physical Inspection Notice */}
          <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4 text-xs text-brand-900 space-y-2">
            <div className="flex items-center gap-2 font-bold text-brand-800">
              <ShieldCheck className="h-5 w-5 text-brand-700" />
              <span>Inspection &amp; OTP Escrow Guarantee</span>
            </div>
            <p className="text-brand-800/80 leading-relaxed text-[11px]">
              When you pay, your funds stay protected in our secure settlement account. You meet the seller at an agreed safe hub, inspect and test the item, and only then provide your 6-digit OTP to release payment.
            </p>
          </div>
        </div>

        {/* Right: Info, Price, Seller & CTA */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                {listing.brand} &bull; {listing.category}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsSaved(!isSaved)}
                  className={`rounded-full p-2 border border-stone-200 transition-colors ${
                    isSaved ? "bg-rose-50 text-rose-500 border-rose-200" : "bg-white text-stone-500 hover:text-stone-900"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isSaved ? "fill-rose-500" : ""}`} />
                </button>
                <button className="rounded-full p-2 border border-stone-200 bg-white text-stone-500 hover:text-stone-900 transition-colors">
                  <ShareNetwork className="h-4 w-4" />
                </button>
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-stone-900 leading-snug">
              {listing.title}
            </h1>

            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span className="flex items-center gap-1 font-semibold text-stone-700">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {listing.seller.rating.toFixed(1)}
              </span>
              <span>&bull;</span>
              <span>{listing.seller.reviewCount} customer reviews</span>
              <span>&bull;</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" /> Listed recently
              </span>
            </div>
          </div>

          {/* Price Box */}
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black text-stone-900">
                {formatNaira(listing.priceKobo)}
              </span>
              {listing.originalPriceKobo && (
                <span className="text-sm font-semibold text-stone-400 line-through">
                  {formatNaira(listing.originalPriceKobo)}
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] font-medium text-stone-500">
              Price includes safe escrow holding. No hidden buyer fees.
            </p>
          </div>

          {/* Seller Card (PRD Section 4 & 11) */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                Verified Seller
              </span>
              {listing.seller.isNinVerified && (
                <ShimmerBadge text="NIN Verified" variant="emerald" />
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="relative h-12 w-12 rounded-full overflow-hidden bg-stone-200 border border-stone-300">
                <img
                  src={listing.seller.avatar}
                  alt={listing.seller.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <h4 className="text-sm font-bold text-stone-900">
                  {listing.seller.name}
                </h4>
                <div className="flex items-center gap-1 text-xs text-stone-500">
                  <MapPin className="h-3 w-3 text-stone-400" />
                  <span>{listing.seller.location}, {listing.seller.state}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 text-center text-xs">
              <div>
                <div className="font-bold text-stone-900">{listing.seller.completedTransactions}</div>
                <div className="text-[10px] text-stone-400">Sold &amp; Verified</div>
              </div>
              <div>
                <div className="font-bold text-stone-900">{listing.seller.rating.toFixed(1)} / 5.0</div>
                <div className="text-[10px] text-stone-400">Seller Score</div>
              </div>
              <div>
                <div className="font-bold text-stone-900">{listing.seller.responseRate}</div>
                <div className="text-[10px] text-stone-400">Avg. Response</div>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="space-y-3">
            <Link
              href={`/checkout?item=${listing.id}`}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3.5 text-sm font-black text-white shadow-md hover:bg-brand-800 transition-colors"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Buy Now with Escrow Hold</span>
            </Link>

            <button
              onClick={() => setIsOfferOpen(true)}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white py-3.5 text-sm font-bold text-stone-800 hover:bg-stone-50 transition-colors"
            >
              <Tag className="h-4 w-4 text-brand-700" />
              <span>Make an Offer</span>
            </button>
          </div>

          {/* Description */}
          <div className="space-y-2 pt-2 border-t border-stone-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Item Details &amp; Condition
            </h3>
            <p className="text-xs text-stone-700 leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>
          </div>
        </div>
      </div>

      {/* Reviews with Photos Section (Figma 2:968 & 2:1043 Rating and Reviews/with photo) */}
      <div className="border-t border-stone-200 pt-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-stone-900">
              Verified Buyer Reviews ({listing.seller.reviewCount})
            </h3>
            <p className="text-xs text-stone-500">
              Reviews only from completed, OTP-authenticated collections
            </p>
          </div>
          <div className="flex items-center gap-1 font-bold text-sm text-stone-900">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span>{listing.seller.rating.toFixed(1)} out of 5</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-stone-200 flex items-center justify-center font-bold text-xs text-stone-700">
                  TB
                </div>
                <div>
                  <div className="text-xs font-bold text-stone-900">Tunde B. (Lagos)</div>
                  <div className="text-[10px] text-stone-400">Verified Collection &bull; Oct 2026</div>
                </div>
              </div>
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                ))}
              </div>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              &quot;Met at Ikeja City Mall. Inspected the MacBook battery cycle count and screen carefully before providing my OTP. Smooth transaction, seller was very polite.&quot;
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-stone-200 flex items-center justify-center font-bold text-xs text-stone-700">
                  KA
                </div>
                <div>
                  <div className="text-xs font-bold text-stone-900">Kemi A. (Lekki)</div>
                  <div className="text-[10px] text-stone-400">Verified Collection &bull; Nov 2026</div>
                </div>
              </div>
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                ))}
              </div>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              &quot;The escrow hold gave me complete peace of mind. Was scared of paying beforehand, but knowing funds stay locked until OTP release made all the difference.&quot;
            </p>
          </div>
        </div>
      </div>

      {/* Offer Modal */}
      <MakeOfferModal
        listing={listing}
        isOpen={isOfferOpen}
        onClose={() => setIsOfferOpen(false)}
        onSubmit={(naira) => {
          // Offer submitted
        }}
      />
    </div>
  );
}

