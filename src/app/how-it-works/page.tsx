"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { 
  ShieldCheck, 
  Lock, 
  Key, 
  ArrowRight, 
  MapPin, 
  CheckCircle, 
  Warning,
  UserCheck,
  Wallet,
  Sparkle,
  ArrowUpRight,
  Handshake,
  DeviceMobile,
  Buildings,
  ArrowsClockwise
} from "@phosphor-icons/react";
import { EscrowSimulator } from "@/components/ui/EscrowSimulator";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { MagneticButton } from "@/components/ui/MagneticButton";

const DETAILED_STEPS = [
  {
    step: "01",
    id: "identity",
    title: "Government Identity & Biometrics",
    icon: UserCheck,
    tag: "NIN & BVN Linked",
    headline: "Zero burner accounts. Real Nigerian identity.",
    description:
      "Every buyer and seller validates their real identity against the National Identity Management Commission (NIMC) database before transacting. Your legal name is locked to your profile and verified. House numbers and private landmarks stay completely confidential until escrow is funded.",
    highlights: [
      "11-digit NIN validated against official government biometric records",
      "BVN verification on payout withdrawal prevents money laundering",
      "Zero anonymity: bad actors cannot create burner profiles or fake aliases",
    ],
  },
  {
    step: "02",
    id: "escrow",
    title: "Prefunded Escrow Deposit",
    icon: Wallet,
    tag: "Protected Custody",
    headline: "Money never goes to a stranger's bank account.",
    description:
      "When a buyer agrees on an offer or item price, they authorize payment into isolated escrow custody using their secret 4-digit Wallet PIN. The seller receives an instant cryptographic confirmation that funds are locked in full, eliminating the fear of fake bank alert screenshots or canceled transfers.",
    highlights: [
      "Funds stay locked in regulated settlement custody, not in the seller's pocket",
      "Eliminates fake bank transfer SMS alerts and altered banking receipts",
      "Seller steps out for the meeting knowing the buyer has already paid in full",
    ],
  },
  {
    step: "03",
    id: "inspection",
    title: "Physical Handover & Testing",
    icon: MapPin,
    tag: "Public Safe Hubs",
    headline: "Inspect, test, and verify before you accept.",
    description:
      "Both parties meet at an agreed public location—such as Ikeja City Mall, Banex Plaza Abuja, or verified tech hubs. The buyer holds the device, powers it on, checks battery health, cameras, screen responsiveness, True Tone, and verifies iCloud/Google account status without any pressure.",
    highlights: [
      "Full hands-on testing right in front of the seller",
      "Zero obligation to accept if condition differs from the listing",
      "If the item has defects or fails inspection, your escrow deposit is 100% refundable",
    ],
  },
  {
    step: "04",
    id: "handshake",
    title: "6-Digit Collection OTP Handshake",
    icon: Key,
    tag: "Instant Payout",
    headline: "The OTP is your digital signature.",
    description:
      "Only when the buyer is completely satisfied with the item do they verbally share their single-use 6-digit collection OTP code. The seller inputs this code into the Akube9ja terminal. The escrow ledger immediately authenticates the token and disburses payment to the seller's wallet in seconds.",
    highlights: [
      "Single-use cryptographic OTP valid for only 10 minutes",
      "The seller cannot access funds without the buyer voluntarily giving the OTP",
      "Instant payout disbursement directly into the seller's Nigerian bank account",
    ],
  },
];

const SAFE_MEETUP_HUBS = [
  {
    city: "Lagos",
    places: [
      "Ikeja City Mall (Food Court / Security Zone)",
      "Computer Village Official Tech Hubs (Otigba / Pepple St)",
      "The Palms Shopping Mall, Lekki",
      "Maryland Mall (Public Atrium)",
    ],
  },
  {
    city: "Abuja",
    places: [
      "Banex Plaza (Wuse 2 Public Plaza)",
      "Jabi Lake Mall (Central Concierge)",
      "Ceddi Plaza, Central Business District",
    ],
  },
  {
    city: "Ibadan & Nationwide",
    places: [
      "Grandex Mall, Bodija, Ibadan",
      "Ventura Mall, Samonda, Ibadan",
      "Any bank branch customer lobby or major shopping mall food court nationwide",
    ],
  },
];

export default function HowItWorksPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".anim-fade-up", {
        opacity: 0,
        y: 24,
        duration: 0.7,
        stagger: 0.08,
        ease: "power2.out",
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="min-h-screen bg-[#f5f5f7] py-12 sm:py-16 space-y-16">
      {/* Hero Header */}
      <section ref={heroRef} className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center space-y-5">
        <div className="anim-fade-up inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200 px-4 py-1.5 text-xs font-medium text-brand-800">
          <ShieldCheck weight="fill" className="h-4 w-4 text-brand-600" />
          <span>The Zero-Risk Handshake Protocol</span>
        </div>

        <h1 className="anim-fade-up text-3xl sm:text-5xl font-brand font-semibold text-stone-900 tracking-tight leading-[1.15]">
          How peer-to-peer deals happen safely in Nigeria
        </h1>

        <p className="anim-fade-up text-base sm:text-lg text-stone-600 leading-relaxed max-w-3xl mx-auto font-normal">
          Direct bank transfers to strangers on social media lead to fake alerts, cloned accounts, and stolen items. Akube9ja keeps your money locked in regulated escrow until you meet in person, test the item, and exchange a 6-digit OTP code.
        </p>

        <div className="anim-fade-up flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href="#simulator"
            className="rounded-full bg-brand-500 hover:bg-brand-600 px-6 py-3 text-xs font-medium text-white transition-all active:scale-[0.95] flex items-center gap-2"
          >
            <span>Try the Handshake Simulator</span>
            <ArrowRight weight="bold" className="h-3.5 w-3.5" />
          </a>
          <Link
            href="/marketplace"
            className="rounded-full border border-stone-300 bg-white hover:bg-stone-50 px-6 py-3 text-xs font-medium text-stone-800 transition-all active:scale-[0.95]"
          >
            Explore Verified Items
          </Link>
        </div>
      </section>

      {/* The 4-Step Protocol Section */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-8">
          <span className="text-xs font-medium uppercase tracking-widest text-brand-700">
            The 4-Step Escrow Architecture
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
            Protected from deposit to physical handshake
          </h2>
        </div>

        <div className="space-y-6">
          {DETAILED_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <SpotlightCard
                key={step.id}
                spotlightColor="rgba(250, 109, 16, 0.10)"
                className="rounded-[18px] border border-stone-200/90 bg-white p-6 sm:p-8"
              >
                <div className="flex flex-col md:flex-row md:items-start gap-6">
                  {/* Step Badge & Icon */}
                  <div className="flex items-center md:flex-col gap-3 shrink-0">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                      <Icon weight="bold" className="h-7 w-7" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-stone-400">
                      STEP {step.step}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-semibold text-stone-900 tracking-tight">
                        {step.title}
                      </h3>
                      <span className="rounded-full bg-brand-50 text-brand-800 border border-brand-200/60 px-2.5 py-0.5 text-[11px] font-medium">
                        {step.tag}
                      </span>
                    </div>

                    <div className="text-sm font-medium text-stone-800">
                      {step.headline}
                    </div>

                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
                      {step.description}
                    </p>

                    <div className="pt-2 border-t border-stone-100 space-y-1.5">
                      {step.highlights.map((h, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-stone-700">
                          <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* Interactive Handshake Simulator */}
      <section id="simulator" className="scroll-mt-24">
        <EscrowSimulator />
      </section>

      {/* Reality Check Comparison Matrix */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-10 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
              Why direct bank transfers fail in Nigerian peer-to-peer commerce
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 font-normal">
              Compare the everyday reality of social classifieds versus Akube9ja protected escrow settlement.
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

      {/* Safe Meetup Guidelines */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <MapPin weight="bold" className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
                Recommended Safe Physical Meetup Locations
              </h2>
              <p className="text-xs text-stone-500 font-normal">
                Always choose public, high-traffic, well-lit spaces for gadget and gear handovers.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {SAFE_MEETUP_HUBS.map((hub) => (
              <div key={hub.city} className="rounded-[14px] border border-stone-200 bg-stone-50/70 p-4 space-y-2">
                <h4 className="text-xs font-semibold text-stone-900 uppercase tracking-wider">
                  {hub.city}
                </h4>
                <ul className="space-y-1.5 text-xs text-stone-600 font-normal">
                  {hub.places.map((place, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-brand-600 font-bold">•</span>
                      <span>{place}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="rounded-[14px] border border-brand-200 bg-brand-50/60 p-4 text-xs text-brand-900 space-y-1">
            <span className="font-medium">Golden Rule of Inspection:</span>
            <p className="text-stone-700 font-normal">
              Never share your 6-digit OTP code over WhatsApp, phone call, or before physically testing the item. The OTP is strictly for the exact moment of physical handover.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom Conversion Banner */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[18px] bg-[#1d1d1f] p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Ready to trade with total peace of mind?
            </h3>
            <p className="text-sm text-stone-300 leading-relaxed font-normal">
              Join thousands of verified Nigerians buying and selling pre-loved devices and goods safely every day.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              href="/marketplace"
              className="rounded-full bg-brand-500 hover:bg-brand-600 px-6 py-3 text-xs font-medium text-white transition-all active:scale-[0.95] text-center"
            >
              Explore Marketplace
            </Link>
            <Link
              href="/dashboard/sell"
              className="rounded-full border border-stone-600 bg-white/10 hover:bg-white/15 px-6 py-3 text-xs font-medium text-white transition-all active:scale-[0.95] text-center"
            >
              List an Item
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

