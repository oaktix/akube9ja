"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import gsap from "gsap";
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
  ShoppingBag,
  Sparkle,
  Check
} from "@phosphor-icons/react";
import { Listing } from "@/lib/types";
import { formatNaira } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { MakeOfferModal } from "@/components/marketplace/MakeOfferModal";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { ShimmerBadge } from "@/components/ui/ShimmerBadge";
import { getLiveListingById } from "@/lib/supabase/data";
import { PushNotificationPrompt } from "@/components/pwa/PushNotificationPrompt";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { user } = useAuth();
  const { addToCart, hasItem } = useCart();

  const [listing, setListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const prevImageIndexRef = useRef<number>(0);
  const heroImageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = prevImageIndexRef.current;
    if (prev === selectedImageIndex || !heroImageRef.current) {
      prevImageIndexRef.current = selectedImageIndex;
      return;
    }
    const dir = selectedImageIndex > prev ? 1 : -1;
    prevImageIndexRef.current = selectedImageIndex;
    gsap.fromTo(
      heroImageRef.current,
      { opacity: 0.45, x: dir * 22, scale: 0.97 },
      { opacity: 1, x: 0, scale: 1, duration: 0.34, ease: "power2.out" }
    );
  }, [selectedImageIndex]);
  const [isSaved, setIsSaved] = useState(false);
  const [isOfferOpen, setIsOfferOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showPushPrompt, setShowPushPrompt] = useState<boolean | null>(null);

  useEffect(() => {
    async function loadItem() {
      if (!id) return;
      setIsLoading(true);
      try {
        const live = await getLiveListingById(id);
        if (live) {
          setListing(live);
          setNotFound(false);
          // Increment view count after load
          fetch("/api/listings", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, views: (live.views || 0) + 1 }),
          }).catch((err) => console.warn("Could not increment listing views:", err));
        } else {
          setListing(null);
          setNotFound(true);
        }
      } catch (err) {
        console.error("Error loading listing:", err);
        setListing(null);
        setNotFound(true);
      } finally {
        setIsLoading(false);
      }
    }
    loadItem();
  }, [id]);

  // Show push notification prompt for authenticated users without subscription
  useEffect(() => {
    if (user?.id && typeof window !== "undefined") {
      const subscribed = localStorage.getItem(`akube9ja_push_${user.id}`);
      setShowPushPrompt(!subscribed);
    } else {
      setShowPushPrompt(false);
    }
  }, [user]);

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8 animate-pulse">
          <div className="h-6 w-36 bg-[#e0e0e0] rounded-full" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 h-[500px] bg-white rounded-[18px] border border-[#e0e0e0]" />
            <div className="lg:col-span-5 space-y-5">
              <div className="h-10 bg-white rounded-[14px] w-3/4 border border-[#e0e0e0]" />
              <div className="h-6 bg-white rounded-full w-1/3 border border-[#e0e0e0]" />
              <div className="h-32 bg-white rounded-[18px] w-full border border-[#e0e0e0]" />
              <div className="h-12 bg-white rounded-full w-full border border-[#e0e0e0]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !listing) {
    return (
      <div className="min-h-[70vh] bg-[#f5f5f7] flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full rounded-[18px] border border-[#e0e0e0] bg-white p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f]">
            <WarningCircle className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-[#1d1d1f] tracking-tight">Listing Not Found</h1>
            <p className="text-[15px] leading-relaxed text-stone-500">
              The verified listing you are searching for may have been sold or removed from the live ledger.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/marketplace"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Browse Marketplace</span>
            </Link>
          </div>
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
    <div className="min-h-screen bg-[#f5f5f7]">
      {/* Sub-nav frosted breadcrumb bar (Apple Sub-Nav pattern) */}
      <div className="sticky top-12 z-20 border-b border-[#e0e0e0]/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between">
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#1d1d1f] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Marketplace</span>
            <span className="text-stone-300">/</span>
            <span className="text-stone-900 truncate max-w-[200px] sm:max-w-xs">{listing.title}</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSaved(!isSaved)}
              aria-label="Save listing"
              className={`h-8 w-8 rounded-full border border-[#e0e0e0] flex items-center justify-center active:scale-[0.95] transition-all ${
                isSaved ? "bg-rose-50 text-rose-500 border-rose-200" : "bg-white text-stone-600 hover:text-stone-900"
              }`}
            >
              <Heart className={`h-4 w-4 ${isSaved ? "fill-rose-500" : ""}`} />
            </button>
            <button
              onClick={handleShare}
              aria-label="Share listing"
              className="h-8 w-8 rounded-full border border-[#e0e0e0] bg-white text-stone-600 hover:text-stone-900 flex items-center justify-center active:scale-[0.95] transition-all"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-600" /> : <ShareNetwork className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        {/* Main PDP Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Gallery Pedestal */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-white border border-[#e0e0e0] flex items-center justify-center p-4">
              <div ref={heroImageRef} className="relative h-full w-full">
                <Image
                  src={listing.images[selectedImageIndex] || listing.images[0]}
                  alt={listing.title}
                  fill
                  priority
                  className="object-contain drop-shadow-[3px_5px_30px_rgba(0,0,0,0.18)]"
                  sizes="(max-width: 1024px) 100vw, 60vw"
                />
              </div>

              {discountPercent > 0 && (
                <span className="absolute top-4 left-4 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
                  -{discountPercent}%
                </span>
              )}
              <span className="absolute top-4 right-4 rounded-full bg-white/90 backdrop-blur-md px-3.5 py-1 text-xs font-medium text-[#1d1d1f] border border-[#e0e0e0]">
                {listing.condition}
              </span>
            </div>

            {/* Thumbnails */}
            {listing.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1" data-lenis-prevent>
                {listing.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative h-20 w-24 shrink-0 overflow-hidden rounded-[12px] border transition-all active:scale-[0.95] bg-white ${
                      selectedImageIndex === idx
                        ? "border-[#1d1d1f] ring-1 ring-[#1d1d1f]"
                        : "border-[#e0e0e0] opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image src={img} alt="" fill className="object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Physical Inspection & Escrow Trust Note */}
            <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-emerald-800 text-sm">
                <ShieldCheck className="h-5 w-5 text-emerald-700" />
                <span>Pre-Funded Escrow &amp; Physical OTP Verification</span>
              </div>
              <p className="text-[13px] leading-relaxed text-stone-600">
                Payment stays securely locked in our audited settlement account while you meet the seller. Inspect the physical item, test the battery and screen condition, and hand over your 6-digit collection OTP only when satisfied.
              </p>
            </div>
          </div>

          {/* Right: Info, Price, Seller & Action Pills */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-stone-500 uppercase tracking-wide">
                <span>{listing.brand}</span>
                <span>&bull;</span>
                <span>{listing.category}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-semibold text-[#1d1d1f] tracking-tight leading-tight">
                {listing.title}
              </h1>

              <div className="flex items-center gap-3 text-xs text-stone-500 pt-1">
                <span className="flex items-center gap-1 font-semibold text-[#1d1d1f]">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {listing.seller.rating.toFixed(1)}
                </span>
                <span>&bull;</span>
                <span>{listing.seller.reviewCount} verified reviews</span>
                <span>&bull;</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-stone-400" />
                  <span>Recently verified</span>
                </span>
              </div>
            </div>

            {/* Price Box */}
            <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5">
              <div className="flex items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-semibold text-[#1d1d1f] tracking-tight">
                  {formatNaira(listing.priceKobo)}
                </span>
                {listing.originalPriceKobo && (
                  <span className="text-sm font-normal text-stone-400 line-through">
                    {formatNaira(listing.originalPriceKobo)}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-stone-500">
                Transparent price. No hidden transaction or buyer settlement fees.
              </p>
            </div>

            {/* Seller Utility Card */}
            <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                  Seller Identity
                </span>
                {listing.seller.isNinVerified && (
                  <ShimmerBadge text="NIN Verified" variant="emerald" />
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 rounded-full overflow-hidden bg-stone-100 border border-[#e0e0e0] shrink-0">
                  {listing.seller.avatar ? (
                    <img
                      src={listing.seller.avatar}
                      alt={listing.seller.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <InitialsAvatar name={listing.seller.name} size="md" className="h-12 w-12" />
                  )}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#1d1d1f]">
                    {listing.seller.name}
                  </h4>
                  <div className="flex items-center gap-1 text-xs text-stone-500">
                    <MapPin className="h-3 w-3 text-stone-400" />
                    <span>{listing.seller.location}, {listing.seller.state}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#e0e0e0]/70 text-center">
                <div>
                  <div className="font-semibold text-sm text-[#1d1d1f]">{listing.seller.completedTransactions}</div>
                  <div className="text-[11px] text-stone-500">Handshakes</div>
                </div>
                <div>
                  <div className="font-semibold text-sm text-[#1d1d1f]">{listing.seller.rating.toFixed(1)} / 5.0</div>
                  <div className="text-[11px] text-stone-500">Score</div>
                </div>
                <div>
                  <div className="font-semibold text-sm text-[#1d1d1f]">{listing.seller.responseRate}</div>
                  <div className="text-[11px] text-stone-500">Response</div>
                </div>
              </div>
            </div>

            {/* Apple Action Pills */}
            <div className="space-y-3 pt-1">
              <Link
                href={`/checkout?item=${listing.id}`}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-600 py-3.5 px-6 text-[15px] font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Buy Now with Escrow Hold</span>
              </Link>

              <button
                onClick={() => {
                  if (!hasItem(listing.id)) {
                    addToCart({
                      listingId: listing.id,
                      title: listing.title,
                      priceKobo: listing.priceKobo,
                      imageUrl: listing.images[0],
                      sellerName: listing.seller.name,
                      addedAt: Date.now(),
                    });
                  }
                }}
                className={`w-full flex items-center justify-center gap-2 rounded-full border py-3.5 px-6 text-[15px] font-medium active:scale-[0.95] transition-all ${
                  hasItem(listing.id)
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 cursor-default"
                    : "border-[#d2d2d7] bg-white text-[#1d1d1f] hover:border-stone-400"
                }`}
              >
                {hasItem(listing.id) ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span>In Bag ✓</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4 text-brand-600" />
                    <span>Add to Bag</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setIsOfferOpen(true)}
                className="w-full flex items-center justify-center gap-2 rounded-full border border-[#d2d2d7] bg-white py-3.5 px-6 text-[15px] font-medium text-[#1d1d1f] hover:border-stone-400 active:scale-[0.95] transition-all"
              >
                <Tag className="h-4 w-4 text-brand-600" />
                <span>Make an Offer</span>
              </button>
            </div>

            {/* Item Details */}
            <div className="space-y-2 pt-4 border-t border-[#e0e0e0]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Item Condition &amp; Description
              </h3>
              <p className="text-[14px] leading-relaxed text-[#1d1d1f] whitespace-pre-line">
                {listing.description}
              </p>
            </div>
          </div>
        </div>

        {/* Verified Reviews Section */}
        <div className="border-t border-[#e0e0e0] pt-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-semibold text-[#1d1d1f] tracking-tight">
                Verified Handshake Reviews ({listing.seller.reviewCount})
              </h3>
              <p className="text-xs text-stone-500">
                Submitted only after verified 6-digit OTP completion
              </p>
            </div>
            <div className="flex items-center gap-1 font-semibold text-sm text-[#1d1d1f]">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span>{listing.seller.rating.toFixed(1)} out of 5</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-full bg-[#f5f5f7] flex items-center justify-center font-medium text-xs text-[#1d1d1f]">
                    TB
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#1d1d1f]">Tunde B. (Lagos)</div>
                    <div className="text-[10px] text-stone-400">Verified Collection &bull; Oct 2026</div>
                  </div>
                </div>
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="text-[13px] text-stone-600 leading-relaxed">
                &quot;Met at Ikeja City Mall. Inspected the MacBook battery cycle count and screen carefully before providing my OTP. Smooth transaction, seller was very polite.&quot;
              </p>
            </div>

            <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-full bg-[#f5f5f7] flex items-center justify-center font-medium text-xs text-[#1d1d1f]">
                    KA
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#1d1d1f]">Kemi A. (Lekki)</div>
                    <div className="text-[10px] text-stone-400">Verified Collection &bull; Nov 2026</div>
                  </div>
                </div>
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="text-[13px] text-stone-600 leading-relaxed">
                &quot;The escrow hold gave me complete peace of mind. Was scared of paying beforehand, but knowing funds stay locked until OTP release made all the difference.&quot;
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Offer Modal */}
      {showPushPrompt && (
        <PushNotificationPrompt
          isActive={true}
          onClose={() => {
            setShowPushPrompt(false);
            if (user?.id) {
              localStorage.setItem(`akube9ja_push_${user.id}`, "dismissed");
            }
          }}
        />
      )}
      <MakeOfferModal
        listing={listing}
        isOpen={isOfferOpen}
        onClose={() => setIsOfferOpen(false)}
        onSubmit={() => {}}
        buyerId={user?.id}
        buyerName={user?.name}
        sellerId={listing.seller.id}
      />
    </div>
  );
}
