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
  CaretRight,
  UserCheck,
  Tag,
  ArrowUpRight,
  Handshake,
  Wallet,
  Sparkle
} from "@phosphor-icons/react";
import { CATEGORIES } from "@/lib/data";
import { Listing } from "@/lib/types";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { InteractiveP2PTicker } from "@/components/ui/InteractiveP2PTicker";
import { EscrowSimulator } from "@/components/ui/EscrowSimulator";
import { AiSearchBar } from "@/components/marketplace/AiSearchBar";
import { getLiveListings } from "@/lib/supabase/data";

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

const PROTOCOL_STAGES = [
  {
    id: "identity",
    title: "Government Identity Check",
    icon: UserCheck,
    tag: "NIN & BVN Linked",
    description: "Every trading buyer and seller is validated against official Nigerian biometric records. Zero burner numbers or ghost accounts.",
    preview: "Verified Nigerian Identity Records (Biometric Check Active)",
  },
  {
    id: "escrow",
    title: "Prefunded Escrow Deposit",
    icon: Wallet,
    tag: "Protected Custody",
    description: "The buyer authorizes payment into secured escrow with their 4-digit PIN. The seller receives instant verified lock confirmation before meeting.",
    preview: "Funds Secured in Protected Settlement • Zero Fake SMS Alerts",
  },
  {
    id: "inspection",
    title: "Physical Handover & Testing",
    icon: MapPin,
    tag: "Public Handover",
    description: "Both parties meet in a secure public spot in Ikeja, Yaba, or Abuja. Test battery health, power ports, screen, and IMEI.",
    preview: "Verified Public Meeting Spot (Ikeja, Yaba, Banex, Lekki)",
  },
  {
    id: "handshake",
    title: "6-Digit Collection Handshake",
    icon: Key,
    tag: "Instant Payout",
    description: "Only when 100% satisfied with condition does the buyer disclose their private 6-digit OTP. The seller confirms and receives instant bank transfer.",
    preview: "Buyer Hands Over 6-Digit Code • Instant Bank Payout",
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

  // Interactive active protocol stage
  const [activeStage, setActiveStage] = useState(0);

  // Comparison view toggle (desktop side-by-side, mobile tabbed or side-by-side)
  const [comparisonTab, setComparisonTab] = useState<"both" | "akube" | "street">("both");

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
    <div ref={containerRef} className="flex flex-col gap-16 sm:gap-20 pb-24">
      {/* Hero Section */}
      <section
        ref={heroRef}
        className="relative overflow-hidden border-b border-stone-200/90 bg-white py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center space-y-7">
            {/* Main Headline: no bold weight, only the underlined keyword is colored and underlined */}
            <h1 className="hero-anim text-4xl sm:text-6xl font-brand font-normal tracking-tight text-stone-900 leading-[1.18] min-h-[120px] sm:min-h-[140px]">
              Find a new home for your pre-loved{" "}
              <span className="inline-block relative font-normal text-brand-700 underline decoration-brand-500/80 decoration-wavy sm:decoration-solid underline-offset-8">
                {displayedText || "\u00A0"}
                <span className="inline-block w-0.5 h-[0.85em] bg-brand-700 ml-0.5 translate-y-0.5" />
              </span>{" "}
              in Nigeria.
            </h1>

            {/* Subhead: Honest, grounded Nigerian peer-to-peer trading description */}
            <p className="hero-anim text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl mx-auto font-normal">
              Buy and sell authentic fairly used phones, laptops, home goods, and fashion across Lagos, Abuja, and nationwide. Payment stays locked in protected settlement until you physically test the item and hand over your 6-digit collection code. No fake alerts. No ghost accounts.
            </p>

            {/* HERO AI SEARCH BAR */}
            <div className="hero-anim max-w-2xl mx-auto pt-1">
              <AiSearchBar className="w-full" initialState="Lagos" />
            </div>

            {/* Metrics Ticker: Tactile, balanced font weights, natural sentence case */}
            <div className="hero-anim grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 max-w-2xl mx-auto border-y border-stone-100">
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-semibold text-stone-900">
                  <RollingNumber target={240} prefix="₦" suffix="M+" />
                </div>
                <div className="text-xs text-stone-500 mt-0.5">
                  Protected escrow volume
                </div>
              </div>
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-semibold text-brand-700">
                  <RollingNumber target={14800} suffix="+" />
                </div>
                <div className="text-xs text-stone-500 mt-0.5">
                  Verified buyers & sellers
                </div>
              </div>
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-semibold text-stone-900">
                  <RollingNumber target={10} suffix="%" />
                </div>
                <div className="text-xs text-stone-500 mt-0.5">
                  Flat seller fee
                </div>
              </div>
              <div className="text-center p-2">
                <div className="text-xl sm:text-2xl font-semibold text-emerald-700">
                  0%
                </div>
                <div className="text-xs text-stone-500 mt-0.5">
                  Pre-inspection risk
                </div>
              </div>
            </div>

            {/* Quick Actions: Apple Pill Buttons */}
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

      {/* REACT BITS: Interactive Live P2P Escrow Activity Marquee */}
      <InteractiveP2PTicker />

      {/* How It Works: Interactive Protocol Stages with Touch Tracking & Spotlight */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900">
            How peer-to-peer deals happen safely
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
            Direct bank transfers to strangers on social media lead to fake alerts and disappearing sellers. Tap each stage to see how protected custody works.
          </p>
        </div>

        {/* 4 Interactive Protocol Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PROTOCOL_STAGES.map((stage, index) => {
            const Icon = stage.icon;
            const isCurrent = activeStage === index;
            return (
              <div
                key={stage.id}
                onClick={() => setActiveStage(index)}
                className="cursor-pointer"
              >
                <SpotlightCard
                  className={`p-5 h-full transition-all ${
                    isCurrent
                      ? "border-brand-500/80 bg-stone-50/50 shadow-md ring-1 ring-brand-500/30"
                      : "border-stone-200/90 hover:border-stone-300"
                  }`}
                >
                  <div className="space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                            isCurrent
                              ? "bg-brand-700 text-white"
                              : "bg-stone-100 text-stone-700"
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="text-[10px] font-medium text-stone-400 bg-stone-100 px-2 py-0.5 rounded-md">
                          Stage {index + 1}
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-stone-900">
                        {stage.title}
                      </h3>
                      <p className="text-xs text-stone-500 leading-relaxed mt-1.5">
                        {stage.description}
                      </p>
                    </div>

                    <div className="pt-3 mt-3 border-t border-stone-100 flex items-center gap-1.5 text-[11px] font-medium text-brand-700">
                      <ShieldCheck weight="fill" className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{stage.tag}</span>
                    </div>
                  </div>
                </SpotlightCard>
              </div>
            );
          })}
        </div>

        {/* Active Stage Interactive Sandbox Preview */}
        <div className="mt-4 rounded-2xl border border-stone-200 bg-stone-900 text-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600/30 text-brand-400 border border-brand-500/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-stone-100">
                {PROTOCOL_STAGES[activeStage].title}
              </div>
              <p className="text-xs text-stone-400">
                {PROTOCOL_STAGES[activeStage].preview}
              </p>
            </div>
          </div>
          <Link
            href="/marketplace"
            className="rounded-xl bg-stone-800 hover:bg-stone-700 px-4 py-2 text-xs font-medium text-stone-200 transition-colors shrink-0 flex items-center gap-1.5"
          >
            <span>Browse Safe Listings</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* REACT BITS: Interactive Escrow Handshake Simulator */}
      <EscrowSimulator />

      {/* Category Grid with Touch & Pointer Springs */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-stone-900">
              Browse by Category
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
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
              className="group rounded-2xl border border-stone-200 bg-white p-4 text-center shadow-xs hover:border-brand-500/60 hover:shadow-md transition-all duration-200 active:scale-[0.97] touch-manipulation"
            >
              <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-stone-700 group-hover:bg-brand-50 group-hover:text-brand-700 transition-colors">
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
              <span className="text-[11px] text-stone-400 mt-0.5 block">
                {cat.count ? `${cat.count} listings` : "Explore"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Verified Listings */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-stone-900">
              Recent Verified Listings
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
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
              <div key={i} className="animate-pulse rounded-2xl border border-stone-200 bg-white p-3 space-y-3">
                <div className="h-44 w-full bg-stone-100 rounded-xl" />
                <div className="h-4 bg-stone-100 rounded-md w-3/4" />
                <div className="h-4 bg-stone-100 rounded-md w-1/2" />
              </div>
            ))}
          </div>
        ) : featuredListings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center space-y-3">
            <h3 className="text-base font-medium text-stone-800">No Featured Listings Yet</h3>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              Be the first verified seller to list an authentic phone, laptop, or home item.
            </p>
            <div className="pt-2">
              <Link
                href="/dashboard/sell"
                className="inline-block rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-medium text-white hover:bg-stone-800 transition-colors shadow-xs active:scale-[0.98]"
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

      {/* Comparison Matrix: Interactive Side-by-Side Reality Check */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-stone-200 bg-white p-7 sm:p-10 shadow-xs">
          <div className="max-w-2xl mb-8 space-y-2">
            <h2 className="text-xl sm:text-2xl font-semibold text-stone-900">
              Why direct bank transfers fail in Nigerian peer-to-peer commerce
            </h2>
            <p className="text-xs text-stone-500">
              The everyday reality of social classifieds versus protected escrow settlement.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 divide-y md:divide-y-0 md:divide-x divide-stone-200">
            {/* The Unregulated Risk */}
            <div className="space-y-4 pt-4 md:pt-0">
              <div className="flex items-center gap-2 text-rose-600 font-medium text-xs">
                <Warning className="h-4 w-4" />
                <span>The Unregulated Social & WhatsApp Way</span>
              </div>
              <ul className="space-y-3 text-xs text-stone-600">
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-500 font-bold">&#10005;</span>
                  <span>Sending money to unfamiliar personal bank accounts before ever seeing or touching the device.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-500 font-bold">&#10005;</span>
                  <span>Fraudulent transfer alert SMS notifications and edited banking receipts sent by fake buyers.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-500 font-bold">&#10005;</span>
                  <span>Items advertised as &quot;clean UK used&quot; arriving with iCloud lock, dead battery, or faulty motherboards.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-500 font-bold">&#10005;</span>
                  <span>Zero identity verification: the scammer blocks your phone number and changes their social handle.</span>
                </li>
              </ul>
            </div>

            {/* The Akube9ja Standard */}
            <div className="space-y-4 pt-6 md:pt-0 md:pl-8">
              <div className="flex items-center gap-2 text-brand-700 font-medium text-xs">
                <ShieldCheck weight="fill" className="h-4 w-4 text-brand-700" />
                <span>The Akube9ja Protected Standard</span>
              </div>
              <ul className="space-y-3 text-xs text-stone-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle weight="fill" className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
                  <span>Your deposit stays locked in regulated settlement custody until you complete physical inspection.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle weight="fill" className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
                  <span>The seller receives zero payout until you disclose your private 6-digit collection code.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle weight="fill" className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
                  <span>Verified national NIN and BVN identity records on file for every trading member.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle weight="fill" className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
                  <span>Strict 3-strike condition misrepresentation rule permanently bans dishonest sellers.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Conversion Banner: Apple Near-Black Tile */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[22px] bg-[#1d1d1f] p-8 sm:p-14 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-sm">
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
              className="rounded-full bg-brand-500 hover:bg-brand-600 px-6 py-3 text-[14px] font-normal text-white shadow-xs active:scale-[0.96] transition-all flex items-center justify-center gap-1.5"
            >
              <span>Explore Marketplace</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard/sell"
              className="rounded-full border border-stone-600 bg-white/10 hover:bg-white/15 px-6 py-3 text-[14px] font-normal text-white transition-all text-center active:scale-[0.96]"
            >
              Start Selling
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
