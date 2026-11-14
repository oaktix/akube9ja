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
  Warning,
  DeviceMobile,
  Laptop,
  TShirt,
  House,
  Television,
  Sparkle,
  CaretRight,
  UserCheck,
  Tag,
  ArrowUpRight,
  MagnifyingGlass,
  SlidersHorizontal
} from "@phosphor-icons/react";
import { CATEGORIES, NIGERIAN_STATES } from "@/lib/data";
import { Listing } from "@/lib/types";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { AiSearchBar } from "@/components/marketplace/AiSearchBar";
import { getLiveListings } from "@/lib/supabase/data";

// Typewriter rotating pre-loved phrases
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

export default function LandingPage() {
  const router = useRouter();
  const heroRef = useRef<HTMLDivElement>(null);

  // Typewriter state
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // Hero Search & Filter state
  const [heroSearch, setHeroSearch] = useState("");
  const [heroState, setHeroState] = useState("Lagos");
  const [heroCategory, setHeroCategory] = useState("all");

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroSearch.trim()) params.set("q", heroSearch.trim());
    if (heroCategory !== "all") params.set("cat", heroCategory);
    if (heroState !== "All") params.set("state", heroState);
    router.push(`/marketplace?${params.toString()}`);
  };

  useEffect(() => {
    const fullWord = ROTATING_WORDS[currentWordIndex];
    let timer: NodeJS.Timeout;

    if (!isDeleting) {
      if (displayedText.length < fullWord.length) {
        timer = setTimeout(() => {
          setDisplayedText(fullWord.slice(0, displayedText.length + 1));
        }, 90);
      } else {
        timer = setTimeout(() => {
          setIsDeleting(true);
        }, 1800);
      }
    } else {
      if (displayedText.length > 0) {
        timer = setTimeout(() => {
          setDisplayedText(fullWord.slice(0, displayedText.length - 1));
        }, 45);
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
        y: 28,
        duration: 0.8,
        stagger: 0.12,
        ease: "power3.out",
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const [featuredListings, setFeaturedListings] = useState<Listing[]>([]);
  const [isLoadingFeatured, setIsLoadingFeatured] = useState(true);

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
  }, []);

  return (
    <div className="flex flex-col gap-16 pb-20">
      {/* Hero Section */}
      <section
        ref={heroRef}
        className="relative overflow-hidden border-b border-stone-200 bg-white py-14 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center space-y-6">
            {/* Main Headline with Typewriter Underline (No subtext pill above) */}
            <h1 className="hero-anim text-4xl sm:text-6xl font-brand font-black tracking-tight text-stone-900 leading-[1.15] min-h-[120px] sm:min-h-[140px]">
              Find a new home for your pre-loved{" "}
              <span className="inline-block relative text-brand-600 underline decoration-brand-400 decoration-wavy sm:decoration-solid underline-offset-8">
                {displayedText || "\u00A0"}
                <span className="inline-block w-0.5 h-[0.85em] bg-brand-600 ml-0.5 translate-y-0.5" />
              </span>{" "}
              in Nigeria.
            </h1>

            {/* Subhead: Plain, Convincing Language of Fairly Used */}
            <p className="hero-anim text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl mx-auto">
              Buy and sell authentic fairly used phones, laptops, home goods, and fashion across Lagos, Abuja, and nationwide. Your money stays locked in protected custody until you physically test the item and hand over your 6-digit collection OTP. Zero stories. Zero fake alerts.
            </p>

            {/* HERO AI SEARCH BAR (Natural language prompt with 'Ask AI' button, no camera search) */}
            <div className="hero-anim max-w-2xl mx-auto pt-2">
              <AiSearchBar className="w-full" initialState="Lagos" />
            </div>

            {/* Live Metrics Ticker */}
            <div className="hero-anim grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 max-w-2xl mx-auto border-y border-stone-100">
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-black text-stone-900">
                  <RollingNumber target={240} prefix="₦" suffix="M+" />
                </div>
                <div className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                  Protected Volume
                </div>
              </div>
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-black text-brand-600">
                  <RollingNumber target={14800} suffix="+" />
                </div>
                <div className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                  Verified Users
                </div>
              </div>
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-black text-stone-900">
                  <RollingNumber target={10} suffix="%" />
                </div>
                <div className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                  Flat Seller Fee
                </div>
              </div>
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-black text-emerald-600">
                  0%
                </div>
                <div className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                  Payment Risk
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="hero-anim flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link href="/marketplace">
                <MagneticButton className="h-12 px-6 rounded-xl bg-brand-600 text-white font-bold hover:bg-brand-700 shadow-md gap-2">
                  <span>Explore Marketplace</span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </MagneticButton>
              </Link>
              <Link href="/dashboard/sell">
                <button className="h-12 px-6 rounded-xl border border-stone-300 bg-white text-stone-800 font-bold hover:bg-stone-50 transition-colors flex items-center gap-2">
                  <Tag weight="bold" className="h-4 w-4 text-brand-600" />
                  <span>Sell a Pre-Loved Item</span>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Process Section (No subtext pill, no tech stack mentions) */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-stone-900">
            How Deals Actually Happen Without Tears
          </h2>
          <p className="text-xs sm:text-sm text-stone-500">
            No money is sent to strange bank accounts. Funds remain safely held until you physically inspect and approve the condition.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Step 1 */}
          <div className="relative rounded-2xl border border-stone-200 bg-white p-6 shadow-sm hover:border-brand-400 transition-all">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 font-black text-sm mb-4">
              01
            </div>
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
              <UserCheck weight="bold" className="h-4 w-4 text-brand-600" />
              Identity Verification
            </h3>
            <p className="mt-2 text-xs text-stone-500 leading-relaxed">
              Every buyer and seller validates their real government identity before doing business. Zero anonymous ghost accounts.
            </p>
          </div>

          {/* Step 2 */}
          <div className="relative rounded-2xl border border-stone-200 bg-white p-6 shadow-sm hover:border-brand-400 transition-all">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 font-black text-sm mb-4">
              02
            </div>
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
              <Lock weight="bold" className="h-4 w-4 text-brand-600" />
              Protected Payment Lock
            </h3>
            <p className="mt-2 text-xs text-stone-500 leading-relaxed">
              Buyer deposits funds into a protected settlement account. The seller is notified that funds are secured, but cannot touch them yet.
            </p>
          </div>

          {/* Step 3 */}
          <div className="relative rounded-2xl border border-stone-200 bg-white p-6 shadow-sm hover:border-brand-400 transition-all">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 font-black text-sm mb-4">
              03
            </div>
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
              <MapPin weight="bold" className="h-4 w-4 text-brand-600" />
              Physical Test &amp; Inspect
            </h3>
            <p className="mt-2 text-xs text-stone-500 leading-relaxed">
              Both parties meet in a safe public spot. The buyer powers on the device, tests the battery, screen, ports, and verifies condition.
            </p>
          </div>

          {/* Step 4 */}
          <div className="relative rounded-2xl border border-stone-200 bg-white p-6 shadow-sm hover:border-brand-400 transition-all">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 font-black text-sm mb-4">
              04
            </div>
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
              <Key weight="bold" className="h-4 w-4 text-brand-600" />
              6-Digit Handshake OTP
            </h3>
            <p className="mt-2 text-xs text-stone-500 leading-relaxed">
              Only when satisfied does the buyer hand over the 6-digit OTP. The seller types the code into the app and receives their payout instantly.
            </p>
          </div>
        </div>
      </section>

      {/* Category Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-stone-900">
              Explore Popular Categories
            </h2>
            <p className="text-xs text-stone-500">
              Pre-owned and fairly used items from verified Nigerian sellers
            </p>
          </div>
          <Link
            href="/marketplace"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            <span>View All</span>
            <CaretRight weight="bold" className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {CATEGORIES.filter((c) => c.id !== "all").map((cat) => (
            <Link
              key={cat.id}
              href={`/marketplace?cat=${cat.id}`}
              className="group rounded-2xl border border-stone-200 bg-white p-4 text-center shadow-sm hover:border-brand-500 hover:shadow-md transition-all"
            >
              <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-stone-700 group-hover:bg-brand-50 group-hover:text-brand-600 transition-colors">
                {cat.id === "electronics" && <DeviceMobile weight="bold" className="h-5 w-5" />}
                {cat.id === "computers" && <Laptop weight="bold" className="h-5 w-5" />}
                {cat.id === "fashion" && <TShirt weight="bold" className="h-5 w-5" />}
                {cat.id === "home" && <House weight="bold" className="h-5 w-5" />}
                {cat.id === "appliances" && <Television weight="bold" className="h-5 w-5" />}
                {cat.id === "beauty" && <Sparkle weight="bold" className="h-5 w-5" />}
                {cat.id === "sports" && <CheckCircle weight="bold" className="h-5 w-5" />}
              </div>
              <h4 className="text-xs font-bold text-stone-800 group-hover:text-brand-600 line-clamp-1">
                {cat.name}
              </h4>
              <span className="text-[10px] text-stone-400 mt-0.5 block">
                {cat.count ? `${cat.count} items` : "Explore"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Verified Listings (No subtext pill) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-stone-900">
              Verified Featured Listings
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Available for immediate physical inspection and OTP collection
            </p>
          </div>
          <Link
            href="/marketplace"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            <span>See more items</span>
            <CaretRight weight="bold" className="h-4 w-4" />
          </Link>
        </div>

        {isLoadingFeatured ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse rounded-3xl border border-stone-200 bg-white p-3 space-y-3">
                <div className="h-44 w-full bg-stone-100 rounded-2xl" />
                <div className="h-4 bg-stone-100 rounded-md w-3/4" />
                <div className="h-4 bg-stone-100 rounded-md w-1/2" />
              </div>
            ))}
          </div>
        ) : featuredListings.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center space-y-3">
            <h3 className="text-base font-bold text-stone-800">No Featured Listings Yet</h3>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              Be the first verified seller to list a pre-loved authentic phone, laptop, or home item.
            </p>
            <div className="pt-2">
              <Link
                href="/dashboard/sell"
                className="inline-block rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-700 transition-colors shadow-xs"
              >
                Sell An Item Now
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredListings.map((listing) => (
              <ProductCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      {/* Comparison Matrix: The Street Way vs Akube9ja Standard */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 sm:p-12 shadow-sm">
          <div className="max-w-2xl mx-auto text-center mb-8 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-stone-900">
              Stop Risking Your Money on Unregulated Social Classifieds
            </h2>
            <p className="text-xs text-stone-500">
              Nigeria loses millions monthly to online scams. Here is why Akube9ja changes everything.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 divide-y md:divide-y-0 md:divide-x divide-stone-200">
            {/* The Risky Way */}
            <div className="space-y-4 pt-4 md:pt-0">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
                <Warning weight="bold" className="h-5 w-5" />
                <span>The Unregulated / Social DM Way</span>
              </div>
              <ul className="space-y-3 text-xs text-stone-600">
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">&#10005;</span>
                  <span>Direct bank transfer to complete strangers before ever touching the item.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">&#10005;</span>
                  <span>Fake bank transfer alerts and altered payment screenshots sent by scam buyers.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">&#10005;</span>
                  <span>Sellers advertising &quot;clean UK used&quot; that arrives with dead battery, iCloud lock, or faulty motherboard.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">&#10005;</span>
                  <span>Zero identity verification; the scammer blocks your phone number and disappears.</span>
                </li>
              </ul>
            </div>

            {/* The Akube9ja Protected Way */}
            <div className="space-y-4 pt-6 md:pt-0 md:pl-8">
              <div className="flex items-center gap-2 text-brand-700 font-bold text-sm">
                <ShieldCheck weight="fill" className="h-5 w-5 text-brand-600" />
                <span>The Akube9ja Standard</span>
              </div>
              <ul className="space-y-3 text-xs text-stone-700">
                <li className="flex items-start gap-2">
                  <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                  <span>Your money stays locked in a protected account until physical inspection.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                  <span>The seller gets zero payout without your private 6-digit collection OTP.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                  <span>Government-backed identity verification for every single account.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                  <span>3-strike condition misrepresentation ban permanently expels dishonest sellers.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Conversion Banner (No mention of Admin Portal, Seller CTA instead!) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-stone-900 p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2 max-w-xl">
            <h3 className="text-2xl sm:text-3xl font-black">
              Turn your pre-loved gear into secure cash today.
            </h3>
            <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
              Have an iPhone, MacBook, soundbar, or wardrobe gathering dust? List it in two minutes and connect with verified buyers with guaranteed payout.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              href="/marketplace"
              className="rounded-xl bg-brand-600 px-6 py-3.5 text-xs font-bold text-white hover:bg-brand-500 transition-colors text-center shadow-md flex items-center justify-center gap-1.5"
            >
              <span>Explore Marketplace</span>
              <ArrowUpRight weight="bold" className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard/sell"
              className="rounded-xl border border-stone-700 bg-stone-800/80 px-6 py-3.5 text-xs font-bold text-stone-200 hover:bg-stone-700 transition-colors text-center"
            >
              Start Selling
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
