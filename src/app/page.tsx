"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { 
  ShieldCheck, 
  Lock, 
  Key, 
  ArrowRight, 
  MapPin, 
  CheckCircle, 
  DeviceMobile,
  Laptop,
  TShirt,
  House,
  Television,
  CaretRight,
  UserCheck,
  Tag,
  ArrowUpRight,
  Wallet,
  Sparkle
} from "@phosphor-icons/react";
import { CATEGORIES } from "@/lib/data";
import { Listing } from "@/lib/types";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { AiSearchBar } from "@/components/marketplace/AiSearchBar";
import { getLiveListings } from "@/lib/supabase/data";

interface PlatformStats {
  verifiedUsers: number;
  totalEscrowVolumeNaira: number;
  categoryCounts: Record<string, number>;
}

const ROTATING_WORDS = [
  "MacBook",
  "iPhone",
  "camera",
  "wardrobe",
  "couch",
  "gaming rig",
  "soundbar",
  "sneakers",
];

const SIMPLE_STEPS = [
  {
    step: "1",
    title: "Reserve with Escrow",
    icon: Wallet,
    tag: "Protected Custody",
    description:
      "Agree on price and lock your payment into secure escrow using your 4-digit Wallet PIN. Funds never leave settlement custody until you approve.",
  },
  {
    step: "2",
    title: "Meet & Inspect in Person",
    icon: MapPin,
    tag: "Public Handover",
    description:
      "Meet at a public hub like Ikeja City Mall or Banex Abuja. Power on the device, test battery health, check iCloud, and inspect cosmetic condition.",
  },
  {
    step: "3",
    title: "Handshake with 6-Digit OTP",
    icon: Key,
    tag: "Instant Payout",
    description:
      "Only when 100% satisfied do you share your secret 6-digit OTP code with the seller. The seller inputs the code to receive instant bank transfer.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const heroRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Typewriter state
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const [featuredListings, setFeaturedListings] = useState<Listing[]>([]);
  const [isLoadingFeatured, setIsLoadingFeatured] = useState(true);
  const [platformStats, setPlatformStats] = useState<PlatformStats>({
    verifiedUsers: 0,
    totalEscrowVolumeNaira: 0,
    categoryCounts: {},
  });

  useEffect(() => {
    const fullWord = ROTATING_WORDS[currentWordIndex];
    let timer: NodeJS.Timeout;

    if (!isDeleting) {
      if (displayedText.length < fullWord.length) {
        timer = setTimeout(() => {
          setDisplayedText(fullWord.slice(0, displayedText.length + 1));
        }, 85);
      } else {
        timer = setTimeout(() => {
          setIsDeleting(true);
        }, 1900);
      }
    } else {
      if (displayedText.length > 0) {
        timer = setTimeout(() => {
          setDisplayedText(fullWord.slice(0, displayedText.length - 1));
        }, 40);
      } else {
        setIsDeleting(false);
        setCurrentWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
      }
    }

    return () => clearTimeout(timer);
  }, [displayedText, isDeleting, currentWordIndex]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".hero-anim", {
        opacity: 0,
        y: 22,
        duration: 0.75,
        stagger: 0.09,
        ease: "power2.out",
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    async function loadFeatured() {
      setIsLoadingFeatured(true);
      try {
        const live = await getLiveListings();
        setFeaturedListings(live ? live.slice(0, 4) : []);
      } catch (e) {
        console.error("Error loading featured listings:", e);
        setFeaturedListings([]);
      } finally {
        setIsLoadingFeatured(false);
      }
    }
    loadFeatured();

    // Load live platform stats
    async function loadStats() {
      try {
        const res = await fetch("/api/stats");
        if (res.ok) {
          const data = await res.json();
          const s = data.stats ?? {};
          setPlatformStats({
            verifiedUsers: s.displayVerifiedCount ?? s.verifiedUsers ?? 0,
            totalEscrowVolumeNaira: s.totalEscrowVolumeNaira ?? 0,
            categoryCounts: s.categoryCounts ?? {},
          });
        }
      } catch (e) {
        console.error("Failed to load platform stats:", e);
      }
    }
    loadStats();
  }, []);

  return (
    <div ref={containerRef} className="flex flex-col gap-16 sm:gap-20 pb-24">
      {/* Hero Section */}
      <section
        ref={heroRef}
        className="relative overflow-hidden border-b border-stone-200/90 bg-white py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center space-y-7">
            {/* Main Headline */}
            <h1 className="hero-anim text-4xl sm:text-6xl font-brand font-normal tracking-tight text-stone-900 leading-[1.18] min-h-[120px] sm:min-h-[140px]">
              Find a new home for your pre-loved{" "}
              <span className="inline-block relative font-normal text-brand-700 underline decoration-brand-500/80 decoration-wavy sm:decoration-solid underline-offset-8">
                {displayedText || "\u00A0"}
                <span className="inline-block w-0.5 h-[0.85em] bg-brand-700 ml-0.5 translate-y-0.5" />
              </span>{" "}
              in Nigeria.
            </h1>

            {/* Subhead */}
            <p className="hero-anim text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl mx-auto font-normal">
              Buy and sell authentic fairly used phones, laptops, home goods, and fashion across Lagos, Abuja, and nationwide. Payment stays locked in protected settlement until you physically test the item and hand over your 6-digit collection code. No fake alerts. No ghost accounts.
            </p>

            {/* HERO AI SEARCH BAR */}
            <div className="hero-anim max-w-2xl mx-auto pt-1">
              <AiSearchBar className="w-full" initialState="Lagos" />
            </div>

            {/* Metrics Ticker */}
            <div className="hero-anim grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 max-w-2xl mx-auto border-y border-stone-100">
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-semibold text-stone-900">
                  <RollingNumber
                    target={Math.round(platformStats.totalEscrowVolumeNaira / 1_000_000)}
                    prefix="₦"
                    suffix="M+"
                  />
                </div>
                <div className="text-xs text-stone-500 mt-0.5 font-normal">
                  Protected escrow volume
                </div>
              </div>
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-semibold text-brand-700">
                  <RollingNumber target={platformStats.verifiedUsers} suffix="+" />
                </div>
                <div className="text-xs text-stone-500 mt-0.5 font-normal">
                  Verified buyers &amp; sellers
                </div>
              </div>
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-semibold text-stone-900">
                  <RollingNumber target={10} suffix="%" />
                </div>
                <div className="text-xs text-stone-500 mt-0.5 font-normal">
                  Flat seller fee
                </div>
              </div>
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-semibold text-emerald-700">
                  0%
                </div>
                <div className="text-xs text-stone-500 mt-0.5 font-normal">
                  Pre-inspection risk
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="hero-anim flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link href="/marketplace">
                <MagneticButton className="h-11 px-6 rounded-full bg-brand-500 text-white font-normal text-[15px] hover:bg-brand-600 shadow-xs transition-all active:scale-[0.96] gap-2">
                  <span>Explore Marketplace</span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </MagneticButton>
              </Link>
              <Link href="/dashboard/sell">
                <button className="h-11 px-6 rounded-full border border-stone-300 bg-white text-stone-800 font-normal text-[15px] hover:bg-stone-50 transition-all active:scale-[0.96] flex items-center gap-2">
                  <Tag className="h-4 w-4 text-brand-600" />
                  <span>List a Pre-Loved Item</span>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Short How It Works Section: Apple 3-Step Rhythm */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200/60 px-3.5 py-1 text-xs font-medium text-brand-800">
              <ShieldCheck weight="fill" className="h-4 w-4 text-brand-600" />
              <span>Safe Handshake Protocol</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
              How peer-to-peer deals happen safely
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 leading-relaxed font-normal">
              No money leaves your hands until you physically test the item and verify its condition.
            </p>
          </div>

          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 hover:text-brand-800 transition-colors shrink-0 group"
          >
            <span>Explore Full Protocol &amp; Try Simulator</span>
            <ArrowRight weight="bold" className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* 3 Apple Rhythm Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SIMPLE_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <SpotlightCard
                key={step.step}
                spotlightColor="rgba(250, 109, 16, 0.12)"
                className="rounded-[18px] border border-stone-200/90 bg-white p-6 transition-all hover:border-brand-500/40"
              >
                <div className="flex flex-col justify-between h-full space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                        <Icon weight="bold" className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-stone-400">
                        STEP 0{step.step}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-stone-900 tracking-tight">
                      {step.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
                      {step.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center gap-1.5 text-[11px] font-medium text-brand-700">
                    <ShieldCheck weight="fill" className="h-3.5 w-3.5 shrink-0" />
                    <span>{step.tag}</span>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>

        {/* Quick Simulator Callout Banner */}
        <div className="mt-5 rounded-[18px] bg-stone-900 text-white p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600/30 text-brand-400 border border-brand-500/30">
              <Sparkle weight="bold" className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">
                Try the handshake before you trade
              </div>
              <p className="text-xs text-stone-400 font-normal">
                Test the live 3-step escrow experience in our interactive simulator.
              </p>
            </div>
          </div>

          <Link
            href="/how-it-works#simulator"
            className="rounded-full bg-brand-500 hover:bg-brand-600 px-5 py-2.5 text-xs font-medium text-white transition-all active:scale-[0.95] shrink-0 flex items-center gap-1.5"
          >
            <span>Launch Simulator</span>
            <ArrowRight weight="bold" className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Category Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-stone-900 tracking-tight">
              Browse by Category
            </h2>
            <p className="text-xs text-stone-500 mt-0.5 font-normal">
              Verified second-hand inventory available for inspection across Nigeria
            </p>
          </div>
          <Link
            href="/marketplace"
            className="text-xs font-medium text-brand-700 hover:text-brand-800 flex items-center gap-1 transition-colors"
          >
            <span>View all items</span>
            <CaretRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {CATEGORIES.filter((c) => c.id !== "all").map((cat) => (
            <Link
              key={cat.id}
              href={`/marketplace?cat=${cat.id}`}
              className="group rounded-[18px] border border-stone-200 bg-white p-4 text-center shadow-xs hover:border-brand-500/60 hover:shadow-md transition-all duration-200 active:scale-[0.96] touch-manipulation"
            >
              <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-stone-100 text-stone-700 group-hover:bg-brand-50 group-hover:text-brand-700 transition-colors">
                {cat.id === "electronics" && <DeviceMobile className="h-5 w-5" />}
                {cat.id === "computers" && <Laptop className="h-5 w-5" />}
                {cat.id === "fashion" && <TShirt className="h-5 w-5" />}
                {cat.id === "home" && <House className="h-5 w-5" />}
                {cat.id === "appliances" && <Television className="h-5 w-5" />}
                {cat.id === "beauty" && <ShieldCheck className="h-5 w-5" />}
                {cat.id === "sports" && <CheckCircle className="h-5 w-5" />}
              </div>
              <div className="text-xs font-medium text-stone-800 group-hover:text-brand-700 line-clamp-1">
                {cat.name}
              </div>
              <span className="text-[11px] text-stone-400 mt-0.5 block font-normal">
                {(platformStats.categoryCounts[cat.id] ?? 0) > 0
                  ? `${platformStats.categoryCounts[cat.id]} listings`
                  : "Explore"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Verified Listings */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-stone-900 tracking-tight">
              Recent Verified Listings
            </h2>
            <p className="text-xs text-stone-500 mt-0.5 font-normal">
              Available for immediate physical inspection and collection
            </p>
          </div>
          <Link
            href="/marketplace"
            className="text-xs font-medium text-brand-700 hover:text-brand-800 flex items-center gap-1 transition-colors"
          >
            <span>See more items</span>
            <CaretRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoadingFeatured ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse rounded-[18px] border border-stone-200 bg-white p-3 space-y-3">
                <div className="h-44 w-full bg-stone-100 rounded-[14px]" />
                <div className="h-4 bg-stone-100 rounded-md w-3/4" />
                <div className="h-4 bg-stone-100 rounded-md w-1/2" />
              </div>
            ))}
          </div>
        ) : featuredListings.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-stone-300 bg-white p-10 text-center space-y-3">
            <h3 className="text-base font-medium text-stone-800">No Featured Listings Yet</h3>
            <p className="text-xs text-stone-500 max-w-md mx-auto font-normal">
              Be the first verified seller to list an authentic phone, laptop, or home item.
            </p>
            <div className="pt-2">
              <Link
                href="/dashboard/sell"
                className="inline-block rounded-full bg-stone-900 px-5 py-2.5 text-xs font-medium text-white hover:bg-stone-800 transition-all shadow-xs active:scale-[0.95]"
              >
                List an Item
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredListings.map((listing) => (
              <ProductCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      {/* Bottom Conversion Banner: Apple Near-Black Tile */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[18px] bg-[#1d1d1f] p-8 sm:p-14 text-white flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Ready to buy or sell fairly used items without payment anxiety?
            </h3>
            <p className="text-[15px] text-stone-300 leading-relaxed font-normal">
              List an iPhone, MacBook, camera, or wardrobe in two minutes and trade directly with verified members across Nigeria.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3.5 shrink-0">
            <Link
              href="/marketplace"
              className="rounded-full bg-brand-500 hover:bg-brand-600 px-6 py-3 text-[14px] font-medium text-white shadow-xs active:scale-[0.95] transition-all flex items-center justify-center gap-1.5"
            >
              <span>Explore Marketplace</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard/sell"
              className="rounded-full border border-stone-600 bg-white/10 hover:bg-white/15 px-6 py-3 text-[14px] font-medium text-white transition-all text-center active:scale-[0.95]"
            >
              Start Selling
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
