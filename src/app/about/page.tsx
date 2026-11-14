"use client";

import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  CheckCircle,
  ArrowRight,
  Heart,
  Users,
  Handshake,
  Sparkle
} from "@phosphor-icons/react";
import { AkubeLogo } from "@/components/ui/AkubeLogo";

export default function AboutPage() {
  return (
      <div className="min-h-screen bg-[#f5f5f7] py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-16">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200 px-3.5 py-1 text-xs font-medium text-brand-800">
                <Sparkle weight="bold" className="h-4 w-4 text-brand-600" />
                <span>Our Mission | Founded in Nigeria</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-brand font-semibold text-stone-900 tracking-tight">
                Nigeria&apos;s Verified Home for Pre-loved Items
              </h1>
                <p className="text-base text-stone-600 leading-relaxed font-normal">
                  We are eliminating the fear of online marketplace fraud so every Nigerian can buy and sell quality fairly used goods with absolute confidence.
                </p>
            </div>

            {/* The Problem & Our Story */}
                <div className="rounded-[18px] border border-stone-200 bg-white p-8 sm:p-12 space-y-6">
                  <div className="flex items-center gap-2 text-brand-700 font-medium text-xs uppercase tracking-wider">
                    <Heart weight="fill" className="h-4 w-4" />
                    <span>Why We Built Akube9ja</span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
                    Nigerians Deserve a Marketplace Without Stories.
                  </h2>

                    <div className="space-y-4 text-sm text-stone-600 leading-relaxed font-normal">
                      <p>
                        In Nigeria, buying and selling pre-loved or fairly used items, from MacBooks and iPhones to designer sneakers, furniture, and gaming rigs, has traditionally meant gambling with your hard-earned money.
                      </p>
                      <p>
                        Buyers are asked to &quot;pay before delivery&quot; to total strangers who vanish after receiving the transfer. Sellers receive counterfeit bank transfer alert screenshots and lose their valuable gadgets. Honesty is punished, and scammers thrive on anonymous social media handles.
                      </p>
                        <p className="text-stone-900 font-medium">
                          Akube9ja was built to put an end to this.
                        </p>
                        <p>
                          We combined mandatory government identity verification with protected virtual payments and a physical 6-digit collection OTP handshake. The result is a trustworthy ecosystem where money never moves until both parties meet, inspect, and shake hands.
                        </p>
                    </div>
                  </div>

                  {/* 3 Core Pillars */}
                  <div className="space-y-6">
                    <div className="text-center max-w-xl mx-auto">
                      <span className="text-xs font-medium uppercase tracking-widest text-brand-700">
                        The Three Guarantees
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight mt-1">
                        How We Protect Every Deal
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                              <Users weight="bold" className="h-6 w-6" />
                            </div>
                              <h3 className="text-base font-semibold text-stone-900">Verified Identity</h3>
                              <p className="text-xs text-stone-500 leading-relaxed font-normal">
                                Zero anonymous profiles. Every buyer and seller validates their real identity before conducting business on our platform.
                              </p>
                          </div>

                              <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                                  <Lock weight="bold" className="h-6 w-6" />
                                </div>
                                  <h3 className="text-base font-semibold text-stone-900">Protected Payments</h3>
                                  <p className="text-xs text-stone-500 leading-relaxed font-normal">
                                    When you buy, funds stay locked in an isolated, secure account. The seller never touches your money before physical handover.
                                  </p>
                              </div>

                                  <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                                      <Handshake weight="bold" className="h-6 w-6" />
                                    </div>
                                      <h3 className="text-base font-semibold text-stone-900">Physical Inspection</h3>
                                      <p className="text-xs text-stone-500 leading-relaxed font-normal">
                                        Meet in safe spots, test the device, check the battery and condition. You only give the 6-digit OTP when completely satisfied.
                                      </p>
                                  </div>
                                </div>
                              </div>

                              {/* CTA Banner */}
                                <div className="rounded-[18px] bg-stone-900 p-8 sm:p-12 text-white flex flex-col sm:flex-row items-center justify-between gap-6">
                                  <div className="space-y-2 max-w-xl">
                                      <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                                        Join thousands of verified Nigerians today.
                                      </h3>
                                        <p className="text-xs sm:text-sm text-stone-400 font-normal">
                                          Find a new home for your pre-loved gear or discover authentic fairly used items at unbeatable prices.
                                        </p>
                                      </div>
                                      <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                                        <Link
                                          href="/marketplace"
                                          className="rounded-full bg-brand-600 px-6 py-3.5 text-xs font-medium text-white hover:bg-brand-500 transition-all active:scale-[0.95] text-center"
                                        >
                                          Explore Marketplace
                                        </Link>
                                        <Link
                                          href="/dashboard/sell"
                                          className="rounded-full border border-stone-700 bg-stone-800 px-6 py-3.5 text-xs font-medium text-stone-200 hover:bg-stone-700 transition-all active:scale-[0.95] text-center"
                                        >
                                          Sell Pre-Loved
                                        </Link>
                                      </div>
                                  </div>
                                </div>
                              </div>
                              );
}
